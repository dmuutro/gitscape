import { z } from "zod";

const count = z.int().nonnegative();

export const cityDataSchema = z.object({
    version: z.literal(1),
    user: z.object({
        login: z.string().min(1),
        name: z.string().nullable(),
        avatarUrl: z.url(),
        createdAt: z.iso.datetime(),
    }),
    // Already capped and ranked (SPEC › Ranking).
    repos: z.array(
        z.object({
            name: z.string().min(1),
            description: z.string().nullable(),
            language: z
                .object({ name: z.string(), color: z.string() })
                .nullable(),
            stars: count,
            // Default branch, all authors; 0 if empty.
            commits: count,
            diskKb: count,
            pushedAt: z.iso.datetime(),
            isFork: z.boolean(),
            isArchived: z.boolean(),
        }),
    ),
    // Before caps, for "+N more".
    totals: z.object({ sources: count, forks: count, archived: count }),
    // Reference date for all time-based values.
    fetchedAt: z.iso.datetime(),
});

export type CityData = z.infer<typeof cityDataSchema>;

export const SHAPES = [
    "house",
    "foundation",
    "glass",
    "tower",
    "cylinder",
    "stepped",
    "lowrise",
] as const;

export type Shape = (typeof SHAPES)[number];

export const GROUP = { source: 0, fork: 1, archived: 2 } as const;

// Offsets into each instance's slice of `attrs`.
export const ATTR = { color: 0, stars: 3, freshness: 4, group: 5 } as const;
export const ATTR_STRIDE = 6;

export type Vec3 = [number, number, number];
export type Rect = { minX: number; minZ: number; maxX: number; maxZ: number };

export type ShapeInstances = {
    count: number;
    repoIndex: Uint16Array<ArrayBuffer>;
    matrices: Float32Array<ArrayBuffer>;
    attrs: Float32Array<ArrayBuffer>;
};

export type CityLayout = {
    meshes: Record<Shape, ShapeInstances>;
    // repo → (shape << 16 | instance)
    instanceOf: Int32Array<ArrayBuffer>;
    districts: { language: string; bounds: Rect; labelPos: Vec3 }[];
    streets: Float32Array<ArrayBuffer>;
    bounds: Rect;
};
