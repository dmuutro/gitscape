import type { Metadata } from "next";
import { OG_HEIGHT, OG_WIDTH } from "@/constants/sharing";

export function cityMetadata(siteUrl: string, login: string): Metadata {
    const base = new URL(siteUrl);
    const title = `@${login} · gitscape`;
    const description = `Explore @${login}'s GitHub repositories as a miniature 3D city.`;
    const url = new URL(`/u/${encodeURIComponent(login)}`, base).href;
    const image = new URL(`/api/og/${encodeURIComponent(login)}`, base).href;
    const alt = `@${login}'s GitHub city on gitscape`;
    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
            type: "website",
            siteName: "gitscape",
            title,
            description,
            url,
            images: [{ url: image, width: OG_WIDTH, height: OG_HEIGHT, alt }],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [{ url: image, alt }],
        },
    };
}
