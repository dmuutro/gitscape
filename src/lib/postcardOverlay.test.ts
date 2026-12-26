import { describe, expect, it, vi } from "vitest";
import { POSTCARD_FORMATS } from "@/constants/sharing";
import { uiColors } from "@/themes";
import {
    drawLogoMark,
    drawPostcardOverlay,
    postcardStatItems,
} from "./postcardOverlay";

function createMockContext() {
    const texts: { text: string; x: number; y: number; fill: string }[] = [];
    const fills: string[] = [];
    const strokes: string[] = [];
    const rects: {
        x: number;
        y: number;
        w: number;
        h: number;
        fill: string;
    }[] = [];

    let currentFill = "";
    let currentStroke = "";

    const ctx = {
        font: "",
        textBaseline: "alphabetic",
        textAlign: "start",
        lineWidth: 1,
        globalAlpha: 1,
        get fillStyle() {
            return currentFill;
        },
        set fillStyle(value: string) {
            currentFill = value;
        },
        get strokeStyle() {
            return currentStroke;
        },
        set strokeStyle(value: string) {
            currentStroke = value;
        },
        save: vi.fn(),
        restore: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        closePath: vi.fn(),
        fill: vi.fn(() => {
            fills.push(currentFill);
        }),
        stroke: vi.fn(() => {
            strokes.push(currentStroke);
        }),
        fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
            rects.push({ x, y, w, h, fill: currentFill });
        }),
        fillText: vi.fn((text: string, x: number, y: number) => {
            texts.push({ text, x, y, fill: currentFill });
        }),
        measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
    };

    return {
        ctx: ctx as unknown as CanvasRenderingContext2D,
        texts,
        fills,
        strokes,
        rects,
    };
}

describe("postcardStatItems", () => {
    it("formats repos, stars, top language, and founded year", () => {
        expect(
            postcardStatItems({
                username: "@torvalds",
                repos: 12,
                stars: 185400,
                topLanguage: "C",
                foundedYear: 2011,
            }),
        ).toEqual([
            { label: "REPOS", value: "12", mono: true },
            { label: "STARS", value: "185,400", mono: true },
            { label: "TOP LANGUAGE", value: "C", mono: false },
            { label: "FOUNDED", value: "2011", mono: true },
        ]);
    });

    it("omits missing language and founded year", () => {
        const items = postcardStatItems({
            username: "@empty",
            repos: 1,
            stars: 0,
            topLanguage: null,
            foundedYear: null,
        });
        expect(items.map((item) => item.label)).toEqual(["REPOS", "STARS"]);
    });
});

describe("drawLogoMark", () => {
    it("draws three rising bars in text color and an accent dot on the tallest bar", () => {
        const { ctx, fills, rects } = createMockContext();
        drawLogoMark(ctx, 10, 20, 28, uiColors);

        expect(fills).toContain(uiColors.bg);
        const bars = rects.filter((rect) => rect.fill === uiColors.text);
        const dots = rects.filter((rect) => rect.fill === uiColors.accent);
        expect(bars).toHaveLength(3);
        expect(bars[0].h).toBeLessThan(bars[1].h);
        expect(bars[1].h).toBeLessThan(bars[2].h);
        expect(dots).toHaveLength(1);
    });
});

describe("drawPostcardOverlay", () => {
    it("draws the bottom-left stats card using only theme tokens", () => {
        const { ctx, texts, fills, strokes, rects } = createMockContext();
        const { width, height } = POSTCARD_FORMATS.landscape;

        drawPostcardOverlay(
            ctx,
            width,
            height,
            {
                username: "@torvalds",
                repos: 10,
                stars: 200000,
                topLanguage: "C",
                foundedYear: 2011,
            },
            uiColors,
        );

        const drawnStrings = texts.map((entry) => entry.text);
        expect(drawnStrings).toContain("gitscape");
        expect(drawnStrings).toContain("@torvalds");
        expect(drawnStrings).toContain("10");
        expect(drawnStrings).toContain("200,000");
        expect(drawnStrings).toContain("C");
        expect(drawnStrings).toContain("2011");

        // Positioned in the bottom-left quadrant.
        for (const entry of texts) {
            expect(entry.x).toBeLessThan(width / 2);
            expect(entry.y).toBeGreaterThan(height / 2);
        }

        // Every color used must come from uiColors.
        const allowedColors = new Set<string>(Object.values(uiColors));
        for (const color of [
            ...fills,
            ...strokes,
            ...rects.map((rect) => rect.fill),
            ...texts.map((entry) => entry.fill),
        ]) {
            expect(allowedColors.has(color)).toBe(true);
        }
    });
});
