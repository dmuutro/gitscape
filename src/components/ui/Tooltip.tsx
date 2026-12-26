import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { TOOLTIP_OFFSET, UI_FAST } from "@/constants/ui";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import type { CityData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const VARIANTS = {
    shown: { opacity: 1, visibility: "visible" },
    hidden: { opacity: 0, transitionEnd: { visibility: "hidden" } },
} as const;

export function Tooltip({ repos }: { repos: CityData["repos"] }) {
    const coarsePointer = useCoarsePointer();
    if (coarsePointer) return null;
    return <MouseTooltip repos={repos} />;
}

function MouseTooltip({ repos }: { repos: CityData["repos"] }) {
    const hovered = useSelection((state) => state.hovered);
    const element = useRef<HTMLDivElement>(null);

    // Follows the cursor outside React so moving the mouse doesn't re-render.
    useEffect(() => {
        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            const tooltip = element.current;
            if (!tooltip) return;
            const x = Math.max(
                TOOLTIP_OFFSET,
                Math.min(
                    event.clientX + TOOLTIP_OFFSET,
                    window.innerWidth - tooltip.offsetWidth - TOOLTIP_OFFSET,
                ),
            );
            const y = Math.max(
                TOOLTIP_OFFSET,
                Math.min(
                    event.clientY + TOOLTIP_OFFSET,
                    window.innerHeight - tooltip.offsetHeight - TOOLTIP_OFFSET,
                ),
            );
            tooltip.style.translate = `${x}px ${y}px`;
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
    }, []);

    const repo = hovered === null ? null : repos[hovered];
    // Keeps the last name while the tooltip fades out.
    const [shown, setShown] = useState(repo);
    if (repo && repo !== shown) setShown(repo);

    return (
        <motion.div
            ref={element}
            initial={false}
            animate={repo ? "shown" : "hidden"}
            variants={VARIANTS}
            transition={{ duration: UI_FAST }}
            aria-hidden={!repo}
            className="pointer-events-none fixed top-0 left-0 max-w-[calc(100vw-2rem)] truncate rounded-xl border border-border bg-surface-raised px-3 py-2 font-medium font-mono text-sm"
        >
            {shown?.name}{" "}
            <span className="text-text-muted tabular-nums">
                ★ {formatNumber(shown?.stars ?? 0)}
            </span>
        </motion.div>
    );
}
