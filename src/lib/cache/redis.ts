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
    let value = raw;
    if (typeof raw === "string") {
        try {
            value = JSON.parse(raw);
        } catch {
            return null;
        }
    }
    const parsed = cityDataSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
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
            const token = crypto.randomUUID();
            const result = await redis.set(key, token, {
                nx: true,
                ex: ttlSeconds,
            });
            return result === "OK" ? token : null;
        },
        async releaseLock(key, token) {
            await redis.eval(
                'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end',
                [key],
                [token],
            );
        },
    };
}
