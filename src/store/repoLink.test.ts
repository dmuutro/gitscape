import { afterEach, describe, expect, it, vi } from "vitest";
import { demoCity } from "@/lib/demo";
import { syncRepoLink } from "./repoLink";
import { resetSelection, useSelection } from "./selection";

afterEach(() => {
    vi.unstubAllGlobals();
    resetSelection();
});

describe("repo link synchronization", () => {
    it("reads selection, preserves history state and releases forced visibility", () => {
        const name = demoCity.repos[0].name;
        const url = new URL(`https://example.com/u/torvalds?repo=${name}`);
        const state = { next: "router state" };
        const replaceState = vi.fn();
        const events = new EventTarget();
        vi.stubGlobal("window", {
            location: { pathname: url.pathname, href: url.href },
            history: { state, replaceState },
            addEventListener: events.addEventListener.bind(events),
            removeEventListener: events.removeEventListener.bind(events),
        });
        const stop = syncRepoLink(demoCity);
        expect(useSelection.getState()).toMatchObject({
            selected: 0,
            forceShown: 0,
        });
        useSelection.setState({ selected: null });
        expect(useSelection.getState().forceShown).toBeNull();
        expect(replaceState).toHaveBeenLastCalledWith(
            state,
            "",
            "https://example.com/u/torvalds",
        );
        useSelection.setState({ selected: 0 });
        replaceState.mockClear();
        window.location.href = "https://example.com/u/torvalds?repo=unknown";
        events.dispatchEvent(new Event("popstate"));
        expect(useSelection.getState().selected).toBeNull();
        expect(replaceState).not.toHaveBeenCalled();
        stop();
        replaceState.mockClear();
        useSelection.setState({ selected: 1 });
        events.dispatchEvent(new Event("popstate"));
        expect(replaceState).not.toHaveBeenCalled();
        expect(useSelection.getState().selected).toBe(1);
    });
});
