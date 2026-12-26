export const TOOLTIP_OFFSET = 12;

// Elements whose keys are their own: typing fields, open menus and popovers,
// then those plus buttons and links.
export const EDITABLE = "input, textarea, select, [contenteditable]";
export const POPUP = '[role="menu"], [role="dialog"]';
export const INTERACTIVE = `a, button, ${EDITABLE}, ${POPUP}`;

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const SETTINGS_STORAGE_KEY = "gitscape:settings";

export const LOADING_LABELS = {
    fetch: "Surveying land…",
    layout: "Laying out streets…",
    upload: "Raising towers…",
} as const;
// How long the clouds take to part once the city is drawn.
export const CLOUD_PART_MS = 900;

// Banks drift down past the viewer (the camera rising), each looping on its
// own period; negative delays start them mid-flight. `minHeight` keeps them
// large on tall screens.
export const CLOUD_BANKS = [
    {
        top: "2%",
        left: "-24%",
        width: "72%",
        minHeight: "16vh",
        opacity: 0.45,
        period: 16,
        delay: -3,
        exit: "-30%",
    },
    {
        top: "14%",
        left: "56%",
        width: "66%",
        minHeight: "15vh",
        opacity: 0.55,
        period: 13,
        delay: -9,
        exit: "30%",
    },
    {
        top: "34%",
        left: "-30%",
        width: "76%",
        minHeight: "18vh",
        opacity: 0.7,
        period: 14,
        delay: -6,
        exit: "-35%",
    },
    {
        top: "48%",
        left: "54%",
        width: "72%",
        minHeight: "17vh",
        opacity: 0.8,
        period: 12,
        delay: -1,
        exit: "35%",
    },
] as const;

// A still bank along the bottom edge so tall screens never show bare sky
// there. Its height is fixed; the cloud is cropped to fill it.
export const CLOUD_BASE = { height: "30vh", opacity: 0.9 } as const;

// DESIGN › Motion, in seconds as Motion expects them.
export const UI_FAST = 0.15;
export const UI_BASE = 0.25;
export const UI_SLOW = 0.5;
export const UI_EASE = [0.22, 1, 0.36, 1] as const;
export const PANEL_SLIDE = 8;
export const BOTTOM_SHEET_DISMISS_PX = 80;

// The landing search hands its box to the top bar only if the next page
// mounts soon enough to read as one movement.
export const SEARCH_MORPH_TTL_MS = 2000;
