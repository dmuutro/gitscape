import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "gitscape",
    description:
        "Type a GitHub username and fly into a 3D city built from their repos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
