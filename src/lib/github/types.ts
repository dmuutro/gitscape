import type { z } from "zod";
import type {
    commitCountsSchema,
    listPageSchema,
    recordingSchema,
    repoNodeSchema,
} from "./schema";

export type RepoNode = z.infer<typeof repoNodeSchema>;
export type ListPage = z.infer<typeof listPageSchema>;
export type CommitNode = NonNullable<
    z.infer<typeof commitCountsSchema>["nodes"][number]
>;
export type Recording = z.infer<typeof recordingSchema>;

export type GroupListing = {
    user: Omit<NonNullable<ListPage["user"]>, "repositories">;
    total: number;
    nodes: RepoNode[];
};

// Sends one GraphQL query and resolves with its `data`.
export type GitHubClient = (
    query: string,
    variables: Record<string, unknown>,
) => Promise<unknown>;

export type RateLimited = {
    rateLimit?: { cost: number; remaining: number; resetAt?: string };
};
