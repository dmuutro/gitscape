import { Color } from "three";
import { defaultThemeId, themes } from "@/themes";

export const sceneColors = themes[defaultThemeId].scene;
export const buildingColor = new Color(sceneColors.outskirts);
export const selectionColor = new Color(sceneColors.selection);

export const GROUND_MARGIN = 2;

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
