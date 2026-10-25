import { LANGUAGE_DARKEN, LANGUAGE_DESATURATE } from "@/constants/layout";
import type { Repo, Vec3 } from "@/lib/types";

export function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

// Rank of each repo (by `key` desc, ties by data order) among non-forks.
export function nonForkRanks(repos: Repo[], key: (repo: Repo) => number) {
    const ranked = repos
        .map((repo, index) => ({ repo, index }))
        .filter(({ repo }) => !repo.isFork)
        .sort((a, b) => key(b.repo) - key(a.repo) || a.index - b.index);
    const ranks = new Map(ranked.map(({ index }, rank) => [index, rank]));
    return { ranks, total: ranked.length };
}

// Adjust HSL saturation/lightness in sRGB, then convert to linear RGB.
// Scaling channels about lightness preserves hue without a renderer dependency.
export function languageColor(hex: string | null | undefined): Vec3 | null {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const rgb = [1, 3, 5].map(
        (start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255,
    );
    const max = Math.max(...rgb);
    const min = Math.min(...rgb);
    const lightness = (max + min) / 2;
    const chroma = max - min;
    const saturation =
        chroma === 0 ? 0 : chroma / (1 - Math.abs(2 * lightness - 1));
    const nextLightness = lightness * (1 - LANGUAGE_DARKEN);
    const nextChroma =
        (1 - Math.abs(2 * nextLightness - 1)) *
        saturation *
        (1 - LANGUAGE_DESATURATE);
    return rgb.map((channel) => {
        const srgb =
            nextLightness +
            (chroma === 0 ? 0 : ((channel - lightness) * nextChroma) / chroma);
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    }) as Vec3;
}
