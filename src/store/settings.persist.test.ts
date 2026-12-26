import { beforeEach, expect, it, vi } from "vitest";
import { SETTINGS_STORAGE_KEY } from "@/constants/ui";

// The store reads storage when it's created, so stub it first and import a
// fresh copy per test.
function stubStorage(saved: unknown) {
    const items = new Map<string, string>();
    if (saved) items.set(SETTINGS_STORAGE_KEY, JSON.stringify(saved));
    vi.stubGlobal("window", {
        localStorage: {
            getItem: (key: string) => items.get(key) ?? null,
            setItem: (key: string, value: string) => items.set(key, value),
            removeItem: (key: string) => items.delete(key),
        },
        matchMedia: () => ({ matches: false }),
    });
}

beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
});

it("uses a saved pinned quality instead of the automatic one", async () => {
    stubStorage({
        state: { showForks: true, showArchived: false, pinnedQuality: "low" },
        version: 1,
    });
    const { rehydrateSettings, useSettings } = await import("./settings");
    expect(useSettings.getState().quality).toBe("high");
    await rehydrateSettings();
    expect(useSettings.getState()).toMatchObject({
        showForks: true,
        showArchived: false,
        pinnedQuality: "low",
        quality: "low",
    });
});

it("keeps automatic quality when nothing is pinned", async () => {
    stubStorage({
        state: { showForks: false, showArchived: true },
        version: 1,
    });
    const { rehydrateSettings, useSettings } = await import("./settings");
    await rehydrateSettings();
    expect(useSettings.getState()).toMatchObject({
        showArchived: true,
        pinnedQuality: null,
        quality: "high",
    });
});

it("keeps the defaults when storage can't be used", async () => {
    const { rehydrateSettings, useSettings } = await import("./settings");
    await expect(rehydrateSettings()).resolves.toBeUndefined();
    expect(useSettings.getState().showForks).toBe(false);
});

it("replaces invalid saved values and keeps the valid ones", async () => {
    stubStorage({
        state: { showForks: true, showArchived: "yes", pinnedQuality: "ultra" },
        version: 1,
    });
    const { rehydrateSettings, useSettings } = await import("./settings");
    await rehydrateSettings();
    expect(useSettings.getState()).toEqual({
        showForks: true,
        showArchived: false,
        pinnedQuality: null,
        quality: "high",
    });
});

it("finishes hydrating when nothing was saved", async () => {
    stubStorage(null);
    const { rehydrateSettings, useSettings } = await import("./settings");
    await rehydrateSettings();
    expect(useSettings.persist.hasHydrated()).toBe(true);
});
