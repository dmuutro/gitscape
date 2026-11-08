import { describe, expect, it } from "vitest";
import { OG_BUILDING_COUNT } from "@/constants/sharing";
import { cityMetadata } from "./city/metadata";
import { demoCity } from "./demo";
import { ogStats, safeAvatarUrl } from "./og";

describe("OG content", () => {
    it("derives bounded skyline heights and explicitly scoped stats", () => {
        const stats = ogStats(demoCity);
        expect(stats.repos).toBe(
            demoCity.totals.sources +
                demoCity.totals.forks +
                demoCity.totals.archived,
        );
        expect(stats.stars).toBe(
            demoCity.repos.reduce((sum, repo) => sum + repo.stars, 0),
        );
        expect(stats.skyline.length).toBeLessThanOrEqual(OG_BUILDING_COUNT);
        expect(
            stats.skyline.every((height) => height >= 20 && height <= 200),
        ).toBe(true);
    });
    it.each([
        "https://example.com/avatar.png",
        "http://avatars.githubusercontent.com/u/1",
        "https://avatars.githubusercontent.com.evil.test/u/1",
        "https://user:pass@avatars.githubusercontent.com/u/1",
        "broken",
    ])("rejects untrusted avatar URL %s", (url) => {
        expect(safeAvatarUrl(url)).toBeNull();
    });
    it("requests a small GitHub avatar", () => {
        expect(
            safeAvatarUrl("https://avatars.githubusercontent.com/u/1?v=4"),
        ).toBe("https://avatars.githubusercontent.com/u/1?v=4&s=160");
    });
    it("includes absolute canonical, OG and Twitter image metadata", () => {
        const metadata = cityMetadata("https://gitscape.example", "torvalds");
        expect(metadata.alternates?.canonical).toBe(
            "https://gitscape.example/u/torvalds",
        );
        expect(metadata.openGraph).toMatchObject({
            images: [
                {
                    url: "https://gitscape.example/api/og/torvalds",
                    width: 1200,
                    height: 630,
                },
            ],
        });
        expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    });
});
