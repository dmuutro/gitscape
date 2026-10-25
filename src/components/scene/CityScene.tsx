"use client";

import { Canvas } from "@react-three/fiber";
import { wrap } from "comlink";
import { useEffect, useMemo, useState } from "react";
import WebGL from "three/examples/jsm/capabilities/WebGL.js";
import { CityFallback } from "@/components/ui/CityFallback";
import { KeyboardShortcuts } from "@/components/ui/KeyboardShortcuts";
import { RepoList } from "@/components/ui/RepoList";
import { RepoPanel } from "@/components/ui/RepoPanel";
import { Tooltip } from "@/components/ui/Tooltip";
import {
    FILL_INTENSITY,
    GROUND_MARGIN,
    HEMISPHERE_INTENSITY,
    SUN_INTENSITY,
} from "@/constants/scene";
import { repoPositions } from "@/lib/layout/instances";
import type { CityData, CityLayout } from "@/lib/types";
import { resetSelection } from "@/store/selection";
import { defaultThemeId, themes } from "@/themes";
import type { LayoutWorkerApi } from "@/workers/layout.worker";
import { ArrowNavigation } from "./ArrowNavigation";
import { Buildings } from "./Buildings";
import { CameraRig } from "./CameraRig";
import { cityCameraBounds } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

export default function CityScene({ data }: { data: CityData }) {
    const [layoutFailed, setLayoutFailed] = useState(false);
    const [layout, setLayout] = useState<CityLayout>();
    const [supported] = useState(() => WebGL.isWebGL2Available());
    const [contextLost, setContextLost] = useState(false);
    const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let active = true;
        setLayout(undefined);
        resetSelection();
        setLayoutFailed(false);
        let worker: Worker | undefined;
        const onError = () => {
            if (active) setLayoutFailed(true);
            worker?.terminate();
        };
        try {
            worker = new Worker(
                new URL("../../workers/layout.worker.ts", import.meta.url),
                { type: "module" },
            );
            worker.addEventListener("error", onError);
            worker.addEventListener("messageerror", onError);
            wrap<LayoutWorkerApi>(worker)
                .buildLayout(data)
                .then((next) => {
                    if (active) setLayout(next);
                })
                .catch(onError);
        } catch {
            onError();
        }
        return () => {
            active = false;
            worker?.terminate();
        };
    }, [data]);

    // three.js restores a lost context by itself; only the fallback needs
    // toggling. Removing the listeners on cleanup avoids catching the
    // context loss R3F forces when the canvas unmounts or StrictMode replays.
    useEffect(() => {
        if (!canvas) return;
        const onLost = () => setContextLost(true);
        const onRestored = () => setContextLost(false);
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", onRestored);
        return () => {
            canvas.removeEventListener("webglcontextlost", onLost);
            canvas.removeEventListener("webglcontextrestored", onRestored);
        };
    }, [canvas]);

    const width = layout ? layout.bounds.maxX - layout.bounds.minX : 0;
    const depth = layout ? layout.bounds.maxZ - layout.bounds.minZ : 0;
    const framing = layout ? cityCameraBounds(layout) : null;
    const points = useMemo(
        () => (layout ? repoPositions(layout) : undefined),
        [layout],
    );
    const fallback = !supported || contextLost || layoutFailed;

    return (
        <>
            {supported && layout && framing && (
                <Canvas
                    ref={setCanvas}
                    camera={{
                        position: [
                            framing.center[0] + framing.radius,
                            framing.center[1] + framing.radius,
                            framing.center[2] + framing.radius,
                        ],
                        fov: 45,
                    }}
                    className={fallback ? "invisible" : undefined}
                >
                    <color attach="background" args={[sceneColors.skyTop]} />
                    <hemisphereLight
                        args={[
                            sceneColors.hemiSky,
                            sceneColors.hemiGround,
                            HEMISPHERE_INTENSITY,
                        ]}
                    />
                    <directionalLight
                        color={sceneColors.sun}
                        intensity={SUN_INTENSITY}
                        position={[1, 2, 1]}
                    />
                    <directionalLight
                        color={sceneColors.hemiSky}
                        intensity={FILL_INTENSITY}
                        position={[-3, 2, -2]}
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
                    <Buildings meshes={layout.meshes} />
                    <CameraRig
                        radius={framing.radius}
                        center={framing.center}
                    />
                    {!fallback && points && <ArrowNavigation points={points} />}
                </Canvas>
            )}
            <div
                className={
                    fallback
                        ? "absolute inset-0 flex flex-col items-center gap-6 overflow-auto bg-bg px-4 pt-40 pb-8"
                        : undefined
                }
            >
                {fallback && <CityFallback data={data} layout={layout} />}
                <RepoList repos={data.repos} visible={fallback} />
            </div>
            {!fallback && <Tooltip repos={data.repos} />}
            <KeyboardShortcuts count={data.repos.length} linear={!layout} />
            <RepoPanel data={data} />
        </>
    );
}
