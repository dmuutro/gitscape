import { z } from "zod";
import type { Repo } from "@/lib/types";

const repoNameSchema = z
    .string()
    .min(1)
    .max(100)
    .regex(/^[\w.-]+$/);

export function resolveRepoLink(url: URL, repos: Repo[]): number | null {
    const names = url.searchParams.getAll("repo");
    if (names.length !== 1) return null;
    const parsed = repoNameSchema.safeParse(names[0]);
    if (!parsed.success) return null;
    const index = repos.findIndex(
        (repo) => repo.name.toLowerCase() === parsed.data.toLowerCase(),
    );
    return index < 0 ? null : index;
}

export function selectedRepoUrl(url: URL, name: string | null): string {
    const next = new URL(url);
    if (name === null) next.searchParams.delete("repo");
    else next.searchParams.set("repo", name);
    return next.href;
}
