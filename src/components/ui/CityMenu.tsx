"use client";

import { Menu } from "@base-ui/react/menu";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { POSTCARD_FORMATS } from "@/constants/sharing";
import { repoGroup } from "@/lib/mapping";
import type { PostcardFormat } from "@/lib/postcard";
import type { CityData, RepoGroup } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { exportPostcard, usePostcard } from "@/store/postcard";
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

const POSTCARD_OPTIONS = [
    "landscape",
    "portrait",
] as const satisfies readonly PostcardFormat[];

type Feedback = {
    text: string;
    error: boolean;
};

// The `⋯` menu: share link, postcard export, and group visibility toggles.
export function CityMenu({ data }: { data: CityData }) {
    const showForks = useSettings((state) => state.showForks);
    const showArchived = useSettings((state) => state.showArchived);
    const settings = { showForks, showArchived };
    const exporter = usePostcard((state) => state.exporter);
    const exporting = usePostcard((state) => state.exporting);
    // Controlled and kept mounted so Motion can play the exit before the
    // popup leaves the DOM.
    const [open, setOpen] = useState(false);
    const [copyStatus, setCopyStatus] = useState<Feedback | null>(null);
    const [postcardStatus, setPostcardStatus] = useState<Feedback | null>(null);

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopyStatus({ text: "Link copied", error: false });
        } catch {
            setCopyStatus({
                text: "Could not copy link. Copy the address from your browser.",
                error: true,
            });
        }
    };

    const downloadPostcard = async (format: PostcardFormat) => {
        setPostcardStatus({
            text: `Exporting ${POSTCARD_FORMATS[format].label.toLowerCase()} postcard…`,
            error: false,
        });
        try {
            await exportPostcard(format);
            setPostcardStatus({
                text: `${POSTCARD_FORMATS[format].label} postcard saved`,
                error: false,
            });
        } catch {
            setPostcardStatus({
                text: "Could not export postcard. Try again.",
                error: true,
            });
        }
    };

    return (
        <>
            <Menu.Root
                open={open}
                onOpenChange={(next) => {
                    setOpen(next);
                    if (next) {
                        setCopyStatus(null);
                        setPostcardStatus(null);
                    }
                }}
            >
                <Menu.Trigger
                    aria-label="City options"
                    className="pointer-events-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-xl transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 aria-expanded:bg-surface-raised"
                >
                    <span aria-hidden="true">⋯</span>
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
                                    className="max-h-[calc(100dvh-6rem)] min-w-60 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface-raised p-1 text-sm outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                                >
                                    <Menu.Item
                                        closeOnClick={false}
                                        onClick={copyLink}
                                        className="flex cursor-pointer items-center rounded-lg px-3 py-2 outline-none transition-colors data-highlighted:bg-border data-highlighted:ring-1 data-highlighted:ring-accent data-highlighted:ring-inset"
                                    >
                                        Copy link
                                    </Menu.Item>
                                    {copyStatus && (
                                        <p
                                            role={
                                                copyStatus.error
                                                    ? "alert"
                                                    : "status"
                                            }
                                            className={`px-3 pb-1 text-xs ${
                                                copyStatus.error
                                                    ? "text-danger"
                                                    : "text-text-muted"
                                            }`}
                                        >
                                            {copyStatus.text}
                                        </p>
                                    )}
                                    <Menu.Separator className="my-1 h-px bg-border" />
                                    <Menu.Group>
                                        <Menu.GroupLabel className="px-3 pt-1 pb-0.5 text-text-muted text-xs">
                                            Postcard PNG
                                        </Menu.GroupLabel>
                                        {POSTCARD_OPTIONS.map((format) => {
                                            const { label, dimensions } =
                                                POSTCARD_FORMATS[format];
                                            const isExportingThis =
                                                exporting === format;
                                            const disabled =
                                                !exporter || exporting !== null;
                                            return (
                                                <Menu.Item
                                                    key={format}
                                                    closeOnClick={false}
                                                    disabled={disabled}
                                                    onClick={() =>
                                                        void downloadPostcard(
                                                            format,
                                                        )
                                                    }
                                                    className="flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 outline-none transition-colors data-disabled:cursor-default data-disabled:text-text-muted data-highlighted:bg-border data-highlighted:ring-1 data-highlighted:ring-accent data-highlighted:ring-inset"
                                                >
                                                    <span>
                                                        {isExportingThis
                                                            ? `Exporting ${label.toLowerCase()}…`
                                                            : label}
                                                    </span>
                                                    <span className="font-mono text-text-muted text-xs tabular-nums">
                                                        {dimensions}
                                                    </span>
                                                </Menu.Item>
                                            );
                                        })}
                                    </Menu.Group>
                                    {postcardStatus && (
                                        <p
                                            role={
                                                postcardStatus.error
                                                    ? "alert"
                                                    : "status"
                                            }
                                            className={`px-3 pb-1 text-xs ${
                                                postcardStatus.error
                                                    ? "text-danger"
                                                    : "text-text-muted"
                                            }`}
                                        >
                                            {postcardStatus.text}
                                        </p>
                                    )}
                                    <Menu.Separator className="my-1 h-px bg-border" />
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
                                                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 outline-none transition-colors data-disabled:cursor-default data-disabled:text-text-muted data-highlighted:bg-border data-highlighted:ring-1 data-highlighted:ring-accent data-highlighted:ring-inset"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="flex size-4 items-center justify-center rounded border border-text-muted"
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
            <div aria-live="polite" aria-atomic="true" className="sr-only">
                {!open && postcardStatus ? postcardStatus.text : ""}
            </div>
        </>
    );
}
