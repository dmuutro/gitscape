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

export type Rect = { minX: number; minZ: number; maxX: number; maxZ: number };

export type CityLayout = {
    // 16 per repo; instance i is repo i.
    matrices: Float32Array<ArrayBuffer>;
    bounds: Rect;
};
