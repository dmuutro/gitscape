import { Color, MathUtils, Shape } from "three";
import {
    ATTRS_SIZE,
    GROUP_CODES,
    GROUP_OFFSET,
    REVEAL_ORDER_OFFSET,
} from "@/constants/layout";
import {
    CAMERA_FOV,
    DISTRICT_TINT,
    GROUND_MARGIN,
    ISLAND_CORNER_RADIUS,
    LABEL_CHAR_WIDTH,
    LABEL_FONT_SIZE,
    SKY_MID_HEIGHT,
    SKY_TOP_HEIGHT,
    SUN_DIRECTION,
} from "@/constants/scene";
import { repoInstance, repoMatrix } from "@/lib/layout/instances";
import { languageColor } from "@/lib/mapping/utils";
import type {
    CityData,
    CityLayout,
    District,
    Rect,
    RepoGroup,
    ShapeMesh,
    Vec3,
} from "@/lib/types";
import { type Filters, isGroupShown } from "@/lib/visibility";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { sceneColors } from "@/themes";
import type { BeaconSpot } from "./types";

export function cityCameraBounds({ bounds, meshes }: CityLayout): {
    center: Vec3;
    radius: number;
} {
    let height = 0;
    for (const { matrices } of Object.values(meshes)) {
        for (let i = 0; i < matrices.length; i += 16) {
            height = Math.max(height, matrices[i + 13] + matrices[i + 5]);
        }
    }
    const width = bounds.maxX - bounds.minX + GROUND_MARGIN * 2;
    const depth = bounds.maxZ - bounds.minZ + GROUND_MARGIN * 2;
    return {
        center: [
            (bounds.minX + bounds.maxX) / 2,
            height / 2,
            (bounds.minZ + bounds.maxZ) / 2,
        ],
        radius: Math.hypot(width, height, depth) / 2,
    };
}

// The roof of the #1 repo (`repos` is already ranked), or null when nobody has
// starred anything.
export function beaconSpot(
    repos: CityData["repos"],
    layout: Pick<CityLayout, "instanceOf" | "meshes">,
): BeaconSpot | null {
    if (!repos[0]?.stars) return null;
    const { mesh, instance } = repoInstance(layout, 0);
    const matrix = repoMatrix(layout, 0);
    return {
        repo: 0,
        roof: [matrix[12], matrix[13] + matrix[5], matrix[14]],
        reveal: mesh.attrs[instance * ATTRS_SIZE + REVEAL_ORDER_OFFSET],
    };
}

// How many times farther than in landscape the camera backs off to fit the
// city's width on a portrait screen.
export function portraitBackoff(aspect: number): number {
    if (aspect >= 1) return 1;
    const half = MathUtils.degToRad(CAMERA_FOV) / 2;
    return Math.sin(half) / Math.sin(Math.atan(Math.tan(half) * aspect));
}

// Two triangles per rect, flat at height `y`, facing up.
export function groundQuads(rects: Rect[], y: number): Float32Array {
    const positions = new Float32Array(rects.length * 18);
    rects.forEach(({ minX, minZ, maxX, maxZ }, i) => {
        positions.set(
            [
                minX,
                y,
                minZ,
                minX,
                y,
                maxZ,
                maxX,
                y,
                maxZ,
                minX,
                y,
                minZ,
                maxX,
                y,
                maxZ,
                maxX,
                y,
                minZ,
            ],
            i * 18,
        );
    });
    return positions;
}

export function unpackRects(packed: Float32Array): Rect[] {
    const rects: Rect[] = [];
    for (let i = 0; i < packed.length; i += 4) {
        rects.push({
            minX: packed[i],
            minZ: packed[i + 1],
            maxX: packed[i + 2],
            maxZ: packed[i + 3],
        });
    }
    return rects;
}

export function islandRect({ minX, minZ, maxX, maxZ }: Rect): Rect {
    return {
        minX: minX - GROUND_MARGIN,
        minZ: minZ - GROUND_MARGIN,
        maxX: maxX + GROUND_MARGIN,
        maxZ: maxZ + GROUND_MARGIN,
    };
}

// Sun position and orthographic shadow frustum that cover the whole island
// (the layout is centered on the origin) up to `height`.
export function sunShadowFrame(island: Rect, height: number) {
    const half = Math.max(island.maxX, -island.minX, island.maxZ, -island.minZ);
    const reach = Math.hypot(half, half, height);
    const length = Math.hypot(...SUN_DIRECTION);
    const position = SUN_DIRECTION.map((v) => (v / length) * reach * 2) as Vec3;
    return { position, half: reach, far: reach * 4 };
}

// Color at view height `h` (-1 below .. 1 straight up). Below the horizon it
// fades into the fog so the island floats in it.
export function skyColor(h: number, target = new Color()): Color {
    const horizon = new Color(sceneColors.skyHorizon);
    if (h <= 0) {
        return target
            .copy(horizon)
            .lerp(new Color(sceneColors.fog), Math.min(1, -h / SKY_MID_HEIGHT));
    }
    if (h < SKY_MID_HEIGHT) {
        return target
            .copy(horizon)
            .lerp(new Color(sceneColors.skyMid), h / SKY_MID_HEIGHT);
    }
    const t = Math.min(
        1,
        (h - SKY_MID_HEIGHT) / (SKY_TOP_HEIGHT - SKY_MID_HEIGHT),
    );
    return target
        .copy(new Color(sceneColors.skyMid))
        .lerp(new Color(sceneColors.skyTop), t);
}

export function districtTint(
    language: string,
    repos: CityData["repos"],
): Color {
    const hex = repos.find((repo) => repo.language?.name === language)?.language
        ?.color;
    const rgb = languageColor(hex);
    const color = rgb
        ? new Color().setRGB(...rgb)
        : new Color(sceneColors.outskirts);
    return new Color(sceneColors.islandTop).lerp(color, DISTRICT_TINT);
}

export function labelFontSize({ language, bounds }: District): number {
    const width = Math.min(
        bounds.maxX - bounds.minX,
        bounds.maxZ - bounds.minZ,
    );
    return Math.min(
        LABEL_FONT_SIZE,
        width / (language.length * LABEL_CHAR_WIDTH),
    );
}

export function roundedRect({ minX, minZ, maxX, maxZ }: Rect): Shape {
    const r = Math.min(
        ISLAND_CORNER_RADIUS,
        (maxX - minX) / 2,
        (maxZ - minZ) / 2,
    );
    return new Shape()
        .moveTo(minX + r, minZ)
        .lineTo(maxX - r, minZ)
        .quadraticCurveTo(maxX, minZ, maxX, minZ + r)
        .lineTo(maxX, maxZ - r)
        .quadraticCurveTo(maxX, maxZ, maxX - r, maxZ)
        .lineTo(minX + r, maxZ)
        .quadraticCurveTo(minX, maxZ, minX, maxZ - r)
        .lineTo(minX, minZ + r)
        .quadraticCurveTo(minX, minZ, minX + r, minZ);
}

const GROUP_BY_CODE = Object.fromEntries(
    Object.entries(GROUP_CODES).map(([group, code]) => [code, group]),
) as Record<number, RepoGroup>;

// Same rule as `repoVisibility`: hidden instances still raycast, so events on
// them pass through.
export function visibleRepo(
    mesh: ShapeMesh,
    instance: number | undefined,
    filters: Filters = useSettings.getState(),
) {
    if (instance === undefined) return null;
    const repo = mesh.repoIndex[instance];
    const code = mesh.attrs[instance * ATTRS_SIZE + GROUP_OFFSET];
    const group = GROUP_BY_CODE[code] ?? "sources";
    const shown =
        repo === useSelection.getState().forceShown ||
        isGroupShown(group, filters);
    return shown ? repo : null;
}
