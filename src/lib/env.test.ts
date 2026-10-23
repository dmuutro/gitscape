import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const live = {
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

    it("requires credentials outside fixture mode", () => {
        expect(() => parseEnv({})).toThrow();
        expect(() => parseEnv({ ...live, GITHUB_TOKEN: "" })).toThrow();
    });

    it("parses a complete live env", () => {
        expect(parseEnv(live)).toEqual({ useFixtures: false, ...live });
    });
});
