import type { Repo } from "@/lib/types";
import type { RepoNode } from "./types";

// Stars desc, then last push desc, then name asc (by code point, so the
// order never depends on the server's locale).
export function compareRepos(a: RepoNode, b: RepoNode): number {
    if (a.stargazerCount !== b.stargazerCount) {
        return b.stargazerCount - a.stargazerCount;
    }
    if (a.pushedAt !== b.pushedAt) return a.pushedAt < b.pushedAt ? 1 : -1;
    if (a.name === b.name) return 0;
    return a.name < b.name ? -1 : 1;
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
