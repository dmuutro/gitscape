import { GROUND_MARGIN } from "@/constants/scene";
import type { CityLayout, Vec3 } from "@/lib/types";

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
