import { beforeEach, expect, it } from "vitest";
import { claimLoadingStep, useLoading } from "./loading";

beforeEach(() => useLoading.setState({ step: null }));

it("holds a step until it is released", () => {
    const release = claimLoadingStep("fetch");
    expect(useLoading.getState().step).toBe("fetch");
    release();
    expect(useLoading.getState().step).toBeNull();
});

it("keeps the next step when the previous one is released after it", () => {
    const releaseFetch = claimLoadingStep("fetch");
    const releaseLayout = claimLoadingStep("layout");
    releaseFetch();
    expect(useLoading.getState().step).toBe("layout");
    releaseLayout();
    expect(useLoading.getState().step).toBeNull();
});
