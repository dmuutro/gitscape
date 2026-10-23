import { describe, expect, it } from "vitest";
import { demoCity } from "@/lib/demo";
import { buildLayout } from "./grid";
import { decodeInstance } from "./instance";

describe("buildLayout", () => {
    it("is deterministic", () => {
        expect(buildLayout(demoCity)).toEqual(buildLayout(demoCity));
    });

    it("maps every repo to an instance and back", () => {
        const layout = buildLayout(demoCity);
        const instances = Object.values(layout.meshes).reduce(
            (sum, mesh) => sum + mesh.count,
            0,
        );
        expect(instances).toBe(demoCity.repos.length);
        demoCity.repos.forEach((_, repo) => {
            const { shape, instance } = decodeInstance(layout.instanceOf[repo]);
            expect(layout.meshes[shape].repoIndex[instance]).toBe(repo);
        });
    });
});
