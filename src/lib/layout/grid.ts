import { groupOf } from "@/lib/mapping/group";
import {
    ATTR,
    ATTR_STRIDE,
    type CityData,
    type CityLayout,
    SHAPES,
    type Shape,
    type ShapeInstances,
} from "@/lib/types";
import { encodeInstance } from "./instance";

// One lot plus a one-lot gap.
const SPACING = 2;

function createInstances(count: number): ShapeInstances {
    return {
        count,
        repoIndex: new Uint16Array(count),
        matrices: new Float32Array(count * 16),
        attrs: new Float32Array(count * ATTR_STRIDE),
    };
}

export function buildLayout(data: CityData): CityLayout {
    const count = data.repos.length;
    const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
    const rows = Math.max(1, Math.ceil(count / cols));

    const meshes = Object.fromEntries(
        SHAPES.map((shape) => [shape, createInstances(0)]),
    ) as Record<Shape, ShapeInstances>;
    const boxes = createInstances(count);
    meshes.lowrise = boxes;
    const instanceOf = new Int32Array(count);

    data.repos.forEach((repo, i) => {
        const x = ((i % cols) - (cols - 1) / 2) * SPACING;
        const z = (Math.floor(i / cols) - (rows - 1) / 2) * SPACING;
        boxes.matrices.set(
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1],
            i * 16,
        );
        boxes.repoIndex[i] = i;
        boxes.attrs[i * ATTR_STRIDE + ATTR.stars] = repo.stars;
        boxes.attrs[i * ATTR_STRIDE + ATTR.group] = groupOf(repo);
        instanceOf[i] = encodeInstance("lowrise", i);
    });

    const halfWidth = ((cols - 1) * SPACING + 1) / 2;
    const halfDepth = ((rows - 1) * SPACING + 1) / 2;

    return {
        meshes,
        instanceOf,
        districts: [],
        streets: new Float32Array(0),
        bounds: {
            minX: -halfWidth,
            minZ: -halfDepth,
            maxX: halfWidth,
            maxZ: halfDepth,
        },
    };
}
