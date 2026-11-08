import { resolveRepoLink, selectedRepoUrl } from "@/lib/repoLink";
import type { CityData } from "@/lib/types";
import { useSelection } from "./selection";

// Installed after the city resets selection. The initial shared repo must be
// visible before the worker and intro mount, including in the WebGL fallback.
export function syncRepoLink(data: CityData): () => void {
    const pathname = window.location.pathname;
    let reading = false;
    const read = () => {
        if (window.location.pathname !== pathname) return;
        const selected = resolveRepoLink(
            new URL(window.location.href),
            data.repos,
        );
        reading = true;
        useSelection.setState({
            selected,
            forceShown: selected,
            focused: null,
            hovered: null,
        });
        reading = false;
    };
    read();
    const unsubscribe = useSelection.subscribe((state, previous) => {
        if (reading) return;
        if (state.selected === previous.selected) return;
        if (window.location.pathname !== pathname) return;
        // A shared hidden building remains visible only while it is selected.
        if (state.forceShown !== null && state.forceShown !== state.selected) {
            useSelection.setState({ forceShown: null });
        }
        const name =
            state.selected === null
                ? null
                : (data.repos[state.selected]?.name ?? null);
        const url = selectedRepoUrl(new URL(window.location.href), name);
        if (url !== window.location.href) {
            window.history.replaceState(window.history.state, "", url);
        }
    });
    window.addEventListener("popstate", read);
    return () => {
        unsubscribe();
        window.removeEventListener("popstate", read);
    };
}
