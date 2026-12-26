import type { Vec2 } from "@/lib/types";

// Screen directions for the arrow keys; y points away from the viewer.
export const ARROW_DIRECTIONS: Partial<Record<string, Vec2>> = {
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
};

// Steps through the repo list while there is no layout to navigate.
export const LIST_STEPS: Partial<Record<string, 1 | -1>> = {
    ArrowUp: -1,
    ArrowLeft: -1,
    ArrowDown: 1,
    ArrowRight: 1,
};

// How much sideways distance counts against a candidate, relative to forward.
export const OFF_AXIS_WEIGHT = 2;

// The fallback map is drawn top-down with z pointing down the screen.
export const TOP_DOWN_VIEW: Vec2 = [0, -1];
