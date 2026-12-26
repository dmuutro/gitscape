"use client";

import type { CityData } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { type Filters, moreCount } from "@/lib/visibility";
import { useSettings } from "@/store/settings";

// Repos the caps left out of the city, for the groups currently shown.
// `inline` puts it in the page flow (the no-WebGL fallback) instead of
// floating over the city.
export function MoreNote({
    data,
    inline = false,
    filters,
}: {
    data: CityData;
    inline?: boolean;
    // Replaces the saved filters when given (the landing demo).
    filters?: Filters;
}) {
    const showForks = useSettings((state) => state.showForks);
    const showArchived = useSettings((state) => state.showArchived);
    const more = moreCount(data, filters ?? { showForks, showArchived });
    if (more === 0) return null;
    return (
        <p
            className={cn(
                "rounded-xl border border-border bg-surface px-3 py-2 font-mono text-sm text-text-muted tabular-nums",
                !inline &&
                    "pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4",
            )}
        >
            +{formatNumber(more)} more
        </p>
    );
}

// Shown when every repo in the city is hidden by the filters, e.g. an
// account with only forks.
export function AllHiddenNote({ count }: { count: number }) {
    return (
        <p
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-4 top-1/2 mx-auto max-w-sm -translate-y-1/2 rounded-2xl border border-border bg-surface p-4 text-center text-sm"
        >
            All {formatNumber(count)} repos here are forks or archived. Show
            them from the ⋯ menu.
        </p>
    );
}
