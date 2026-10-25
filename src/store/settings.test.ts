import { beforeEach, expect, it } from "vitest";
import { demoCity } from "@/lib/demo";
import { repoGroup } from "@/lib/mapping";
import { resetSelection, useSelection } from "./selection";
import { setFilters, useSettings } from "./settings";

beforeEach(() => {
    resetSelection();
    useSettings.setState({ showForks: true, showArchived: true });
});

it("hides forks and archived by default", () => {
    const initial = useSettings.getInitialState();
    expect(initial.showForks).toBe(false);
    expect(initial.showArchived).toBe(false);
});

it("drops a selection that a filter hides and keeps visible ones", () => {
    const fork = demoCity.repos.findIndex((r) => repoGroup(r) === "forks");
    const source = demoCity.repos.findIndex((r) => repoGroup(r) === "sources");
    expect(fork).toBeGreaterThanOrEqual(0);

    useSelection.setState({ selected: fork, focused: fork, hovered: source });
    setFilters(demoCity.repos, { showForks: false });
    expect(useSettings.getState().showForks).toBe(false);
    expect(useSelection.getState()).toMatchObject({
        selected: null,
        focused: null,
        hovered: source,
    });
});

it("keeps a force-shown repo selected when its group is hidden", () => {
    const fork = demoCity.repos.findIndex((r) => repoGroup(r) === "forks");
    useSelection.setState({ selected: fork, forceShown: fork });
    setFilters(demoCity.repos, { showForks: false });
    expect(useSelection.getState().selected).toBe(fork);
});
