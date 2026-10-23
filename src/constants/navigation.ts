import type { Vec2 } from "@/lib/types";

// Screen directions for the arrow keys (y points up, as in clip space).
export const ARROW_DIRECTIONS: Partial<Record<string, Vec2>> = {
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
};

// How much sideways distance counts against a candidate, relative to forward.
export const OFF_AXIS_WEIGHT = 2;
