import { describe, expect, it } from "vitest";
import { demoCity } from "./demo";
import { resolveRepoLink, selectedRepoUrl } from "./repoLink";

describe("repo links", () => {
    it("resolves names case-insensitively", () => {
        const name = demoCity.repos[0].name;
        expect(
            resolveRepoLink(
                new URL(
                    `https://example.com/u/torvalds?repo=${name.toUpperCase()}`,
                ),
                demoCity.repos,
            ),
        ).toBe(0);
    });

    it.each([
        "",
        "?repo=",
        "?repo=unknown",
        "?repo=%3Cscript%3E",
        "?repo=linux&repo=linux",
        `?repo=${"x".repeat(101)}`,
    ])("ignores invalid or unknown input: %s", (query) => {
        expect(
            resolveRepoLink(
                new URL(`https://example.com/u/torvalds${query}`),
                demoCity.repos,
            ),
        ).toBeNull();
    });

    it("preserves unrelated query parameters and hash", () => {
        const url = new URL("https://example.com/u/torvalds?other=1#city");
        const selected = selectedRepoUrl(url, "linux");
        expect(selected).toBe(
            "https://example.com/u/torvalds?other=1&repo=linux#city",
        );
        expect(selectedRepoUrl(new URL(selected), null)).toBe(url.href);
        expect(url.searchParams.has("repo")).toBe(false);
    });
});
