import { GraphqlResponseError } from "@octokit/graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleGitHubErrors } from "./client";

const graphqlError = (
    data: unknown,
    errors: { type?: string; message: string }[],
) =>
    new GraphqlResponseError(
        {} as never,
        {} as never,
        { data, errors } as never,
    );

type Step = { data: unknown } | { error: unknown };

// A request that resolves or throws according to `steps`, one per call.
const scripted = (...steps: Step[]) => {
    const request = vi.fn(async () => {
        const step = steps.shift();
        if (step && "error" in step) throw step.error;
        return step?.data;
    });
    return { request, client: handleGitHubErrors(request) };
};

describe("handleGitHubErrors", () => {
    beforeEach(() => {
        vi.spyOn(console, "info").mockImplementation(() => {});
    });

    it("returns the data that came with NOT_FOUND errors", async () => {
        const data = { user: null, repositoryOwner: null };
        const { client } = scripted({
            error: graphqlError(data, [
                { type: "NOT_FOUND", message: "missing" },
            ]),
        });
        await expect(client("query", {})).resolves.toBe(data);
    });

    it("retries once on a server error", async () => {
        const { client, request } = scripted(
            { error: { status: 502 } },
            { data: { ok: true } },
        );
        await expect(client("query", {})).resolves.toEqual({ ok: true });
        expect(request).toHaveBeenCalledTimes(2);
    });

    it("retries once on a GraphQL timeout", async () => {
        const timeout = graphqlError(null, [
            { message: "Something went wrong" },
        ]);
        const { client, request } = scripted(
            { error: timeout },
            { data: { ok: true } },
        );
        await expect(client("query", {})).resolves.toEqual({ ok: true });
        expect(request).toHaveBeenCalledTimes(2);
    });

    it("gives up after the retry fails", async () => {
        const { client, request } = scripted(
            { error: { status: 502 } },
            { error: { status: 503 } },
        );
        await expect(client("query", {})).rejects.toMatchObject({
            status: 503,
        });
        expect(request).toHaveBeenCalledTimes(2);
    });

    it("doesn't retry other GraphQL errors", async () => {
        const limited = graphqlError(null, [
            { type: "RATE_LIMITED", message: "slow down" },
        ]);
        const { client, request } = scripted({ error: limited });
        await expect(client("query", {})).rejects.toBe(limited);
        expect(request).toHaveBeenCalledTimes(1);
    });
});
