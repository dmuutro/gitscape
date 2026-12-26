import { CAMERA_FAR, CAMERA_FOV, SKY_RADIUS } from "@/constants/scene";
import {
    POSTCARD_AZIMUTH,
    POSTCARD_FIT_PADDING,
    type POSTCARD_FORMATS,
    POSTCARD_OVERLAY,
    POSTCARD_POLAR,
} from "@/constants/sharing";
import { rankDistrictLanguages } from "@/lib/mapping";
import type { CityData, Repo, Vec3 } from "@/lib/types";

export type PostcardFormat = keyof typeof POSTCARD_FORMATS;

export type PostcardStats = {
    username: string;
    repos: number;
    stars: number;
    topLanguage: string | null;
    foundedYear: number | null;
};

export type PostcardCameraPose = {
    position: Vec3;
    target: Vec3;
    fov: number;
    aspect: number;
    near: number;
    far: number;
};

export type PostcardOverlayMetrics = {
    scale: number;
    margin: number;
    paddingX: number;
    paddingY: number;
    radius: number;
    borderWidth: number;
    logoSize: number;
    logoGap: number;
    rowGap: number;
    statGap: number;
    wordmarkSize: number;
    usernameSize: number;
    statValueSize: number;
    statLabelSize: number;
    statLabelGap: number;
};

function topRepoLanguage(repos: Repo[]): string | null {
    const districtTop = rankDistrictLanguages(repos)[0];
    if (districtTop) return districtTop;

    // Fallback when a profile has only forks or archived repos with languages.
    const totals = new Map<string, { count: number; stars: number }>();
    for (const repo of repos) {
        if (!repo.language) continue;
        const current = totals.get(repo.language.name) ?? {
            count: 0,
            stars: 0,
        };
        current.count += 1;
        current.stars += repo.stars;
        totals.set(repo.language.name, current);
    }

    const sorted = [...totals.entries()].sort(([nameA, a], [nameB, b]) => {
        if (a.count !== b.count) return b.count - a.count;
        if (a.stars !== b.stars) return b.stars - a.stars;
        if (nameA === nameB) return 0;
        return nameA < nameB ? -1 : 1;
    });
    return sorted[0]?.[0] ?? null;
}

function parseFoundedYear(createdAt: string): number | null {
    const timestamp = Date.parse(createdAt);
    if (!Number.isFinite(timestamp)) return null;
    return new Date(timestamp).getUTCFullYear();
}

export function postcardStats(data: CityData): PostcardStats {
    return {
        username: `@${data.user.login}`,
        repos: data.totals.sources + data.totals.forks + data.totals.archived,
        stars: data.repos.reduce((sum, repo) => sum + repo.stars, 0),
        topLanguage: topRepoLanguage(data.repos),
        foundedYear: parseFoundedYear(data.user.createdAt),
    };
}

export function postcardFilename(
    login: string,
    format: PostcardFormat,
): string {
    const safeLogin =
        login
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, "-")
            .replace(/^-+|-+$/g, "") || "city";
    return `gitscape-${safeLogin}-${format}.png`;
}

// Computes a framed 3/4 overview camera pose that fits the bounding sphere in
// both landscape (16:9) and portrait (4:5) export aspect ratios.
export function postcardCameraPose(
    center: Vec3,
    radius: number,
    width: number,
    height: number,
): PostcardCameraPose {
    const safeRadius = Math.max(radius, 1);
    const aspect = width / height;
    const vHalf = (CAMERA_FOV * Math.PI) / 360;
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const halfAngle = Math.min(vHalf, hHalf);
    const distance = (safeRadius / Math.sin(halfAngle)) * POSTCARD_FIT_PADDING;

    const sinPhi = Math.sin(POSTCARD_POLAR);
    const position: Vec3 = [
        center[0] + distance * sinPhi * Math.sin(POSTCARD_AZIMUTH),
        center[1] + distance * Math.cos(POSTCARD_POLAR),
        center[2] + distance * sinPhi * Math.cos(POSTCARD_AZIMUTH),
    ];

    return {
        position,
        target: [center[0], center[1], center[2]],
        fov: CAMERA_FOV,
        aspect,
        near: 0.1,
        far: Math.max(
            safeRadius * CAMERA_FAR,
            distance + safeRadius * SKY_RADIUS,
        ),
    };
}

// WebGL readRenderTargetPixels returns rows bottom-to-top; Canvas 2D expects
// top-to-bottom.
export function flipPixelsY(
    pixels: Uint8Array,
    width: number,
    height: number,
): Uint8ClampedArray<ArrayBuffer> {
    const flipped = new Uint8ClampedArray(width * height * 4);
    const rowBytes = width * 4;
    for (let y = 0; y < height; y++) {
        const srcOffset = (height - 1 - y) * rowBytes;
        const dstOffset = y * rowBytes;
        flipped.set(
            pixels.subarray(srcOffset, srcOffset + rowBytes),
            dstOffset,
        );
    }
    return flipped;
}

export function postcardOverlayLayout(
    width: number,
    height: number,
): PostcardOverlayMetrics {
    const shortestEdgeRatio = Math.min(width, height) / 1080;
    const widthRatio = width / POSTCARD_OVERLAY.referenceWidth;
    const scale = Math.max(
        POSTCARD_OVERLAY.minScale,
        Math.min(1, (widthRatio + shortestEdgeRatio) / 2),
    );
    const scaled = (value: number) => Math.round(value * scale);

    return {
        scale,
        margin: scaled(POSTCARD_OVERLAY.margin),
        paddingX: scaled(POSTCARD_OVERLAY.paddingX),
        paddingY: scaled(POSTCARD_OVERLAY.paddingY),
        radius: scaled(POSTCARD_OVERLAY.radius),
        borderWidth: Math.max(1, POSTCARD_OVERLAY.borderWidth * scale),
        logoSize: scaled(POSTCARD_OVERLAY.logoSize),
        logoGap: scaled(POSTCARD_OVERLAY.logoGap),
        rowGap: scaled(POSTCARD_OVERLAY.rowGap),
        statGap: scaled(POSTCARD_OVERLAY.statGap),
        wordmarkSize: scaled(POSTCARD_OVERLAY.wordmarkSize),
        usernameSize: scaled(POSTCARD_OVERLAY.usernameSize),
        statValueSize: scaled(POSTCARD_OVERLAY.statValueSize),
        statLabelSize: scaled(POSTCARD_OVERLAY.statLabelSize),
        statLabelGap: scaled(POSTCARD_OVERLAY.statLabelGap),
    };
}
