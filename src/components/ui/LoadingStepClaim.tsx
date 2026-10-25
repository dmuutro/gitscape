"use client";

import { type LoadingStep, useLoadingStep } from "@/store/loading";

// Lets server-rendered screens (loading.tsx) claim a loading step.
export function LoadingStepClaim({ step }: { step: LoadingStep }) {
    useLoadingStep(step);
    return null;
}
