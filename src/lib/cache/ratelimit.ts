import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";
import {
    FALLBACK_IP,
    RATE_LIMIT_FETCHES,
    RATE_LIMIT_PREFIX,
    RATE_LIMIT_WINDOW,
} from "@/constants/cache";
import type { RateLimiter } from "./types";

export function createUnlimitedRateLimiter(): RateLimiter {
    return async () => true;
}

export function createRedisRateLimiter(
    url: string,
    token: string,
): RateLimiter {
    const ratelimit = new Ratelimit({
        redis: new Redis({ url, token }),
        limiter: Ratelimit.slidingWindow(RATE_LIMIT_FETCHES, RATE_LIMIT_WINDOW),
        prefix: RATE_LIMIT_PREFIX,
    });
    return async (ip) => {
        const { success } = await ratelimit.limit(ip);
        return success;
    };
}

export async function getRequesterIp(): Promise<string> {
    try {
        const requestHeaders = await headers();
        const forwarded = requestHeaders
            .get("x-forwarded-for")
            ?.split(",")[0]
            ?.trim();
        if (forwarded) return forwarded;
        const realIp = requestHeaders.get("x-real-ip")?.trim();
        if (realIp) return realIp;
    } catch {
        // Called outside a request scope (e.g. unit tests).
    }
    return FALLBACK_IP;
}
