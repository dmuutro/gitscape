import { LoadingStepClaim } from "@/components/ui/LoadingStepClaim";
import { TopBar } from "@/components/ui/TopBar";

// The clouds (route layout) show the step label.
export default function CityLoading() {
    return (
        <main className="h-full bg-bg">
            <TopBar />
            <LoadingStepClaim step="fetch" />
        </main>
    );
}
