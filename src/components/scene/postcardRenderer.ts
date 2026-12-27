import {
    BloomEffect,
    CopyPass,
    EffectComposer,
    EffectPass,
    RenderPass,
    TiltShiftEffect,
    ToneMappingEffect,
    ToneMappingMode,
} from "postprocessing";
import {
    Fog,
    HalfFloatType,
    type Material,
    type Mesh,
    type Object3D,
    PerspectiveCamera,
    Quaternion,
    type Scene,
    SRGBColorSpace,
    UnsignedByteType,
    Vector2,
    type WebGLRenderer,
    WebGLRenderTarget,
} from "three";
import {
    BLOOM_SMOOTHING,
    DISTRICT_BILLBOARD_NAME,
    SKY_NAME,
} from "@/constants/scene";
import {
    POSTCARD_FORMATS,
    POSTCARD_MULTISAMPLING,
    POSTCARD_TILT_SHIFT,
} from "@/constants/sharing";
import {
    flipPixelsY,
    type PostcardFormat,
    postcardCameraPose,
    postcardFilename,
    postcardStats,
} from "@/lib/postcard";
import { drawPostcardOverlay, readCanvasFonts } from "@/lib/postcardOverlay";
import type { CityData, Vec3 } from "@/lib/types";
import { useTuning } from "@/store/tuning";
import { uiColors } from "@/themes";
import type { BuildingUniforms } from "./types";
import { portraitBackoff } from "./utils";

type SavedUniforms = {
    uniforms: BuildingUniforms;
    reveal: number;
    dimmed: number;
    hover: number;
    focus: number;
    select: number;
    clearStrength: number;
};

type SavedBillboard = {
    inner: Object3D;
    quaternion: Quaternion;
};

function collectBuildingUniforms(scene: Scene): SavedUniforms[] {
    const seen = new Set<BuildingUniforms>();
    const saved: SavedUniforms[] = [];
    const inspect = (material: Material | null | undefined) => {
        const uniforms = material?.userData?.buildingUniforms as
            | BuildingUniforms
            | undefined;
        if (!uniforms || seen.has(uniforms)) return;
        seen.add(uniforms);
        saved.push({
            uniforms,
            reveal: uniforms.uReveal.value,
            dimmed: uniforms.uDimmed.value,
            hover: uniforms.uHoverAmount.value,
            focus: uniforms.uFocusAmount.value,
            select: uniforms.uSelectAmount.value,
            clearStrength: uniforms.uClearStrength.value,
        });
    };

    scene.traverse((object) => {
        const mesh = object as Partial<Mesh>;
        if (!mesh.material) return;
        if (Array.isArray(mesh.material)) {
            for (const mat of mesh.material) inspect(mat);
        } else {
            inspect(mesh.material);
        }
    });
    return saved;
}

function orientDistrictBillboards(
    scene: Scene,
    camera: PerspectiveCamera,
): SavedBillboard[] {
    const saved: SavedBillboard[] = [];
    const worldQuaternion = new Quaternion();
    const cameraQuaternion = new Quaternion();
    camera.getWorldQuaternion(cameraQuaternion);

    scene.traverse((object) => {
        if (object.name !== DISTRICT_BILLBOARD_NAME) return;
        const inner = object.children[0];
        if (!inner) return;
        saved.push({ inner, quaternion: inner.quaternion.clone() });
        object.updateWorldMatrix(true, false);
        object.getWorldQuaternion(worldQuaternion);
        inner.quaternion
            .copy(cameraQuaternion)
            .premultiply(worldQuaternion.invert());
        inner.updateMatrixWorld(true);
    });
    return saved;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Could not encode postcard PNG."));
        }, "image/png");
    });
}

function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function capturePostcard({
    gl,
    scene,
    data,
    center,
    radius,
    format,
}: {
    gl: WebGLRenderer;
    scene: Scene;
    data: CityData;
    center: Vec3;
    radius: number;
    format: PostcardFormat;
}): Promise<void> {
    if (gl.getContext().isContextLost()) {
        throw new Error("WebGL context is unavailable.");
    }

    const { width, height } = POSTCARD_FORMATS[format];
    const pose = postcardCameraPose(center, radius, width, height);
    const camera = new PerspectiveCamera(
        pose.fov,
        pose.aspect,
        pose.near,
        pose.far,
    );
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    const prevSize = gl.getSize(new Vector2());
    const prevDpr = gl.getPixelRatio();
    const prevRenderTarget = gl.getRenderTarget();
    const prevAutoClear = gl.autoClear;

    const fog = scene.fog instanceof Fog ? scene.fog : null;
    const prevFogNear = fog?.near ?? 0;
    const prevFogFar = fog?.far ?? 0;

    const savedUniforms = collectBuildingUniforms(scene);
    const savedBillboards = orientDistrictBillboards(scene, camera);
    const sky = scene.getObjectByName(SKY_NAME);
    const prevSkyPosition = sky?.position.clone();

    const { bloomIntensity, bloomThreshold, fogNear, fogFar } =
        useTuning.getState();

    const composer = new EffectComposer(gl, {
        frameBufferType: HalfFloatType,
        multisampling: gl.capabilities.isWebGL2
            ? Math.min(POSTCARD_MULTISAMPLING, gl.capabilities.maxSamples)
            : 0,
    });
    // Prevent addPass() from forcing the final CopyPass to render to screen
    // instead of `outputTarget`.
    composer.autoRenderToScreen = false;
    const renderPass = new RenderPass(scene, camera);
    renderPass.renderToScreen = false;

    const bloom = new BloomEffect({
        mipmapBlur: true,
        intensity: bloomIntensity,
        luminanceThreshold: bloomThreshold,
        luminanceSmoothing: BLOOM_SMOOTHING,
    });
    const tiltShift = new TiltShiftEffect({
        offset: POSTCARD_TILT_SHIFT.offset,
        rotation: POSTCARD_TILT_SHIFT.rotation,
        focusArea: POSTCARD_TILT_SHIFT.focusArea,
        feather: POSTCARD_TILT_SHIFT.feather,
        resolutionScale: POSTCARD_TILT_SHIFT.resolutionScale,
    });
    const toneMapping = new ToneMappingEffect({
        mode: ToneMappingMode.ACES_FILMIC,
    });
    const effectPass = new EffectPass(camera, bloom, tiltShift, toneMapping);
    effectPass.renderToScreen = false;
    effectPass.encodeOutput = false;

    const outputTarget = new WebGLRenderTarget(width, height, {
        type: UnsignedByteType,
        colorSpace: SRGBColorSpace,
    });
    const copyPass = new CopyPass(outputTarget, false);
    copyPass.renderToScreen = false;

    composer.addPass(renderPass);
    composer.addPass(effectPass);
    composer.addPass(copyPass);
    // CopyPass.initialize() overwrites renderTarget.texture.type with the
    // composer's HalfFloatType; restore RGBA8 so readRenderTargetPixels()
    // can read Uint8Array directly.
    outputTarget.texture.type = UnsignedByteType;
    outputTarget.texture.colorSpace = SRGBColorSpace;

    let pixels: Uint8Array;
    try {
        // Render the clean, fully revealed, undimmed city for the postcard.
        for (const item of savedUniforms) {
            item.uniforms.uReveal.value = 1;
            item.uniforms.uDimmed.value = 1;
            item.uniforms.uHoverAmount.value = 0;
            item.uniforms.uFocusAmount.value = 0;
            item.uniforms.uSelectAmount.value = 0;
            item.uniforms.uClearStrength.value = 0;
        }
        if (fog) {
            const reach = radius * portraitBackoff(pose.aspect);
            fog.near = reach * fogNear;
            fog.far = reach * fogFar;
        }

        // The dome follows the live camera; center it on the postcard one.
        sky?.position.copy(camera.position);

        gl.setPixelRatio(1);
        composer.setSize(width, height, false);
        composer.render(0);

        pixels = new Uint8Array(width * height * 4);
        gl.readRenderTargetPixels(outputTarget, 0, 0, width, height, pixels);
    } finally {
        copyPass.dispose();
        effectPass.dispose();
        renderPass.dispose();
        bloom.dispose();
        tiltShift.dispose();
        toneMapping.dispose();
        outputTarget.dispose();
        composer.dispose();

        gl.setRenderTarget(prevRenderTarget);
        gl.setPixelRatio(prevDpr);
        gl.setSize(prevSize.x, prevSize.y, false);
        gl.autoClear = prevAutoClear;

        if (fog) {
            fog.near = prevFogNear;
            fog.far = prevFogFar;
        }
        if (prevSkyPosition) sky?.position.copy(prevSkyPosition);
        for (const { inner, quaternion } of savedBillboards) {
            inner.quaternion.copy(quaternion);
            inner.updateMatrixWorld(true);
        }
        for (const item of savedUniforms) {
            item.uniforms.uReveal.value = item.reveal;
            item.uniforms.uDimmed.value = item.dimmed;
            item.uniforms.uHoverAmount.value = item.hover;
            item.uniforms.uFocusAmount.value = item.focus;
            item.uniforms.uSelectAmount.value = item.select;
            item.uniforms.uClearStrength.value = item.clearStrength;
        }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Could not create 2D canvas context for postcard.");
    }

    const imageData = new ImageData(
        flipPixelsY(pixels, width, height),
        width,
        height,
    );
    ctx.putImageData(imageData, 0, 0);

    await document.fonts?.ready;
    drawPostcardOverlay(
        ctx,
        width,
        height,
        postcardStats(data),
        uiColors,
        readCanvasFonts(),
    );

    const blob = await canvasToPngBlob(canvas);
    triggerDownload(blob, postcardFilename(data.user.login, format));
}
