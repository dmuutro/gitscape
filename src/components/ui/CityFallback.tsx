import { useMemo } from "react";
import { TOP_DOWN_VIEW } from "@/constants/navigation";
import { useArrowNavigation } from "@/hooks/useArrowNavigation";
import { repoMatrix, repoPositions } from "@/lib/layout/instances";
import type { CityData, CityLayout } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const topDown = () => TOP_DOWN_VIEW;

export function CityFallback({
    data,
    layout,
    shown,
}: {
    data: CityData;
    layout?: CityLayout;
    shown: boolean[];
}) {
    const focused = useSelection((state) => state.focused);
    const selected = useSelection((state) => state.selected);
    const points = useMemo(
        () => (layout ? repoPositions(layout) : undefined),
        [layout],
    );
    useArrowNavigation(points, topDown, shown);

    return (
        <>
            <p className="text-sm text-text-muted">
                The 3D city is unavailable. You can still browse its
                repositories.
            </p>
            {layout && (
                <svg
                    aria-hidden="true"
                    viewBox={`${layout.bounds.minX} ${layout.bounds.minZ} ${layout.bounds.maxX - layout.bounds.minX} ${layout.bounds.maxZ - layout.bounds.minZ}`}
                    className="w-full max-w-xs shrink-0"
                >
                    {data.repos.map((repo, index) => {
                        if (!shown[index]) return null;
                        const m = repoMatrix(layout, index);
                        return (
                            <rect
                                key={repo.name}
                                x={m[12] - m[0] / 2}
                                y={m[14] - m[10] / 2}
                                width={m[0]}
                                height={m[10]}
                                rx={0.1}
                                className={cn(
                                    "fill-text-muted",
                                    (index === focused || index === selected) &&
                                        "fill-accent",
                                )}
                            />
                        );
                    })}
                </svg>
            )}
        </>
    );
}
