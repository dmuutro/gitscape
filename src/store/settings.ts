import { create } from "zustand";

// SPEC hides forks and archived by default; both stay shown until the
// toggles exist (GS-26).
export const useSettings = create<{
    showForks: boolean;
    showArchived: boolean;
}>()(() => ({ showForks: true, showArchived: true }));
