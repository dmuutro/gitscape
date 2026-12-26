import { describe, expect, it } from "vitest";
import { CAMERA_FOV, FOG_FAR, GROUND_MARGIN } from "@/constants/scene";
import { demoCity } from "@/lib/demo";
import { buildLayout } from "@/lib/layout";
import { repoMatrix } from "@/lib/layout/instances";
import {
    cityCameraBounds,
    groundQuads,
    islandRect,
    labelFontSize,
    portraitBackoff,
    unpackRects,
} from "./utils";

it("frames the full height of a tall building in a small city", () => {
    const layout = buildLayout({
        ...demoCity,
        repos: [{ ...demoCity.repos[0], commits: 10000 }],
    });
    const { center, radius } = cityCameraBounds(layout);
    expect(repoMatrix(layout, 0)[5]).toBe(40);
    expect(center[1]).toBe(20);
    for (const x of [layout.bounds.minX, layout.bounds.maxX]) {
        for (const y of [0, 40]) {
            for (const z of [layout.bounds.minZ, layout.bounds.maxZ]) {
                expect(
                    Math.hypot(x - center[0], y - center[1], z - center[2]),
                ).toBeLessThanOrEqual(radius);
            }
        }
    }
});

it("keeps the framed city as clear of fog on phones as in landscape", () => {
    const landscape = 1 / Math.sin((CAMERA_FOV * Math.PI) / 360);
    expect(portraitBackoff(1.6)).toBe(1);
    expect(portraitBackoff(1)).toBe(1);
    for (const aspect of [0.45, 0.75]) {
        const halfWidth = Math.atan(
            Math.tan((CAMERA_FOV * Math.PI) / 360) * aspect,
        );
        const distance = 1 / Math.sin(halfWidth);
        const fogFar = FOG_FAR * portraitBackoff(aspect);
        expect(distance / fogFar).toBeCloseTo(landscape / FOG_FAR);
    }
});

describe("groundQuads", () => {
    it("makes two upward-facing triangles per rect at height y", () => {
        const positions = groundQuads(
            [{ minX: -1, minZ: -2, maxX: 3, maxZ: 4 }],
            0.5,
        );
        expect(positions).toHaveLength(18);
        for (let t = 0; t < 2; t++) {
            const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.subarray(
                t * 9,
                t * 9 + 9,
            );
            expect([ay, by, cy]).toEqual([0.5, 0.5, 0.5]);
            const normalY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
            expect(normalY).toBeGreaterThan(0);
        }
    });

    it("round-trips packed street rects", () => {
        const layout = buildLayout(demoCity);
        const rects = unpackRects(layout.streets);
        expect(rects).toHaveLength(layout.streets.length / 4);
        expect(groundQuads(rects, 0)).toHaveLength(rects.length * 18);
    });
});

it("grows the island past the layout by the ground margin", () => {
    const layout = buildLayout(demoCity);
    const island = islandRect(layout.bounds);
    expect(island.minX).toBe(layout.bounds.minX - GROUND_MARGIN);
    expect(island.maxZ).toBe(layout.bounds.maxZ + GROUND_MARGIN);
});

it("shrinks district labels that would overflow their district", () => {
    const bounds = { minX: 0, minZ: 0, maxX: 6, maxZ: 40 };
    const short = labelFontSize({ language: "C", bounds, labelPos: [0, 0, 0] });
    const long = labelFontSize({
        language: "JavaScript",
        bounds,
        labelPos: [0, 0, 0],
    });
    expect(short).toBe(2.5);
    expect(long).toBeLessThan(short);
    expect(long * 0.6 * "JavaScript".length).toBeCloseTo(6);
});
