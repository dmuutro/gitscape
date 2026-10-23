import { demoCity } from "@/lib/demo";

export default function Home() {
    return (
        <main className="flex min-h-full flex-col items-center justify-center gap-4 p-4">
            <h1 className="font-semibold text-6xl lowercase">gitscape</h1>
            <p className="text-text-muted">
                Type a GitHub username and fly into a 3D city built from their
                repos.
            </p>
            <p className="font-medium font-mono text-sm text-accent tabular-nums">
                Demo city: {demoCity.user.login}, {demoCity.repos.length} repos
            </p>
        </main>
    );
}
