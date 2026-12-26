import { ImageResponse } from "next/og";
import { ogColors as colors } from "@/themes/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

const BAR_HEIGHTS = [8, 14, 22];

// DESIGN › Logo: three rising bars with a lit window on the tallest.
export default function Icon() {
    return new ImageResponse(
        <div
            style={{
                ...size,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                gap: 2,
                paddingBottom: 5,
                borderRadius: 7,
                background: colors.bg,
            }}
        >
            {BAR_HEIGHTS.map((height, index) => (
                <div
                    key={height}
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        width: 6,
                        height,
                        paddingTop: 3,
                        background: colors.text,
                    }}
                >
                    {index === BAR_HEIGHTS.length - 1 && (
                        <div
                            style={{
                                width: 4,
                                height: 4,
                                borderRadius: 2,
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
