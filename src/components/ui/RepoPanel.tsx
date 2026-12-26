import { AnimatePresence, motion } from "motion/react";
import {
    type KeyboardEvent,
    type PointerEvent,
    useEffect,
    useRef,
} from "react";
import { BOTTOM_SHEET_DISMISS_PX, PANEL_SLIDE } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { CityData, Repo } from "@/lib/types";
import { formatDate, formatNumber, isWithin } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const close = () => useSelection.setState({ selected: null });

export function shouldDismissSheet(deltaY: number): boolean {
    return deltaY >= BOTTOM_SHEET_DISMISS_PX;
}

export function RepoPanel({ data }: { data: CityData }) {
    const selected = useSelection((state) => state.selected);
    const repo = selected === null ? null : data.repos[selected];

    // One key for every repo: switching swaps the content in place, and the
    // exit keeps the last repo on screen while it fades.
    return (
        <AnimatePresence>
            {repo && <Panel key="panel" repo={repo} login={data.user.login} />}
        </AnimatePresence>
    );
}

function Panel({ repo, login }: { repo: Repo; login: string }) {
    const reducedMotion = useReducedMotion();
    const sheet = useRef<HTMLElement>(null);
    const openerRef = useRef<HTMLElement | null>(null);
    const dragStartY = useRef<number | null>(null);
    const dragOffset = useRef(0);

    useEffect(() => {
        openerRef.current =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
    }, []);

    const restoreFocus = () => {
        const active = document.activeElement;
        const focusInside =
            active instanceof Node &&
            (sheet.current?.contains(active) ?? false);
        if (!focusInside) return;
        const opener = openerRef.current;
        if (opener && opener !== document.body && opener.isConnected) {
            opener.focus();
            return;
        }
        document.querySelector<HTMLElement>('[role="listbox"]')?.focus();
    };

    const handleClose = () => {
        restoreFocus();
        close();
    };

    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Escape") restoreFocus();
    };

    const onDragStart = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse") return;
        if (isWithin(event.nativeEvent, "button, a")) return;
        dragStartY.current = event.clientY;
        dragOffset.current = 0;
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const onDragMove = (event: PointerEvent<HTMLDivElement>) => {
        if (dragStartY.current === null) return;
        const delta = Math.max(0, event.clientY - dragStartY.current);
        dragOffset.current = delta;
        if (!reducedMotion && sheet.current) {
            sheet.current.style.translate = `0 ${delta}px`;
        }
    };

    const onDragEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (dragStartY.current === null) return;
        const delta = dragOffset.current;
        dragStartY.current = null;
        dragOffset.current = 0;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        if (shouldDismissSheet(delta)) {
            close();
            return;
        }
        if (sheet.current) sheet.current.style.translate = "";
    };

    const stats = [
        ["Language", repo.language?.name ?? "None"],
        ["Stars", formatNumber(repo.stars)],
        ["Commits", formatNumber(repo.commits)],
        [
            "Last push",
            repo.pushedAt ? formatDate(new Date(repo.pushedAt)) : "Never",
        ],
    ];

    return (
        <motion.aside
            ref={sheet}
            initial={{ opacity: 0, y: PANEL_SLIDE }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: PANEL_SLIDE }}
            onKeyDown={onKeyDown}
            aria-label={`Repository ${repo.name}`}
            className="fixed inset-x-0 bottom-0 z-10 flex max-h-[60dvh] flex-col rounded-t-2xl border border-b-0 border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-auto sm:max-h-[calc(100dvh-6rem)] sm:w-80 sm:rounded-2xl sm:border-b sm:pb-0"
        >
            <div
                onPointerDown={onDragStart}
                onPointerMove={onDragMove}
                onPointerUp={onDragEnd}
                onPointerCancel={onDragEnd}
                className="flex shrink-0 flex-col touch-none px-4 pt-2.5 pb-2 sm:pt-4 sm:touch-auto"
            >
                <div
                    aria-hidden="true"
                    className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-border sm:hidden"
                />
                <div className="flex items-start justify-between gap-3">
                    <h2 className="break-all font-medium font-mono text-lg sm:text-xl">
                        {repo.name}
                    </h2>
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close"
                        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-text-muted transition-colors hover:bg-surface-raised hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 sm:size-8"
                    >
                        <span aria-hidden="true">✕</span>
                    </button>
                </div>
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4">
                {repo.description && (
                    <p className="text-sm text-text-muted sm:text-base">
                        {repo.description}
                    </p>
                )}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    {stats.map(([label, value]) => (
                        <div key={label}>
                            <dt className="text-text-muted">{label}</dt>
                            <dd className="font-mono tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
                <a
                    href={`https://github.com/${login}/${repo.name}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 w-fit items-center rounded text-accent transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 sm:min-h-0"
                >
                    View on GitHub
                    <span className="sr-only"> (opens in a new tab)</span>
                </a>
            </div>
        </motion.aside>
    );
}
