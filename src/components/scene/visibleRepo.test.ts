import { afterEach, expect, it } from "vitest";
import { demoCity } from "@/lib/demo";
import { buildLayout } from "@/lib/layout";
import { repoInstance } from "@/lib/layout/instances";
import { repoVisibility, SHOW_ALL } from "@/lib/visibility";
import { resetSelection, useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { visibleRepo } from "./utils";

afterEach(() => {
    resetSelection();
    useSettings.setState({ showForks: false, showArchived: false });
});

it("lets pointer events reach exactly the repos repoVisibility shows", () => {
    const layout = buildLayout(demoCity);
    for (const filters of [
        { showForks: false, showArchived: false },
        { showForks: true, showArchived: false },
        { showForks: false, showArchived: true },
    ]) {
        useSettings.setState(filters);
        // Focus or selection alone never makes a hidden repo pickable.
        useSelection.setState({ focused: 1, selected: 2 });
        const expected = repoVisibility(demoCity.repos, filters);
        demoCity.repos.forEach((_, index) => {
            const { mesh, instance } = repoInstance(layout, index);
            expect(visibleRepo(mesh, instance) === index).toBe(expected[index]);
        });
    }
});

it("lets a force-shown hidden repo be picked", () => {
    const layout = buildLayout(demoCity);
    const fork = demoCity.repos.findIndex((repo) => repo.isFork);
    useSelection.setState({ forceShown: fork });
    const { mesh, instance } = repoInstance(layout, fork);
    expect(visibleRepo(mesh, instance)).toBe(fork);
});

it("ignores the saved filters when given an override", () => {
    const layout = buildLayout(demoCity);
    useSettings.setState({ showForks: false, showArchived: false });
    demoCity.repos.forEach((_, index) => {
        const { mesh, instance } = repoInstance(layout, index);
        expect(visibleRepo(mesh, instance, SHOW_ALL)).toBe(index);
    });
    expect(useSettings.getState().showForks).toBe(false);
});
