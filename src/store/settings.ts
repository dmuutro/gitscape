import { create } from "zustand";
import { COARSE_POINTER_QUERY } from "@/constants/scene";
import { initialQuality } from "@/lib/quality";
import type { Quality } from "@/lib/types";

// SPEC hides forks and archived by default; both stay shown until the
// toggles exist (GS-26).
export const useSettings = create<{
    showForks: boolean;
    showArchived: boolean;
    quality: Quality;
}>()(() => ({
    showForks: true,
    showArchived: true,
    quality: initialQuality(
        typeof window !== "undefined" &&
            window.matchMedia(COARSE_POINTER_QUERY).matches,
    ),
}));
