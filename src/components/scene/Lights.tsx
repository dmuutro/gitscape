import { useEffect, useRef } from "react";
import type { DirectionalLight } from "three";
import {
    FILL_DIRECTION,
    QUALITY,
    SHADOW_BIAS,
    SHADOW_NEAR,
    SHADOW_NORMAL_BIAS,
} from "@/constants/scene";
import type { Rect } from "@/lib/types";
import { useSettings } from "@/store/settings";
import { useTuning } from "@/store/tuning";
import { defaultThemeId, themes } from "@/themes";
import { sunShadowFrame } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

export function Lights({ island, height }: { island: Rect; height: number }) {
    const sun = useRef<DirectionalLight>(null);
    const quality = QUALITY[useSettings((state) => state.quality)];
    const { hemisphereIntensity, sunIntensity, fillIntensity } = useTuning();
    const { position, half, far } = sunShadowFrame(island, height);

    // A new map size only takes effect once the old shadow map is dropped.
    useEffect(() => {
        const shadow = sun.current?.shadow;
        if (!shadow) return;
        shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
        shadow.map?.dispose();
        shadow.map = null;
    }, [quality.shadowMapSize]);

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
                position={[...FILL_DIRECTION]}
            />
        </>
    );
}
