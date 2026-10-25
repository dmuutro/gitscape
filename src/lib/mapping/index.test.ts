import { describe, expect, it } from "vitest";
import {
    MAX_FLOORS,
    MAX_FOOTPRINT,
    MIN_FLOORS,
    MIN_FOOTPRINT,
    OUTSKIRTS_DISTRICT,
} from "@/constants/layout";
import type { Repo } from "@/lib/types";
import {
    districtLanguage,
    rankDistrictLanguages,
    repoFootprint,
    repoGroup,
    repoHeight,
} from "./index";

const makeRepo = (name: string, overrides: Partial<Repo> = {}): Repo => ({
    name,
    description: null,
    language: { name: "TypeScript", color: null },
    stars: 0,
    commits: 10,
    diskKb: 100,
    pushedAt: "2026-01-01T00:00:00Z",
    isFork: false,
    isArchived: false,
    ...overrides,
});

describe("repoHeight", () => {
    it("clamps commits to 1–40 floors on a log scale", () => {
        expect(repoHeight(0)).toBe(MIN_FLOORS);
        expect(repoHeight(1)).toBe(MIN_FLOORS);
        expect(repoHeight(10)).toBeGreaterThan(MIN_FLOORS);
        expect(repoHeight(1000)).toBeGreaterThan(repoHeight(10));
        expect(repoHeight(10_000)).toBe(MAX_FLOORS);
        expect(repoHeight(1_500_000)).toBe(MAX_FLOORS);
    });
});

describe("repoFootprint", () => {
    it("clamps disk size to 1–3 lot units on a sqrt scale", () => {
        expect(repoFootprint(0)).toBe(MIN_FOOTPRINT);
        expect(repoFootprint(25_000)).toBeCloseTo(2, 5);
        expect(repoFootprint(100_000)).toBe(MAX_FOOTPRINT);
        expect(repoFootprint(6_000_000)).toBe(MAX_FOOTPRINT);
    });
});

describe("repoGroup", () => {
    it("places archived forks into forks", () => {
        expect(repoGroup({ isFork: false, isArchived: false })).toBe("sources");
        expect(repoGroup({ isFork: true, isArchived: false })).toBe("forks");
        expect(repoGroup({ isFork: true, isArchived: true })).toBe("forks");
        expect(repoGroup({ isFork: false, isArchived: true })).toBe("archived");
    });
});

describe("rankDistrictLanguages", () => {
    it("ranks source languages by count desc, stars desc, name asc and caps at 6", () => {
        const repos: Repo[] = [
            makeRepo("r1", {
                language: { name: "Rust", color: null },
                stars: 10,
            }),
            makeRepo("r2", {
                language: { name: "Rust", color: null },
                stars: 5,
            }),
            makeRepo("g1", {
                language: { name: "Go", color: null },
                stars: 20,
            }),
            makeRepo("g2", { language: { name: "Go", color: null }, stars: 5 }),
            makeRepo("c1", { language: { name: "C", color: null }, stars: 10 }),
            makeRepo("a1", {
                language: { name: "Ada", color: null },
                stars: 10,
            }),
            makeRepo("z1", {
                language: { name: "Zig", color: null },
                stars: 8,
            }),
            makeRepo("p1", {
                language: { name: "Python", color: null },
                stars: 4,
            }),
            makeRepo("l1", {
                language: { name: "Lua", color: null },
                stars: 1,
            }),
            // Forks and archived must not count toward language districts.
            makeRepo("f1", {
                language: { name: "Lua", color: null },
                stars: 999,
                isFork: true,
            }),
            makeRepo("ar1", {
                language: { name: "Lua", color: null },
                stars: 999,
                isArchived: true,
            }),
        ];

        const top = rankDistrictLanguages(repos);
        expect(top).toEqual(["Go", "Rust", "Ada", "C", "Zig", "Python"]);

        const topSet = new Set(top);
        expect(districtLanguage(repos[0], topSet)).toBe("Rust");
        expect(districtLanguage(repos[8], topSet)).toBe(OUTSKIRTS_DISTRICT);
        expect(
            districtLanguage(makeRepo("none", { language: null }), topSet),
        ).toBe(OUTSKIRTS_DISTRICT);
    });
});
