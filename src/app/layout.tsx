import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { MotionProvider } from "@/components/ui/MotionProvider";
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

export const metadata: Metadata = {
    title: "gitscape",
    description:
        "Type a GitHub username and fly into a 3D city built from their repos.",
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
