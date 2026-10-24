import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllEnvs());

it.each(["UTC", "America/Los_Angeles", "Asia/Tokyo"])(
    "renders the same labeled reset time in %s",
    async (timezone) => {
        vi.stubEnv("TZ", timezone);
        vi.resetModules();
        const { errorCopy } = await import("./errorCopy");
        expect(
            errorCopy({
                reason: "rate-limited",
                resetAt: "2026-10-24T14:30:00Z",
            }).heading,
        ).toBe("GitHub rate limit reached — try again at 14:30 UTC");
    },
);
