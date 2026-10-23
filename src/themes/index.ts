import { dusk } from "./dusk";
import type { Theme } from "./types";

export type { SceneTokens, Theme, UiTokens } from "./types";

/** Adding a theme = one new file + one line here. */
export const themes = {
    dusk,
} as const satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;

export const defaultThemeId: ThemeId = "dusk";

/** One `[data-theme="<id>"]` rule per theme, defining its `--ui-*` variables. */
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
