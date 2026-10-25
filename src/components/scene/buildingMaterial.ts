import {
    Color,
    MeshDepthMaterial,
    MeshStandardMaterial,
    RGBADepthPacking,
} from "three";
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
import fragmentColor from "@/shaders/fragmentColor.glsl";
import fragmentEmissive from "@/shaders/fragmentEmissive.glsl";
import fragmentHead from "@/shaders/fragmentHead.glsl";
import hideBody from "@/shaders/hideBody.glsl";
import hideHead from "@/shaders/hideHead.glsl";
import vertexBody from "@/shaders/vertexBody.glsl";
import vertexHead from "@/shaders/vertexHead.glsl";

import type { BuildingUniforms } from "./types";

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

export function createBuildingMaterial(
    uniforms: BuildingUniforms,
    { curved }: { curved: boolean },
): MeshStandardMaterial {
    const material = new MeshStandardMaterial();
    material.defines = {
        GROUP_FORKS: GROUP_CODES.forks.toFixed(1),
        GROUP_ARCHIVED: GROUP_CODES.archived.toFixed(1),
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
                `#include <common>\n${hideHead}\n${vertexHead}`,
            )
            .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>\n${vertexBody}\n${hideBody}`,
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
    material.defines = {
        GROUP_FORKS: GROUP_CODES.forks.toFixed(1),
        GROUP_ARCHIVED: GROUP_CODES.archived.toFixed(1),
    };
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", `#include <common>\n${hideHead}`)
            .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>\n${hideBody}`,
            );
    };
    return material;
}
