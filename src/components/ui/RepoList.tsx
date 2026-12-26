import { useEffect, useRef } from "react";
import type { CityData } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const optionId = (index: number) => `repo-option-${index}`;

// Hidden for screen readers next to the 3D city; shown as the city itself
// when there is no WebGL.
export function RepoList({
    repos,
    shown,
    visible = false,
}: {
    repos: CityData["repos"];
    // Per repo: not hidden by the filters.
    shown: boolean[];
    visible?: boolean;
}) {
    const focused = useSelection((state) => state.focused);
    const selected = useSelection((state) => state.selected);
    const list = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!visible || focused === null) return;
        list.current
            ?.querySelector(`#${optionId(focused)}`)
            ?.scrollIntoView({ block: "nearest" });
    }, [visible, focused]);

    return (
        <div
            ref={list}
            role="listbox"
            tabIndex={0}
            aria-label={`Repositories (${shown.filter(Boolean).length})`}
            aria-activedescendant={
                focused !== null && shown[focused]
                    ? optionId(focused)
                    : undefined
            }
            className={
                visible
                    ? "flex w-full max-w-sm flex-col rounded-2xl border border-border bg-surface p-2 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                    : "sr-only"
            }
            onFocus={() => {
                const first = shown.indexOf(true);
                if (first === -1) return;
                useSelection.setState((state) => ({
                    focused: state.focused ?? state.selected ?? first,
                }));
            }}
        >
            {repos.map((repo, index) =>
                !shown[index] ? null : (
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
                            "flex scroll-mt-20 cursor-pointer justify-between gap-4 rounded-xl px-3 py-2 transition-colors hover:bg-surface-raised",
                            index === focused &&
                                "bg-surface-raised ring-1 ring-accent ring-inset",
                            index === selected && "text-accent",
                        )}
                    >
                        <span className="font-mono">{repo.name}</span>
                        <span className="font-mono text-text-muted tabular-nums">
                            ★ {formatNumber(repo.stars)}
                        </span>
                    </div>
                ),
            )}
        </div>
    );
}
