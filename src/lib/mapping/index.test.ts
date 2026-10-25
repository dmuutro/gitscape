import { describe, expect, it } from "vitest";
import {
    GROUP_CODES,
    MAX_FLOORS,
    MAX_FOOTPRINT,
    MIN_FLOORS,
    MIN_FOOTPRINT,
    OUTSKIRTS_COLOR,
    OUTSKIRTS_DISTRICT,
} from "@/constants/layout";
import type { Repo } from "@/lib/types";
import {
    districtLanguage,
    languageColor,
    litWindowShare,
    rankDistrictLanguages,
    repoAttrs,
    repoFootprint,
    repoFreshness,
    repoGroup,
    repoHeight,
    repoShapes,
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

describe("repoShapes", () => {
    // 30 non-forks: commits and stars both descend with the index.
    const ladder = Array.from({ length: 30 }, (_, i) =>
        makeRepo(`repo-${i}`, { stars: 300 - i * 10, commits: 300 - i }),
    );

    it("checks fork, then empty, then glass", () => {
        const repos = [
            makeRepo("starred-empty-fork", {
                isFork: true,
                commits: 0,
                stars: 9999,
            }),
            makeRepo("starred-empty", { commits: 0, stars: 9999 }),
            ...ladder,
        ];
        const shapes = repoShapes(repos, "user");
        expect(shapes[0]).toBe("house");
        expect(shapes[1]).toBe("foundation");
        // 31 non-forks: the top 10% is 4 repos, and the empty one holds the first.
        expect(shapes.slice(2, 5)).toEqual(["glass", "glass", "glass"]);
        expect(shapes[5]).not.toBe("glass");
    });

    it("needs at least 10 stars for glass", () => {
        const repos = ladder.map((repo) => ({ ...repo, stars: 9 }));
        expect(repoShapes(repos, "user")).not.toContain("glass");
    });

    it("splits the rest into thirds by commits", () => {
        const repos = ladder.map((repo) => ({ ...repo, stars: 0 }));
        const shapes = repoShapes(repos, "user");
        for (const shape of shapes.slice(0, 10)) {
            expect(["tower", "cylinder"]).toContain(shape);
        }
        expect(shapes.slice(10, 20)).toEqual(Array(10).fill("stepped"));
        expect(shapes.slice(20)).toEqual(Array(10).fill("lowrise"));
    });

    it("turns about 1 in 5 towers into cylinders, the same way every time", () => {
        const repos = Array.from({ length: 600 }, (_, i) =>
            makeRepo(`repo-${i}`, { commits: 1000 - i }),
        );
        const shapes = repoShapes(repos, "user");
        expect(repoShapes(repos, "USER")).toEqual(shapes);
        const cylinders = shapes.filter((shape) => shape === "cylinder").length;
        expect(cylinders / 200).toBeGreaterThan(0.12);
        expect(cylinders / 200).toBeLessThan(0.28);
    });

    it("ignores forks when ranking and keeps archived shapes", () => {
        const forks = Array.from({ length: 30 }, (_, i) =>
            makeRepo(`fork-${i}`, { isFork: true, stars: 5000, commits: 5000 }),
        );
        const archived = ladder.map((repo, i) =>
            i % 4 === 0 ? { ...repo, isArchived: true } : repo,
        );
        const withForks = repoShapes([...archived, ...forks], "user");
        expect(withForks.slice(0, 30)).toEqual(repoShapes(ladder, "user"));
        expect(withForks.slice(30)).toEqual(Array(30).fill("house"));
    });
});

describe("repoFreshness", () => {
    const fetchedAt = "2026-10-01T00:00:00Z";
    const daysAgo = (days: number) =>
        new Date(Date.parse(fetchedAt) - days * 86_400_000).toISOString();

    it("is full up to 90 days, gone from 2 years, linear between", () => {
        expect(repoFreshness(daysAgo(0), fetchedAt)).toBe(1);
        expect(repoFreshness(daysAgo(90), fetchedAt)).toBe(1);
        expect(repoFreshness(daysAgo(410), fetchedAt)).toBeCloseTo(0.5);
        expect(repoFreshness(daysAgo(730), fetchedAt)).toBe(0);
        expect(repoFreshness(daysAgo(5000), fetchedAt)).toBe(0);
    });

    it("treats a never-pushed repo as faded", () => {
        expect(repoFreshness(null, fetchedAt)).toBe(0);
    });
});

describe("litWindowShare", () => {
    it("grows with stars on a log scale and clamps", () => {
        expect(litWindowShare(0)).toBe(0);
        expect(litWindowShare(10)).toBeGreaterThan(litWindowShare(1));
        expect(litWindowShare(1000)).toBeGreaterThan(litWindowShare(10));
        expect(litWindowShare(10_000)).toBe(1);
        expect(litWindowShare(1_000_000)).toBe(1);
    });
});

describe("languageColor", () => {
    it("tones the linguist color down and returns linear RGB", () => {
        const color = languageColor("#3178C6");
        expect(color).not.toBeNull();
        const [r, g, b] = color ?? [0, 0, 0];
        expect(b).toBeGreaterThan(g);
        expect(g).toBeGreaterThan(r);
        // Linear and darker than the sRGB source (#3178C6 → b = 0.776).
        expect(b).toBeLessThan(0.56);
    });

    it("returns null for missing or malformed colors", () => {
        expect(languageColor(null)).toBeNull();
        expect(languageColor("red")).toBeNull();
    });
});

describe("repoAttrs", () => {
    const fetchedAt = "2026-01-01T00:00:00Z";
    const top = new Set(["TypeScript"]);

    it("packs color, lit share, freshness and group", () => {
        const repo = makeRepo("app", {
            stars: 10_000,
            language: { name: "TypeScript", color: "#3178C6" },
        });
        const attrs = repoAttrs(repo, top, fetchedAt);
        expect(attrs).toHaveLength(7);
        expect(attrs.slice(0, 3)).toEqual(languageColor("#3178C6"));
        expect(attrs.slice(3)).toEqual([1, 1, GROUP_CODES.sources, 0]);
    });

    it("marks outskirts and language-less colors for the theme color", () => {
        const outskirts = makeRepo("lua", {
            language: { name: "Lua", color: "#000080" },
        });
        const colorless = makeRepo("ts", {
            language: { name: "TypeScript", color: null },
        });
        for (const repo of [outskirts, colorless]) {
            expect(repoAttrs(repo, top, fetchedAt)[0]).toBe(OUTSKIRTS_COLOR);
        }
    });

    it("codes forks (archived or not) and archived sources", () => {
        const group = (repo: Repo) => repoAttrs(repo, top, fetchedAt)[5];
        expect(group(makeRepo("f", { isFork: true }))).toBe(GROUP_CODES.forks);
        expect(group(makeRepo("af", { isFork: true, isArchived: true }))).toBe(
            GROUP_CODES.forks,
        );
        expect(group(makeRepo("a", { isArchived: true }))).toBe(
            GROUP_CODES.archived,
        );
    });
});

it.each([false, true])(
    "preserves archived status independently of fork grouping (%s)",
    (isFork) => {
        const top = new Set(["TypeScript"]);
        const repo = makeRepo("archived", { isFork, isArchived: true });
        const attrs = repoAttrs(repo, top, "2026-10-25T00:00:00Z");
        expect(attrs[5]).toBe(
            isFork ? GROUP_CODES.forks : GROUP_CODES.archived,
        );
        expect(attrs[6]).toBe(1);
        expect(
            repoAttrs(
                { ...repo, isArchived: false },
                top,
                "2026-10-25T00:00:00Z",
            )[6],
        ).toBe(0);
        if (isFork) expect(repoShapes([repo], "user")).toEqual(["house"]);
    },
);
