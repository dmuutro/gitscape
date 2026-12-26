import { ImageResponse } from "next/og";
import {
    APPLE_ICON_PADDING,
    APPLE_ICON_SCALE,
    APPLE_ICON_SIZE,
    LOGO_BAR_GAP,
    LOGO_BAR_WIDTH,
    LOGO_BARS,
    LOGO_WINDOW,
} from "@/constants/brand";
import { ogColors as colors } from "@/themes/og";

export const size = { width: APPLE_ICON_SIZE, height: APPLE_ICON_SIZE };
export const contentType = "image/png";

// Full-bleed background so iOS applies its own corner mask cleanly.
export default function AppleIcon() {
    const windowSize = LOGO_WINDOW.size * APPLE_ICON_SCALE;

    return new ImageResponse(
        <div
            style={{
                ...size,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                gap: LOGO_BAR_GAP * APPLE_ICON_SCALE,
                paddingBottom: APPLE_ICON_PADDING,
                background: colors.bg,
            }}
        >
            {LOGO_BARS.map((bar, index) => (
                <div
                    key={bar.x}
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        width: LOGO_BAR_WIDTH * APPLE_ICON_SCALE,
                        height: bar.height * APPLE_ICON_SCALE,
                        paddingTop: LOGO_WINDOW.offsetTop * APPLE_ICON_SCALE,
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
        </div>,
        size,
    );
}
