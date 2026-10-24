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

function resetDate(error: unknown): Date | undefined {
    if (error instanceof GraphqlResponseError) {
        const iso = (error.data as RateLimited | null)?.rateLimit?.resetAt;
        if (iso) return new Date(iso);
    }
    const headers =
        (error as { headers?: Record<string, unknown> })?.headers ??
        (error as { response?: { headers?: Record<string, unknown> } })
            ?.response?.headers;
    const reset = Number(headers?.["x-ratelimit-reset"]);
    if (Number.isFinite(reset) && reset > 0) return new Date(reset * 1000);
    const retryAfter = Number(headers?.["retry-after"]);
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
        return new Date(Date.now() + retryAfter * 1000);
    }
    return undefined;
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
