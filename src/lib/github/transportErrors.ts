import { GraphqlResponseError } from "@octokit/graphql";
import { FetchError } from "@/lib/city/errors";
import type { RateLimited } from "./types";

// Unknown logins and deleted repos come back as NOT_FOUND errors next to
// otherwise usable data.
export function notFoundData(error: unknown): unknown {
    if (
        error instanceof GraphqlResponseError &&
        error.errors?.every((e) => e.type === "NOT_FOUND")
    ) {
        return error.data;
    }
    return undefined;
}

// 5xx responses, network TypeErrors, and GraphQL errors without a type, which
// is how GitHub reports query timeouts.
export function isRetryable(error: unknown): boolean {
    if (error instanceof GraphqlResponseError) {
        return error.errors?.some((e) => !e.type) ?? false;
    }
    if (error instanceof TypeError) return true;
    return (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        Number(error.status) >= 500
    );
}

function responseHeaders(error: unknown): Record<string, unknown> {
    const { headers, response } = (error ?? {}) as {
        headers?: Record<string, unknown>;
        response?: { headers?: Record<string, unknown> };
    };
    return headers ?? response?.headers ?? {};
}

// Secondary limits send `retry-after` next to the primary limit's reset time,
// so it wins over `x-ratelimit-reset`.
function resetDate(error: unknown): Date | undefined {
    if (error instanceof GraphqlResponseError) {
        const iso = (error.data as RateLimited | null)?.rateLimit?.resetAt;
        if (iso) return new Date(iso);
    }
    const headers = responseHeaders(error);
    const retryAfter = Number(headers["retry-after"]);
    if (retryAfter > 0) return new Date(Date.now() + retryAfter * 1000);
    // Sent with every response; it only explains a failure once nothing is left.
    if (Number(headers["x-ratelimit-remaining"]) > 0) return undefined;
    const reset = Number(headers["x-ratelimit-reset"]);
    return reset > 0 ? new Date(reset * 1000) : undefined;
}

export function toFetchError(error: unknown): FetchError {
    if (error instanceof FetchError) return error;
    const isGraphqlRateLimited =
        error instanceof GraphqlResponseError &&
        error.errors?.some((e) => e.type === "RATE_LIMITED");
    const status =
        typeof error === "object" && error !== null && "status" in error
            ? Number(error.status)
            : undefined;
    const resetAt = resetDate(error);
    if (
        isGraphqlRateLimited ||
        status === 429 ||
        (status === 403 && resetAt !== undefined)
    ) {
        return new FetchError("rate-limited", resetAt);
    }
    return new FetchError("github-down");
}
