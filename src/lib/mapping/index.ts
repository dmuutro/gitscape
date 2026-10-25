import { Color, SRGBColorSpace } from "three";
import {
    COMMITS_CAP,
    CYLINDER_SHARE,
    DISK_KB_CAP,
    FADED_DAYS,
    FOUNDATION_FLOORS,
    FRESH_DAYS,
    GLASS_MIN_STARS,
    GLASS_TOP_SHARE,
    GROUP_CODES,
    HOUSE_MAX_FLOORS,
    LANGUAGE_DARKEN,
    LANGUAGE_DESATURATE,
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
import type { Repo, RepoGroup, Shape, Vec3 } from "@/lib/types";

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

// Rank of each repo (by `key` desc, ties by data order) among non-forks.
function nonForkRanks(repos: Repo[], key: (repo: Repo) => number) {
    const ranked = repos
        .map((repo, index) => ({ repo, index }))
        .filter(({ repo }) => !repo.isFork)
        .sort((a, b) => key(b.repo) - key(a.repo) || a.index - b.index);
    const ranks = new Map(ranked.map(({ index }, rank) => [index, rank]));
    return { ranks, total: ranked.length };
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

const DAY_MS = 24 * 60 * 60 * 1000;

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

// Linear RGB for a linguist color, toned down per DESIGN; null without one.
export function languageColor(hex: string | null | undefined): Vec3 | null {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const color = new Color().setStyle(hex, SRGBColorSpace);
    const hsl = color.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
    color.setHSL(
        hsl.h,
        hsl.s * (1 - LANGUAGE_DESATURATE),
        hsl.l * (1 - LANGUAGE_DARKEN),
        SRGBColorSpace,
    );
    return [color.r, color.g, color.b];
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
    ];
}
