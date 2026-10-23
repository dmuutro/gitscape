import { type CityData, GROUP } from "@/lib/types";

export function groupOf(repo: CityData["repos"][number]): number {
    if (repo.isFork) return GROUP.fork;
    return repo.isArchived ? GROUP.archived : GROUP.source;
}
