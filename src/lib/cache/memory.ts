import "server-only";
import type { CacheStore } from "./types";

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
            if (isLive(key)) return null;
            const token = crypto.randomUUID();
            entries.set(key, {
                value: token,
                expiresAt: Date.now() + ttlSeconds * 1000,
            });
            return token;
        },
        async releaseLock(key, token) {
            if (isLive(key) && entries.get(key)?.value === token)
                entries.delete(key);
        },
    };
}
