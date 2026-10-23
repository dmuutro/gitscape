import type { z } from "zod";
import type { repoNodeSchema } from "./schema";

export type RepoNode = z.infer<typeof repoNodeSchema>;

// Sends one GraphQL query and resolves with its `data`.
export type GitHubClient = (
    query: string,
    variables: Record<string, unknown>,
) => Promise<unknown>;
