import { useEffect } from "react";
import { create } from "zustand";

export type LoadingStep = "fetch" | "layout" | "upload";

// The step the city is on, or null when nothing is loading. Each step is
// claimed by whatever is on screen while it runs (see `useLoadingStep`), so
// error and empty pages, which claim nothing, never leave the clouds up.
export const useLoading = create<{ step: LoadingStep | null }>()(() => ({
    step: null,
}));

// Returns the release. Releasing a step someone else has since claimed does
// nothing, so hand-offs in either order stay correct.
export function claimLoadingStep(step: LoadingStep): () => void {
    useLoading.setState({ step });
    return () => {
        if (useLoading.getState().step === step) {
            useLoading.setState({ step: null });
        }
    };
}

export function useLoadingStep(step: LoadingStep | null) {
    useEffect(
        () => (step === null ? undefined : claimLoadingStep(step)),
        [step],
    );
}
