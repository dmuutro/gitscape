import type { z } from "zod";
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

export type CityLayout = {
    // 16 per repo; instance i is repo i.
    matrices: Float32Array<ArrayBuffer>;
    districts: District[];
    // 4 per road segment: [minX, minZ, maxX, maxZ].
    streets: Float32Array<ArrayBuffer>;
    bounds: Rect;
};
