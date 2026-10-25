import {
    BoxGeometry,
    type BufferGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Shape as Outline,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Shape } from "@/lib/types";

// Every shape spans a 1×1 footprint from y = 0 to y = 1; instance matrices
// scale it to the building's footprint and height.
function box(width: number, height: number, y = 0): BufferGeometry {
    return new BoxGeometry(width, height, width)
        .translate(0, y + height / 2, 0)
        .toNonIndexed();
}

function merge(parts: BufferGeometry[]): BufferGeometry {
    const merged = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    if (!merged) throw new Error("Shape parts have mismatched attributes");
    return merged;
}

function house(): BufferGeometry {
    const wall = 0.6;
    const outline = new Outline()
        .moveTo(-0.5, 0)
        .lineTo(0.5, 0)
        .lineTo(0, 1 - wall)
        .closePath();
    const roof = new ExtrudeGeometry(outline, {
        depth: 1,
        bevelEnabled: false,
    }).translate(0, wall, -0.5);
    roof.clearGroups();
    return merge([box(1, wall), roof]);
}

function cylinder(): BufferGeometry {
    return new CylinderGeometry(0.5, 0.5, 1, 24)
        .translate(0, 0.5, 0)
        .toNonIndexed();
}

const builders: Record<Shape, () => BufferGeometry> = {
    house,
    foundation: () => box(1, 1),
    glass: () => merge([box(0.9, 0.97), box(0.7, 0.03, 0.97)]),
    tower: () => merge([box(1, 0.92), box(0.6, 0.08, 0.92)]),
    cylinder,
    stepped: () =>
        merge([box(1, 0.5), box(0.75, 0.3, 0.5), box(0.5, 0.2, 0.8)]),
    lowrise: () => merge([box(1, 0.94), box(0.9, 0.06, 0.94)]),
};

export function createShapeGeometry(shape: Shape): BufferGeometry {
    return builders[shape]();
}
