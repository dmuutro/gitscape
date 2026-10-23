import { create } from "zustand";

// Repo indices into CityData.repos.
export const useSelection = create<{
    hovered: number | null;
    selected: number | null;
}>()(() => ({ hovered: null, selected: null }));
