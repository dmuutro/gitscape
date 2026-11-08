import { describe, expect, it, vi } from "vitest";
import { cityKey } from "@/lib/cache/redis";
import { demoCity } from "@/lib/demo";
import { getCachedCity } from "./getCachedCity";

describe("OG cache reads", () => {
    it("reads a normalized key without writes or fetches", async () => {
        const get = vi.fn().mockResolvedValue(demoCity);
        expect(await getCachedCity("TORVALDS", { get })).toEqual(demoCity);
        expect(get).toHaveBeenCalledExactlyOnceWith(cityKey("torvalds"));
    });
    it.each([
        null,
        "broken JSON",
        {},
        { ...demoCity, user: { ...demoCity.user, login: "someone-else" } },
    ])("returns generic data on a miss or invalid cache", async (value) => {
        expect(
            await getCachedCity("torvalds", {
                get: vi.fn().mockResolvedValue(value),
            }),
        ).toBeNull();
    });
    it("fails closed when Redis is unavailable", async () => {
        expect(
            await getCachedCity("torvalds", {
                get: vi.fn().mockRejectedValue(new Error("Redis down")),
            }),
        ).toBeNull();
    });
    it("does not read the cache for an invalid username", async () => {
        const get = vi.fn();
        expect(await getCachedCity("not/a/login", { get })).toBeNull();
        expect(get).not.toHaveBeenCalled();
    });
});
