import { create } from "zustand";

// Repo indices into CityData.repos. `focused` is the keyboard cursor in the
// repo list; `hovered` is the mouse.
export const useSelection = create<{
    hovered: number | null;
    focused: number | null;
    selected: number | null;
}>()(() => ({ hovered: null, focused: null, selected: null }));
