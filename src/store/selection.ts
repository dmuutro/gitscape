import { create } from "zustand";

const initial = {
    hovered: null,
    focused: null,
    selected: null,
    forceShown: null,
};

// Repo indices into CityData.repos. `focused` is the keyboard cursor in the
// repo list; `hovered` is the mouse. `forceShown` stays visible even when its
// group is hidden, for shared links.
export const useSelection = create<{
    hovered: number | null;
    focused: number | null;
    selected: number | null;
    forceShown: number | null;
}>()(() => initial);

export const resetSelection = () => useSelection.setState(initial);
