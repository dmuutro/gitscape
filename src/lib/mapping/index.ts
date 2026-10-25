import {
    COMMITS_CAP,
    CYLINDER_SHARE,
    DAY_MS,
    DISK_KB_CAP,
    FADED_DAYS,
    FOUNDATION_FLOORS,
    FRESH_DAYS,
    GLASS_MIN_STARS,
    GLASS_TOP_SHARE,
    GROUP_CODES,
    HOUSE_MAX_FLOORS,
    LIT_STARS_CAP,
    MAX_FLOORS,
    MAX_FOOTPRINT,
    MIN_FLOORS,
    MIN_FOOTPRINT,
    OUTSKIRTS_COLOR,
    OUTSKIRTS_DISTRICT,
    TOP_LANGUAGES,
} from "@/constants/layout";
import { hashSeed, seededRandom } from "@/lib/layout/utils";
import type { Repo, RepoGroup, Shape } from "@/lib/types";

import { clamp, languageColor, nonForkRanks } from "./utils";

export { languageColor } from "./utils";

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

export function repoShapes(repos: Repo[], login: string): Shape[] {
    const stars = nonForkRanks(repos, (repo) => repo.stars);
    const commits = nonForkRanks(repos, (repo) => repo.commits);

    return repos.map((repo, index): Shape => {
        if (repo.isFork) return "house";
        if (repo.commits === 0) return "foundation";

        const starRank = stars.ranks.get(index) ?? stars.total;
        if (
            starRank < stars.total * GLASS_TOP_SHARE &&
            repo.stars >= GLASS_MIN_STARS
        ) {
            return "glass";
        }

        const commitRank = commits.ranks.get(index) ?? commits.total;
        if (commitRank * 3 < commits.total) {
            const roll = seededRandom(
                hashSeed(`${login.toLowerCase()}/${repo.name}#shape`),
            )();
            return roll < CYLINDER_SHARE ? "cylinder" : "tower";
        }
        if (commitRank * 3 < commits.total * 2) return "stepped";
        return "lowrise";
    });
}

export function shapeHeight(shape: Shape, floors: number): number {
    if (shape === "foundation") return FOUNDATION_FLOORS;
    if (shape === "house") return Math.min(floors, HOUSE_MAX_FLOORS);
    return floors;
}

// 1 when pushed within FRESH_DAYS of `fetchedAt`, 0 at FADED_DAYS or never.
export function repoFreshness(
    pushedAt: string | null,
    fetchedAt: string,
): number {
    if (!pushedAt) return 0;
    const days = (Date.parse(fetchedAt) - Date.parse(pushedAt)) / DAY_MS;
    return clamp((FADED_DAYS - days) / (FADED_DAYS - FRESH_DAYS), 0, 1);
}

// Share of windows lit, on a log scale up to LIT_STARS_CAP stars.
export function litWindowShare(stars: number): number {
    return clamp(Math.log10(stars + 1) / Math.log10(LIT_STARS_CAP + 1), 0, 1);
}

export function repoAttrs(
    repo: Repo,
    topLanguages: ReadonlySet<string>,
    fetchedAt: string,
): number[] {
    const district = districtLanguage(repo, topLanguages);
    const color =
        district === OUTSKIRTS_DISTRICT
            ? null
            : languageColor(repo.language?.color);
    return [
        ...(color ?? [OUTSKIRTS_COLOR, 0, 0]),
        litWindowShare(repo.stars),
        repoFreshness(repo.pushedAt, fetchedAt),
        GROUP_CODES[repoGroup(repo)],
        Number(repo.isArchived),
    ];
}
