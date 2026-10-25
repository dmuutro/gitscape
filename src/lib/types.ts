import type { z } from "zod";
import type { SHAPES } from "@/constants/layout";
import type { QUALITY_LEVELS } from "@/constants/scene";
import type { cityDataSchema } from "./schema";

export type CityData = z.infer<typeof cityDataSchema>;
export type Repo = CityData["repos"][number];
export type RepoGroup = keyof CityData["totals"];

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export type Rect = { minX: number; minZ: number; maxX: number; maxZ: number };

export type District = {
    language: string;
    bounds: Rect;
    labelPos: Vec3;
};

export type Shape = (typeof SHAPES)[number];

export type ShapeMesh = {
    count: number;
    repoIndex: Uint16Array<ArrayBuffer>;
    // 16 per instance.
    matrices: Float32Array<ArrayBuffer>;
    // ATTRS_SIZE per instance.
    attrs: Float32Array<ArrayBuffer>;
};

export type CityLayout = {
    meshes: Record<Shape, ShapeMesh>;
    // Per repo: shape index << 16 | instance.
    instanceOf: Int32Array<ArrayBuffer>;
    districts: District[];
    // 4 per road segment: [minX, minZ, maxX, maxZ].
    streets: Float32Array<ArrayBuffer>;
    bounds: Rect;
};

export type Quality = (typeof QUALITY_LEVELS)[number];
