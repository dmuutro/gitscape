"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/ui/TopBar";
import type { FetchErrorPayload } from "@/lib/city/errors";
import { errorCopy } from "./errorCopy";

export function CityErrorView({
    failure,
    username,
    reset,
}: {
    failure: FetchErrorPayload;
    username?: string;
    reset?: () => void;
}) {
    const router = useRouter();
    const { heading, detail, canRetry } = errorCopy(failure);

    return (
        <main className="flex h-full flex-col items-center justify-center gap-4 bg-bg px-4 text-center">
            <TopBar username={username} />
            <div className="flex flex-col gap-1">
                <h1 className="font-semibold text-xl">{heading}</h1>
                <p className="text-sm text-text-muted">{detail}</p>
            </div>
            {canRetry && (
                <Button
                    type="button"
                    onClick={reset ?? (() => router.refresh())}
                    className="h-10 px-4"
                >
                    Try again
                </Button>
            )}
        </main>
    );
}
