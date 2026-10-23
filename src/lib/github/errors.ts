export class FetchError extends Error {
    name = "FetchError";

    constructor(readonly reason: "not-found" | "organization") {
        super(reason);
    }
}
