"use client";

import type { CityData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { moreCount } from "@/lib/visibility";
import { useSettings } from "@/store/settings";

// Repos the caps left out of the city, for the groups currently shown.
export function MoreNote({ data }: { data: CityData }) {
    const showForks = useSettings((state) => state.showForks);
    const showArchived = useSettings((state) => state.showArchived);
    const more = moreCount(data, { showForks, showArchived });
    if (more === 0) return null;
    return (
        <p className="pointer-events-none fixed bottom-4 left-4 rounded-xl border border-border bg-surface px-3 py-2 font-mono text-sm text-text-muted tabular-nums">
            +{formatNumber(more)} more
        </p>
    );
}
