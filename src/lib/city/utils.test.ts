import { beforeEach, describe, expect, it, vi } from "vitest";
import { FetchError } from "./errors";
import { errorResponse } from "./utils";

const NOW = new Date("2026-10-24T12:00:00Z").getTime();

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("errorResponse", () => {
    it.each([
        ["not-found", 404],
        ["organization", 404],
        ["ip-rate-limited", 429],
        ["busy", 503],
        ["redis-down", 503],
        ["github-down", 502],
    ] as const)("maps %s to HTTP %i", async (reason, status) => {
        const res = errorResponse(new FetchError(reason), NOW);
        expect(res.status).toBe(status);
        await expect(res.json()).resolves.toEqual({ error: reason });
    });

    it("includes Retry-After on GitHub rate limit with resetAt", async () => {
        const resetAt = new Date(NOW + 90_000);
        const res = errorResponse(new FetchError("rate-limited", resetAt), NOW);
        expect(res.status).toBe(429);
        expect(res.headers.get("Retry-After")).toBe("90");
        await expect(res.json()).resolves.toEqual({ error: "rate-limited" });
    });

    it("falls back to 502 github-down for unknown errors", async () => {
        const res = errorResponse(new Error("boom"), NOW);
        expect(res.status).toBe(502);
        await expect(res.json()).resolves.toEqual({ error: "github-down" });
    });
});

it("does not interpret arbitrary error messages as application failures", async () => {
    const res = errorResponse(new Error('{"reason":"rate-limited"}'), NOW);
    expect(res.status).toBe(502);
    await expect(res.json()).resolves.toEqual({ error: "github-down" });
});
