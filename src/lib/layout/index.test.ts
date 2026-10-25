import { describe, expect, it } from "vitest";
import {
    ATTRS_SIZE,
    DISTRICT_LABEL_GAP,
    FOUNDATION_FLOORS,
    HOUSE_MAX_FLOORS,
    MAIN_ROAD_WIDTH,
    OUTSKIRTS_DISTRICT,
    REVEAL_ORDER_OFFSET,
    TOP_LANGUAGES,
} from "@/constants/layout";
import { demoCity } from "@/lib/demo";
import { fetchCityData } from "@/lib/github/fetchCityData";
import { createFixtureClient } from "@/lib/github/fixtureClient";
import {
    districtLanguage,
    rankDistrictLanguages,
    repoAttrs,
    repoGroup,
} from "@/lib/mapping";
import type { CityData, CityLayout, Rect, Repo } from "@/lib/types";
import { buildLayout } from "./index";
import { repoInstance, repoMatrix } from "./instances";

const EPS = 1e-4;

function repoMatrices(layout: CityLayout): number[][] {
    return Array.from(layout.instanceOf, (_, i) => [...repoMatrix(layout, i)]);
}

function buildingRect(layout: CityLayout, index: number): Rect {
    const m = repoMatrix(layout, index);
    const width = m[0];
    const depth = m[10];
    const x = m[12];
    const z = m[14];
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

            expect(layout.instanceOf).toHaveLength(data.repos.length);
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

            const rects = data.repos.map((_, i) => buildingRect(layout, i));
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
        const original = repoMatrices(layout);
        const positions = new Map(
            repos.map((repo, index) => [repo.name, original[index]]),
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
                    const matrix = repoMatrix(layout, index);
                    expect(matrix[15]).toBe(1);
                    expect([...matrix]).toEqual(positions.get(repo.name));
                }
                expect(repoMatrices(layout)).toEqual(original);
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
            const m = repoMatrix(layout, index);
            const x = m[12];
            const z = m[14];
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
            const fullSlice = repoMatrix(fullLayout, fullIndex);
            const sourceSlice = repoMatrix(sourcesLayout, sourcePosition);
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
        expect(forkLayout.instanceOf).toHaveLength(forksOnly.repos.length);
    });

    it("puts every repo in exactly one shape mesh, in repo order", () => {
        const layout = buildLayout(demoCity);
        const seen = new Set<number>();
        for (const mesh of Object.values(layout.meshes)) {
            expect(mesh.matrices).toHaveLength(mesh.count * 16);
            expect(mesh.repoIndex).toHaveLength(mesh.count);
            expect(mesh.attrs).toHaveLength(mesh.count * ATTRS_SIZE);
            for (let i = 1; i < mesh.count; i++) {
                expect(mesh.repoIndex[i]).toBeGreaterThan(
                    mesh.repoIndex[i - 1],
                );
            }
            for (const repo of mesh.repoIndex) seen.add(repo);
        }
        expect(seen.size).toBe(demoCity.repos.length);
        const top = new Set(rankDistrictLanguages(demoCity.repos));
        demoCity.repos.forEach((repo, index) => {
            const { mesh, instance } = repoInstance(layout, index);
            expect(mesh.repoIndex[instance]).toBe(index);
            const attrs = mesh.attrs.subarray(
                instance * ATTRS_SIZE,
                (instance + 1) * ATTRS_SIZE,
            );
            expect([...attrs.subarray(0, REVEAL_ORDER_OFFSET)]).toEqual(
                repoAttrs(repo, top, demoCity.fetchedAt).map(Math.fround),
            );
        });
    });

    it("clamps house and foundation heights", () => {
        const base = { ...demoCity.repos[0], commits: 10_000 };
        const layout = buildLayout({
            ...demoCity,
            repos: [
                { ...base, name: "fork", isFork: true },
                { ...base, name: "empty", isFork: false, commits: 0 },
            ],
        });
        expect(repoMatrix(layout, 0)[5]).toBe(HOUSE_MAX_FLOORS);
        expect(repoMatrix(layout, 1)[5]).toBe(FOUNDATION_FLOORS);
    });

    it("floats each district label above its tallest building", () => {
        const layout = buildLayout(demoCity);
        const top = new Set(rankDistrictLanguages(demoCity.repos));
        for (const district of layout.districts) {
            const heights = demoCity.repos
                .map((repo, index) => ({ repo, index }))
                .filter(
                    ({ repo }) =>
                        repoGroup(repo) === "sources" &&
                        districtLanguage(repo, top) === district.language,
                )
                .map(({ index }) => repoMatrix(layout, index)[5]);
            expect(district.labelPos[1]).toBe(
                Math.max(...heights) + DISTRICT_LABEL_GAP,
            );
        }
    });

    it("reveals the largest buildings first, each repo at its own step", () => {
        const layout = buildLayout(demoCity);
        const count = demoCity.repos.length;
        const steps = demoCity.repos.map((_, index) => {
            const { mesh, instance } = repoInstance(layout, index);
            const m = repoMatrix(layout, index);
            return {
                order: mesh.attrs[instance * ATTRS_SIZE + REVEAL_ORDER_OFFSET],
                volume: m[0] * m[5] * m[10],
            };
        });
        const sorted = steps.toSorted((a, b) => a.order - b.order);
        expect(sorted[0].order).toBe(0);
        expect(sorted.at(-1)?.order).toBeCloseTo((count - 1) / count);
        for (let i = 1; i < sorted.length; i++) {
            expect(sorted[i].order).toBeGreaterThan(sorted[i - 1].order);
            expect(sorted[i].volume).toBeLessThanOrEqual(
                sorted[i - 1].volume + 1e-4,
            );
        }
    });
});
