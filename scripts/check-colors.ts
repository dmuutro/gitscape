/**
 * Fails when a color literal appears outside src/themes/ (ARCHITECTURE › Boundaries).
 * Runs as part of `pnpm check`, so CI enforces it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SOURCE_EXTENSIONS = /\.(ts|tsx|js|jsx|mjs|mts|css|glsl|vert|frag)$/;

/** Paths (relative, "/"-separated) that may contain color literals. */
const ALLOWED = [
    /^src\/themes\//,
    /^tests\//, // recorded GitHub data includes language colors
    /\.test\.tsx?$/,
    /^scripts\/check-colors/,
];

const SKIPPED_DIRS = new Set(["node_modules", ".next", ".git", "coverage"]);

const COLOR_PATTERNS: RegExp[] = [
    // #rgb, #rgba, #rrggbb, #rrggbbaa
    /(?<![\w&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi,
    // three.js-style 0xrrggbb
    /\b0x[0-9a-f]{6}\b/gi,
    // CSS color functions
    /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi,
];

export type ColorLiteral = { line: number; match: string };

export function findColorLiterals(source: string): ColorLiteral[] {
    const found: ColorLiteral[] = [];
    source.split("\n").forEach((text, index) => {
        for (const pattern of COLOR_PATTERNS) {
            for (const match of text.matchAll(pattern)) {
                found.push({ line: index + 1, match: match[0] });
            }
        }
    });
    return found;
}

export function isAllowed(path: string): boolean {
    return ALLOWED.some((pattern) => pattern.test(path));
}

function* sourceFiles(root: string, dir = root): Generator<string> {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith(".") && entry.name !== ".github") continue;
        if (SKIPPED_DIRS.has(entry.name)) continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) yield* sourceFiles(root, full);
        else if (SOURCE_EXTENSIONS.test(entry.name)) {
            yield relative(root, full).split(sep).join("/");
        }
    }
}

export function checkColors(root: string): string[] {
    const problems: string[] = [];
    for (const path of sourceFiles(root)) {
        if (isAllowed(path)) continue;
        for (const { line, match } of findColorLiterals(
            readFileSync(join(root, path), "utf8"),
        )) {
            problems.push(`${path}:${line}  ${match}`);
        }
    }
    return problems;
}

if (import.meta.main) {
    const problems = checkColors(process.cwd());
    if (problems.length > 0) {
        console.error(
            "Color literals found outside src/themes/. Use a theme token instead:\n",
        );
        for (const problem of problems) console.error(`  ${problem}`);
        process.exit(1);
    }
    console.log("No color literals outside src/themes/.");
}
