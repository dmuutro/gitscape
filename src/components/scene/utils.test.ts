import { expect, it } from "vitest";
import { demoCity } from "@/lib/demo";
import { buildLayout } from "@/lib/layout";
import { repoMatrix } from "@/lib/layout/instances";
import { cityCameraBounds } from "./utils";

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
