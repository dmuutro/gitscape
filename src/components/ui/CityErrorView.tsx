"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { FetchErrorPayload } from "@/lib/city/errors";
import { errorCopy } from "./errorCopy";
import { MessageScreen } from "./MessageScreen";

export function CityErrorView({
    failure,
    username,
    retry,
}: {
    failure: FetchErrorPayload;
    username?: string;
    retry?: () => void;
}) {
    const router = useRouter();
    const { heading, detail, canRetry } = errorCopy(failure);

    return (
        <MessageScreen username={username} title={heading} detail={detail}>
            {canRetry && (
                <Button
                    type="button"
                    onClick={retry ?? (() => router.refresh())}
                    className="h-10 px-4"
                >
                    Try again
                </Button>
            )}
        </MessageScreen>
    );
}
