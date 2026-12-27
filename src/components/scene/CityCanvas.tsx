import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { lazy, type Ref, Suspense, useMemo } from "react";
import { CAMERA_FAR, CAMERA_FOV, QUALITY, SKY_RADIUS } from "@/constants/scene";
import { repoPositions } from "@/lib/layout/instances";
import { stepQuality } from "@/lib/quality";
import { isTestMode } from "@/lib/testMode";
import type { CityData, CityLayout } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Filters } from "@/lib/visibility";
import { useIntro } from "@/store/intro";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { ArrowNavigation } from "./ArrowNavigation";
import { Buildings } from "./Buildings";
import { CameraRig } from "./CameraRig";
import { Districts } from "./Districts";
import { FirstFrame } from "./FirstFrame";
import { Fog } from "./Fog";
import { Island } from "./Island";
import { Lights } from "./Lights";
import { PostcardCapture } from "./PostcardCapture";
import { Sky } from "./Sky";
import { Streets } from "./Streets";
import { beaconSpot, cityCameraBounds, islandRect } from "./utils";

const Effects = lazy(() => import("./Effects"));

const DevTools =
    process.env.NODE_ENV === "development"
        ? lazy(() => import("./DevTools"))
        : () => null;

const changeQuality = (step: 1 | -1) =>
    useSettings.setState(({ quality }) => ({
        quality: stepQuality(quality, step),
    }));
const declineQuality = () => changeQuality(-1);
const inclineQuality = () => changeQuality(1);

// `hidden` keeps the scene mounted behind the fallback so a lost context can
// come back. `drawn` turns true after the first frame and starts the intro.
export function CityCanvas({
    ref,
    data,
    layout,
    shown,
    filters,
    hidden,
    drawn,
    onDrawn,
}: {
    ref: Ref<HTMLCanvasElement>;
    data: CityData;
    layout: CityLayout;
    shown: boolean[];
    filters?: Filters;
    hidden: boolean;
    drawn: boolean;
    onDrawn: () => void;
}) {
    const { center, radius } = useMemo(
        () => cityCameraBounds(layout),
        [layout],
    );
    const island = useMemo(() => islandRect(layout.bounds), [layout]);
    const points = useMemo(() => repoPositions(layout), [layout]);
    const beacon = useMemo(
        () => beaconSpot(data.repos, layout),
        [data.repos, layout],
    );
    // Reveal progress, 0 → 1 (tweened by the intro); a fresh one per layout.
    // biome-ignore lint/correctness/useExhaustiveDependencies: `layout` only resets it.
    const reveal = useMemo(() => ({ value: isTestMode() ? 1 : 0 }), [layout]);
    const quality = QUALITY[useSettings((state) => state.quality)];
    const qualityPinned = useSettings((state) => state.pinnedQuality !== null);

    return (
        <Canvas
            ref={ref}
            camera={{
                position: [
                    center[0] + radius,
                    center[1] + radius,
                    center[2] + radius,
                ],
                fov: CAMERA_FOV,
                far: radius * CAMERA_FAR,
            }}
            dpr={[1, quality.maxDpr]}
            shadows
            className={cn(
                "touch-none [&_canvas]:touch-none",
                hidden && "invisible",
            )}
            onPointerMissed={() => {
                if (
                    useIntro.getState().interactive &&
                    useSelection.getState().selected !== null
                ) {
                    useSelection.setState({ selected: null });
                }
            }}
        >
            {/* Keep sampling: capped quality changes must not stop adaptation. */}
            {!qualityPinned && (
                <PerformanceMonitor
                    onDecline={declineQuality}
                    onIncline={inclineQuality}
                />
            )}
            <Fog radius={radius} />
            <Sky radius={radius * SKY_RADIUS} />
            <Lights island={island} height={center[1] * 2} />
            <Island bounds={layout.bounds} />
            <Districts districts={layout.districts} repos={data.repos} />
            <Streets streets={layout.streets} />
            <Buildings
                meshes={layout.meshes}
                filters={filters}
                reveal={reveal}
                beacon={beacon && shown[beacon.repo] ? beacon : null}
            />
            <CameraRig
                layout={layout}
                radius={radius}
                center={center}
                bounds={island}
                reveal={reveal}
                play={drawn}
            />
            {!hidden && <ArrowNavigation points={points} visible={shown} />}
            {!hidden && (
                <PostcardCapture data={data} center={center} radius={radius} />
            )}
            {quality.bloom && (
                <Suspense fallback={null}>
                    <Effects />
                </Suspense>
            )}
            <FirstFrame onDrawn={onDrawn} />
            <Suspense fallback={null}>
                <DevTools />
            </Suspense>
        </Canvas>
    );
}
