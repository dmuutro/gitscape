export type FetchErrorReason =
    | "not-found"
    | "organization"
    | "rate-limited"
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
