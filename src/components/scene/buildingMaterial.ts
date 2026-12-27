import {
    MeshDepthMaterial,
    MeshStandardMaterial,
    RGBADepthPacking,
} from "three";
import { GROUP_CODES } from "@/constants/layout";
import {
    FADED_COLOR_KEEP,
    FADED_SHADE,
    REVEAL_MS,
    REVEAL_OVERSHOOT,
    REVEAL_RISE_MS,
    REVEAL_STAGGER_MS,
    UNLIT_WINDOW_SHADE,
    WINDOW_GLOW,
    WINDOW_SPACING,
} from "@/constants/scene";
import fragmentColor from "@/shaders/fragmentColor.glsl";
import fragmentEmissive from "@/shaders/fragmentEmissive.glsl";
import fragmentHead from "@/shaders/fragmentHead.glsl";
import hideBody from "@/shaders/hideBody.glsl";
import hideHead from "@/shaders/hideHead.glsl";
import revealBody from "@/shaders/revealBody.glsl";
import revealHead from "@/shaders/revealHead.glsl";
import vertexBody from "@/shaders/vertexBody.glsl";
import vertexHead from "@/shaders/vertexHead.glsl";

import type { BuildingUniforms } from "./types";

// Shared by the main and shadow materials, so buildings and their shadows
// rise together.
export const REVEAL_DEFINES = {
    REVEAL_MS: REVEAL_MS.toFixed(1),
    REVEAL_STAGGER_MS: REVEAL_STAGGER_MS.toFixed(1),
    REVEAL_RISE_MS: REVEAL_RISE_MS.toFixed(1),
    REVEAL_OVERSHOOT: REVEAL_OVERSHOOT.toFixed(4),
};

export function createBuildingMaterial(
    uniforms: BuildingUniforms,
    { curved }: { curved: boolean },
): MeshStandardMaterial {
    const material = new MeshStandardMaterial();
    material.customProgramCacheKey = () =>
        curved ? "building-curved" : "building-flat";
    material.userData.buildingUniforms = uniforms;
    material.defines = {
        GROUP_FORKS: GROUP_CODES.forks.toFixed(1),
        GROUP_ARCHIVED: GROUP_CODES.archived.toFixed(1),
        ...REVEAL_DEFINES,
        FADED_COLOR_KEEP: FADED_COLOR_KEEP.toFixed(4),
        FADED_SHADE: FADED_SHADE.toFixed(4),
        UNLIT_WINDOW_SHADE: UNLIT_WINDOW_SHADE.toFixed(4),
        WINDOW_GLOW: WINDOW_GLOW.toFixed(4),
        WINDOW_SPACING: WINDOW_SPACING.toFixed(4),
        ...(curved ? { CURVED_WALLS: "" } : {}),
    };
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace(
                "#include <common>",
                `#include <common>\n${hideHead}\n${revealHead}\n${vertexHead}`,
            )
            .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>\n${revealBody}\n${vertexBody}\n${hideBody}`,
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

export function createBuildingDepthMaterial(
    uniforms: BuildingUniforms,
): MeshDepthMaterial {
    const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    material.customProgramCacheKey = () => "building-depth";
    material.defines = {
        GROUP_FORKS: GROUP_CODES.forks.toFixed(1),
        GROUP_ARCHIVED: GROUP_CODES.archived.toFixed(1),
        ...REVEAL_DEFINES,
    };
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace(
                "#include <common>",
                `#include <common>\n${hideHead}\n${revealHead}`,
            )
            .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>\n${revealBody}\n${hideBody}`,
            );
    };
    return material;
}
