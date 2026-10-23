import "server-only";
import {
    COMMIT_BATCH_SIZE,
    EXTRA_TIE_PAGES,
    GROUP_CAPS,
    GROUP_FILTERS,
} from "@/constants/github";
import type { CityData, RepoGroup } from "@/lib/types";
import { chunk } from "@/lib/utils";
import { COMMIT_COUNTS, LIST_REPOS } from "./queries";
import { commitCountsSchema, listPageSchema } from "./schema";
import type { GitHubClient, RepoNode } from "./types";
import { compareRepos, toRepo } from "./utils";

export class FetchError extends Error {
    constructor(readonly reason: "not-found" | "organization") {
        super(reason);
    }
}

async function listGroup(
    client: GitHubClient,
    login: string,
    group: RepoGroup,
) {
    const cap = GROUP_CAPS[group];
    const nodes: RepoNode[] = [];
    let after: string | null = null;
    let extraPages = 0;

    while (true) {
        const page = listPageSchema.parse(
            await client(LIST_REPOS, { login, ...GROUP_FILTERS[group], after }),
        );
        if (!page.user) {
            throw new FetchError(
                page.repositoryOwner?.__typename === "Organization"
                    ? "organization"
                    : "not-found",
            );
        }
        const { repositories, ...user } = page.user;
        nodes.push(...repositories.nodes);

        const { hasNextPage, endCursor } = repositories.pageInfo;
        if (!hasNextPage)
            return { user, total: repositories.totalCount, nodes };
        if (nodes.length >= cap) {
            const tied =
                nodes.at(-1)?.stargazerCount === nodes[cap - 1].stargazerCount;
            if (!tied || extraPages === EXTRA_TIE_PAGES) {
                return { user, total: repositories.totalCount, nodes };
            }
            extraPages++;
        }
        after = endCursor;
    }
}

async function countCommits(client: GitHubClient, ids: string[]) {
    const responses = await Promise.all(
        chunk(ids, COMMIT_BATCH_SIZE).map(async (batch) =>
            commitCountsSchema.parse(
                await client(COMMIT_COUNTS, { ids: batch }),
            ),
        ),
    );
    const counts = new Map<string, number>();
    for (const node of responses.flatMap((response) => response.nodes)) {
        if (node) {
            counts.set(
                node.id,
                node.defaultBranchRef?.target?.history?.totalCount ?? 0,
            );
        }
    }
    return counts;
}

export async function fetchCityData(
    login: string,
    client: GitHubClient,
    now = new Date(),
): Promise<CityData> {
    const groupNames = Object.keys(GROUP_FILTERS) as RepoGroup[];
    const groups = await Promise.all(
        groupNames.map((group) => listGroup(client, login, group)),
    );

    const selected = groups
        .flatMap(({ nodes }, i) =>
            nodes.toSorted(compareRepos).slice(0, GROUP_CAPS[groupNames[i]]),
        )
        .sort(compareRepos);
    const commits = await countCommits(
        client,
        selected.map((node) => node.id),
    );
    const [sources, forks, archived] = groups;

    return {
        version: 1,
        user: sources.user,
        repos: selected.map((node) => toRepo(node, commits.get(node.id) ?? 0)),
        totals: {
            sources: sources.total,
            forks: forks.total,
            archived: archived.total,
        },
        fetchedAt: now.toISOString(),
    };
}
