export const fetchErrorReasons = [
    "not-found",
    "organization",
    "rate-limited",
    "ip-rate-limited",
    "busy",
    "redis-down",
    "github-down",
] as const;

export type FetchErrorReason = (typeof fetchErrorReasons)[number];

export type FetchErrorPayload = {
    reason: FetchErrorReason;
    resetAt?: string;
};

export class FetchError extends Error {
    name = "FetchError";

    constructor(
        readonly reason: FetchErrorReason,
        readonly resetAt?: Date,
    ) {
        super(reason);
    }
}

export function parseFetchError(error: unknown): FetchErrorPayload {
    if (error instanceof FetchError) {
        return {
            reason: error.reason,
            resetAt: error.resetAt?.toISOString(),
        };
    }
    return { reason: "github-down" };
}
