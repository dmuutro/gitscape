import type { Theme } from "./types";

/** Default theme. Values from docs/DESIGN.md › Dusk Theme. */
export const dusk = {
    id: "dusk",
    colorScheme: "dark",
    ui: {
        bg: "#0E0B16",
        surface: "#17131F",
        "surface-raised": "#201B2B",
        border: "#2C2638",
        text: "#F4EFE8",
        "text-muted": "#A59DB3",
        accent: "#FFB547",
        "accent-hover": "#FFC772",
        "accent-fg": "#1A1206",
        danger: "#FF6B6B",
    },
    scene: {
        skyTop: "#2B1E4A",
        skyMid: "#8A4F7D",
        skyHorizon: "#F29C6B",
        sun: "#FFB37A",
        hemiSky: "#6B5B95",
        hemiGround: "#2A1E2E",
        fog: "#3A2747",
        islandTop: "#2E2638",
        islandSide: "#1F1A28",
        road: "#1A1622",
        windowLit: "#FFC56B",
        beacon: "#FFE3A3",
        selection: "#FFB547",
        outskirts: "#6E6680",
    },
} as const satisfies Theme;
