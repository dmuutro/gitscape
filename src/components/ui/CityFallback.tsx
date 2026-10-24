import { TOP_DOWN_VIEW } from "@/constants/navigation";
import { useArrowNavigation } from "@/hooks/useArrowNavigation";
import type { CityData, CityLayout } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useSelection } from "@/store/selection";
import { RepoList } from "./RepoList";

const topDown = () => TOP_DOWN_VIEW;

export function CityFallback({
    data,
    layout,
    loading = false,
}: {
    data: CityData;
    layout?: CityLayout;
    loading?: boolean;
}) {
    const focused = useSelection((state) => state.focused);
    const selected = useSelection((state) => state.selected);
    useArrowNavigation(layout?.matrices, topDown);

    return (
        <div className="absolute inset-0 flex flex-col items-center gap-6 overflow-auto bg-bg px-4 pt-40 pb-8">
            <p className="text-sm text-text-muted">
                {loading
                    ? "Preparing the city… You can browse its repositories below."
                    : "The 3D city is unavailable. You can still browse its repositories."}
            </p>
            {layout && (
                <svg
                    aria-hidden="true"
                    viewBox={`${layout.bounds.minX} ${layout.bounds.minZ} ${layout.bounds.maxX - layout.bounds.minX} ${layout.bounds.maxZ - layout.bounds.minZ}`}
                    className="w-full max-w-xs shrink-0"
                >
                    {data.repos.map((repo, index) => {
                        const m = layout.matrices.subarray(
                            index * 16,
                            index * 16 + 16,
                        );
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
            <RepoList repos={data.repos} visible />
        </div>
    );
}
