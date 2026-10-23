import type { CityData } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const optionId = (index: number) => `repo-option-${index}`;

export function RepoList({ repos }: { repos: CityData["repos"] }) {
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
