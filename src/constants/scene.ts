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
export const TOUCH_CLICK_SLOP = 10;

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

// Rooftop light on the top repo, in world units. The lamp's top stays below
// the district label (DISTRICT_LABEL_GAP).
export const BEACON_MAST_HEIGHT = 0.9;
export const BEACON_MAST_RADIUS = 0.07;
export const BEACON_LAMP_RADIUS = 0.35;
export const BEACON_HALO_RADIUS = 2.2;
// Smallest radius per unit of camera distance, so big cities seen from afar
// still show it.
export const BEACON_LAMP_MIN_SIZE = 0.005;
export const BEACON_HALO_MIN_SIZE = 0.026;
export const BEACON_HALO_OPACITY = 0.7;
export const BEACON_GLOW = 2.5;

export const ISLAND_DEPTH = 6;
export const ISLAND_CORNER_RADIUS = 6;
// Ground layers sit just above the island top; polygon offset keeps them
// from flickering at a distance.
export const DISTRICT_GROUND_Y = 0.01;
export const DISTRICT_BILLBOARD_NAME = "district-billboard";
export const ROAD_Y = 0.02;
export const DISTRICT_TINT = 0.18;

export const LABEL_FONT_URL = "/fonts/space-grotesk-600.woff";
export const LABEL_FONT_SIZE = 2.5;
// Rough glyph width as a share of font size, to keep labels inside their
// district.
export const LABEL_CHAR_WIDTH = 0.6;
export const LABEL_OUTLINE = 0.08;

export const QUALITY_LEVELS = ["low", "medium", "high"] as const;
export const QUALITY = {
    low: { maxDpr: 1, shadows: false, bloom: false, shadowMapSize: 1024 },
    medium: { maxDpr: 1.5, shadows: true, bloom: false, shadowMapSize: 1024 },
    high: { maxDpr: 2, shadows: true, bloom: true, shadowMapSize: 2048 },
} as const;
// Phones (coarse pointers) start at medium.
export const COARSE_POINTER_QUERY = "(pointer: coarse)";

export const SUN_DIRECTION = [1, 2, 1] as const;
export const FILL_DIRECTION = [-3, 2, -2] as const;
export const SHADOW_BIAS = -0.0005;
export const SHADOW_NORMAL_BIAS = 0.04;

// Vertical, in degrees.
export const CAMERA_FOV = 45;
// Multiples of the city's framing radius.
export const CAMERA_FAR = 12;
export const SKY_NAME = "sky";
export const SKY_RADIUS = 0.9 * CAMERA_FAR;
export const FOG_NEAR = 1.5;
export const FOG_FAR = 5;

// Sky gradient stops by view height (0 = horizon, 1 = straight up).
export const SKY_MID_HEIGHT = 0.18;
export const SKY_TOP_HEIGHT = 0.6;

export const BLOOM_INTENSITY = 0.6;
export const BLOOM_THRESHOLD = 0.9;
export const BLOOM_SMOOTHING = 0.2;

export const tuningDefaults = {
    hemisphereIntensity: HEMISPHERE_INTENSITY,
    sunIntensity: SUN_INTENSITY,
    fillIntensity: FILL_INTENSITY,
    fogNear: FOG_NEAR,
    fogFar: FOG_FAR,
    bloomIntensity: BLOOM_INTENSITY,
    bloomThreshold: BLOOM_THRESHOLD,
};

export const SKY_SEGMENTS = 32;
export const ISLAND_CURVE_SEGMENTS = 8;
export const SHADOW_NEAR = 0.1;

// Reveal (ARCHITECTURE › Rendering): building i starts at
// order × REVEAL_STAGGER_MS and rises over REVEAL_RISE_MS with back.out(1.4).
export const REVEAL_STAGGER_MS = 1200;
export const REVEAL_RISE_MS = 300;
export const REVEAL_MS = REVEAL_STAGGER_MS + REVEAL_RISE_MS;
export const REVEAL_OVERSHOOT = 1.4;

// Intro camera: starts this much farther out, higher (smaller polar angle)
// and swung around, then flies to the framed view (DESIGN `camera` 0.8–1.6 s).
export const INTRO_MS = 1400;
export const INTRO_DISTANCE = 2.2;
export const INTRO_POLAR = 0.55;
export const INTRO_SWING = -0.7;

export const FLY_TO_MS = 1000;
export const FLY_TO_PADDING = 1.25;
export const HOVER_MS = 150;
export const SELECTION_MS = 250;

// Keep index hand-off brief when rapidly navigating the repo list.
export const HIGHLIGHT_OUT_MS = 40;
