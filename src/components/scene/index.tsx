"use client";

import dynamic from "next/dynamic";

export const CityScene = dynamic(() => import("./CityScene"), { ssr: false });
