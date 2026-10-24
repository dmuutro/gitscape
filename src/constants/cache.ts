// Redis key prefixes and TTLs (seconds).
export const CITY_KEY_PREFIX = "city:v1:";
export const LOCK_KEY_PREFIX = "lock:city:";

// 6 hours: return directly without refreshing.
export const FRESH_MS = 6 * 60 * 60 * 1000;

// 7 days: keep stale entries in Redis so they can be served and refreshed.
export const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;

// 30 seconds: max time a single fetch holds the lock.
export const LOCK_TTL_SECONDS = 30;

// Poll every 250 ms for up to 8 s when another request holds the lock.
export const LOCK_POLL_MS = 250;
export const LOCK_WAIT_MS = 8000;
