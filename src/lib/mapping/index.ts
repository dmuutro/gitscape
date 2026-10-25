import {
    COMMITS_CAP,
    DISK_KB_CAP,
    MAX_FLOORS,
    MAX_FOOTPRINT,
    MIN_FLOORS,
    MIN_FOOTPRINT,
    OUTSKIRTS_DISTRICT,
    TOP_LANGUAGES,
} from "@/constants/layout";
import type { Repo, RepoGroup } from "@/lib/types";

export function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

export function repoHeight(commits: number): number {
    if (commits <= 1) return MIN_FLOORS;
    const ratio = Math.log10(commits) / Math.log10(COMMITS_CAP);
    return clamp(
        Math.round(MIN_FLOORS + ratio * (MAX_FLOORS - MIN_FLOORS)),
        MIN_FLOORS,
        MAX_FLOORS,
    );
}

export function repoFootprint(diskKb: number): number {
    if (diskKb <= 0) return MIN_FOOTPRINT;
    const ratio = Math.sqrt(diskKb / DISK_KB_CAP);
    return clamp(
        MIN_FOOTPRINT + ratio * (MAX_FOOTPRINT - MIN_FOOTPRINT),
        MIN_FOOTPRINT,
        MAX_FOOTPRINT,
    );
}

export function repoGroup(
    repo: Pick<Repo, "isFork" | "isArchived">,
): RepoGroup {
    if (repo.isFork) return "forks";
    if (repo.isArchived) return "archived";
    return "sources";
}

export function rankDistrictLanguages(repos: Repo[]): string[] {
    const totals = new Map<string, { count: number; stars: number }>();
    for (const repo of repos) {
        if (repoGroup(repo) !== "sources" || !repo.language) continue;
        const current = totals.get(repo.language.name) ?? {
            count: 0,
            stars: 0,
        };
        current.count += 1;
        current.stars += repo.stars;
        totals.set(repo.language.name, current);
    }

    return [...totals.entries()]
        .sort(([nameA, a], [nameB, b]) => {
            if (a.count !== b.count) return b.count - a.count;
            if (a.stars !== b.stars) return b.stars - a.stars;
            if (nameA === nameB) return 0;
            return nameA < nameB ? -1 : 1;
        })
        .slice(0, TOP_LANGUAGES)
        .map(([name]) => name);
}

export function districtLanguage(
    repo: Repo,
    topLanguages: ReadonlySet<string>,
): string {
    const name = repo.language?.name;
    return name && topLanguages.has(name) ? name : OUTSKIRTS_DISTRICT;
}
