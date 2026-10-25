import { describe, expect, it } from "vitest";
import { initialQuality, stepQuality } from "./quality";

describe("quality", () => {
    it("starts phones at medium and everything else at high", () => {
        expect(initialQuality(true)).toBe("medium");
        expect(initialQuality(false)).toBe("high");
    });

    it("steps one level at a time and stops at the ends", () => {
        expect(stepQuality("high", -1)).toBe("medium");
        expect(stepQuality("medium", -1)).toBe("low");
        expect(stepQuality("low", -1)).toBe("low");
        expect(stepQuality("low", 1)).toBe("medium");
        expect(stepQuality("high", 1)).toBe("high");
    });
});
