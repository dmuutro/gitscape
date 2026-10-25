import { repoGroup } from "@/lib/mapping";
import type { CityData, Repo, RepoGroup } from "@/lib/types";

export type Filters = { showForks: boolean; showArchived: boolean };

// For the landing demo, which shows every group whatever the saved filters.
export const SHOW_ALL: Filters = { showForks: true, showArchived: true };

export function isGroupShown(group: RepoGroup, filters: Filters): boolean {
    if (group === "forks") return filters.showForks;
    if (group === "archived") return filters.showArchived;
    return true;
}

// Per repo: shown in the city. A force-shown repo (shared link) stays visible
// whatever the filters say.
export function repoVisibility(
    repos: Repo[],
    filters: Filters,
    forceShown: number | null = null,
): boolean[] {
    return repos.map(
        (repo, index) =>
            index === forceShown || isGroupShown(repoGroup(repo), filters),
    );
}

// Repos left out by the caps, counted only for groups that are shown.
export function moreCount(
    { repos, totals }: Pick<CityData, "repos" | "totals">,
    filters: Filters,
): number {
    const kept: Record<RepoGroup, number> = {
        sources: 0,
        forks: 0,
        archived: 0,
    };
    for (const repo of repos) kept[repoGroup(repo)] += 1;
    return (Object.keys(kept) as RepoGroup[])
        .filter((group) => isGroupShown(group, filters))
        .reduce(
            (sum, group) => sum + Math.max(0, totals[group] - kept[group]),
            0,
        );
}
