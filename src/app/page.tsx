import { CityScene } from "@/components/scene";
import { SearchForm } from "@/components/ui/SearchForm";
import { demoCity } from "@/lib/demo";

export default function Home() {
    return (
        <main className="relative h-full">
            <div className="absolute inset-0">
                <CityScene data={demoCity} />
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-4 p-8 text-center">
                <h1 className="font-semibold text-6xl lowercase">gitscape</h1>
                <p className="text-text-muted">
                    Type a GitHub username and fly into a 3D city built from
                    their repos.
                </p>
                <SearchForm />
            </div>
        </main>
    );
}
