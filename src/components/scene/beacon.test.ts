import { describe, expect, it, vi } from "vitest";
import {
    ATTRS_SIZE,
    DISTRICT_LABEL_GAP,
    REVEAL_ORDER_OFFSET,
} from "@/constants/layout";
import { demoCity } from "@/lib/demo";
import { buildLayout } from "@/lib/layout";
import { repoInstance, repoMatrix } from "@/lib/layout/instances";
import { sceneColors } from "@/themes";
import { createBeaconMaterials, createLampGeometry } from "./beaconMaterial";
import { createBuildingUniforms } from "./buildingUniforms";
import { beaconSpot } from "./utils";

vi.mock("@/shaders/beaconFragment.glsl", () => ({ default: "" }));
vi.mock("@/shaders/beaconVertex.glsl", () => ({ default: "" }));
vi.mock("@/shaders/fragmentColor.glsl", () => ({ default: "" }));
vi.mock("@/shaders/fragmentEmissive.glsl", () => ({ default: "" }));
vi.mock("@/shaders/fragmentHead.glsl", () => ({ default: "" }));
vi.mock("@/shaders/hideBody.glsl", () => ({ default: "" }));
vi.mock("@/shaders/hideHead.glsl", () => ({ default: "" }));
vi.mock("@/shaders/revealBody.glsl", () => ({ default: "" }));
vi.mock("@/shaders/revealHead.glsl", () => ({ default: "" }));
vi.mock("@/shaders/vertexBody.glsl", () => ({ default: "" }));
vi.mock("@/shaders/vertexHead.glsl", () => ({ default: "" }));

const layout = buildLayout(demoCity);

describe("beaconSpot", () => {
    it("sits on the roof of the most-starred repo", () => {
        const spot = beaconSpot(demoCity.repos, layout);
        const top = Math.max(...demoCity.repos.map((repo) => repo.stars));
        expect(demoCity.repos[spot?.repo ?? -1].stars).toBe(top);

        const matrix = repoMatrix(layout, 0);
        const { mesh, instance } = repoInstance(layout, 0);
        expect(spot).toEqual({
            repo: 0,
            roof: [matrix[12], matrix[13] + matrix[5], matrix[14]],
            reveal: mesh.attrs[instance * ATTRS_SIZE + REVEAL_ORDER_OFFSET],
        });
    });

    it("is absent without repos or stars", () => {
        const unstarred = demoCity.repos.map((repo) => ({ ...repo, stars: 0 }));
        expect(beaconSpot(unstarred, layout)).toBeNull();
        expect(beaconSpot([], layout)).toBeNull();
    });
});

describe("beacon materials", () => {
    it("shares the live building uniforms", () => {
        const uniforms = createBuildingUniforms(sceneColors, { value: 0 });

        const { lamp, halo } = createBeaconMaterials(uniforms, {
            repo: 0,
            roof: [1, 2, 3],
            reveal: 0.5,
        });
        for (const material of [lamp, halo]) {
            expect(material.uniforms.uReveal).toBe(uniforms.uReveal);
            expect(material.uniforms.uDimmed).toBe(uniforms.uDimmed);
            expect(material.uniforms.uSelected).toBe(uniforms.uSelected);
        }
    });

    it("keeps the lamp below the district label", () => {
        const geometry = createLampGeometry();
        geometry.computeBoundingBox();
        expect(geometry.boundingBox?.max.y).toBeLessThan(DISTRICT_LABEL_GAP);
    });
});
