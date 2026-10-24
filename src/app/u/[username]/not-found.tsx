import { TopBar } from "@/components/ui/TopBar";

export default function CityNotFound() {
    return (
        <main className="flex h-full flex-col items-center justify-center gap-6 bg-bg px-4 text-center">
            <TopBar />
            <svg
                aria-hidden="true"
                viewBox="0 0 120 60"
                className="w-32 text-text-muted"
            >
                <rect
                    x="12"
                    y="12"
                    width="96"
                    height="36"
                    rx="6"
                    className="fill-surface stroke-border"
                    strokeDasharray="6 4"
                    strokeWidth="2"
                />
            </svg>
            <div className="flex flex-col gap-1">
                <h1 className="font-semibold text-xl">No city here… yet</h1>
                <p className="text-sm text-text-muted">
                    We couldn't find a GitHub user with that username.
                </p>
            </div>
        </main>
    );
}
