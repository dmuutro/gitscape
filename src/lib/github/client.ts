import "server-only";
import { GraphqlResponseError, graphql } from "@octokit/graphql";
import type { GitHubClient } from "./types";

type RateLimit = { rateLimit?: { cost: number; remaining: number } };

const isServerError = (error: unknown) =>
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    Number(error.status) >= 500;

export function createGitHubClient(token: string): GitHubClient {
    const request = graphql.defaults({
        headers: { authorization: `token ${token}` },
    });

    const send = async (
        query: string,
        variables: Record<string, unknown>,
        retry: boolean,
    ): Promise<unknown> => {
        try {
            const data = await request<RateLimit>(query, variables);
            console.info("github", data.rateLimit);
            return data;
        } catch (error) {
            // Unknown logins and deleted repos come back as NOT_FOUND errors
            // next to otherwise usable data.
            if (
                error instanceof GraphqlResponseError &&
                error.errors?.every((e) => e.type === "NOT_FOUND")
            ) {
                return error.data;
            }
            if (retry && isServerError(error))
                return send(query, variables, false);
            throw error;
        }
    };

    return (query, variables) => send(query, variables, true);
}
