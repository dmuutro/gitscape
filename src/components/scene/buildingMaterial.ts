import { Color, MeshStandardMaterial } from "three";
import { GROUP_CODES } from "@/constants/layout";
import {
    DIMMED,
    FADED_COLOR_KEEP,
    FADED_SHADE,
    HOVER_TINT,
    UNLIT_WINDOW_SHADE,
    WINDOW_GLOW,
    WINDOW_SPACING,
} from "@/constants/scene";

const glsl = (value: number) => value.toFixed(4);

export type BuildingUniforms = ReturnType<typeof createBuildingUniforms>;

export function createBuildingUniforms(colors: {
    outskirts: string;
    selection: string;
    windowLit: string;
}) {
    return {
        // Repo indices; -1 is none.
        uHovered: { value: -1 },
        uFocused: { value: -1 },
        uSelected: { value: -1 },
        uForceShown: { value: -1 },
        uShowForks: { value: 0 },
        uShowArchived: { value: 0 },
        uHoverTint: { value: HOVER_TINT },
        uDimmed: { value: DIMMED },
        uOutskirts: { value: new Color(colors.outskirts) },
        uSelection: { value: new Color(colors.selection) },
        uWindowLit: { value: new Color(colors.windowLit) },
    };
}

const vertexHead = /* glsl */ `
attribute vec3 aColor;
attribute vec3 aData;
attribute float aRepo;
uniform float uHovered;
uniform float uFocused;
uniform float uSelected;
uniform float uForceShown;
uniform float uShowForks;
uniform float uShowArchived;
varying vec3 vColor;
varying vec3 vData;
varying float vRepo;
varying vec3 vWallPos;
varying vec3 vWallNormal;
`;

// Hidden instances collapse to a point, so they draw nothing.
const vertexBody = /* glsl */ `
vColor = aColor;
vData = aData;
vRepo = aRepo;
vec3 instanceScale = vec3(
    length(instanceMatrix[0].xyz),
    length(instanceMatrix[1].xyz),
    length(instanceMatrix[2].xyz)
);
vWallPos = position * instanceScale;
vWallNormal = normal;
bool pinned = aRepo == uSelected || aRepo == uFocused || aRepo == uForceShown;
bool hidden =
    (aData.z == ${glsl(GROUP_CODES.forks)} && uShowForks < 0.5) ||
    (aData.z == ${glsl(GROUP_CODES.archived)} && uShowArchived < 0.5);
if (hidden && !pinned) transformed = vec3(0.0);
`;

const fragmentHead = /* glsl */ `
uniform float uHovered;
uniform float uFocused;
uniform float uSelected;
uniform float uHoverTint;
uniform float uDimmed;
uniform vec3 uOutskirts;
uniform vec3 uSelection;
uniform vec3 uWindowLit;
varying vec3 vColor;
varying vec3 vData;
varying float vRepo;
varying vec3 vWallPos;
varying vec3 vWallNormal;

float buildingHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
}
`;

// Windows: columns fit each wall exactly so none are cut at the corners;
// rows are floors. Lit share comes from stars.
const fragmentColor = /* glsl */ `
vec3 base = vColor.r < 0.0 ? uOutskirts : vColor;
float grey = dot(base, vec3(0.2126, 0.7152, 0.0722));
if (vData.z == ${glsl(GROUP_CODES.archived)}) base = vec3(grey);
float fade = 1.0 - vData.y;
base = mix(base, vec3(grey), fade * (1.0 - ${glsl(FADED_COLOR_KEEP)}));
base *= mix(1.0, ${glsl(FADED_SHADE)}, fade);

float windowMask = 0.0;
float windowLit = 0.0;
if (abs(vWallNormal.y) < 0.5) {
    vec2 n = normalize(vWallNormal.xz);
#ifdef CURVED_WALLS
    float radius = length(vWallPos.xz);
    float columns = max(1.0, floor(6.2832 * radius / ${glsl(WINDOW_SPACING)}));
    float across = (atan(vWallPos.z, vWallPos.x) / 6.2832 + 0.5) * columns;
    float face = 0.0;
#else
    float halfWidth = dot(vWallPos.xz, n);
    float along = dot(vWallPos.xz, vec2(-n.y, n.x));
    float columns = max(1.0, floor(2.0 * halfWidth / ${glsl(WINDOW_SPACING)}));
    float across = (along / (2.0 * halfWidth) + 0.5) * columns;
    float face = dot(floor(n + 0.5), vec2(1.0, 3.0));
#endif
    vec2 cell = vec2(across, vWallPos.y);
    vec2 f = fract(cell);
    windowMask =
        step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75);
    float roll = buildingHash(vec3(floor(cell), vRepo * 7.0 + face));
    windowLit = windowMask * step(roll, vData.x - 0.0001);
}

float isSelected = float(vRepo == uSelected);
float isHot = float(vRepo == uHovered || vRepo == uFocused) * (1.0 - isSelected);
base = mix(base, uSelection, isHot * uHoverTint);
base = mix(base, uSelection, isSelected);
float dim = uSelected >= 0.0 && isSelected < 0.5 ? uDimmed : 1.0;
diffuseColor.rgb =
    base * dim * mix(1.0, ${glsl(UNLIT_WINDOW_SHADE)}, windowMask - windowLit);
`;

const fragmentEmissive = /* glsl */ `
totalEmissiveRadiance += uWindowLit * windowLit * dim * ${glsl(WINDOW_GLOW)};
`;

export function createBuildingMaterial(
    uniforms: BuildingUniforms,
    { curved }: { curved: boolean },
): MeshStandardMaterial {
    const material = new MeshStandardMaterial();
    if (curved) material.defines = { CURVED_WALLS: "" };
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", `#include <common>\n${vertexHead}`)
            .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>\n${vertexBody}`,
            );
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", `#include <common>\n${fragmentHead}`)
            .replace(
                "#include <color_fragment>",
                `#include <color_fragment>\n${fragmentColor}`,
            )
            .replace(
                "#include <emissivemap_fragment>",
                `#include <emissivemap_fragment>\n${fragmentEmissive}`,
            );
    };
    return material;
}
