import { describe, expect, it } from "vitest";
import type { CityData, Repo } from "@/lib/types";
import { isGroupShown, moreCount, repoVisibility } from "./visibility";

const repo = (name: string, overrides: Partial<Repo> = {}): Repo => ({
    name,
    description: null,
    language: null,
    stars: 0,
    commits: 1,
    diskKb: 1,
    pushedAt: null,
    isFork: false,
    isArchived: false,
    ...overrides,
});

const repos = [
    repo("source"),
    repo("fork", { isFork: true }),
    repo("archived", { isArchived: true }),
    repo("archived-fork", { isFork: true, isArchived: true }),
];

describe("visibility", () => {
    it("always shows sources and gates forks and archived separately", () => {
        const none = { showForks: false, showArchived: false };
        expect(isGroupShown("sources", none)).toBe(true);
        expect(repoVisibility(repos, none)).toEqual([
            true,
            false,
            false,
            false,
        ]);
        expect(
            repoVisibility(repos, { showForks: true, showArchived: false }),
        ).toEqual([true, true, false, true]);
        expect(
            repoVisibility(repos, { showForks: false, showArchived: true }),
        ).toEqual([true, false, true, false]);
    });

    it("keeps a force-shown repo visible", () => {
        const none = { showForks: false, showArchived: false };
        expect(repoVisibility(repos, none, 1)).toEqual([
            true,
            true,
            false,
            false,
        ]);
    });
});

describe("moreCount", () => {
    const data: Pick<CityData, "repos" | "totals"> = {
        repos,
        totals: { sources: 301, forks: 150, archived: 1 },
    };

    it("counts capped-out repos for shown groups only", () => {
        expect(moreCount(data, { showForks: false, showArchived: false })).toBe(
            300,
        );
        expect(moreCount(data, { showForks: true, showArchived: true })).toBe(
            300 + 148,
        );
    });

    it("never goes negative", () => {
        expect(
            moreCount(
                { repos, totals: { sources: 0, forks: 0, archived: 0 } },
                { showForks: true, showArchived: true },
            ),
        ).toBe(0);
    });
});
