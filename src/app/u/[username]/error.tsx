"use client";

import { CityErrorView } from "@/components/ui/CityErrorView";

export default function CityError({ reset }: { reset: () => void }) {
    return <CityErrorView failure={{ reason: "github-down" }} reset={reset} />;
}
