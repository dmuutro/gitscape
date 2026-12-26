// DESIGN › Logo: three bars of rising height with an amber dot (lit window)
// on the tallest bar. All dimensions are in icon viewBox units (22×22).
export const LOGO_VIEWBOX_SIZE = 22;
export const LOGO_BAR_WIDTH = 6;
export const LOGO_BAR_GAP = 2;
export const LOGO_BARS = [
    { x: 0, height: 8 },
    { x: 8, height: 14 },
    { x: 16, height: 22 },
] as const;

export const LOGO_WINDOW = {
    size: 4,
    offsetTop: 3,
} as const;

export const ICON_SIZE = 32;
export const ICON_PADDING = 5;
export const ICON_RADIUS = 7;

export const APPLE_ICON_SIZE = 180;
export const APPLE_ICON_SCALE = 5;
export const APPLE_ICON_PADDING = 35;

export const LANDING_OG_LOGO_SCALE = 3;

export const SITE_TITLE = "gitscape";
export const SITE_DESCRIPTION =
    "Type a GitHub username and fly into a 3D city built from their repos.";
export const LANDING_TAGLINE = "Your GitHub, as a city.";
export const DEFAULT_SITE_URL = "http://localhost:3000";

export type SkylineBar = {
    height: number;
    accent?: boolean;
    window?: boolean;
};

// Stylized flat 2D skyline silhouette for the landing OG card.
export const LANDING_OG_SKYLINE: readonly SkylineBar[] = [
    { height: 48 },
    { height: 92 },
    { height: 64 },
    { height: 136, window: true },
    { height: 82 },
    { height: 168, accent: true, window: true },
    { height: 112 },
    { height: 214, window: true },
    { height: 96 },
    { height: 148 },
    { height: 76 },
    { height: 192, accent: true, window: true },
    { height: 124 },
    { height: 88 },
    { height: 158, window: true },
    { height: 68 },
    { height: 118 },
    { height: 184, accent: true, window: true },
    { height: 102 },
    { height: 58 },
];
