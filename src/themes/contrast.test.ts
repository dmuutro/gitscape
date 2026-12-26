import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { dusk } from "./dusk";
import { ogColors } from "./og";

function linearize(channel: number): number {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
    const normalized = hex.replace(/^#/, "");
    if (!/^[0-9a-f]{6}$/i.test(normalized)) {
        throw new Error(`Expected 6-digit hex color, got "${hex}"`);
    }
    const r = Number.parseInt(normalized.slice(0, 2), 16);
    const g = Number.parseInt(normalized.slice(2, 4), 16);
    const b = Number.parseInt(normalized.slice(4, 6), 16);
    return (
        0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
    );
}

function contrastRatio(foreground: string, background: string): number {
    const l1 = relativeLuminance(foreground);
    const l2 = relativeLuminance(background);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

function parseCssThemeTokens(path: string): Record<string, string> {
    const css = readFileSync(resolve(process.cwd(), path), "utf8");
    const tokens: Record<string, string> = {};
    for (const match of css.matchAll(
        /--ui-([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi,
    )) {
        tokens[match[1]] = match[2].toLowerCase();
    }
    return tokens;
}

const CSS_TO_TS_KEY = {
    bg: "bg",
    surface: "surface",
    "surface-raised": "surfaceRaised",
    border: "border",
    text: "text",
    "text-muted": "textMuted",
    accent: "accent",
    "accent-hover": "accentHover",
    "accent-fg": "accentFg",
    danger: "danger",
} as const satisfies Record<string, keyof typeof dusk.ui>;

describe("dusk theme WCAG contrast", () => {
    it("keeps dusk.css, dusk.ts, and og.ts UI tokens in sync", () => {
        const cssTokens = parseCssThemeTokens("src/themes/dusk.css");
        for (const [cssKey, tsKey] of Object.entries(CSS_TO_TS_KEY)) {
            expect(cssTokens[cssKey], `--ui-${cssKey}`).toBe(
                dusk.ui[tsKey].toLowerCase(),
            );
        }

        expect(ogColors.bg.toLowerCase()).toBe(dusk.ui.bg.toLowerCase());
        expect(ogColors.surface.toLowerCase()).toBe(
            dusk.ui.surfaceRaised.toLowerCase(),
        );
        expect(ogColors.text.toLowerCase()).toBe(dusk.ui.text.toLowerCase());
        expect(ogColors.muted.toLowerCase()).toBe(
            dusk.ui.textMuted.toLowerCase(),
        );
        expect(ogColors.accent.toLowerCase()).toBe(
            dusk.ui.accent.toLowerCase(),
        );
    });

    const backgrounds = ["bg", "surface", "surfaceRaised", "border"] as const;
    const textColors = [
        "text",
        "textMuted",
        "accent",
        "accentHover",
        "danger",
    ] as const;

    it("meets WCAG AA >= 4.5:1 for all UI text/background token pairs", () => {
        for (const fg of textColors) {
            for (const bg of backgrounds) {
                const ratio = contrastRatio(dusk.ui[fg], dusk.ui[bg]);
                expect(
                    ratio,
                    `${fg} (${dusk.ui[fg]}) on ${bg} (${dusk.ui[bg]}) = ${ratio.toFixed(2)}:1`,
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it("meets WCAG AA >= 4.5:1 for accent button foreground pairs", () => {
        for (const bg of ["accent", "accentHover"] as const) {
            const ratio = contrastRatio(dusk.ui.accentFg, dusk.ui[bg]);
            expect(
                ratio,
                `accentFg (${dusk.ui.accentFg}) on ${bg} (${dusk.ui[bg]}) = ${ratio.toFixed(2)}:1`,
            ).toBeGreaterThanOrEqual(4.5);
        }
    });

    it("meets WCAG AA >= 4.5:1 for OG image text pairs", () => {
        for (const fg of ["text", "muted", "accent"] as const) {
            for (const bg of ["bg", "surface"] as const) {
                const ratio = contrastRatio(ogColors[fg], ogColors[bg]);
                expect(
                    ratio,
                    `og.${fg} on og.${bg} = ${ratio.toFixed(2)}:1`,
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it("meets WCAG 1.4.11 >= 3:1 for focus indicators and interactive control borders", () => {
        for (const bg of backgrounds) {
            const ratio = contrastRatio(dusk.ui.accent, dusk.ui[bg]);
            expect(
                ratio,
                `focus accent on ${bg} = ${ratio.toFixed(2)}:1`,
            ).toBeGreaterThanOrEqual(3);
        }
        const checkboxBorderRatio = contrastRatio(
            dusk.ui.textMuted,
            dusk.ui.surfaceRaised,
        );
        expect(checkboxBorderRatio).toBeGreaterThanOrEqual(3);
    });
});
