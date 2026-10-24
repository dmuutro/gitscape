import { z } from "zod";

const count = z.int().nonnegative();

export const repoNodeSchema = z.object({
    id: z.string(),
    name: z.string().min(1),
    description: z.string().nullable(),
    stargazerCount: count,
    diskUsage: count.nullable(),
    pushedAt: z.iso.datetime().nullable(),
    isFork: z.boolean(),
    isArchived: z.boolean(),
    primaryLanguage: z
        .object({ name: z.string(), color: z.string().nullable() })
        .nullable(),
});

export const listPageSchema = z.object({
    repositoryOwner: z.object({ __typename: z.string() }).nullable(),
    user: z
        .object({
            login: z.string(),
            name: z.string().nullable(),
            avatarUrl: z.url(),
            createdAt: z.iso.datetime(),
            repositories: z.object({
                totalCount: count,
                pageInfo: z.object({
                    hasNextPage: z.boolean(),
                    endCursor: z.string().nullable(),
                }),
                nodes: z
                    .array(repoNodeSchema.nullable())
                    .transform((nodes) =>
                        nodes.filter((node) => node !== null),
                    ),
            }),
        })
        .nullable(),
});

export const commitCountsSchema = z.object({
    nodes: z.array(
        z
            .object({
                id: z.string(),
                defaultBranchRef: z
                    .object({
                        target: z
                            .object({
                                history: z
                                    .object({ totalCount: count })
                                    .optional(),
                            })
                            .nullable(),
                    })
                    .nullable(),
            })
            .nullable(),
    ),
});

const groupPagesSchema = z.array(z.object({ data: listPageSchema }));

export const recordingSchema = z.object({
    groups: z.object({
        sources: groupPagesSchema,
        forks: groupPagesSchema,
        archived: groupPagesSchema,
    }),
    commits: z.array(z.object({ data: commitCountsSchema })),
});
