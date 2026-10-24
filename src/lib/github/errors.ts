import { z } from "zod";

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

export const fetchErrorPayloadSchema = z.object({
    reason: z.enum(fetchErrorReasons),
    resetAt: z.iso.datetime().optional(),
});

export type FetchErrorPayload = z.infer<typeof fetchErrorPayloadSchema>;

export class FetchError extends Error {
    name = "FetchError";

    constructor(
        readonly reason: FetchErrorReason,
        readonly resetAt?: Date,
    ) {
        super(
            JSON.stringify({
                reason,
                resetAt: resetAt?.toISOString(),
            } satisfies FetchErrorPayload),
        );
    }
}

export function parseFetchError(error: unknown): FetchErrorPayload {
    if (error instanceof FetchError) {
        return {
            reason: error.reason,
            resetAt: error.resetAt?.toISOString(),
        };
    }
    if (error instanceof Error) {
        try {
            const parsed = fetchErrorPayloadSchema.safeParse(
                JSON.parse(error.message),
            );
            if (parsed.success) return parsed.data;
        } catch {
            // Fall through to generic github-down.
        }
    }
    return { reason: "github-down" };
}
