import type { FetchErrorPayload } from "@/lib/city/errors";
import { formatTime } from "@/lib/utils";

export function errorCopy({ reason, resetAt }: FetchErrorPayload): {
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
                ? `try again at ${formatTime(new Date(resetAt))} UTC`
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
