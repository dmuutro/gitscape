import "server-only";
import { graphql } from "@octokit/graphql";
import { isRetryable, notFoundData, toFetchError } from "./transportErrors";
import type { GitHubClient, RateLimited } from "./types";

function logCost(data: unknown) {
    console.info("github", (data as RateLimited).rateLimit);
    return data;
}

// Turns GitHub's partial NOT_FOUND answers into data, retries a failed
// request once, maps upstream failures to FetchError and logs both those
// failures and what each request cost.
export function handleGitHubErrors(
    request: GitHubClient,
    signal?: AbortSignal,
): GitHubClient {
    const send = async (
        query: string,
        variables: Record<string, unknown>,
        canRetry: boolean,
    ): Promise<unknown> => {
        try {
            signal?.throwIfAborted();
            return logCost(await request(query, variables));
        } catch (error) {
            const data = notFoundData(error);
            if (data !== undefined) return logCost(data);
            if (canRetry && !signal?.aborted && isRetryable(error))
                return send(query, variables, false);
            const failure = toFetchError(error);
            console.error(
                "github",
                failure.reason,
                error instanceof Error ? error.message : error,
            );
            throw failure;
        }
    };
    return (query, variables) => send(query, variables, true);
}

export function createGitHubClient(
    token: string,
    signal?: AbortSignal,
): GitHubClient {
    return handleGitHubErrors(
        graphql.defaults({
            headers: { authorization: `token ${token}` },
            request: { signal },
        }),
        signal,
    );
}
