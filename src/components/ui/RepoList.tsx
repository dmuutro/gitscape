import { useEffect } from "react";
import { INTERACTIVE } from "@/constants/ui";
import type { CityData } from "@/lib/types";
import { formatNumber, isWithin } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const optionId = (index: number) => `repo-option-${index}`;

export function RepoList({ repos }: { repos: CityData["repos"] }) {
    const focused = useSelection((state) => state.focused);
    const selected = useSelection((state) => state.selected);

    useEffect(() => {
        const last = repos.length - 1;
        const onKeyDown = (event: KeyboardEvent) => {
            if (isWithin(event, INTERACTIVE) && event.key !== "Escape") return;
            const { focused, selected } = useSelection.getState();

            if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                useSelection.setState({
                    focused: event.key === "Home" ? 0 : last,
                });
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                useSelection.setState({ selected: focused ?? selected ?? 0 });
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
