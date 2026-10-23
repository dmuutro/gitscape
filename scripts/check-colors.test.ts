import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkColors, findColorLiterals, isAllowed } from "./check-colors";

describe("findColorLiterals", () => {
    it.each([
        ['color: "#FFB547"', "#FFB547"],
        ["border: #fff;", "#fff"],
        ["background: #0e0b16cc;", "#0e0b16cc"],
        ["new Color(0xffb547)", "0xffb547"],
        ["color: rgb(1 2 3)", "rgb("],
        ["color: rgba(0,0,0,.5)", "rgba("],
        ["fill: oklch(0.7 0.1 40)", "oklch("],
    ])("finds %s", (source, match) => {
        expect(findColorLiterals(source).map((f) => f.match)).toEqual([match]);
    });

    it.each([
        'href="#main"',
        "const id = 0x1f;",
        "&#123;",
        "url(/a#b)",
        "bg-surface text-text-muted",
        "var(--ui-accent)",
    ])("ignores %s", (source) => {
        expect(findColorLiterals(source)).toEqual([]);
    });

    it("reports line numbers", () => {
        expect(findColorLiterals("a\nb\ncolor: #abc")).toEqual([
            { line: 3, match: "#abc" },
        ]);
    });
});

describe("isAllowed", () => {
    it("allows themes, tests and test files only", () => {
        expect(isAllowed("src/themes/dusk.ts")).toBe(true);
        expect(isAllowed("tests/fixtures/torvalds.json.ts")).toBe(true);
        expect(isAllowed("src/lib/mapping/color.test.ts")).toBe(true);
        expect(isAllowed("src/components/ui/Panel.tsx")).toBe(false);
        expect(isAllowed("src/app/globals.css")).toBe(false);
        expect(isAllowed("src/shaders/building.frag")).toBe(false);
    });
});

describe("checkColors", () => {
    let root: string;
    afterEach(() => rmSync(root, { recursive: true, force: true }));

    it("fails on a hex in src/components/ but not in src/themes/", () => {
        root = mkdtempSync(join(tmpdir(), "check-colors-"));
        mkdirSync(join(root, "src/components"), { recursive: true });
        mkdirSync(join(root, "src/themes"), { recursive: true });
        writeFileSync(
            join(root, "src/themes/dusk.ts"),
            'export const a = "#FFB547";',
        );
        writeFileSync(
            join(root, "src/components/Panel.tsx"),
            'export const style = { color: "#FF0000" };',
        );

        expect(checkColors(root)).toEqual([
            "src/components/Panel.tsx:1  #FF0000",
        ]);
    });
});
