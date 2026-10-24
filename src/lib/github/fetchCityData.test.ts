import { describe, expect, it } from "vitest";
import { FetchError } from "@/lib/city/errors";
import type { CityData } from "@/lib/types";
import { fetchCityData } from "./fetchCityData";
import { createFixtureClient, readRecording } from "./fixtureClient";
import { COMMIT_COUNTS } from "./queries";
import type { GitHubClient, RepoNode } from "./types";

const NOW = new Date("2026-10-24T00:00:00Z");
const load = (login: string) =>
    fetchCityData(login, createFixtureClient(login), NOW);

const countGroups = (city: CityData) => ({
    sources: city.repos.filter((r) => !r.isFork && !r.isArchived).length,
    forks: city.repos.filter((r) => r.isFork).length,
    archived: city.repos.filter((r) => !r.isFork && r.isArchived).length,
});

const repo = (
    id: number,
    stars: number,
    pushedAt: string | null = "2026-01-01T00:00:00Z",
): RepoNode => ({
    id: `id-${id}`,
    name: `repo-${id}`,
    description: null,
    stargazerCount: stars,
    diskUsage: 1,
    pushedAt,
    isFork: false,
    isArchived: false,
    primaryLanguage: null,
});

// Serves `sources` 100 per page; forks and archived are empty.
function pagedClient(sources: RepoNode[]) {
    const calls = { sourcePages: 0 };
    const client: GitHubClient = async (query, variables) => {
        if (query === COMMIT_COUNTS) {
            const ids = variables.ids as string[];
            return { nodes: ids.map((id) => ({ id, defaultBranchRef: null })) };
        }
        const isSources =
            variables.isFork === false && variables.isArchived === false;
        const nodes = isSources ? sources : [];
        if (isSources) calls.sourcePages++;
        const start = Number(variables.after ?? 0);
        return {
            repositoryOwner: { __typename: "User" },
            user: {
                login: "someone",
                name: null,
                avatarUrl: "https://example.com/avatar.png",
                createdAt: "2020-01-01T00:00:00Z",
                repositories: {
                    totalCount: nodes.length,
                    pageInfo: {
                        hasNextPage: start + 100 < nodes.length,
                        endCursor: String(start + 100),
                    },
                    nodes: nodes.slice(start, start + 100),
                },
            },
        };
    };
    return { client, calls };
}

describe("fetchCityData on recorded accounts", () => {
    it("keeps every repo of a small account, ranked by stars", async () => {
        const city = await load("torvalds");
        expect(city.totals).toEqual({ sources: 8, forks: 3, archived: 1 });
        expect(city.repos).toHaveLength(12);
        expect(city.repos[0]).toMatchObject({
            name: "linux",
            commits: 1493392,
        });
        city.repos.slice(1).forEach((next, i) => {
            expect(next.stars).toBeLessThanOrEqual(city.repos[i].stars);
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
        const tiedPushes = (nodes: { pushedAt: string | null }[]) =>
            nodes.map((node) => node.pushedAt ?? "").sort();
        const recordedForks =
            readRecording("gaearon")?.groups.forks.flatMap(
                (page) => page.data.user?.repositories.nodes ?? [],
            ) ?? [];
        const latestDropped = tiedPushes(
            recordedForks.filter(
                (node) =>
                    node.stargazerCount === cutoff && !keptNames.has(node.name),
            ),
        ).at(-1);
        const earliestKept = tiedPushes(
            kept.filter((r) => r.stars === cutoff),
        )[0];

        expect(latestDropped).toBeDefined();
        expect(earliestKept >= (latestDropped ?? "")).toBe(true);
    });

    it("counts an empty repo as 0 commits", async () => {
        const city = await load("gaearon");
        expect(
            city.repos.find((r) => r.name === "test.react.dev")?.commits,
        ).toBe(0);
    });
});

describe("fetchCityData paging", () => {
    it("stops after two extra pages while repos keep tying at the cap", async () => {
        const { client, calls } = pagedClient(
            Array.from({ length: 600 }, (_, i) => repo(i, 5)),
        );
        const city = await fetchCityData("someone", client, NOW);
        expect(calls.sourcePages).toBe(5);
        expect(city.repos).toHaveLength(300);
    });

    it("drops a repo repeated on a later page", async () => {
        const sources = Array.from({ length: 150 }, (_, i) => repo(i, 150 - i));
        sources[120] = sources[5];
        const { client } = pagedClient(sources);
        const city = await fetchCityData("someone", client, NOW);
        expect(city.repos).toHaveLength(149);
        expect(new Set(city.repos.map((r) => r.name)).size).toBe(149);
    });

    it("ranks a never-pushed repo after pushed ones with equal stars", async () => {
        const { client } = pagedClient([repo(1, 5, null), repo(2, 5)]);
        const city = await fetchCityData("someone", client, NOW);
        expect(city.repos.map((r) => [r.name, r.pushedAt])).toEqual([
            ["repo-2", "2026-01-01T00:00:00Z"],
            ["repo-1", null],
        ]);
    });
});

describe("fetchCityData errors", () => {
    it("tells organizations from unknown logins", async () => {
        const organization = async () => ({
            repositoryOwner: { __typename: "Organization" },
            user: null,
        });
        await expect(
            fetchCityData("vercel", organization),
        ).rejects.toMatchObject({
            name: "FetchError",
            reason: "organization",
        });
        await expect(load("nobody-here")).rejects.toBeInstanceOf(FetchError);
        await expect(load("nobody-here")).rejects.toMatchObject({
            reason: "not-found",
        });
    });

    it("never reads files outside the fixtures for odd logins", async () => {
        expect(readRecording("../../package")).toBeNull();
        await expect(load("../../package")).rejects.toMatchObject({
            reason: "not-found",
        });
    });
});
