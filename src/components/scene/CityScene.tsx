"use client";

import { Canvas } from "@react-three/fiber";
import { wrap } from "comlink";
import { useEffect, useState } from "react";
import WebGL from "three/examples/jsm/capabilities/WebGL.js";
import { CityFallback } from "@/components/ui/CityFallback";
import { KeyboardShortcuts } from "@/components/ui/KeyboardShortcuts";
import { RepoList } from "@/components/ui/RepoList";
import { RepoPanel } from "@/components/ui/RepoPanel";
import { Tooltip } from "@/components/ui/Tooltip";
import { GROUND_MARGIN, sceneColors } from "@/constants/scene";
import type { CityData, CityLayout } from "@/lib/types";
import { resetSelection } from "@/store/selection";
import type { LayoutWorkerApi } from "@/workers/layout.worker";
import { ArrowNavigation } from "./ArrowNavigation";
import { Buildings } from "./Buildings";
import { CameraRig } from "./CameraRig";

export default function CityScene({ data }: { data: CityData }) {
    const [layout, setLayout] = useState<CityLayout>();
    const [supported] = useState(() => WebGL.isWebGL2Available());
    const [contextLost, setContextLost] = useState(false);

    useEffect(() => {
        let active = true;
        setLayout(undefined);
        resetSelection();
        const worker = new Worker(
            new URL("../../workers/layout.worker.ts", import.meta.url),
            { type: "module" },
        );
        wrap<LayoutWorkerApi>(worker)
            .buildLayout(data)
            .then((next) => {
                if (active) setLayout(next);
            });
        return () => {
            active = false;
            worker.terminate();
        };
    }, [data]);

    if (!layout) return null;

    const { minX, minZ, maxX, maxZ } = layout.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const radius = Math.hypot(width, depth) / 2;
    const fallback = !supported || contextLost;

    return (
        <>
            {supported && (
                <Canvas
                    camera={{ position: [radius, radius, radius], fov: 45 }}
                    className={fallback ? "invisible" : undefined}
                    onCreated={({ gl }) => {
                        // three.js restores a lost context by itself; only the
                        // fallback needs toggling.
                        gl.domElement.addEventListener("webglcontextlost", () =>
                            setContextLost(true),
                        );
                        gl.domElement.addEventListener(
                            "webglcontextrestored",
                            () => setContextLost(false),
                        );
                    }}
                >
                    <color attach="background" args={[sceneColors.skyTop]} />
                    <hemisphereLight
                        args={[
                            sceneColors.hemiSky,
                            sceneColors.hemiGround,
                            1.5,
                        ]}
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
                    {!fallback && (
                        <ArrowNavigation matrices={layout.matrices} />
                    )}
                </Canvas>
            )}
            {fallback ? (
                <CityFallback data={data} layout={layout} />
            ) : (
                <>
                    <Tooltip repos={data.repos} />
                    <RepoList repos={data.repos} />
                </>
            )}
            <KeyboardShortcuts count={data.repos.length} />
            <RepoPanel data={data} />
        </>
    );
}
