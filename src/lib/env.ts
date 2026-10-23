import "server-only";
import { z } from "zod";

const fixtureSchema = z.object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

const liveSchema = z.object({
    GITHUB_TOKEN: z.string().min(1),
    UPSTASH_REDIS_REST_URL: z.url(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
    NEXT_PUBLIC_SITE_URL: z.url(),
});

export function parseEnv(source: Record<string, string | undefined>) {
    if (source.USE_FIXTURES === "1") {
        return { useFixtures: true as const, ...fixtureSchema.parse(source) };
    }
    return { useFixtures: false as const, ...liveSchema.parse(source) };
}

export const env = parseEnv(process.env);
