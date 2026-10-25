import { Color } from "three";
import { describe, expect, it } from "vitest";
import { SUN_DIRECTION } from "@/constants/scene";
import { defaultThemeId, themes } from "@/themes";
import { skyColor, sunShadowFrame } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

describe("skyColor", () => {
    it("runs horizon → mid → top going up and fades into fog below", () => {
        const hex = (value: string) => new Color(value).getHexString();
        expect(skyColor(0).getHexString()).toBe(hex(sceneColors.skyHorizon));
        expect(skyColor(1).getHexString()).toBe(hex(sceneColors.skyTop));
        expect(skyColor(-1).getHexString()).toBe(hex(sceneColors.fog));
    });
});

describe("sunShadowFrame", () => {
    const island = { minX: -50, minZ: -50, maxX: 50, maxZ: 50 };

    it("covers every island corner up to the tallest building", () => {
        const { position, half, far } = sunShadowFrame(island, 40);
        const [sx, sy, sz] = position;
        const toSun = Math.hypot(sx, sy, sz);
        for (const x of [-50, 50]) {
            for (const y of [0, 40]) {
                for (const z of [-50, 50]) {
                    // Distance from the light's axis must fit the frustum.
                    const along = (x * sx + y * sy + z * sz) / toSun;
                    const across = Math.sqrt(
                        x * x + y * y + z * z - along ** 2,
                    );
                    expect(across).toBeLessThanOrEqual(half);
                    expect(toSun - along).toBeLessThanOrEqual(far);
                }
            }
        }
    });

    it("places the sun along its direction", () => {
        const { position } = sunShadowFrame(island, 40);
        const scale = position[1] / SUN_DIRECTION[1];
        expect(position[0]).toBeCloseTo(SUN_DIRECTION[0] * scale);
        expect(position[2]).toBeCloseTo(SUN_DIRECTION[2] * scale);
    });
});
