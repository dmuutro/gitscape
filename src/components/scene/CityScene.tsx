"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { wrap } from "comlink";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import WebGL from "three/examples/jsm/capabilities/WebGL.js";
import { CityFallback } from "@/components/ui/CityFallback";
import { KeyboardShortcuts } from "@/components/ui/KeyboardShortcuts";
import { AllHiddenNote, MoreNote } from "@/components/ui/MoreNote";
import { RepoList } from "@/components/ui/RepoList";
import { RepoPanel } from "@/components/ui/RepoPanel";
import { Tooltip } from "@/components/ui/Tooltip";
import { CAMERA_FAR, QUALITY, SKY_RADIUS } from "@/constants/scene";
import { useRepoVisibility } from "@/hooks/useRepoVisibility";
import { finishInteractiveMeasurement } from "@/lib/interactive";
import { repoPositions } from "@/lib/layout/instances";
import { stepQuality } from "@/lib/quality";
import type { CityData, CityLayout } from "@/lib/types";
import { SHOW_ALL } from "@/lib/visibility";
import { useIntro } from "@/store/intro";
import { useLoadingStep } from "@/store/loading";
import { syncRepoLink } from "@/store/repoLink";
import { resetSelection } from "@/store/selection";
import { rehydrateSettings, useSettings } from "@/store/settings";
import { useTuning } from "@/store/tuning";
import { defaultThemeId, themes } from "@/themes";
import type { LayoutWorkerApi } from "@/workers/layout.worker";
import { ArrowNavigation } from "./ArrowNavigation";
import { Buildings } from "./Buildings";
import { CameraRig } from "./CameraRig";
import { Districts } from "./Districts";
import { Effects } from "./Effects";
import { FirstFrame } from "./FirstFrame";
import { Island } from "./Island";
import { Lights } from "./Lights";
import { Sky } from "./Sky";
import { Streets } from "./Streets";
import { cityCameraBounds, islandRect } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

const DevTools =
    process.env.NODE_ENV === "development"
        ? lazy(() => import("./DevTools"))
        : () => null;
const DevPanel =
    process.env.NODE_ENV === "development"
        ? lazy(() => import("./DevPanel"))
        : () => null;

// `showAll` ignores the saved filters and shows every group (the landing
// demo).
export default function CityScene({
    data,
    showAll = false,
}: {
    data: CityData;
    showAll?: boolean;
}) {
    const override = showAll ? SHOW_ALL : undefined;
    const [layoutFailed, setLayoutFailed] = useState(false);
    const [layout, setLayout] = useState<CityLayout>();
    const [supported] = useState(() => WebGL.isWebGL2Available());
    const [contextLost, setContextLost] = useState(false);
    const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
    const [drawn, setDrawn] = useState(false);

    useEffect(() => {
        if (showAll) return;
        return useIntro.subscribe((state, previous) => {
            if (state.interactive && !previous.interactive) {
                finishInteractiveMeasurement(data.user.login);
            }
        });
    }, [data.user.login, showAll]);

    useEffect(() => {
        rehydrateSettings();
    }, []);

    useEffect(() => {
        let active = true;
        setLayout(undefined);
        setDrawn(false);
        useIntro.setState({ interactive: false });
        resetSelection();
        const stopRepoLink = showAll ? undefined : syncRepoLink(data);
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
            stopRepoLink?.();
            worker?.terminate();
        };
    }, [data, showAll]);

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

    const framing = layout ? cityCameraBounds(layout) : null;
    const island = useMemo(
        () => (layout ? islandRect(layout.bounds) : undefined),
        [layout],
    );
    const points = useMemo(
        () => (layout ? repoPositions(layout) : undefined),
        [layout],
    );
    // Reveal progress, 0 → 1 (tweened by the intro); a fresh one per layout.
    // biome-ignore lint/correctness/useExhaustiveDependencies: `layout` only resets it.
    const reveal = useMemo(() => ({ value: 0 }), [layout]);
    const fallback = !supported || contextLost || layoutFailed;
    useLoadingStep(
        fallback ? null : !layout ? "layout" : !drawn ? "upload" : null,
    );
    const shown = useRepoVisibility(data.repos, override);
    const shownIndices = useMemo(
        () => shown.flatMap((isShown, index) => (isShown ? [index] : [])),
        [shown],
    );
    const quality = QUALITY[useSettings((state) => state.quality)];
    const qualityPinned = useSettings((state) => state.pinnedQuality !== null);
    const fogNear = useTuning((state) => state.fogNear);
    const fogFar = useTuning((state) => state.fogFar);

    return (
        <>
            {supported && layout && framing && island && (
                <Canvas
                    ref={setCanvas}
                    camera={{
                        position: [
                            framing.center[0] + framing.radius,
                            framing.center[1] + framing.radius,
                            framing.center[2] + framing.radius,
                        ],
                        fov: 45,
                        far: framing.radius * CAMERA_FAR,
                    }}
                    dpr={[1, quality.maxDpr]}
                    shadows
                    className={fallback ? "invisible" : undefined}
                >
                    {/* Keep sampling: capped quality changes must not stop adaptation. */}
                    {!qualityPinned && (
                        <PerformanceMonitor
                            onDecline={() =>
                                useSettings.setState(({ quality }) => ({
                                    quality: stepQuality(quality, -1),
                                }))
                            }
                            onIncline={() =>
                                useSettings.setState(({ quality }) => ({
                                    quality: stepQuality(quality, 1),
                                }))
                            }
                        />
                    )}
                    <fog
                        attach="fog"
                        args={[
                            sceneColors.fog,
                            framing.radius * fogNear,
                            framing.radius * fogFar,
                        ]}
                    />
                    <Sky radius={framing.radius * SKY_RADIUS} />
                    <Lights island={island} height={framing.center[1] * 2} />
                    <Island bounds={layout.bounds} />
                    <Districts
                        districts={layout.districts}
                        repos={data.repos}
                    />
                    <Streets streets={layout.streets} />
                    <Buildings
                        meshes={layout.meshes}
                        filters={override}
                        reveal={reveal}
                    />
                    <CameraRig
                        layout={layout}
                        radius={framing.radius}
                        center={framing.center}
                        bounds={island}
                        reveal={reveal}
                        play={drawn}
                    />
                    {!fallback && points && (
                        <ArrowNavigation points={points} visible={shown} />
                    )}
                    <Effects />
                    <FirstFrame onDrawn={() => setDrawn(true)} />
                    <Suspense fallback={null}>
                        <DevTools />
                    </Suspense>
                </Canvas>
            )}
            <div
                className={
                    fallback
                        ? "absolute inset-0 flex flex-col items-center gap-6 overflow-auto bg-bg px-4 pt-40 pb-8"
                        : undefined
                }
            >
                {fallback && (
                    <>
                        <CityFallback
                            data={data}
                            layout={layout}
                            shown={shown}
                        />
                        <MoreNote data={data} inline filters={override} />
                    </>
                )}
                <RepoList repos={data.repos} shown={shown} visible={fallback} />
            </div>
            {!fallback && <Tooltip repos={data.repos} />}
            <KeyboardShortcuts indices={shownIndices} linear={!layout} />
            {!fallback && <MoreNote data={data} filters={override} />}
            {shownIndices.length === 0 && (
                <AllHiddenNote count={data.repos.length} />
            )}
            <Suspense fallback={null}>
                <DevPanel />
            </Suspense>
            <RepoPanel data={data} />
        </>
    );
}
