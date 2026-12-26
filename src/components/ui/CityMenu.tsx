"use client";

import { Menu } from "@base-ui/react/menu";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { repoGroup } from "@/lib/mapping";
import type { CityData, RepoGroup } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { setFilters, useSettings } from "@/store/settings";
import { popupMotion } from "./popupMotion";

const TOGGLES = [
    { group: "forks", label: "Forks", key: "showForks" },
    { group: "archived", label: "Archived", key: "showArchived" },
] as const satisfies {
    group: RepoGroup;
    label: string;
    key: "showForks" | "showArchived";
}[];

// The `⋯` menu. Postcard and quality land here in later tasks.
export function CityMenu({ data }: { data: CityData }) {
    const showForks = useSettings((state) => state.showForks);
    const showArchived = useSettings((state) => state.showArchived);
    const settings = { showForks, showArchived };
    // Controlled and kept mounted so Motion can play the exit before the
    // popup leaves the DOM.
    const [open, setOpen] = useState(false);
    const [copyStatus, setCopyStatus] = useState("");

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopyStatus("Link copied");
        } catch {
            setCopyStatus(
                "Could not copy link. Copy the address from your browser.",
            );
        }
    };

    return (
        <Menu.Root
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next) setCopyStatus("");
            }}
        >
            <Menu.Trigger
                aria-label="City options"
                className="pointer-events-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-xl transition-colors hover:bg-surface-raised aria-expanded:bg-surface-raised"
            >
                ⋯
            </Menu.Trigger>
            <AnimatePresence>
                {open && (
                    <Menu.Portal keepMounted>
                        <Menu.Positioner
                            side="bottom"
                            align="end"
                            sideOffset={8}
                            collisionPadding={16}
                            className="z-30"
                        >
                            <Menu.Popup
                                render={<motion.div {...popupMotion} />}
                                className="max-h-[calc(100dvh-6rem)] min-w-56 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface-raised p-1 text-sm outline-none"
                            >
                                <Menu.Item
                                    closeOnClick={false}
                                    onClick={copyLink}
                                    className="flex cursor-pointer items-center rounded-lg px-3 py-2 outline-none transition-colors data-highlighted:bg-border"
                                >
                                    Copy link
                                </Menu.Item>
                                <p
                                    role="status"
                                    className="px-3 text-text-muted text-xs"
                                >
                                    {copyStatus}
                                </p>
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
                                            className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 outline-none transition-colors data-disabled:cursor-default data-disabled:text-text-muted data-highlighted:bg-border"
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
                )}
            </AnimatePresence>
        </Menu.Root>
    );
}
