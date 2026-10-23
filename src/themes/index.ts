import { dusk } from "./dusk";
import type { Theme } from "./types";

export type { SceneTokens, Theme, UiTokens } from "./types";

export const themes = {
    dusk,
} as const satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;

export const defaultThemeId: ThemeId = "dusk";

export function themeCss(): string {
    return Object.values(themes)
        .map((theme: Theme) => {
            const vars = Object.entries(theme.ui)
                .map(([key, value]) => `--ui-${key}:${value};`)
                .join("");
            return `[data-theme="${theme.id}"]{color-scheme:${theme.colorScheme};${vars}}`;
        })
        .join("\n");
}
