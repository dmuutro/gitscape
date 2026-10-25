import { type ThreeEvent, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo } from "react";
import {
    InstancedBufferAttribute,
    InstancedInterleavedBuffer,
    InterleavedBufferAttribute,
} from "three";
import { ATTRS_SIZE, REVEAL_ORDER_OFFSET, SHAPES } from "@/constants/layout";
import { CLICK_SLOP, DIMMED, HOVER_MS, SELECTION_MS } from "@/constants/scene";
import type { CityLayout, Shape, ShapeMesh } from "@/lib/types";
import type { Filters } from "@/lib/visibility";
import { useIntro } from "@/store/intro";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { defaultThemeId, themes } from "@/themes";
import {
    createBuildingDepthMaterial,
    createBuildingMaterial,
    createBuildingUniforms,
} from "./buildingMaterial";
import { animateHighlight } from "./selectionAnimation";
import { createShapeGeometry } from "./shapes";
import type { BuildingUniforms } from "./types";
import { visibleRepo } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

// `filters` replaces the saved filters when given (the landing demo).
// `reveal` is the wave progress the intro tweens (see CameraRig).
export function Buildings({
    meshes,
    filters,
    reveal,
}: {
    meshes: CityLayout["meshes"];
    filters?: Filters;
    reveal: { value: number };
}) {
    const hovered = useSelection((state) => state.hovered);
    const canvas = useThree((state) => state.gl.domElement);
    const uniforms = useMemo(
        () => createBuildingUniforms(sceneColors, reveal),
        [reveal],
    );

    useEffect(() => {
        const channels = [
            ["hovered", uniforms.uHovered, uniforms.uHoverAmount, HOVER_MS],
            ["focused", uniforms.uFocused, uniforms.uFocusAmount, HOVER_MS],
            [
                "selected",
                uniforms.uSelected,
                uniforms.uSelectAmount,
                SELECTION_MS,
            ],
        ] as const;
        const animations = new Map<string, gsap.core.Timeline>();
        const syncSelection = (
            selection: ReturnType<typeof useSelection.getState>,
            previous?: ReturnType<typeof useSelection.getState>,
        ) => {
            if (!previous || selection.selected !== previous.selected) {
                // Freeze the outgoing brightness contribution while the city
                // recovers, including when deselecting a partially faded repo.
                uniforms.uClearStrength.value =
                    selection.selected === null
                        ? uniforms.uSelectAmount.value
                        : -1;
            }
            for (const [key, index, amount, ms] of channels) {
                if (previous && selection[key] === previous[key]) continue;
                animations.get(key)?.kill();
                animations.set(
                    key,
                    animateHighlight(
                        index,
                        amount,
                        selection[key] ?? -1,
                        ms / 1000,
                    ),
                );
            }
            if (!previous || selection.selected !== previous.selected) {
                gsap.to(uniforms.uDimmed, {
                    value: selection.selected === null ? 1 : DIMMED,
                    duration: SELECTION_MS / 1000,
                    ease: "power2.out",
                    overwrite: true,
                });
            }
            uniforms.uForceShown.value = selection.forceShown ?? -1;
        };
        const syncSettings = () => {
            const settings = filters ?? useSettings.getState();
            uniforms.uShowForks.value = Number(settings.showForks);
            uniforms.uShowArchived.value = Number(settings.showArchived);
        };
        syncSelection(useSelection.getState());
        syncSettings();
        const unsubscribeSelection = useSelection.subscribe(syncSelection);
        const unsubscribeSettings = useSettings.subscribe(syncSettings);
        return () => {
            unsubscribeSelection();
            unsubscribeSettings();
            for (const animation of animations.values()) animation.kill();
            gsap.killTweensOf(uniforms.uDimmed);
        };
    }, [uniforms, filters]);

    useEffect(() => {
        canvas.style.cursor = hovered === null ? "" : "pointer";
        return () => {
            canvas.style.cursor = "";
        };
    }, [canvas, hovered]);

    return SHAPES.map((shape) =>
        meshes[shape].count > 0 ? (
            <ShapeInstances
                key={shape}
                shape={shape}
                mesh={meshes[shape]}
                uniforms={uniforms}
                filters={filters}
            />
        ) : null,
    );
}

function ShapeInstances({
    shape,
    mesh,
    uniforms,
    filters,
}: {
    shape: Shape;
    mesh: ShapeMesh;
    filters?: Filters;
    uniforms: BuildingUniforms;
}) {
    const geometry = useMemo(() => {
        const next = createShapeGeometry(shape);
        const attrs = new InstancedInterleavedBuffer(mesh.attrs, ATTRS_SIZE);
        next.setAttribute(
            "aColor",
            new InterleavedBufferAttribute(attrs, 3, 0),
        );
        next.setAttribute("aData", new InterleavedBufferAttribute(attrs, 4, 3));
        next.setAttribute(
            "aReveal",
            new InterleavedBufferAttribute(attrs, 1, REVEAL_ORDER_OFFSET),
        );
        next.setAttribute(
            "aRepo",
            new InstancedBufferAttribute(mesh.repoIndex, 1),
        );
        return next;
    }, [shape, mesh]);
    const material = useMemo(
        () =>
            createBuildingMaterial(uniforms, { curved: shape === "cylinder" }),
        [uniforms, shape],
    );

    const depthMaterial = useMemo(
        () => createBuildingDepthMaterial(uniforms),
        [uniforms],
    );

    useEffect(() => () => geometry.dispose(), [geometry]);
    useEffect(() => () => material.dispose(), [material]);
    useEffect(() => () => depthMaterial.dispose(), [depthMaterial]);

    const onPointerOver = (event: ThreeEvent<PointerEvent>) => {
        if (event.pointerType !== "mouse") return;
        if (!useIntro.getState().interactive) return;
        const repo = visibleRepo(mesh, event.instanceId, filters);
        if (repo === null) return;
        event.stopPropagation();
        useSelection.setState({ hovered: repo });
    };

    return (
        // biome-ignore lint/a11y/noStaticElementInteractions: a three.js object, not DOM; keyboard access is the repo list.
        <instancedMesh
            args={[geometry, material, mesh.count]}
            customDepthMaterial={depthMaterial}
            castShadow
            receiveShadow
            onPointerOver={onPointerOver}
            onPointerOut={() => useSelection.setState({ hovered: null })}
            onClick={(event) => {
                if (event.delta > CLICK_SLOP) return;
                if (!useIntro.getState().interactive) return;
                const repo = visibleRepo(mesh, event.instanceId, filters);
                if (repo === null) return;
                event.stopPropagation();
                useSelection.setState({ selected: repo, focused: repo });
            }}
        >
            <instancedBufferAttribute
                attach="instanceMatrix"
                args={[mesh.matrices, 16]}
            />
        </instancedMesh>
    );
}
