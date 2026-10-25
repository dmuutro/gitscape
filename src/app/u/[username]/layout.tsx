import type { ReactNode } from "react";
import { CloudLoader } from "@/components/ui/CloudLoader";

// The clouds live here so they stay up from loading.tsx through the page.
export default function CityLayout({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <CloudLoader />
        </>
    );
}
