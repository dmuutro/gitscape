import { GraphqlResponseError } from "@octokit/graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FetchError } from "@/lib/city/errors";
import { handleGitHubErrors } from "./client";

const graphqlError = (
    data: unknown,
    errors: { type?: string; message: string }[],
    headers: Record<string, string> = {},
) =>
    new GraphqlResponseError(
        {} as never,
        headers as never,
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
        vi.spyOn(console, "error").mockImplementation(() => {});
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

    it("retries once on a network TypeError", async () => {
        const { client, request } = scripted(
            { error: new TypeError("fetch failed") },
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

    it("gives up after the retry fails and throws github-down", async () => {
        const { client, request } = scripted(
            { error: { status: 502 } },
            { error: { status: 503 } },
        );
        await expect(client("query", {})).rejects.toEqual(
            new FetchError("github-down"),
        );
        expect(request).toHaveBeenCalledTimes(2);
    });

    it("maps GraphQL and HTTP rate limits to rate-limited with resetAt", async () => {
        const resetIso = "2026-10-24T14:00:00Z";
        const limited = graphqlError(
            { rateLimit: { cost: 1, remaining: 0, resetAt: resetIso } },
            [{ type: "RATE_LIMITED", message: "slow down" }],
        );
        const { client, request } = scripted({ error: limited });
        await expect(client("query", {})).rejects.toMatchObject({
            name: "FetchError",
            reason: "rate-limited",
            resetAt: new Date(resetIso),
        });
        expect(request).toHaveBeenCalledTimes(1);

        const httpLimited = {
            status: 403,
            response: { headers: { "x-ratelimit-reset": "1792850400" } },
        };
        const { client: client2 } = scripted({ error: httpLimited });
        await expect(client2("query", {})).rejects.toMatchObject({
            reason: "rate-limited",
            resetAt: new Date(1792850400 * 1000),
        });
    });

    it("waits for retry-after on a secondary limit, not the primary reset", async () => {
        vi.useFakeTimers({ now: new Date("2026-10-24T12:00:00Z") });
        try {
            const { client } = scripted({
                error: {
                    status: 403,
                    response: {
                        headers: {
                            "retry-after": "60",
                            "x-ratelimit-remaining": "4000",
                            "x-ratelimit-reset": "1792850400",
                        },
                    },
                },
            });
            await expect(client("query", {})).rejects.toMatchObject({
                reason: "rate-limited",
                resetAt: new Date("2026-10-24T12:01:00Z"),
            });
        } finally {
            vi.useRealTimers();
        }
    });

    it("does not report a forbidden request with quota left as rate limited", async () => {
        const { client } = scripted({
            error: {
                status: 403,
                response: {
                    headers: {
                        "x-ratelimit-remaining": "4000",
                        "x-ratelimit-reset": "1792850400",
                    },
                },
            },
        });
        await expect(client("query", {})).rejects.toMatchObject({
            reason: "github-down",
        });
        expect(console.error).toHaveBeenCalled();
    });
});

it("passes the shared fetch deadline to the transport and stops on abort", async () => {
    const controller = new AbortController();
    const fetch = vi.fn(async (_url: unknown, options?: RequestInit) => {
        expect(options?.signal).toBe(controller.signal);
        controller.abort();
        options?.signal?.throwIfAborted();
        throw new Error("Expected an aborted request");
    });
    vi.stubGlobal("fetch", fetch);
    try {
        const { createGitHubClient } = await import("./client");
        await expect(
            createGitHubClient("test-token", controller.signal)(
                "query { viewer { login } }",
                {},
            ),
        ).rejects.toMatchObject({ reason: "github-down" });
        expect(fetch).toHaveBeenCalledOnce();
    } finally {
        vi.unstubAllGlobals();
    }
});
