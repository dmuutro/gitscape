import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CityData } from "@/lib/types";
import { FetchError, fetchCityData } from "./fetchCityData";
import { createFixtureClient } from "./fixtureClient";
import { listPageSchema } from "./schema";

const NOW = new Date("2026-10-24T00:00:00Z");
const load = (login: string) =>
    fetchCityData(login, createFixtureClient(login), NOW);

const countGroups = (city: CityData) => ({
    sources: city.repos.filter((r) => !r.isFork && !r.isArchived).length,
    forks: city.repos.filter((r) => r.isFork).length,
    archived: city.repos.filter((r) => !r.isFork && r.isArchived).length,
});

function recordedForks(login: string) {
    const recording = JSON.parse(
        readFileSync(`tests/fixtures/github/${login}.json`, "utf8"),
    );
    return recording.groups.forks.flatMap(
        (page: { data: unknown }) =>
            listPageSchema.parse(page.data).user?.repositories.nodes ?? [],
    );
}

describe("fetchCityData", () => {
    it("keeps every repo of a small account, ranked by stars", async () => {
        const city = await load("torvalds");
        expect(city.totals).toEqual({ sources: 8, forks: 3, archived: 1 });
        expect(city.repos).toHaveLength(12);
        expect(city.repos[0]).toMatchObject({
            name: "linux",
            commits: 1493392,
        });
        city.repos.slice(1).forEach((repo, i) => {
            expect(repo.stars).toBeLessThanOrEqual(city.repos[i].stars);
        });
        expect(city.fetchedAt).toBe(NOW.toISOString());
    });

    it("caps each group and reports totals from before the caps", async () => {
        const city = await load("sindresorhus");
        expect(city.totals).toEqual({ sources: 955, forks: 14, archived: 177 });
        expect(countGroups(city)).toEqual({
            sources: 300,
            forks: 14,
            archived: 100,
        });
    });

    it("breaks star ties at the cap by last push", async () => {
        const city = await load("gaearon");
        const kept = city.repos.filter((r) => r.isFork);
        expect(kept).toHaveLength(100);

        const cutoff = kept.at(-1)?.stars;
        const keptNames = new Set(kept.map((r) => r.name));
        const tied = recordedForks("gaearon").filter(
            (node: { stargazerCount: number }) =>
                node.stargazerCount === cutoff,
        );
        const latestDropped = tied
            .filter((node: { name: string }) => !keptNames.has(node.name))
            .map((node: { pushedAt: string }) => node.pushedAt)
            .sort()
            .at(-1);
        const earliestKept = kept
            .filter((r) => r.stars === cutoff)
            .map((r) => r.pushedAt)
            .sort()[0];

        expect(latestDropped).toBeDefined();
        expect(earliestKept >= latestDropped).toBe(true);
    });

    it("counts an empty repo as 0 commits", async () => {
        const city = await load("gaearon");
        expect(
            city.repos.find((r) => r.name === "test.react.dev")?.commits,
        ).toBe(0);
    });

    it("tells organizations from unknown logins", async () => {
        const organization = async () => ({
            repositoryOwner: { __typename: "Organization" },
            user: null,
        });
        await expect(
            fetchCityData("vercel", organization),
        ).rejects.toMatchObject({
            reason: "organization",
        });
        await expect(load("nobody-here")).rejects.toBeInstanceOf(FetchError);
        await expect(load("nobody-here")).rejects.toMatchObject({
            reason: "not-found",
        });
    });
});
