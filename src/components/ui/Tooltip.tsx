import { useEffect, useRef } from "react";
import { TOOLTIP_OFFSET } from "@/constants/ui";
import type { CityData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

export function Tooltip({ repos }: { repos: CityData["repos"] }) {
    const hovered = useSelection((state) => state.hovered);
    const element = useRef<HTMLDivElement>(null);

    // Follows the cursor outside React so moving the mouse doesn't re-render.
    useEffect(() => {
        const onMove = (event: PointerEvent) => {
            element.current?.style.setProperty(
                "translate",
                `${event.clientX + TOOLTIP_OFFSET}px ${event.clientY + TOOLTIP_OFFSET}px`,
            );
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
    }, []);

    const repo = hovered === null ? null : repos[hovered];

    return (
        <div
            ref={element}
            className="pointer-events-none fixed top-0 left-0 rounded-xl border border-border bg-surface-raised px-3 py-2 font-medium font-mono text-sm"
            hidden={!repo}
        >
            {repo?.name}{" "}
            <span className="text-text-muted tabular-nums">
                ★ {formatNumber(repo?.stars ?? 0)}
            </span>
        </div>
    );
}
