import { afterEach, expect, it, vi } from "vitest";
import { createMemoryCacheStore } from "./memory";

afterEach(() => vi.useRealTimers());

it("an expired owner cannot release a replacement lock", async () => {
    vi.useFakeTimers();
    const store = createMemoryCacheStore();
    const first = await store.acquireLock("city", 30);
    expect(first).toEqual(expect.any(String));
    expect(await store.acquireLock("city", 30)).toBeNull();
    vi.advanceTimersByTime(30_000);
    const second = await store.acquireLock("city", 30);
    expect(second).toEqual(expect.any(String));
    expect(second).not.toBe(first);
    if (!first || !second)
        throw new Error("Expected both owners to acquire a lock");
    await store.releaseLock("city", first);
    expect(await store.acquireLock("city", 30)).toBeNull();
    await store.releaseLock("city", second);
    expect(await store.acquireLock("city", 30)).toEqual(expect.any(String));
});
