import { afterEach, describe, expect, it, vi } from "vitest";
import { isTestMode } from "./testMode";

describe("isTestMode", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("returns false when window is undefined (SSR)", () => {
        expect(isTestMode()).toBe(false);
    });

    it("returns true only when ?test=1 is present", () => {
        const setSearch = (search: string) =>
            vi.stubGlobal("window", { location: { search } });

        setSearch("");
        expect(isTestMode()).toBe(false);

        setSearch("?test=0");
        expect(isTestMode()).toBe(false);

        setSearch("?test=true");
        expect(isTestMode()).toBe(false);

        setSearch("?test=1");
        expect(isTestMode()).toBe(true);

        setSearch("?repo=linux&test=1");
        expect(isTestMode()).toBe(true);
    });
});
