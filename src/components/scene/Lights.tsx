import { memo, useEffect, useMemo, useRef } from "react";
import type { DirectionalLight } from "three";
import {
    FILL_DIRECTION,
    QUALITY,
    SHADOW_BIAS,
    SHADOW_NEAR,
    SHADOW_NORMAL_BIAS,
} from "@/constants/scene";
import type { Rect, Vec3 } from "@/lib/types";
import { useSettings } from "@/store/settings";
import { useTuning } from "@/store/tuning";
import { sceneColors } from "@/themes";
import { sunShadowFrame } from "./utils";

const FILL_POSITION: Vec3 = [...FILL_DIRECTION];

export const Lights = memo(function Lights({
    island,
    height,
}: {
    island: Rect;
    height: number;
}) {
    const sun = useRef<DirectionalLight>(null);
    const quality = QUALITY[useSettings((state) => state.quality)];
    const hemisphereIntensity = useTuning((state) => state.hemisphereIntensity);
    const sunIntensity = useTuning((state) => state.sunIntensity);
    const fillIntensity = useTuning((state) => state.fillIntensity);
    const { position, half, far } = useMemo(
        () => sunShadowFrame(island, height),
        [island, height],
    );

    // A new map size only takes effect once the old shadow map is dropped, and
    // disabling shadows or unmounting frees the GPU render target immediately.
    useEffect(() => {
        const shadow = sun.current?.shadow;
        if (!shadow) return;
        shadow.map?.dispose();
        shadow.map = null;
        if (quality.shadows) {
            shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
        }
        return () => {
            shadow.map?.dispose();
            shadow.map = null;
        };
    }, [quality.shadowMapSize, quality.shadows]);

    return (
        <>
            <hemisphereLight
                args={[
                    sceneColors.hemiSky,
                    sceneColors.hemiGround,
                    hemisphereIntensity,
                ]}
            />
            <directionalLight
                ref={sun}
                color={sceneColors.sun}
                intensity={sunIntensity}
                position={position}
                castShadow={quality.shadows}
                shadow-bias={SHADOW_BIAS}
                shadow-normalBias={SHADOW_NORMAL_BIAS}
                shadow-camera-left={-half}
                shadow-camera-right={half}
                shadow-camera-top={half}
                shadow-camera-bottom={-half}
                shadow-camera-near={SHADOW_NEAR}
                shadow-camera-far={far}
            />
            <directionalLight
                color={sceneColors.hemiSky}
                intensity={fillIntensity}
                position={FILL_POSITION}
            />
        </>
    );
});
