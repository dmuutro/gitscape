import { describe, expect, it } from "vitest";
import { CAMERA_FOV } from "@/constants/scene";
import {
    POSTCARD_AZIMUTH,
    POSTCARD_FIT_PADDING,
    POSTCARD_FORMATS,
    POSTCARD_POLAR,
} from "@/constants/sharing";
import { demoCity } from "./demo";
import {
    flipPixelsY,
    postcardCameraPose,
    postcardFilename,
    postcardOverlayLayout,
    postcardStats,
} from "./postcard";
import type { CityData } from "./types";

describe("postcardStats", () => {
    it("derives username, uncapped repo total, stars, top language, and UTC founded year", () => {
        const stats = postcardStats(demoCity);
        expect(stats.username).toBe(`@${demoCity.user.login}`);
        expect(stats.repos).toBe(
            demoCity.totals.sources +
                demoCity.totals.forks +
                demoCity.totals.archived,
        );
        expect(stats.stars).toBe(
            demoCity.repos.reduce((sum, repo) => sum + repo.stars, 0),
        );
        expect(stats.topLanguage).toBe("C");
        expect(stats.foundedYear).toBe(
            new Date(demoCity.user.createdAt).getUTCFullYear(),
        );
    });

    it("falls back to non-source repos when no source repo has a language", () => {
        const data: CityData = {
            ...demoCity,
            repos: [
                {
                    ...demoCity.repos[0],
                    isFork: true,
                    language: { name: "Rust", color: "#dea584" },
                },
                {
                    ...demoCity.repos[0],
                    name: "other",
                    isFork: true,
                    stars: 5,
                    language: { name: "Go", color: "#00add8" },
                },
            ],
        };
        expect(postcardStats(data).topLanguage).toBe("Rust");
    });

    it("returns null for missing languages and invalid creation dates", () => {
        const data: CityData = {
            ...demoCity,
            user: { ...demoCity.user, createdAt: "not-a-date" },
            repos: [{ ...demoCity.repos[0], language: null }],
        };
        const stats = postcardStats(data);
        expect(stats.topLanguage).toBeNull();
        expect(stats.foundedYear).toBeNull();
    });
});

describe("postcardFilename", () => {
    it("formats lowercase sanitized PNG filenames per format", () => {
        expect(postcardFilename("Torvalds", "landscape")).toBe(
            "gitscape-torvalds-landscape.png",
        );
        expect(postcardFilename("Jane_Doe!", "portrait")).toBe(
            "gitscape-jane-doe-portrait.png",
        );
        expect(postcardFilename("   ", "landscape")).toBe(
            "gitscape-city-landscape.png",
        );
    });
});

describe("postcardCameraPose", () => {
    it("frames a 3/4 overview that fits the city sphere in landscape and portrait", () => {
        const center: [number, number, number] = [4, 10, -2];
        const radius = 25;
        const landscape = postcardCameraPose(
            center,
            radius,
            POSTCARD_FORMATS.landscape.width,
            POSTCARD_FORMATS.landscape.height,
        );
        const portrait = postcardCameraPose(
            center,
            radius,
            POSTCARD_FORMATS.portrait.width,
            POSTCARD_FORMATS.portrait.height,
        );

        expect(landscape.target).toEqual(center);
        expect(landscape.fov).toBe(CAMERA_FOV);
        expect(landscape.aspect).toBeCloseTo(16 / 9);
        expect(portrait.aspect).toBeCloseTo(4 / 5);

        const distLandscape = Math.hypot(
            landscape.position[0] - center[0],
            landscape.position[1] - center[1],
            landscape.position[2] - center[2],
        );
        const distPortrait = Math.hypot(
            portrait.position[0] - center[0],
            portrait.position[1] - center[1],
            portrait.position[2] - center[2],
        );

        // Portrait has narrower horizontal FOV, so it backs off farther than landscape.
        expect(distPortrait).toBeGreaterThan(distLandscape);

        const vHalf = (CAMERA_FOV * Math.PI) / 360;
        expect(distLandscape).toBeCloseTo(
            (radius / Math.sin(vHalf)) * POSTCARD_FIT_PADDING,
        );

        // Verify 3/4 azimuth and polar angles.
        const dx = landscape.position[0] - center[0];
        const dy = landscape.position[1] - center[1];
        const dz = landscape.position[2] - center[2];
        expect(Math.atan2(dx, dz)).toBeCloseTo(POSTCARD_AZIMUTH);
        expect(Math.acos(dy / distLandscape)).toBeCloseTo(POSTCARD_POLAR);

        expect(portrait.far).toBeGreaterThan(distPortrait + radius);
    });
});

describe("flipPixelsY", () => {
    it("flips RGBA rows vertically without altering pixel order within each row", () => {
        // 2x2 image: bottom row (y=0 in WebGL) = red, green; top row (y=1) = blue, white
        const pixels = new Uint8Array([
            255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
        ]);
        const flipped = flipPixelsY(pixels, 2, 2);
        expect([...flipped]).toEqual([
            0, 0, 255, 255, 255, 255, 255, 255, 255, 0, 0, 255, 0, 255, 0, 255,
        ]);
    });
});

describe("postcardOverlayLayout", () => {
    it("scales cleanly between landscape and portrait export dimensions", () => {
        const landscape = postcardOverlayLayout(
            POSTCARD_FORMATS.landscape.width,
            POSTCARD_FORMATS.landscape.height,
        );
        const portrait = postcardOverlayLayout(
            POSTCARD_FORMATS.portrait.width,
            POSTCARD_FORMATS.portrait.height,
        );
        expect(landscape.scale).toBe(1);
        expect(portrait.scale).toBeGreaterThan(0.7);
        expect(portrait.scale).toBeLessThan(1);
        expect(portrait.margin).toBeLessThan(landscape.margin);
    });
});
