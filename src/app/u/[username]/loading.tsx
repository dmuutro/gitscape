import { LoadingStepClaim } from "@/components/ui/LoadingStepClaim";
import { TopBar } from "@/components/ui/TopBar";

// The clouds (route layout) show the step label.
export default function CityLoading() {
    return (
        <>
            <TopBar />
            <main className="h-full bg-bg">
                <h1 className="sr-only">Loading city</h1>
                <LoadingStepClaim step="fetch" />
            </main>
        </>
    );
}
