import { dusk } from "./dusk";
import type { Theme } from "./types";

export type { SceneTokens, Theme, UiTokens } from "./types";

export const themes = {
    dusk,
} as const satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;

export const defaultThemeId: ThemeId = "dusk";

export const sceneColors = themes[defaultThemeId].scene;
export const uiColors = themes[defaultThemeId].ui;
