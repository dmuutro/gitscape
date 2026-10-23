import type { CityData, CityLayout } from "@/lib/types";

// One lot plus a one-lot gap.
const SPACING = 2;

export function buildLayout(data: CityData): CityLayout {
    const count = data.repos.length;
    const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
    const rows = Math.max(1, Math.ceil(count / cols));
    const matrices = new Float32Array(count * 16);

    for (let i = 0; i < count; i++) {
        const x = ((i % cols) - (cols - 1) / 2) * SPACING;
        const z = (Math.floor(i / cols) - (rows - 1) / 2) * SPACING;
        matrices.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1], i * 16);
    }

    const halfWidth = ((cols - 1) * SPACING + 1) / 2;
    const halfDepth = ((rows - 1) * SPACING + 1) / 2;

    return {
        matrices,
        bounds: {
            minX: -halfWidth,
            minZ: -halfDepth,
            maxX: halfWidth,
            maxZ: halfDepth,
        },
    };
}
