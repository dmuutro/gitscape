import { describe, expect, it } from "vitest";
import { demoCity } from "@/lib/demo";
import { buildLayout } from "./grid";

describe("buildLayout", () => {
    it("is deterministic", () => {
        expect(buildLayout(demoCity)).toEqual(buildLayout(demoCity));
    });

    it("has one matrix per repo", () => {
        expect(buildLayout(demoCity).matrices).toHaveLength(
            demoCity.repos.length * 16,
        );
    });
});
