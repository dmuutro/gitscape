"use client";

import dynamic from "next/dynamic";
import { LoadingStepClaim } from "@/components/ui/LoadingStepClaim";

export const CityScene = dynamic(() => import("./CityScene"), {
    ssr: false,
    loading: () => <LoadingStepClaim step="layout" />,
});
