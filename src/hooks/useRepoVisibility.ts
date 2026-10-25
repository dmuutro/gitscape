import { useMemo } from "react";
import type { Repo } from "@/lib/types";
import { repoVisibility } from "@/lib/visibility";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";

export function useRepoVisibility(repos: Repo[]): boolean[] {
    const showForks = useSettings((state) => state.showForks);
    const showArchived = useSettings((state) => state.showArchived);
    const forceShown = useSelection((state) => state.forceShown);
    return useMemo(
        () => repoVisibility(repos, { showForks, showArchived }, forceShown),
        [repos, showForks, showArchived, forceShown],
    );
}
