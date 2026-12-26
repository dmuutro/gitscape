import { useSyncExternalStore } from "react";
import { COARSE_POINTER_QUERY } from "@/constants/scene";

export function isCoarsePointer(): boolean {
    return (
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia(COARSE_POINTER_QUERY).matches
    );
}

// Touch devices never trigger hover tint or cursor tooltips, even if a
// browser synthesizes a mouse event after a tap.
export function shouldHoverPointer(
    pointerType: string,
    coarsePointer = isCoarsePointer(),
): boolean {
    return pointerType === "mouse" && !coarsePointer;
}

function subscribe(onChange: () => void) {
    if (
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function"
    ) {
        return () => {};
    }
    const query = window.matchMedia(COARSE_POINTER_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
}

export function useCoarsePointer(): boolean {
    return useSyncExternalStore(subscribe, isCoarsePointer, () => false);
}
