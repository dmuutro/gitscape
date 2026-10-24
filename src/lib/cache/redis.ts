import "server-only";
import { Redis } from "@upstash/redis";
import { CITY_KEY_PREFIX, LOCK_KEY_PREFIX } from "@/constants/cache";
import { cityDataSchema } from "@/lib/schema";
import type { CityData } from "@/lib/types";
import type { CacheStore } from "./types";

export const cityKey = (login: string) =>
    `${CITY_KEY_PREFIX}${login.toLowerCase()}`;

export const lockKey = (login: string) =>
    `${LOCK_KEY_PREFIX}${login.toLowerCase()}`;

export function parseCachedCity(raw: unknown): CityData | null {
    if (raw === null || raw === undefined) return null;
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    const parsed = cityDataSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
}

export function createMemoryCacheStore(): CacheStore {
    const entries = new Map<string, { value: unknown; expiresAt: number }>();

    const isLive = (key: string) => {
        const entry = entries.get(key);
        if (!entry) return false;
        if (Date.now() >= entry.expiresAt) {
            entries.delete(key);
            return false;
        }
        return true;
    };

    return {
        async get(key) {
            return isLive(key) ? (entries.get(key)?.value ?? null) : null;
        },
        async set(key, value, ttlSeconds) {
            entries.set(key, {
                value,
                expiresAt: Date.now() + ttlSeconds * 1000,
            });
        },
        async acquireLock(key, ttlSeconds) {
            if (isLive(key)) return false;
            entries.set(key, {
                value: "1",
                expiresAt: Date.now() + ttlSeconds * 1000,
            });
            return true;
        },
        async releaseLock(key) {
            entries.delete(key);
        },
    };
}

export function createRedisCacheStore(url: string, token: string): CacheStore {
    const redis = new Redis({ url, token });
    return {
        async get(key) {
            return redis.get(key);
        },
        async set(key, value, ttlSeconds) {
            await redis.set(key, value, { ex: ttlSeconds });
        },
        async acquireLock(key, ttlSeconds) {
            const result = await redis.set(key, "1", {
                nx: true,
                ex: ttlSeconds,
            });
            return result === "OK";
        },
        async releaseLock(key) {
            await redis.del(key);
        },
    };
}
