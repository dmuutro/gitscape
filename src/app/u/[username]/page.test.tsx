import { describe, expect, it, vi } from "vitest";
import { CityErrorView } from "@/components/ui/CityErrorView";
import { FetchError } from "@/lib/city/errors";
import { getCityData } from "@/lib/city/getCityData";
import CityPage from "./page";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
    notFound: () => {
        throw new Error("not-found");
    },
}));
vi.mock("@/lib/city/getCityData", () => ({ getCityData: vi.fn() }));
vi.mock("@/components/scene", () => ({ CityScene: () => null }));

describe("city page errors", () => {
    it.each([
        "organization",
        "rate-limited",
        "ip-rate-limited",
        "busy",
        "redis-down",
        "github-down",
    ] as const)(
        "passes %s as safe data instead of throwing across the client boundary",
        async (reason) => {
            const resetAt = new Date("2026-10-24T14:00:00Z");
            vi.mocked(getCityData).mockRejectedValueOnce(
                new FetchError(reason, resetAt),
            );
            const page = await CityPage({
                params: Promise.resolve({ username: "torvalds" }),
            });
            expect(page.type).toBe(CityErrorView);
            expect(page.props).toEqual({
                failure: { reason, resetAt: resetAt.toISOString() },
                username: "torvalds",
            });
        },
    );

    it("keeps unknown users as not-found and unexpected errors in the error boundary", async () => {
        for (const error of [
            new FetchError("not-found"),
            new Error("unexpected"),
        ]) {
            vi.mocked(getCityData).mockRejectedValueOnce(error);
            await expect(
                CityPage({ params: Promise.resolve({ username: "missing" }) }),
            ).rejects.toThrow(
                error instanceof FetchError ? "not-found" : "unexpected",
            );
        }
    });
});
