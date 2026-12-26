import { ImageResponse } from "next/og";
import {
    ICON_PADDING,
    ICON_RADIUS,
    ICON_SIZE,
    LOGO_BAR_GAP,
    LOGO_BAR_WIDTH,
    LOGO_BARS,
    LOGO_WINDOW,
} from "@/constants/brand";
import { ogColors as colors } from "@/themes/og";

export const size = { width: ICON_SIZE, height: ICON_SIZE };
export const contentType = "image/png";

// DESIGN › Logo: three rising bars with a lit window on the tallest.
export default function Icon() {
    return new ImageResponse(
        <div
            style={{
                ...size,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                gap: LOGO_BAR_GAP,
                paddingBottom: ICON_PADDING,
                borderRadius: ICON_RADIUS,
                background: colors.bg,
            }}
        >
            {LOGO_BARS.map((bar, index) => (
                <div
                    key={bar.x}
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        width: LOGO_BAR_WIDTH,
                        height: bar.height,
                        paddingTop: LOGO_WINDOW.offsetTop,
                        background: colors.text,
                    }}
                >
                    {index === LOGO_BARS.length - 1 && (
                        <div
                            style={{
                                width: LOGO_WINDOW.size,
                                height: LOGO_WINDOW.size,
                                borderRadius: LOGO_WINDOW.size / 2,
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
