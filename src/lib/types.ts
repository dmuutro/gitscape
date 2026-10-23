import type { z } from "zod";
import type { cityDataSchema } from "./schema";

export type CityData = z.infer<typeof cityDataSchema>;
export type Repo = CityData["repos"][number];
export type RepoGroup = keyof CityData["totals"];

export type Vec2 = [number, number];

export type Rect = { minX: number; minZ: number; maxX: number; maxZ: number };

export type CityLayout = {
    // 16 per repo; instance i is repo i.
    matrices: Float32Array<ArrayBuffer>;
    bounds: Rect;
};
