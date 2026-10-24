import { TopBar } from "@/components/ui/TopBar";

export default function CityLoading() {
    return (
        <main className="flex h-full flex-col items-center justify-center gap-2 bg-bg px-4 text-center">
            <TopBar />
            <p className="font-medium text-lg">Surveying land…</p>
            <p className="text-sm text-text-muted">Building the city</p>
        </main>
    );
}
