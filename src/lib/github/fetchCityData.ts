import "server-only";
import {
    COMMIT_BATCH_SIZE,
    COMMIT_CONCURRENCY,
    EXTRA_TIE_PAGES,
    GROUP_CAPS,
    GROUP_FILTERS,
} from "@/constants/github";
import { FetchError } from "@/lib/city/errors";
import { cityDataSchema } from "@/lib/schema";
import type { CityData, RepoGroup } from "@/lib/types";
import { chunk } from "@/lib/utils";
import { COMMIT_COUNTS, LIST_REPOS } from "./queries";
import { mapGroups, selectRepos, tiesAtCap, toRepo } from "./repos";
import { commitCountsSchema, listPageSchema } from "./schema";
import type { GitHubClient, GroupListing, RepoNode } from "./types";

async function fetchPage(
    client: GitHubClient,
    login: string,
    group: RepoGroup,
    after: string | null,
) {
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
    return page.user;
}

async function listGroup(
    client: GitHubClient,
    login: string,
    group: RepoGroup,
): Promise<GroupListing> {
    const cap = GROUP_CAPS[group];
    // Keyed by id: star counts can change between pages and repeat a repo.
    const byId = new Map<string, RepoNode>();
    let after: string | null = null;
    let extraPages = 0;

    while (true) {
        const { repositories, ...user } = await fetchPage(
            client,
            login,
            group,
            after,
        );
        for (const node of repositories.nodes) byId.set(node.id, node);
        const nodes = [...byId.values()];

        const { hasNextPage, endCursor } = repositories.pageInfo;
        const pastCap = nodes.length >= cap;
        const wantsMore =
            hasNextPage &&
            (!pastCap ||
                (extraPages < EXTRA_TIE_PAGES && tiesAtCap(nodes, cap)));
        if (!wantsMore) return { user, total: repositories.totalCount, nodes };

        if (pastCap) extraPages++;
        after = endCursor;
    }
}

async function countCommits(client: GitHubClient, ids: string[]) {
    const counts = new Map<string, number>();
    const batches = chunk(ids, COMMIT_BATCH_SIZE);
    for (const wave of chunk(batches, COMMIT_CONCURRENCY)) {
        const responses = await Promise.all(
            wave.map(async (batch) =>
                commitCountsSchema.parse(
                    await client(COMMIT_COUNTS, { ids: batch }),
                ),
            ),
        );
        for (const node of responses.flatMap((response) => response.nodes)) {
            if (node) {
                counts.set(
                    node.id,
                    node.defaultBranchRef?.target?.history?.totalCount ?? 0,
                );
            }
        }
    }
    return counts;
}

export async function fetchCityData(
    login: string,
    client: GitHubClient,
    now = new Date(),
): Promise<CityData> {
    const groups = await mapGroups((group) => listGroup(client, login, group));
    const repos = selectRepos(groups);
    const commits = await countCommits(
        client,
        repos.map((node) => node.id),
    );

    return cityDataSchema.parse({
        version: 1,
        user: groups.sources.user,
        repos: repos.map((node) => toRepo(node, commits.get(node.id) ?? 0)),
        totals: {
            sources: groups.sources.total,
            forks: groups.forks.total,
            archived: groups.archived.total,
        },
        fetchedAt: now.toISOString(),
    });
}
