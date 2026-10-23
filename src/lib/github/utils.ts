import { GraphqlResponseError } from "@octokit/graphql";
import { GROUP_CAPS, REPO_GROUPS } from "@/constants/github";
import type { Repo, RepoGroup } from "@/lib/types";
import type { RepoNode } from "./types";

// Stars desc, then last push desc (never pushed counts as oldest), then name
// asc by code point, so the order never depends on the server's locale.
export function compareRepos(a: RepoNode, b: RepoNode): number {
    if (a.stargazerCount !== b.stargazerCount) {
        return b.stargazerCount - a.stargazerCount;
    }
    const pushedA = a.pushedAt ?? "";
    const pushedB = b.pushedAt ?? "";
    if (pushedA !== pushedB) return pushedA < pushedB ? 1 : -1;
    if (a.name === b.name) return 0;
    return a.name < b.name ? -1 : 1;
}

// True when the last fetched repo ties on stars with the cap-th one, so repos
// past the cap may still belong in it.
export function tiesAtCap(nodes: RepoNode[], cap: number): boolean {
    return nodes.at(-1)?.stargazerCount === nodes[cap - 1]?.stargazerCount;
}

export function selectRepos(groups: Record<RepoGroup, { nodes: RepoNode[] }>) {
    return REPO_GROUPS.flatMap((group) =>
        groups[group].nodes.toSorted(compareRepos).slice(0, GROUP_CAPS[group]),
    ).sort(compareRepos);
}

export async function mapGroups<T>(
    fn: (group: RepoGroup) => Promise<T>,
): Promise<Record<RepoGroup, T>> {
    const entries = await Promise.all(
        REPO_GROUPS.map(async (group) => [group, await fn(group)] as const),
    );
    return Object.fromEntries(entries) as Record<RepoGroup, T>;
}

export function toRepo(node: RepoNode, commits: number): Repo {
    return {
        name: node.name,
        description: node.description,
        language: node.primaryLanguage,
        stars: node.stargazerCount,
        commits,
        diskKb: node.diskUsage ?? 0,
        pushedAt: node.pushedAt,
        isFork: node.isFork,
        isArchived: node.isArchived,
    };
}

// Unknown logins and deleted repos come back as NOT_FOUND errors next to
// otherwise usable data.
export function notFoundData(error: unknown): unknown {
    if (
        error instanceof GraphqlResponseError &&
        error.errors?.every((e) => e.type === "NOT_FOUND")
    ) {
        return error.data;
    }
    return undefined;
}

// 5xx responses, and GraphQL errors without a type, which is how GitHub
// reports query timeouts.
export function isRetryable(error: unknown): boolean {
    if (error instanceof GraphqlResponseError) {
        return error.errors?.some((e) => !e.type) ?? false;
    }
    return (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        Number(error.status) >= 500
    );
}
