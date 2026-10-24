export type FetchErrorReason =
    | "not-found"
    | "organization"
    | "rate-limited"
    | "ip-rate-limited"
    | "busy"
    | "redis-down"
    | "github-down";

export class FetchError extends Error {
    name = "FetchError";

    constructor(
        readonly reason: FetchErrorReason,
        readonly resetAt?: Date,
    ) {
        super(reason);
    }
}
