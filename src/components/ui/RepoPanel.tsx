import { AnimatePresence, motion } from "motion/react";
import { PANEL_SLIDE } from "@/constants/ui";
import type { CityData, Repo } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/utils";
import { useSelection } from "@/store/selection";

const close = () => useSelection.setState({ selected: null });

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
            initial={{ opacity: 0, y: PANEL_SLIDE }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: PANEL_SLIDE }}
            aria-label={`Repository ${repo.name}`}
            className="fixed inset-x-4 bottom-4 z-10 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-auto sm:w-80"
        >
            <div className="flex items-start justify-between gap-4">
                <h2 className="break-all font-medium font-mono text-xl">
                    {repo.name}
                </h2>
                <button
                    type="button"
                    onClick={close}
                    aria-label="Close"
                    className="rounded-xl px-2 text-text-muted transition-colors hover:text-text"
                >
                    ✕
                </button>
            </div>
            {repo.description && (
                <p className="text-text-muted">{repo.description}</p>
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
                className="text-accent transition-colors hover:text-accent-hover"
            >
                View on GitHub
            </a>
        </motion.aside>
    );
}
