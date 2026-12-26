import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { MotionProvider } from "@/components/ui/MotionProvider";
import {
    DEFAULT_SITE_URL,
    SITE_DESCRIPTION,
    SITE_TITLE,
} from "@/constants/brand";
import { defaultThemeId } from "@/themes";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
    variable: "--font-space-grotesk",
    subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
    variable: "--font-jetbrains-mono",
    subsets: ["latin"],
});

function resolveMetadataBase(): URL {
    const raw = process.env.NEXT_PUBLIC_SITE_URL;
    if (raw) {
        try {
            return new URL(raw);
        } catch {
            // Fall back to default URL when env value is malformed.
        }
    }
    return new URL(DEFAULT_SITE_URL);
}

export const metadata: Metadata = {
    metadataBase: resolveMetadataBase(),
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    openGraph: {
        type: "website",
        siteName: SITE_TITLE,
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        url: "/",
    },
    twitter: {
        card: "summary_large_image",
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
    },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            data-theme={defaultThemeId}
            className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
        >
            <body>
                <MotionProvider>{children}</MotionProvider>
            </body>
        </html>
    );
}
