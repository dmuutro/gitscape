import { z } from "zod";
import { USERNAME_PATTERN } from "@/constants/github";

const count = z.int().nonnegative();

export const cityDataSchema = z.object({
    version: z.literal(1),
    user: z.object({
        login: z.string().min(1),
        name: z.string().nullable(),
        avatarUrl: z.url(),
        createdAt: z.iso.datetime(),
    }),
    // Already capped and ranked.
    repos: z.array(
        z.object({
            name: z.string().min(1),
            description: z.string().nullable(),
            language: z
                .object({ name: z.string(), color: z.string().nullable() })
                .nullable(),
            stars: count,
            // Default branch, all authors; 0 if empty.
            commits: count,
            diskKb: count,
            // Null when the repo was never pushed to.
            pushedAt: z.iso.datetime().nullable(),
            isFork: z.boolean(),
            isArchived: z.boolean(),
        }),
    ),
    // Before caps, for "+N more".
    totals: z.object({ sources: count, forks: count, archived: count }),
    // Reference date for all time-based values.
    fetchedAt: z.iso.datetime(),
});

export const usernameSchema = z.string().trim().regex(USERNAME_PATTERN);
