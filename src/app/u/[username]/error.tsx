"use client";

import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/ui/TopBar";
import { type FetchErrorPayload, parseFetchError } from "@/lib/github/errors";
import { formatTime } from "@/lib/utils";

function errorCopy({ reason, resetAt }: FetchErrorPayload): {
    heading: string;
    detail: string;
    canRetry: boolean;
} {
    switch (reason) {
        case "organization":
            return {
                heading: "Orgs aren't supported yet",
                detail: "Enter a personal GitHub username instead.",
                canRetry: false,
            };
        case "rate-limited": {
            const when = resetAt
                ? `try again at ${formatTime(new Date(resetAt))}`
                : "try again in a few minutes";
            return {
                heading: `GitHub rate limit reached — ${when}`,
                detail: "GitHub limits how many profiles we can fetch per hour.",
                canRetry: true,
            };
        }
        case "ip-rate-limited":
            return {
                heading: "Too many requests, try again in a minute",
                detail: "You've fetched several cities in a row.",
                canRetry: true,
            };
        case "busy":
            return {
                heading: "Busy, try again",
                detail: "This city is taking longer than usual to build.",
                canRetry: true,
            };
        case "redis-down":
            return {
                heading: "Temporarily unavailable",
                detail: "Our cache is unreachable right now. Try again shortly.",
                canRetry: true,
            };
        default:
            return {
                heading: "GitHub is unreachable right now",
                detail: "Something went wrong while talking to GitHub.",
                canRetry: true,
            };
    }
}

export default function CityError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const { heading, detail, canRetry } = errorCopy(parseFetchError(error));

    return (
        <main className="flex h-full flex-col items-center justify-center gap-4 bg-bg px-4 text-center">
            <TopBar />
            <div className="flex flex-col gap-1">
                <h1 className="font-semibold text-xl">{heading}</h1>
                <p className="text-sm text-text-muted">{detail}</p>
            </div>
            {canRetry && (
                <Button type="button" onClick={reset} className="h-10 px-4">
                    Try again
                </Button>
            )}
        </main>
    );
}
