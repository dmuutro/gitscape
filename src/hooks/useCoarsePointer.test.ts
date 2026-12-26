import { afterEach, describe, expect, it, vi } from "vitest";
import { COARSE_POINTER_QUERY } from "@/constants/scene";
import { isCoarsePointer, shouldHoverPointer } from "./useCoarsePointer";

function stubMatchMedia(coarse: boolean) {
    vi.stubGlobal("window", {
        matchMedia: vi.fn((query: string) => ({
            matches: query === COARSE_POINTER_QUERY && coarse,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        })),
    });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("useCoarsePointer helpers", () => {
    it("defaults to false outside a browser", () => {
        expect(isCoarsePointer()).toBe(false);
    });

    it("detects coarse vs fine pointers from matchMedia", () => {
        stubMatchMedia(true);
        expect(isCoarsePointer()).toBe(true);

        stubMatchMedia(false);
        expect(isCoarsePointer()).toBe(false);
    });

    it("allows hover only for mouse events on fine-pointer devices", () => {
        expect(shouldHoverPointer("mouse", false)).toBe(true);
        expect(shouldHoverPointer("touch", false)).toBe(false);
        expect(shouldHoverPointer("pen", false)).toBe(false);
        expect(shouldHoverPointer("mouse", true)).toBe(false);
        expect(shouldHoverPointer("touch", true)).toBe(false);
    });

    it("suppresses synthesized mouse hover when media query is coarse", () => {
        stubMatchMedia(true);
        expect(shouldHoverPointer("mouse")).toBe(false);
    });
});
