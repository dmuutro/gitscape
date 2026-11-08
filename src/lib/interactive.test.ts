import { beforeEach, describe, expect, it } from "vitest";
import {
    finishInteractiveMeasurement,
    startInteractiveMeasurement,
} from "./interactive";

describe("interactive measurement", () => {
    beforeEach(() => {
        startInteractiveMeasurement("torvalds");
    });

    it("finishes only the requested city and only once", () => {
        finishInteractiveMeasurement("gaearon");
        expect(
            performance.getEntriesByName("gitscape:time-to-interactive"),
        ).toHaveLength(0);
        finishInteractiveMeasurement("Torvalds");
        finishInteractiveMeasurement("torvalds");
        expect(
            performance.getEntriesByName("gitscape:time-to-interactive"),
        ).toHaveLength(1);
    });

    it("replaces a previous search and clears its result", () => {
        finishInteractiveMeasurement("torvalds");
        startInteractiveMeasurement("gaearon");
        finishInteractiveMeasurement("torvalds");
        expect(
            performance.getEntriesByName("gitscape:time-to-interactive"),
        ).toHaveLength(0);
        finishInteractiveMeasurement("gaearon");
        expect(
            performance.getEntriesByName("gitscape:time-to-interactive"),
        ).toHaveLength(1);
    });
});
