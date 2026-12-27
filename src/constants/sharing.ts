export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_BUILDING_COUNT = 36;
export const OG_CACHE_SECONDS = 300;
export const OG_AVATAR_TIMEOUT_MS = 1500;

export const POSTCARD_FORMATS = {
    landscape: {
        width: 1920,
        height: 1080,
        label: "Landscape",
        dimensions: "1920×1080",
    },
    portrait: {
        width: 1080,
        height: 1350,
        label: "Portrait",
        dimensions: "1080×1350",
    },
} as const;

// Framed 3/4 overview camera angles (radians) and sphere-fit breathing room.
export const POSTCARD_AZIMUTH = Math.PI / 4;
// Any lower and slivers of horizon cut into the top corners in landscape.
export const POSTCARD_POLAR = (52 * Math.PI) / 180;
export const POSTCARD_FIT_PADDING = 1.12;
export const POSTCARD_MULTISAMPLING = 4;

// Subtle miniature tilt-shift blur for postcard mode. Measured from the image
// center (1 = edge): sharp up to `focusArea - feather`, so the city stays crisp.
export const POSTCARD_TILT_SHIFT = {
    offset: 0,
    rotation: 0,
    focusArea: 0.95,
    feather: 0.35,
    resolutionScale: 0.5,
} as const;

// Bottom-left stats card layout, scaled from a 1920px reference width.
export const POSTCARD_OVERLAY = {
    referenceWidth: 1920,
    minScale: 0.72,
    margin: 48,
    paddingX: 28,
    paddingY: 24,
    radius: 16,
    borderWidth: 1.5,
    surfaceAlpha: 0.92,
    logoSize: 28,
    logoGap: 10,
    rowGap: 14,
    statGap: 24,
    wordmarkSize: 20,
    usernameSize: 30,
    statValueSize: 20,
    statLabelSize: 13,
    statLabelGap: 4,
} as const;
