import { StatsGl } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { monitor, useControls } from "leva";
import { useEffect, useRef } from "react";
import { QUALITY_LEVELS, tuningDefaults } from "@/constants/scene";
import { useSettings } from "@/store/settings";
import { useTuning } from "@/store/tuning";

// Dev builds only: a Leva panel bound to the tuning store, draw calls from
// gl.info and a StatsGl overlay. (r3f-perf breaks Turbopack's dev source
// maps, so STACK's fallback is used.)
export default function DevTools() {
    const gl = useThree((state) => state.gl);
    const frame = useRef({ calls: 0, triangles: 0 });

    // Post-processing renders several passes per frame, so counters are
    // summed over the frame and reset here instead of per render call.
    useEffect(() => {
        gl.info.autoReset = false;
        return () => {
            gl.info.autoReset = true;
        };
    }, [gl]);
    useFrame(() => {
        frame.current = {
            calls: gl.info.render.calls,
            triangles: gl.info.render.triangles,
        };
        gl.info.reset();
    });

    useControls("Renderer", {
        drawCalls: monitor(() => frame.current.calls, { graph: false }),
        triangles: monitor(() => frame.current.triangles, { graph: false }),
    });
    useControls("Scene", {
        quality: {
            value: useSettings.getState().quality,
            options: [...QUALITY_LEVELS],
            onChange: (quality) => useSettings.setState({ quality }),
        },
        ...Object.fromEntries(
            Object.entries(tuningDefaults).map(([key, value]) => [
                key,
                {
                    value,
                    min: 0,
                    max: value * 4 || 1,
                    step: 0.01,
                    onChange: (next: number) =>
                        useTuning.setState({ [key]: next }),
                },
            ]),
        ),
    });
    return <StatsGl clearStatsGlStyle className="fixed bottom-4 right-4" />;
}
