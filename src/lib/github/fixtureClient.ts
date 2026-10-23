import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GROUP_FILTERS } from "@/constants/github";
import type { RepoGroup } from "@/lib/types";
import { COMMIT_COUNTS } from "./queries";
import { commitCountsSchema, listPageSchema } from "./schema";
import type { GitHubClient } from "./types";

type Recording = {
    groups: Record<RepoGroup, { data: unknown }[]>;
    commits: { data: unknown }[];
};

const FIXTURES_DIR = join(process.cwd(), "tests/fixtures/github");

// Replays responses recorded from GitHub. Unknown logins get GitHub's answer
// for a login that doesn't exist.
export function createFixtureClient(login: string): GitHubClient {
    const file = join(FIXTURES_DIR, `${login.toLowerCase()}.json`);
    if (!existsSync(file)) {
        return async () => ({ repositoryOwner: null, user: null });
    }
    const recording: Recording = JSON.parse(readFileSync(file, "utf8"));

    return async (query, variables) => {
        if (query === COMMIT_COUNTS) {
            const recorded = new Map(
                recording.commits
                    .flatMap(
                        (response) =>
                            commitCountsSchema.parse(response.data).nodes,
                    )
                    .flatMap((node) =>
                        node ? [[node.id, node] as const] : [],
                    ),
            );
            const ids = variables.ids as string[];
            return {
                nodes: ids.map((id) => {
                    const node = recorded.get(id);
                    if (!node)
                        throw new Error(`No recorded commit count for ${id}`);
                    return node;
                }),
            };
        }

        const group = (Object.keys(GROUP_FILTERS) as RepoGroup[]).find(
            (name) =>
                GROUP_FILTERS[name].isFork === variables.isFork &&
                GROUP_FILTERS[name].isArchived === variables.isArchived,
        );
        if (!group) throw new Error("No recorded group for these filters");
        const pages = recording.groups[group];
        const index = variables.after
            ? pages.findIndex(
                  (page) =>
                      listPageSchema.parse(page.data).user?.repositories
                          .pageInfo.endCursor === variables.after,
              ) + 1
            : 0;
        if (!pages[index])
            throw new Error(`No recorded page ${index + 1} for ${group}`);
        return pages[index].data;
    };
}
