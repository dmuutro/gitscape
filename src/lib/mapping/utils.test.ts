import { Color, SRGBColorSpace } from "three";
import { expect, it } from "vitest";
import { LANGUAGE_DARKEN, LANGUAGE_DESATURATE } from "@/constants/layout";
import { languageColor } from "./utils";

// Allow minor rounding from Three's approximate color-space conversions.
// Three is only a test oracle; the production worker must remain renderer-free.
it("preserves the existing HSL color treatment across the RGB gamut", () => {
    for (const r of [0, 32, 128, 192, 255]) {
        for (const g of [0, 32, 128, 192, 255]) {
            for (const b of [0, 32, 128, 192, 255]) {
                const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
                const reference = new Color().setStyle(hex, SRGBColorSpace);
                const hsl = reference.getHSL(
                    { h: 0, s: 0, l: 0 },
                    SRGBColorSpace,
                );
                reference.setHSL(
                    hsl.h,
                    hsl.s * (1 - LANGUAGE_DESATURATE),
                    hsl.l * (1 - LANGUAGE_DARKEN),
                    SRGBColorSpace,
                );
                const rgb = languageColor(hex);
                expect(rgb).not.toBeNull();
                reference.toArray().forEach((channel, i) => {
                    expect(rgb?.[i]).toBeCloseTo(channel, 5);
                });
            }
        }
    }
});
