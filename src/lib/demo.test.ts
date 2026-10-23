import { expect, it } from "vitest";
import { demoCity } from "./demo";

it("bundles a valid torvalds fixture", () => {
    expect(demoCity.user.login).toBe("torvalds");
});
