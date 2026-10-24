import "server-only";
import { after } from "next/server";
import { cache } from "react";
import {
    CACHE_TTL_SECONDS,
    CITY_FETCH_TIMEOUT_MS,
    FRESH_MS,
    LOCK_POLL_MS,
    LOCK_TTL_SECONDS,
    LOCK_WAIT_MS,
} from "@/constants/cache";
import { createMemoryCacheStore } from "@/lib/cache/memory";
import {
    createRedisRateLimiter,
    createUnlimitedRateLimiter,
    getRequesterIp,
} from "@/lib/cache/ratelimit";
import {
    cityKey,
    createRedisCacheStore,
    lockKey,
    parseCachedCity,
} from "@/lib/cache/redis";
import type { CacheStore, RateLimiter } from "@/lib/cache/types";
import { FetchError } from "@/lib/city/errors";
import { env } from "@/lib/env";
import { createGitHubClient } from "@/lib/github/client";
import { fetchCityData } from "@/lib/github/fetchCityData";
import { createFixtureClient } from "@/lib/github/fixtureClient";
import { usernameSchema } from "@/lib/schema";
import type { CityData } from "@/lib/types";

export type CityDataDeps = {
    store: CacheStore;
    rateLimit: RateLimiter;
    getIp: () => Promise<string>;
    fetchCity: (login: string) => Promise<CityData>;
    scheduleAfter: (task: () => Promise<void>) => void;
    sleep: (ms: number) => Promise<void>;
    now: () => number;
};

async function readCache(store: CacheStore, key: string) {
    try {
        return parseCachedCity(await store.get(key));
    } catch (error) {
        console.error("redis", error);
        throw new FetchError("redis-down");
    }
}

async function tryLock(store: CacheStore, key: string) {
    try {
        return await store.acquireLock(key, LOCK_TTL_SECONDS);
    } catch (error) {
        console.error("redis", error);
        throw new FetchError("redis-down");
    }
}

async function checkRateLimit(rateLimit: RateLimiter, ip: string) {
    try {
        return await rateLimit(ip);
    } catch (error) {
        console.error("redis", error);
        throw new FetchError("redis-down");
    }
}

async function refreshInBackground(
    login: string,
    ip: string,
    deps: CityDataDeps,
) {
    const cKey = cityKey(login);
    const lKey = lockKey(login);
    let token: string | null = null;
    try {
        token = await deps.store.acquireLock(lKey, LOCK_TTL_SECONDS);
        if (!token) return;
        if (!(await deps.rateLimit(ip))) return;
        const fresh = await deps.fetchCity(login);
        await deps.store.set(cKey, fresh, CACHE_TTL_SECONDS);
    } catch (error) {
        console.error("refresh", error);
    } finally {
        if (token) {
            await deps.store.releaseLock(lKey, token).catch(() => {});
        }
    }
}

export async function loadCityData(
    rawLogin: string,
    deps: CityDataDeps,
): Promise<CityData> {
    const parsed = usernameSchema.safeParse(rawLogin);
    if (!parsed.success) throw new FetchError("not-found");
    const login = parsed.data.toLowerCase();
    const cKey = cityKey(login);
    const lKey = lockKey(login);

    const cached = await readCache(deps.store, cKey);
    if (cached) {
        const age = deps.now() - new Date(cached.fetchedAt).getTime();
        if (age >= FRESH_MS) {
            const ip = await deps.getIp();
            deps.scheduleAfter(() => refreshInBackground(login, ip, deps));
        }
        return cached;
    }

    const token = await tryLock(deps.store, lKey);
    if (token) {
        try {
            const ip = await deps.getIp();
            if (!(await checkRateLimit(deps.rateLimit, ip))) {
                throw new FetchError("ip-rate-limited");
            }
            const data = await deps.fetchCity(login);
            try {
                await deps.store.set(cKey, data, CACHE_TTL_SECONDS);
            } catch (error) {
                console.error("redis", error);
                throw new FetchError("redis-down");
            }
            return data;
        } finally {
            await deps.store.releaseLock(lKey, token).catch(() => {});
        }
    }

    const attempts = Math.floor(LOCK_WAIT_MS / LOCK_POLL_MS);
    for (let i = 0; i < attempts; i++) {
        await deps.sleep(LOCK_POLL_MS);
        const polled = await readCache(deps.store, cKey);
        if (polled) return polled;
    }
    throw new FetchError("busy");
}

const defaultStore = env.useFixtures
    ? createMemoryCacheStore()
    : createRedisCacheStore(
          env.UPSTASH_REDIS_REST_URL,
          env.UPSTASH_REDIS_REST_TOKEN,
      );

const defaultRateLimit = env.useFixtures
    ? createUnlimitedRateLimiter()
    : createRedisRateLimiter(
          env.UPSTASH_REDIS_REST_URL,
          env.UPSTASH_REDIS_REST_TOKEN,
      );

const defaultDeps: CityDataDeps = {
    store: defaultStore,
    rateLimit: defaultRateLimit,
    getIp: getRequesterIp,
    fetchCity: (login) =>
        fetchCityData(
            login,
            env.useFixtures
                ? createFixtureClient(login)
                : createGitHubClient(
                      env.GITHUB_TOKEN,
                      AbortSignal.timeout(CITY_FETCH_TIMEOUT_MS),
                  ),
        ),
    scheduleAfter: (task) => after(task),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: () => Date.now(),
};

export const getCityData = cache((login: string) =>
    loadCityData(login, defaultDeps),
);
