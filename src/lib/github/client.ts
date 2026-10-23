import "server-only";
import { graphql } from "@octokit/graphql";
import type { GitHubClient, RateLimited } from "./types";
import { isRetryable, notFoundData } from "./utils";

function logCost(data: unknown) {
    console.info("github", (data as RateLimited).rateLimit);
    return data;
}

// Turns GitHub's partial NOT_FOUND answers into data, retries a failed
// request once and logs what each request cost.
export function handleGitHubErrors(request: GitHubClient): GitHubClient {
    const send = async (
        query: string,
        variables: Record<string, unknown>,
        canRetry: boolean,
    ): Promise<unknown> => {
        try {
            return logCost(await request(query, variables));
        } catch (error) {
            const data = notFoundData(error);
            if (data !== undefined) return logCost(data);
            if (canRetry && isRetryable(error))
                return send(query, variables, false);
            throw error;
        }
    };
    return (query, variables) => send(query, variables, true);
}

export function createGitHubClient(token: string): GitHubClient {
    return handleGitHubErrors(
        graphql.defaults({ headers: { authorization: `token ${token}` } }),
    );
}
