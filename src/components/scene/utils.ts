import { GROUND_MARGIN } from "@/constants/scene";
import type { CityLayout, Rect, Vec3 } from "@/lib/types";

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
