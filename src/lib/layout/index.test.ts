import { describe, expect, it } from "vitest";
import {
    MAIN_ROAD_WIDTH,
    OUTSKIRTS_DISTRICT,
    TOP_LANGUAGES,
} from "@/constants/layout";
import { demoCity } from "@/lib/demo";
import { fetchCityData } from "@/lib/github/fetchCityData";
import { createFixtureClient } from "@/lib/github/fixtureClient";
import {
    districtLanguage,
    rankDistrictLanguages,
    repoGroup,
} from "@/lib/mapping";
import type { CityData, Rect, Repo } from "@/lib/types";
import { buildLayout } from "./index";

const EPS = 1e-4;

function buildingRect(matrices: Float32Array, index: number): Rect {
    const base = index * 16;
    const width = matrices[base];
    const depth = matrices[base + 10];
    const x = matrices[base + 12];
    const z = matrices[base + 14];
    return {
        minX: x - width / 2,
        maxX: x + width / 2,
        minZ: z - depth / 2,
        maxZ: z + depth / 2,
    };
}

function overlaps(a: Rect, b: Rect): boolean {
    return (
        a.minX < b.maxX - EPS &&
        a.maxX > b.minX + EPS &&
        a.minZ < b.maxZ - EPS &&
        a.maxZ > b.minZ + EPS
    );
}

function contains(outer: Rect, inner: Rect): boolean {
    return (
        inner.minX >= outer.minX - EPS &&
        inner.maxX <= outer.maxX + EPS &&
        inner.minZ >= outer.minZ - EPS &&
        inner.maxZ <= outer.maxZ + EPS
    );
}

function unpackStreets(streets: Float32Array): Rect[] {
    const result: Rect[] = [];
    for (let i = 0; i < streets.length; i += 4) {
        result.push({
            minX: streets[i],
            minZ: streets[i + 1],
            maxX: streets[i + 2],
            maxZ: streets[i + 3],
        });
    }
    return result;
}

describe("buildLayout", () => {
    it("is deterministic for the same CityData", () => {
        expect(buildLayout(demoCity)).toEqual(buildLayout(demoCity));
    });

    it("produces non-overlapping buildings, districts and streets across all fixture cities", async () => {
        for (const login of ["torvalds", "gaearon", "sindresorhus"]) {
            const data = await fetchCityData(login, createFixtureClient(login));
            const layout = buildLayout(data);

            expect(layout.matrices).toHaveLength(data.repos.length * 16);
            expect(layout.districts.length).toBeLessThanOrEqual(
                TOP_LANGUAGES + 1,
            );

            // Districts never overlap each other and stay within city bounds.
            for (let i = 0; i < layout.districts.length; i++) {
                expect(
                    contains(layout.bounds, layout.districts[i].bounds),
                ).toBe(true);
                for (let j = i + 1; j < layout.districts.length; j++) {
                    expect(
                        overlaps(
                            layout.districts[i].bounds,
                            layout.districts[j].bounds,
                        ),
                    ).toBe(false);
                }
            }

            const rects = data.repos.map((_, i) =>
                buildingRect(layout.matrices, i),
            );
            const streets = unpackStreets(layout.streets);
            const topSet = new Set(rankDistrictLanguages(data.repos));
            const districtByName = new Map(
                layout.districts.map((d) => [d.language, d.bounds]),
            );

            // Core extent is the bounding box of all districts.
            const coreBounds: Rect | null =
                layout.districts.length > 0
                    ? {
                          minX: Math.min(
                              ...layout.districts.map((d) => d.bounds.minX),
                          ),
                          maxX: Math.max(
                              ...layout.districts.map((d) => d.bounds.maxX),
                          ),
                          minZ: Math.min(
                              ...layout.districts.map((d) => d.bounds.minZ),
                          ),
                          maxZ: Math.max(
                              ...layout.districts.map((d) => d.bounds.maxZ),
                          ),
                      }
                    : null;

            for (let i = 0; i < rects.length; i++) {
                const rect = rects[i];
                const repo = data.repos[i];
                expect(contains(layout.bounds, rect)).toBe(true);

                // No two buildings overlap.
                for (let j = i + 1; j < rects.length; j++) {
                    expect(overlaps(rect, rects[j])).toBe(false);
                }

                // No building overlaps any street.
                for (const street of streets) {
                    expect(overlaps(rect, street)).toBe(false);
                }

                if (repoGroup(repo) === "sources") {
                    const lang = districtLanguage(repo, topSet);
                    const districtBounds = districtByName.get(lang);
                    expect(districtBounds).toBeDefined();
                    if (districtBounds) {
                        expect(contains(districtBounds, rect)).toBe(true);
                    }
                } else if (coreBounds) {
                    // Forks and archived sit in the outer ring outside the district core.
                    expect(overlaps(coreBounds, rect)).toBe(false);
                }
            }
        }
    });

    it("covers main-road junctions between four language districts", () => {
        const repos = ["A", "B", "C", "D"].map((name) => ({
            ...demoCity.repos[0],
            name,
            isFork: false,
            isArchived: false,
            language: { name, color: null },
        }));
        const layout = buildLayout({ ...demoCity, repos });
        const streets = unpackStreets(layout.streets);
        const halfRoad = MAIN_ROAD_WIDTH / 2;
        let junctions = 0;
        for (const { bounds } of layout.districts) {
            const x = bounds.maxX + halfRoad;
            const z = bounds.maxZ + halfRoad;
            if (
                x >= layout.bounds.maxX - MAIN_ROAD_WIDTH ||
                z >= layout.bounds.maxZ - MAIN_ROAD_WIDTH
            )
                continue;
            junctions++;
            for (const dx of [-halfRoad / 2, 0, halfRoad / 2]) {
                for (const dz of [-halfRoad / 2, 0, halfRoad / 2]) {
                    expect(
                        streets.some((road) =>
                            contains(road, {
                                minX: x + dx,
                                maxX: x + dx,
                                minZ: z + dz,
                                maxZ: z + dz,
                            }),
                        ),
                    ).toBe(true);
                }
            }
        }
        expect(junctions).toBeGreaterThan(0);
    });

    it("retains every group's original matrix slot for visibility-only filtering", () => {
        // Visibility is a consumer concern: never pass a filtered CityData to buildLayout.
        // Use all three groups, including an archived fork, so no case is vacuous.
        const repos = [
            {
                ...demoCity.repos[0],
                name: "source",
                isFork: false,
                isArchived: false,
            },
            {
                ...demoCity.repos[0],
                name: "fork",
                isFork: true,
                isArchived: false,
            },
            {
                ...demoCity.repos[0],
                name: "archive",
                isFork: false,
                isArchived: true,
            },
            {
                ...demoCity.repos[0],
                name: "archived-fork",
                isFork: true,
                isArchived: true,
            },
        ];
        const layout = buildLayout({ ...demoCity, repos });
        const original = layout.matrices.slice();
        const positions = new Map(
            repos.map((repo, index) => [
                repo.name,
                [...original.subarray(index * 16, index * 16 + 16)],
            ]),
        );
        for (const showForks of [false, true]) {
            for (const showArchived of [false, true]) {
                const visible = repos
                    .map((repo, index) => ({ repo, index }))
                    .filter(({ repo }) => {
                        const group = repoGroup(repo);
                        return (
                            group === "sources" ||
                            (group === "forks" ? showForks : showArchived)
                        );
                    });
                expect(visible).toHaveLength(
                    1 + (showForks ? 2 : 0) + (showArchived ? 1 : 0),
                );
                for (const { repo, index } of visible) {
                    const matrix = layout.matrices.subarray(
                        index * 16,
                        index * 16 + 16,
                    );
                    expect(matrix[15]).toBe(1);
                    expect([...matrix]).toEqual(positions.get(repo.name));
                }
                expect(layout.matrices).toEqual(original);
                expect(layout.matrices).toHaveLength(repos.length * 16);
            }
        }
    });

    it("places the tallest building in a district closest to its center", () => {
        const layout = buildLayout(demoCity);
        const cDistrict = layout.districts.find((d) => d.language === "C");
        expect(cDistrict).toBeDefined();
        if (!cDistrict) return;

        const [cx, , cz] = cDistrict.labelPos;
        const sourceIndices = demoCity.repos
            .map((repo, index) => ({ repo, index }))
            .filter(
                ({ repo }) =>
                    repoGroup(repo) === "sources" &&
                    repo.language?.name === "C",
            );

        // repo 0 ("linux") is by far the tallest repo in C.
        const distOf = (index: number) => {
            const x = layout.matrices[index * 16 + 12];
            const z = layout.matrices[index * 16 + 14];
            return Math.hypot(x - cx, z - cz);
        };
        const linuxDist = distOf(0);
        for (const { index } of sourceIndices.slice(1)) {
            expect(linuxDist).toBeLessThan(distOf(index));
        }
    });

    it("keeps the source core independent of outer-group data", () => {
        const fullLayout = buildLayout(demoCity);
        const sourcesOnly: CityData = {
            ...demoCity,
            repos: demoCity.repos.filter((r) => repoGroup(r) === "sources"),
        };
        const sourcesLayout = buildLayout(sourcesOnly);

        let sourcePosition = 0;
        demoCity.repos.forEach((repo, fullIndex) => {
            if (repoGroup(repo) !== "sources") return;
            const fullSlice = fullLayout.matrices.subarray(
                fullIndex * 16,
                fullIndex * 16 + 16,
            );
            const sourceSlice = sourcesLayout.matrices.subarray(
                sourcePosition * 16,
                sourcePosition * 16 + 16,
            );
            expect([...fullSlice]).toEqual([...sourceSlice]);
            sourcePosition += 1;
        });
    });

    it("groups languages past the top 6 and null-language repos into Outskirts, and handles outer-only cities", () => {
        const languages = [
            "C",
            "TypeScript",
            "Rust",
            "Go",
            "Python",
            "Zig",
            "Lua",
            null,
        ];
        const repos: Repo[] = languages.map((lang, i) => ({
            name: `repo-${i}`,
            description: null,
            language: lang ? { name: lang, color: null } : null,
            stars: 100 - i,
            commits: 50,
            diskKb: 500,
            pushedAt: "2026-01-01T00:00:00Z",
            isFork: false,
            isArchived: false,
        }));
        const multiLangLayout = buildLayout({ ...demoCity, repos });
        expect(multiLangLayout.districts.map((d) => d.language)).toEqual([
            "C",
            "TypeScript",
            "Rust",
            "Go",
            "Python",
            "Zig",
            OUTSKIRTS_DISTRICT,
        ]);

        const forksOnly: CityData = {
            ...demoCity,
            repos: demoCity.repos.filter((r) => r.isFork),
        };
        const forkLayout = buildLayout(forksOnly);
        expect(forkLayout.districts).toEqual([]);
        expect(forkLayout.matrices).toHaveLength(forksOnly.repos.length * 16);
    });
});
