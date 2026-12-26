"use client";

import { CityErrorView } from "@/components/ui/CityErrorView";

export default function CityError({ retry }: { retry: () => void }) {
    return <CityErrorView failure={{ reason: "github-down" }} retry={retry} />;
}
