"use client";

import { Menu } from "@base-ui/react/menu";
import { repoGroup } from "@/lib/mapping";
import type { CityData, RepoGroup } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { setFilters, useSettings } from "@/store/settings";

const TOGGLES = [
    { group: "forks", label: "Forks", key: "showForks" },
    { group: "archived", label: "Archived", key: "showArchived" },
] as const satisfies {
    group: RepoGroup;
    label: string;
    key: "showForks" | "showArchived";
}[];

// The `⋯` menu. Share, postcard and quality land here in later tasks.
export function CityMenu({ data }: { data: CityData }) {
    const showForks = useSettings((state) => state.showForks);
    const showArchived = useSettings((state) => state.showArchived);
    const settings = { showForks, showArchived };

    return (
        <Menu.Root>
            <Menu.Trigger
                aria-label="City options"
                className="pointer-events-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-xl hover:bg-surface-raised aria-expanded:bg-surface-raised"
            >
                ⋯
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner
                    side="bottom"
                    align="end"
                    sideOffset={8}
                    className="z-30"
                >
                    <Menu.Popup className="min-w-56 rounded-xl border border-border bg-surface-raised p-1 text-sm outline-none">
                        {TOGGLES.map(({ group, label, key }) => {
                            const count = data.repos.filter(
                                (repo) => repoGroup(repo) === group,
                            ).length;
                            return (
                                <Menu.CheckboxItem
                                    key={key}
                                    checked={settings[key]}
                                    closeOnClick={false}
                                    disabled={count === 0}
                                    onCheckedChange={(checked) =>
                                        setFilters(data.repos, {
                                            [key]: checked,
                                        })
                                    }
                                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 outline-none data-disabled:cursor-default data-disabled:text-text-muted data-highlighted:bg-border"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="flex size-4 items-center justify-center rounded border border-border"
                                    >
                                        <Menu.CheckboxItemIndicator className="size-2 rounded-sm bg-accent" />
                                    </span>
                                    <span className="flex-1">
                                        Show {label.toLowerCase()}
                                    </span>
                                    <span className="font-mono text-text-muted tabular-nums">
                                        {formatNumber(count)}
                                    </span>
                                </Menu.CheckboxItem>
                            );
                        })}
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    );
}
