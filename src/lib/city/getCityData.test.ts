import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    CACHE_TTL_SECONDS,
    FRESH_MS,
    LOCK_POLL_MS,
    LOCK_TTL_SECONDS,
    LOCK_WAIT_MS,
} from "@/constants/cache";
import { createMemoryCacheStore } from "@/lib/cache/memory";
import { cityKey, lockKey } from "@/lib/cache/redis";
import type { CacheStore } from "@/lib/cache/types";
import { FetchError } from "@/lib/city/errors";
import { demoCity } from "@/lib/demo";
import type { CityData } from "@/lib/types";
import { type CityDataDeps, loadCityData } from "./getCityData";

const NOW = new Date("2026-10-24T12:00:00Z").getTime();

const cityAt = (fetchedAtMs: number, name = "linux"): CityData => ({
    ...demoCity,
    repos: demoCity.repos.map((r, i) => (i === 0 ? { ...r, name } : r)),
    fetchedAt: new Date(fetchedAtMs).toISOString(),
});

function setup(overrides: Partial<CityDataDeps> = {}) {
    const store = createMemoryCacheStore();
    const afterTasks: (() => Promise<void>)[] = [];
    const fetchCity = vi.fn(async () => cityAt(NOW));
    const rateLimit = vi.fn(async () => true);
    const getIp = vi.fn(async () => "203.0.113.1");
    const sleep = vi.fn(async () => {});
    const deps: CityDataDeps = {
        store,
        rateLimit,
        getIp,
        fetchCity,
        scheduleAfter: (task) => afterTasks.push(task),
        sleep,
        now: () => NOW,
        ...overrides,
    };
    const flushAfter = async () => {
        while (afterTasks.length > 0) {
            await afterTasks.shift()?.();
        }
    };
    return {
        store,
        deps,
        fetchCity,
        rateLimit,
        getIp,
        sleep,
        afterTasks,
        flushAfter,
    };
}

describe("loadCityData", () => {
    beforeEach(() => {
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("rejects an invalid username with not-found without touching Redis or GitHub", async () => {
        const { deps, fetchCity } = setup();
        const getSpy = vi.spyOn(deps.store, "get");
        await expect(loadCityData("bad--login", deps)).rejects.toEqual(
            new FetchError("not-found"),
        );
        expect(getSpy).not.toHaveBeenCalled();
        expect(fetchCity).not.toHaveBeenCalled();
    });

    it("returns fresh cached data without fetching or scheduling a refresh", async () => {
        const { store, deps, fetchCity, afterTasks } = setup();
        const fresh = cityAt(NOW - FRESH_MS + 1000);
        await store.set(cityKey("torvalds"), fresh, CACHE_TTL_SECONDS);

        const result = await loadCityData("Torvalds", deps);
        expect(result).toEqual(fresh);
        expect(fetchCity).not.toHaveBeenCalled();
        expect(afterTasks).toHaveLength(0);
    });

    it("returns stale cached data immediately and refreshes in the background when the lock is free", async () => {
        const updated = cityAt(NOW, "linux-fresh");
        const { store, deps, fetchCity, afterTasks, flushAfter } = setup();
        fetchCity.mockResolvedValueOnce(updated);
        const stale = cityAt(NOW - FRESH_MS);
        await store.set(cityKey("torvalds"), stale, CACHE_TTL_SECONDS);

        const result = await loadCityData("torvalds", deps);
        expect(result).toEqual(stale);
        expect(fetchCity).not.toHaveBeenCalled();
        expect(afterTasks).toHaveLength(1);

        await flushAfter();
        expect(fetchCity).toHaveBeenCalledWith("torvalds");
        await expect(store.get(cityKey("torvalds"))).resolves.toEqual(updated);
    });

    it("skips the background refresh when another request already holds the lock", async () => {
        const { store, deps, fetchCity, flushAfter } = setup();
        const stale = cityAt(NOW - FRESH_MS - 10_000);
        await store.set(cityKey("torvalds"), stale, CACHE_TTL_SECONDS);
        await store.acquireLock(lockKey("torvalds"), LOCK_TTL_SECONDS);

        const result = await loadCityData("torvalds", deps);
        expect(result).toEqual(stale);
        await flushAfter();
        expect(fetchCity).not.toHaveBeenCalled();
    });

    it("skips the background refresh when the requester is over the rate limit", async () => {
        const { store, deps, fetchCity, rateLimit, flushAfter } = setup();
        rateLimit.mockResolvedValueOnce(false);
        const stale = cityAt(NOW - FRESH_MS - 10_000);
        await store.set(cityKey("torvalds"), stale, CACHE_TTL_SECONDS);

        const result = await loadCityData("torvalds", deps);
        expect(result).toEqual(stale);
        await flushAfter();
        expect(rateLimit).toHaveBeenCalledWith("203.0.113.1");
        expect(fetchCity).not.toHaveBeenCalled();
        // Lock was released even though the refresh was skipped.
        await expect(
            store.acquireLock(lockKey("torvalds"), LOCK_TTL_SECONDS),
        ).resolves.toEqual(expect.any(String));
    });

    it("throws ip-rate-limited on a cache miss when over the rate limit and releases the lock", async () => {
        const { store, deps, fetchCity, rateLimit } = setup();
        rateLimit.mockResolvedValueOnce(false);

        await expect(loadCityData("torvalds", deps)).rejects.toEqual(
            new FetchError("ip-rate-limited"),
        );
        expect(rateLimit).toHaveBeenCalledWith("203.0.113.1");
        expect(fetchCity).not.toHaveBeenCalled();
        await expect(
            store.acquireLock(lockKey("torvalds"), LOCK_TTL_SECONDS),
        ).resolves.toEqual(expect.any(String));
    });

    it("fetches on a miss, caches for 7 days and releases the lock", async () => {
        const { store, deps, fetchCity } = setup();
        const result = await loadCityData("torvalds", deps);
        expect(result).toEqual(cityAt(NOW));
        expect(fetchCity).toHaveBeenCalledOnce();
        await expect(store.get(cityKey("torvalds"))).resolves.toEqual(result);
        // Lock was released, so acquiring it again succeeds.
        await expect(
            store.acquireLock(lockKey("torvalds"), LOCK_TTL_SECONDS),
        ).resolves.toEqual(expect.any(String));
    });

    it("replaces malformed cached JSON instead of reporting a Redis outage", async () => {
        const { store, deps, fetchCity } = setup();
        vi.spyOn(store, "get").mockResolvedValueOnce('{"version":');

        const result = await loadCityData("torvalds", deps);
        expect(result).toEqual(cityAt(NOW));
        expect(fetchCity).toHaveBeenCalledOnce();
        await expect(store.get(cityKey("torvalds"))).resolves.toEqual(result);
    });

    it("polls when the lock is held and returns once the winner writes to Redis", async () => {
        const winnerCity = cityAt(NOW, "winner");
        const { store, deps, fetchCity, sleep } = setup();
        await store.acquireLock(lockKey("torvalds"), LOCK_TTL_SECONDS);

        let polls = 0;
        sleep.mockImplementation(async () => {
            polls++;
            if (polls === 3) {
                await store.set(
                    cityKey("torvalds"),
                    winnerCity,
                    CACHE_TTL_SECONDS,
                );
            }
        });

        const result = await loadCityData("torvalds", deps);
        expect(result).toEqual(winnerCity);
        expect(fetchCity).not.toHaveBeenCalled();
        expect(sleep).toHaveBeenCalledTimes(3);
    });

    it("throws busy when lock polling times out after 8 s", async () => {
        const { store, deps, fetchCity, sleep } = setup();
        await store.acquireLock(lockKey("torvalds"), LOCK_TTL_SECONDS);

        await expect(loadCityData("torvalds", deps)).rejects.toEqual(
            new FetchError("busy"),
        );
        expect(fetchCity).not.toHaveBeenCalled();
        expect(sleep).toHaveBeenCalledTimes(LOCK_WAIT_MS / LOCK_POLL_MS);
    });

    it("fails closed with redis-down and makes no GitHub calls when Redis is down", async () => {
        const brokenStore: CacheStore = {
            get: async () => {
                throw new Error("ECONNREFUSED");
            },
            set: async () => {
                throw new Error("ECONNREFUSED");
            },
            acquireLock: async () => {
                throw new Error("ECONNREFUSED");
            },
            releaseLock: async () => {},
        };
        const { deps, fetchCity } = setup({ store: brokenStore });

        await expect(loadCityData("torvalds", deps)).rejects.toEqual(
            new FetchError("redis-down"),
        );
        expect(fetchCity).not.toHaveBeenCalled();
    });
});
