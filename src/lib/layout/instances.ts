import { SHAPES } from "@/constants/layout";
import type { CityLayout, Vec2 } from "@/lib/types";

export function repoInstance(
    { instanceOf, meshes }: Pick<CityLayout, "instanceOf" | "meshes">,
    repo: number,
) {
    const packed = instanceOf[repo];
    return { mesh: meshes[SHAPES[packed >> 16]], instance: packed & 0xffff };
}

export function repoMatrix(
    layout: Pick<CityLayout, "instanceOf" | "meshes">,
    repo: number,
): Float32Array {
    const { mesh, instance } = repoInstance(layout, repo);
    return mesh.matrices.subarray(instance * 16, instance * 16 + 16);
}

export function repoPositions(
    layout: Pick<CityLayout, "instanceOf" | "meshes">,
): Vec2[] {
    return Array.from(layout.instanceOf, (_, repo) => {
        const m = repoMatrix(layout, repo);
        return [m[12], m[14]];
    });
}
