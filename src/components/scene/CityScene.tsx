"use client";

import { Canvas } from "@react-three/fiber";
import { wrap } from "comlink";
import { useEffect, useState } from "react";
import { KeyboardShortcuts } from "@/components/ui/KeyboardShortcuts";
import { RepoList } from "@/components/ui/RepoList";
import { RepoPanel } from "@/components/ui/RepoPanel";
import { Tooltip } from "@/components/ui/Tooltip";
import { GROUND_MARGIN, sceneColors } from "@/constants/scene";
import type { CityData, CityLayout } from "@/lib/types";
import type { LayoutWorkerApi } from "@/workers/layout.worker";
import { ArrowNavigation } from "./ArrowNavigation";
import { Buildings } from "./Buildings";
import { CameraRig } from "./CameraRig";

export default function CityScene({ data }: { data: CityData }) {
    const [layout, setLayout] = useState<CityLayout>();

    useEffect(() => {
        const worker = new Worker(
            new URL("../../workers/layout.worker.ts", import.meta.url),
            { type: "module" },
        );
        wrap<LayoutWorkerApi>(worker).buildLayout(data).then(setLayout);
        return () => worker.terminate();
    }, [data]);

    if (!layout) return null;

    const { minX, minZ, maxX, maxZ } = layout.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const radius = Math.hypot(width, depth) / 2;

    return (
        <>
            <Canvas camera={{ position: [radius, radius, radius], fov: 45 }}>
                <color attach="background" args={[sceneColors.skyTop]} />
                <hemisphereLight
                    args={[sceneColors.hemiSky, sceneColors.hemiGround, 1.5]}
                />
                <directionalLight
                    color={sceneColors.sun}
                    position={[1, 2, 1]}
                />
                <mesh rotation-x={-Math.PI / 2}>
                    <planeGeometry
                        args={[
                            width + GROUND_MARGIN * 2,
                            depth + GROUND_MARGIN * 2,
                        ]}
                    />
                    <meshStandardMaterial color={sceneColors.islandTop} />
                </mesh>
                <Buildings matrices={layout.matrices} />
                <CameraRig radius={radius} />
                <ArrowNavigation matrices={layout.matrices} />
            </Canvas>
            <Tooltip repos={data.repos} />
            <RepoList repos={data.repos} />
            <KeyboardShortcuts count={data.repos.length} />
            <RepoPanel data={data} />
        </>
    );
}
