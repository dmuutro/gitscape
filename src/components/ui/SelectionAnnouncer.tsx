"use client";

import { useEffect, useState } from "react";
import type { CityData, Repo } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

export function formatSelectionAnnouncement(
    repo: Repo,
    kind: "selected" | "focused",
): string {
    const language = repo.language?.name ?? "no language";
    const summary = `${repo.name}, ${formatNumber(repo.stars)} stars, ${language}`;
    return kind === "selected" ? `Selected ${summary}` : summary;
}

// Politely announces selection changes and keyboard focus moves outside the
// repo listbox so screen readers follow 3D city interactions.
// Uses aria-live without role="status" so loader-status checks stay scoped.
export function SelectionAnnouncer({ repos }: { repos: CityData["repos"] }) {
    const [message, setMessage] = useState("");

    useEffect(() => {
        return useSelection.subscribe((state, previous) => {
            if (state.selected !== previous.selected) {
                if (state.selected === null) {
                    setMessage("Selection cleared");
                    return;
                }
                const repo = repos[state.selected];
                if (repo) {
                    setMessage(formatSelectionAnnouncement(repo, "selected"));
                }
                return;
            }
            if (state.focused !== previous.focused && state.focused !== null) {
                const insideListbox =
                    document.activeElement?.closest('[role="listbox"]') !==
                    null;
                if (insideListbox) return;
                const repo = repos[state.focused];
                if (repo) {
                    setMessage(formatSelectionAnnouncement(repo, "focused"));
                }
            }
        });
    }, [repos]);

    return (
        <div aria-live="polite" aria-atomic="true" className="sr-only">
            {message}
        </div>
    );
}
