import { TopBar } from "./TopBar";

export function EmptyCity({ username }: { username: string }) {
    return (
        <main className="flex h-full flex-col items-center justify-center gap-6 bg-bg px-4 text-center">
            <TopBar username={username} />
            <svg
                aria-hidden="true"
                viewBox="0 0 120 80"
                className="w-32 text-text-muted"
            >
                <rect
                    x="10"
                    y="62"
                    width="100"
                    height="8"
                    rx="3"
                    className="fill-surface-raised stroke-border"
                />
                <polygon
                    points="60,18 30,62 90,62"
                    className="fill-surface stroke-accent"
                    strokeWidth="2"
                />
                <polygon
                    points="60,18 60,62 76,62"
                    className="fill-surface-raised"
                />
                <circle cx="60" cy="48" r="4" className="fill-accent" />
            </svg>
            <div className="flex flex-col gap-1">
                <h1 className="font-semibold text-xl">@{username}</h1>
                <p className="text-sm text-text-muted">
                    No public repositories yet — just a tent on an empty plot.
                </p>
            </div>
        </main>
    );
}
