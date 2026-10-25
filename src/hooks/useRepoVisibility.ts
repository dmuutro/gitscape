import { useMemo } from "react";
import type { Repo } from "@/lib/types";
import { type Filters, repoVisibility } from "@/lib/visibility";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";

// `override` replaces the saved filters (the landing demo shows everything).
export function useRepoVisibility(
    repos: Repo[],
    override?: Filters,
): boolean[] {
    const savedForks = useSettings((state) => state.showForks);
    const savedArchived = useSettings((state) => state.showArchived);
    const showForks = override?.showForks ?? savedForks;
    const showArchived = override?.showArchived ?? savedArchived;
    const forceShown = useSelection((state) => state.forceShown);
    return useMemo(
        () => repoVisibility(repos, { showForks, showArchived }, forceShown),
        [repos, showForks, showArchived, forceShown],
    );
}
