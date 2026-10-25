import type { Theme } from "./types";

export const dusk = {
    id: "dusk",
    scene: {
        skyTop: "#2B1E4A",
        skyMid: "#8A4F7D",
        skyHorizon: "#F29C6B",
        sun: "#FFB37A",
        hemiSky: "#C1B3DC",
        hemiGround: "#6A536E",
        fog: "#3A2747",
        islandTop: "#2E2638",
        islandSide: "#1F1A28",
        road: "#1A1622",
        windowLit: "#FFC56B",
        beacon: "#FFE3A3",
        selection: "#FFB547",
        outskirts: "#6E6680",
        label: "#F4EFE8",
        cloud: "#D9B8CF",
    },
} as const satisfies Theme;
