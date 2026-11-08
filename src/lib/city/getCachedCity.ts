import "server-only";
import { cityKey, parseCachedCity } from "@/lib/cache/redis";
import { cityCacheStore } from "@/lib/cache/store";
import type { CacheStore } from "@/lib/cache/types";
import { usernameSchema } from "@/lib/schema";

// Read only: no locks, refreshes, rate limiter or GitHub dependency.
export async function getCachedCity(
    login: string,
    store: Pick<CacheStore, "get"> = cityCacheStore,
) {
    const parsed = usernameSchema.safeParse(login);
    if (!parsed.success) return null;
    try {
        const city = parseCachedCity(await store.get(cityKey(parsed.data)));
        return city?.user.login.toLowerCase() === parsed.data.toLowerCase()
            ? city
            : null;
    } catch {
        return null;
    }
}
