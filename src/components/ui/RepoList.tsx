import { useEffect } from "react";
import type { CityData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const optionId = (index: number) => `repo-option-${index}`;

// Keys on these keep their own meaning (typing, pressing a button, a link).
const OWN_KEYS = "a, button, input, textarea, select, [contenteditable]";

export function RepoList({ repos }: { repos: CityData["repos"] }) {
    const focused = useSelection((state) => state.focused);
    const selected = useSelection((state) => state.selected);

    useEffect(() => {
        const last = repos.length - 1;
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                event.target instanceof Element &&
                event.target.closest(OWN_KEYS) &&
                event.key !== "Escape"
            ) {
                return;
            }
            const { focused, selected } = useSelection.getState();
            const current = focused ?? selected ?? 0;
            const next = {
                ArrowDown: current + 1,
                ArrowRight: current + 1,
                ArrowUp: current - 1,
                ArrowLeft: current - 1,
                Home: 0,
                End: last,
            }[event.key];

            if (next !== undefined) {
                event.preventDefault();
                useSelection.setState({
                    focused:
                        focused === null
                            ? current
                            : Math.min(Math.max(next, 0), last),
                });
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                useSelection.setState({ selected: current });
            } else if (event.key === "Escape") {
                useSelection.setState({ selected: null, focused: null });
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [repos.length]);

    return (
        <div
            role="listbox"
            tabIndex={0}
            aria-label={`Repositories (${repos.length})`}
            aria-activedescendant={
                focused === null ? undefined : optionId(focused)
            }
            className="sr-only"
            onFocus={() =>
                useSelection.setState((state) => ({
                    focused: state.focused ?? state.selected ?? 0,
                }))
            }
        >
            {repos.map((repo, index) => (
                <div
                    key={repo.name}
                    id={optionId(index)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === selected}
                >
                    {repo.name}, {formatNumber(repo.stars)} stars,{" "}
                    {repo.language?.name ?? "no language"}
                </div>
            ))}
        </div>
    );
}
