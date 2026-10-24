import type { RepoGroup } from "@/lib/types";

// GitHub logins: up to 39 letters, digits or single hyphens, not at either end.
export const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export const GROUP_FILTERS: Record<
    RepoGroup,
    { isFork: boolean; isArchived?: boolean }
> = {
    sources: { isFork: false, isArchived: false },
    forks: { isFork: true },
    archived: { isFork: false, isArchived: true },
};

export const REPO_GROUPS = Object.keys(GROUP_FILTERS) as RepoGroup[];

export const GROUP_CAPS: Record<RepoGroup, number> = {
    sources: 300,
    forks: 100,
    archived: 100,
};

// Pages fetched past a cap while repos keep tying with the cap-th one.
export const EXTRA_TIE_PAGES = 2;

// Counting history is slow on big repos; 100 per request nears GitHub's 10 s limit.
export const COMMIT_BATCH_SIZE = 25;
export const COMMIT_CONCURRENCY = 5;

export const FIXTURES_DIR = "tests/fixtures/github";
