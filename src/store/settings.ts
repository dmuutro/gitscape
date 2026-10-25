import { create } from "zustand";
import { persist } from "zustand/middleware";
import { COARSE_POINTER_QUERY } from "@/constants/scene";
import { SETTINGS_STORAGE_KEY } from "@/constants/ui";
import { initialQuality } from "@/lib/quality";
import type { Quality, Repo } from "@/lib/types";
import { type Filters, repoVisibility } from "@/lib/visibility";
import { useSelection } from "@/store/selection";

// Forks and archived are hidden by default (SPEC › Caps and filters). Only
// the filters are saved; quality is picked per device by PerformanceMonitor.
// Hydration is manual (`rehydrateSettings`) so server and first client render
// both use the defaults.
type Settings = Filters & { quality: Quality };

export const useSettings = create<Settings>()(
    persist(
        (): Settings => ({
            showForks: false,
            showArchived: false,
            quality: initialQuality(
                typeof window !== "undefined" &&
                    window.matchMedia(COARSE_POINTER_QUERY).matches,
            ),
        }),
        {
            name: SETTINGS_STORAGE_KEY,
            version: 1,
            skipHydration: true,
            partialize: ({ showForks, showArchived }) => ({
                showForks,
                showArchived,
            }),
        },
    ),
);

export const rehydrateSettings = () => useSettings.persist.rehydrate();

// Hiding a group also drops a hover, focus or selection on one of its repos.
export function setFilters(repos: Repo[], patch: Partial<Filters>) {
    useSettings.setState(patch);
    const filters = useSettings.getState();
    const { hovered, focused, selected, forceShown } = useSelection.getState();
    const visible = repoVisibility(repos, filters, forceShown);
    const keep = (repo: number | null) =>
        repo !== null && visible[repo] ? repo : null;
    useSelection.setState({
        hovered: keep(hovered),
        focused: keep(focused),
        selected: keep(selected),
    });
}
