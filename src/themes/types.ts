/** DOM UI colors. Each key becomes a `--ui-<key>` CSS variable. */
export type UiTokens = {
    bg: string;
    surface: string;
    "surface-raised": string;
    border: string;
    text: string;
    "text-muted": string;
    accent: string;
    "accent-hover": string;
    "accent-fg": string;
    danger: string;
};

/** 3D scene colors, read by scene components from the store. */
export type SceneTokens = {
    skyTop: string;
    skyMid: string;
    skyHorizon: string;
    sun: string;
    hemiSky: string;
    hemiGround: string;
    fog: string;
    islandTop: string;
    islandSide: string;
    road: string;
    windowLit: string;
    beacon: string;
    selection: string;
    outskirts: string;
};

export type Theme = {
    id: string;
    colorScheme: "dark" | "light";
    ui: UiTokens;
    scene: SceneTokens;
};
