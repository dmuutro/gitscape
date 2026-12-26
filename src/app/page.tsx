import { CityScene } from "@/components/scene";
import { Logo } from "@/components/ui/Logo";
import { SearchForm } from "@/components/ui/SearchForm";
import { demoCity } from "@/lib/demo";

export default function Home() {
    return (
        <main className="relative h-full">
            <div className="absolute inset-0">
                <CityScene data={demoCity} showAll />
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-4 px-4 pt-8 pb-4 text-center sm:p-8">
                <h1>
                    <Logo size="lg" />
                </h1>
                <SearchForm size="large" />
            </div>
        </main>
    );
}
