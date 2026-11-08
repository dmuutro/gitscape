import { ImageResponse } from "next/og";
import { CityCard } from "@/components/og/CityCard";
import {
    OG_AVATAR_TIMEOUT_MS,
    OG_CACHE_SECONDS,
    OG_HEIGHT,
    OG_WIDTH,
} from "@/constants/sharing";
import { getCachedCity } from "@/lib/city/getCachedCity";
import { safeAvatarUrl } from "@/lib/og";

async function readAvatar(raw: string) {
    const url = safeAvatarUrl(raw);
    if (!url) return undefined;
    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(OG_AVATAR_TIMEOUT_MS),
            redirect: "error",
        });
        const type = response.headers.get("content-type")?.split(";")[0];
        if (
            !response.ok ||
            !type ||
            !["image/png", "image/jpeg", "image/webp"].includes(type)
        )
            return undefined;
        return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
    } catch {
        return undefined;
    }
}

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ username: string }> },
) {
    const { username } = await params;
    const data = await getCachedCity(username);
    const avatar = data ? await readAvatar(data.user.avatarUrl) : undefined;
    return new ImageResponse(<CityCard data={data} avatar={avatar} />, {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        headers: {
            "Cache-Control": `public, max-age=${OG_CACHE_SECONDS}, s-maxage=${OG_CACHE_SECONDS}`,
        },
    });
}
