import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const liveEnv = {
    GITHUB_TOKEN: "token",
    UPSTASH_REDIS_REST_URL: "https://redis.example.com",
    UPSTASH_REDIS_REST_TOKEN: "token",
    NEXT_PUBLIC_SITE_URL: "https://gitscape.vercel.app",
};

describe("parseEnv", () => {
    it("needs no credentials in fixture mode", () => {
        expect(parseEnv({ USE_FIXTURES: "1" })).toEqual({
            useFixtures: true,
            NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        });
    });

    it("uses live mode when USE_FIXTURES is not set", () => {
        expect(parseEnv(liveEnv).useFixtures).toBe(false);
    });

    it.each(Object.keys(liveEnv))("requires %s in live mode", (key) => {
        expect(() => parseEnv({ ...liveEnv, [key]: undefined })).toThrow(key);
    });
});
