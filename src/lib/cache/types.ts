export type CacheStore = {
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
    acquireLock(key: string, ttlSeconds: number): Promise<string | null>;
    releaseLock(key: string, token: string): Promise<void>;
};

export type RateLimiter = (ip: string) => Promise<boolean>;
