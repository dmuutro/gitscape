import "server-only";
import { env } from "@/lib/env";
import { createMemoryCacheStore } from "./memory";
import { createRedisCacheStore } from "./redis";
import type { CacheStore } from "./types";

// Next builds pages and route handlers into separate module graphs. In fixture
// mode only, keep the memory store on the process so both see the same cache.
const fixtureGlobal = globalThis as typeof globalThis & {
    gitscapeFixtureCache?: CacheStore;
};

if (env.useFixtures && !fixtureGlobal.gitscapeFixtureCache) {
    fixtureGlobal.gitscapeFixtureCache = createMemoryCacheStore();
}

export const cityCacheStore = env.useFixtures
    ? (fixtureGlobal.gitscapeFixtureCache as CacheStore)
    : createRedisCacheStore(
          env.UPSTASH_REDIS_REST_URL,
          env.UPSTASH_REDIS_REST_TOKEN,
      );
