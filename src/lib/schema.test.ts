import { expect, it } from "vitest";
import { usernameSchema } from "./schema";

it.each([
    ["torvalds", true],
    ["  torvalds  ", true],
    ["a-b-c", true],
    ["a".repeat(39), true],
    ["a".repeat(40), false],
    ["-torvalds", false],
    ["torvalds-", false],
    ["tor--valds", false],
    ["tor valds", false],
    ["", false],
])("username %j is valid: %s", (username, valid) => {
    expect(usernameSchema.safeParse(username).success).toBe(valid);
});
