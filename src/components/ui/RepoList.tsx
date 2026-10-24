import type { CityData } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const optionId = (index: number) => `repo-option-${index}`;

// Hidden for screen readers next to the 3D city; shown as the city itself
// when there is no WebGL.
export function RepoList({
    repos,
    visible = false,
}: {
    repos: CityData["repos"];
    visible?: boolean;
}) {
    const focused = useSelection((state) => state.focused);
    const selected = useSelection((state) => state.selected);

    return (
        <div
            role="listbox"
            tabIndex={0}
            aria-label={`Repositories (${repos.length})`}
            aria-activedescendant={
                focused === null ? undefined : optionId(focused)
            }
            className={
                visible
                    ? "flex w-full max-w-sm flex-col rounded-2xl border border-border bg-surface p-2"
                    : "sr-only"
            }
            onFocus={() => {
                if (repos.length === 0) return;
                useSelection.setState((state) => ({
                    focused: state.focused ?? state.selected ?? 0,
                }));
            }}
        >
            {repos.map((repo, index) => (
                // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled for the whole list by KeyboardShortcuts.
                <div
                    key={repo.name}
                    id={optionId(index)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === selected}
                    aria-label={`${repo.name}, ${formatNumber(repo.stars)} stars, ${repo.language?.name ?? "no language"}`}
                    onClick={() =>
                        useSelection.setState({
                            selected: index,
                            focused: index,
                        })
                    }
                    className={cn(
                        "flex cursor-pointer justify-between gap-4 rounded-xl px-3 py-2 hover:bg-surface-raised",
                        index === focused && "bg-surface-raised",
                        index === selected && "text-accent",
                    )}
                >
                    <span className="font-mono">{repo.name}</span>
                    <span className="font-mono text-text-muted tabular-nums">
                        ★ {formatNumber(repo.stars)}
                    </span>
                </div>
            ))}
        </div>
    );
}
