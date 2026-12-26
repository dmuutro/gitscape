import type { ReactNode } from "react";
import { TopBar } from "./TopBar";

// A full page with one message instead of a city. `art` sits above the text,
// `children` (actions) below it.
export function MessageScreen({
    username,
    title,
    detail,
    art,
    children,
}: {
    username?: string;
    title: string;
    detail: string;
    art?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <>
            <TopBar username={username} />
            <main className="flex h-full flex-col items-center justify-center gap-6 bg-bg px-4 pt-24 pb-8 text-center sm:pt-20">
                {art}
                <div className="flex flex-col gap-1">
                    <h1 className="font-semibold text-xl">{title}</h1>
                    <p className="text-sm text-text-muted">{detail}</p>
                </div>
                {children}
            </main>
        </>
    );
}
