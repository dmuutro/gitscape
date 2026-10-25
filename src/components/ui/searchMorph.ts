import { SEARCH_MORPH_TTL_MS } from "@/constants/ui";

export type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

// The landing search and the top-bar search are different elements on
// different routes, so the box to morph from is handed over here.
let pending: { box: Box; at: number } | null = null;

export function handOffSearchBox(box: Box, now = performance.now()) {
    pending = { box, at: now };
}

export function takeSearchBox(now = performance.now()): Box | null {
    const taken = pending;
    pending = null;
    if (!taken || now - taken.at > SEARCH_MORPH_TTL_MS) return null;
    return taken.box;
}
