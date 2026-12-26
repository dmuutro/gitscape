import "server-only";
import { NextResponse } from "next/server";
import { FetchError, parseFetchError } from "./errors";

export function errorResponse(
    error: unknown,
    now = Date.now(),
): NextResponse<{ error: string }> {
    if (!(error instanceof FetchError)) console.error("city", error);
    const { reason, resetAt } = parseFetchError(error);
    switch (reason) {
        case "not-found":
        case "organization":
            return NextResponse.json({ error: reason }, { status: 404 });
        case "rate-limited": {
            const headers: Record<string, string> = {};
            if (resetAt) {
                const seconds = Math.max(
                    1,
                    Math.ceil((new Date(resetAt).getTime() - now) / 1000),
                );
                headers["Retry-After"] = String(seconds);
            }
            return NextResponse.json(
                { error: reason },
                { status: 429, headers },
            );
        }
        case "ip-rate-limited":
            return NextResponse.json({ error: reason }, { status: 429 });
        case "busy":
        case "redis-down":
            return NextResponse.json({ error: reason }, { status: 503 });
        default:
            return NextResponse.json({ error: "github-down" }, { status: 502 });
    }
}
