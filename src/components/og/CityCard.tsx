import { OG_HEIGHT, OG_WIDTH } from "@/constants/sharing";
import { ogStats } from "@/lib/og";
import type { CityData } from "@/lib/types";
import { ogColors as colors } from "@/themes/og";

export function CityCard({
    data,
    avatar,
}: {
    data: CityData | null;
    avatar?: string;
}) {
    const stats = data ? ogStats(data) : null;
    return (
        <div
            style={{
                width: OG_WIDTH,
                height: OG_HEIGHT,
                display: "flex",
                flexDirection: "column",
                background: colors.bg,
                color: colors.text,
                padding: 64,
                fontFamily: "sans-serif",
            }}
        >
            <div
                style={{ display: "flex", fontSize: 30, color: colors.accent }}
            >
                gitscape
            </div>
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 24,
                    marginTop: 32,
                }}
            >
                {avatar && (
                    // biome-ignore lint/performance/noImgElement: Satori renders image data, not a browser DOM.
                    <img
                        alt=""
                        src={avatar}
                        width={96}
                        height={96}
                        style={{ borderRadius: 48 }}
                    />
                )}
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            fontSize: data
                                ? data.user.login.length > 25
                                    ? 36
                                    : 52
                                : 64,
                        }}
                    >
                        {data
                            ? `@${data.user.login}`
                            : "Your GitHub, as a city."}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            fontSize: 26,
                            color: colors.muted,
                        }}
                    >
                        {stats
                            ? `${stats.repos.toLocaleString("en-US")} repos · ${stats.stars.toLocaleString("en-US")} stars in this city`
                            : "Explore a miniature city built from public repositories."}
                    </div>
                </div>
            </div>
            <div
                style={{
                    display: "flex",
                    flex: 1,
                    alignItems: "flex-end",
                    gap: 8,
                    marginTop: 24,
                    borderBottom: `3px solid ${colors.accent}`,
                }}
            >
                {(stats?.skyline.length
                    ? stats.skyline
                    : [45, 80, 120, 65, 180, 100, 145, 90, 200, 130, 60, 110]
                ).map((height, index) => (
                    <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: static server image with no reconciliation.
                        key={`building-${index}`}
                        style={{
                            display: "flex",
                            flex: 1,
                            height,
                            background:
                                index % 3 === 0
                                    ? colors.accent
                                    : colors.surface,
                        }}
                    />
                ))}
            </div>
        </div>
    );
}
