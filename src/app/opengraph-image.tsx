import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
    LANDING_OG_LOGO_SCALE,
    LANDING_OG_SKYLINE,
    LANDING_TAGLINE,
    LOGO_BAR_GAP,
    LOGO_BAR_WIDTH,
    LOGO_BARS,
    LOGO_WINDOW,
    SITE_DESCRIPTION,
    SITE_TITLE,
} from "@/constants/brand";
import { OG_HEIGHT, OG_WIDTH } from "@/constants/sharing";
import { ogColors as colors } from "@/themes/og";

export const alt = `${SITE_TITLE} — ${LANDING_TAGLINE}`;
export const size = { width: OG_WIDTH, height: OG_HEIGHT };
export const contentType = "image/png";

async function loadWordmarkFont(): Promise<Buffer | null> {
    try {
        return await readFile(
            join(process.cwd(), "public/fonts/space-grotesk-600.woff"),
        );
    } catch {
        return null;
    }
}

export default async function OpengraphImage() {
    const fontData = await loadWordmarkFont();
    const scale = LANDING_OG_LOGO_SCALE;
    const windowSize = LOGO_WINDOW.size * scale;

    return new ImageResponse(
        <div
            style={{
                width: OG_WIDTH,
                height: OG_HEIGHT,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                background: colors.bg,
                color: colors.text,
                padding: "64px 64px 56px",
                fontFamily: fontData ? "Space Grotesk" : "sans-serif",
            }}
        >
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 28,
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 20,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "flex-end",
                            gap: LOGO_BAR_GAP * scale,
                        }}
                    >
                        {LOGO_BARS.map((bar, index) => (
                            <div
                                key={bar.x}
                                style={{
                                    display: "flex",
                                    justifyContent: "center",
                                    width: LOGO_BAR_WIDTH * scale,
                                    height: bar.height * scale,
                                    paddingTop: LOGO_WINDOW.offsetTop * scale,
                                    background: colors.text,
                                }}
                            >
                                {index === LOGO_BARS.length - 1 && (
                                    <div
                                        style={{
                                            width: windowSize,
                                            height: windowSize,
                                            borderRadius: windowSize / 2,
                                            background: colors.accent,
                                        }}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            fontSize: 72,
                            fontWeight: 600,
                            lineHeight: 1,
                            letterSpacing: -2,
                            color: colors.text,
                        }}
                    >
                        {SITE_TITLE}
                    </div>
                </div>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            fontSize: 38,
                            fontWeight: 600,
                            color: colors.text,
                        }}
                    >
                        {LANDING_TAGLINE}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            fontSize: 24,
                            color: colors.muted,
                        }}
                    >
                        {SITE_DESCRIPTION}
                    </div>
                </div>
            </div>
            <div
                style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 12,
                    borderBottom: `3px solid ${colors.accent}`,
                }}
            >
                {LANDING_OG_SKYLINE.map((bar, index) => (
                    <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: static server image with no reconciliation.
                        key={`bar-${index}`}
                        style={{
                            display: "flex",
                            flex: 1,
                            justifyContent: "center",
                            height: bar.height,
                            paddingTop: 14,
                            background: bar.accent
                                ? colors.accent
                                : colors.surface,
                        }}
                    >
                        {bar.window && (
                            <div
                                style={{
                                    width: 10,
                                    height: 10,
                                    borderRadius: 5,
                                    background: bar.accent
                                        ? colors.bg
                                        : colors.accent,
                                }}
                            />
                        )}
                    </div>
                ))}
            </div>
        </div>,
        {
            ...size,
            fonts: fontData
                ? [
                      {
                          name: "Space Grotesk",
                          data: fontData,
                          style: "normal",
                          weight: 600,
                      },
                  ]
                : undefined,
        },
    );
}
