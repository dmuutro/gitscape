import { OG_BUILDING_COUNT } from "@/constants/sharing";
import type { CityData } from "./types";

export function ogStats(data: CityData) {
    return {
        repos: data.totals.sources + data.totals.forks + data.totals.archived,
        // Stars are for rendered repos, not all owned repos beyond the caps.
        stars: data.repos.reduce((sum, repo) => sum + repo.stars, 0),
        skyline: data.repos
            .slice(0, OG_BUILDING_COUNT)
            .map((repo) =>
                Math.round(
                    20 +
                        Math.min(
                            1,
                            Math.log1p(repo.commits) / Math.log1p(1_000_000),
                        ) *
                            180,
                ),
            ),
    };
}

export function safeAvatarUrl(raw: string): string | null {
    try {
        const url = new URL(raw);
        if (
            url.protocol !== "https:" ||
            url.hostname !== "avatars.githubusercontent.com" ||
            url.port ||
            url.username ||
            url.password
        )
            return null;
        url.searchParams.set("s", "160");
        return url.href;
    } catch {
        return null;
    }
}
