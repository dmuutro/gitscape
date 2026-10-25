export const GROUND_MARGIN = 2;

export const HEMISPHERE_INTENSITY = 3;
export const SUN_INTENSITY = 3;
export const FILL_INTENSITY = 1.5;

export const CAMERA_SMOOTH_TIME = 0.1;
export const CAMERA_DRAG_SMOOTH_TIME = 0.125;

export const HOVER_TINT = 0.3;
export const DIMMED = 0.4;
// Pixels the pointer may move between down and up and still count as a click.
export const CLICK_SLOP = 5;

// Zoom factor per pixel of scroll. Trackpad pinch sends far smaller deltas.
export const WHEEL_SPEED = 0.003;
export const PINCH_SPEED = 0.01;
// Pixels per line for wheel events that scroll by lines (Firefox).
export const LINE_HEIGHT = 16;

// Window grid on building walls, in world units (one floor = 1).
export const WINDOW_SPACING = 0.5;
export const WINDOW_GLOW = 1.6;
export const UNLIT_WINDOW_SHADE = 0.55;
// A fully faded repo keeps this much of its color over grey, at this
// brightness.
export const FADED_COLOR_KEEP = 0.25;
export const FADED_SHADE = 0.6;
