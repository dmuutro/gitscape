import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
    FIXTURES_DIR,
    GROUP_FILTERS,
    REPO_GROUPS,
    USERNAME_PATTERN,
} from "@/constants/github";
import { COMMIT_COUNTS } from "./queries";
import { recordingSchema } from "./schema";
import type { CommitNode, GitHubClient, Recording } from "./types";

const UNKNOWN_LOGIN = { repositoryOwner: null, user: null };

export function readRecording(login: string): Recording | null {
    if (!USERNAME_PATTERN.test(login)) return null;
    const file = join(
        process.cwd(),
        FIXTURES_DIR,
        `${login.toLowerCase()}.json`,
    );
    if (!existsSync(file)) return null;
    return recordingSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

// Replays responses recorded from GitHub; logins without a recording get
// GitHub's answer for a login that doesn't exist.
export function createFixtureClient(login: string): GitHubClient {
    const recording = readRecording(login);
    if (!recording) return async () => UNKNOWN_LOGIN;

    const commitNodes = new Map<string, CommitNode>();
    for (const response of recording.commits) {
        for (const node of response.data.nodes) {
            if (node) commitNodes.set(node.id, node);
        }
    }

    return async (query, variables) => {
        if (query === COMMIT_COUNTS) {
            const ids = variables.ids as string[];
            return {
                nodes: ids.map((id) => {
                    const node = commitNodes.get(id);
                    if (!node)
                        throw new Error(`No recorded commit count for ${id}`);
                    return node;
                }),
            };
        }

        const group = REPO_GROUPS.find(
            (name) =>
                GROUP_FILTERS[name].isFork === variables.isFork &&
                GROUP_FILTERS[name].isArchived === variables.isArchived,
        );
        if (!group) throw new Error("No recorded group for these filters");
        const pages = recording.groups[group];
        const index = variables.after
            ? pages.findIndex(
                  (page) =>
                      page.data.user?.repositories.pageInfo.endCursor ===
                      variables.after,
              ) + 1
            : 0;
        if (!pages[index]) {
            throw new Error(`No recorded page ${index + 1} for ${group}`);
        }
        return pages[index].data;
    };
}
