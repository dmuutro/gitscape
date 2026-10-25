import type { CameraControlsImpl } from "@react-three/drei";
import gsap from "gsap";
import type { CameraView } from "./types";

// GSAP owns interpolation; CameraControls applies each frame without damping.
export function flyToView(
    controls: CameraControlsImpl,
    from: CameraView,
    to: CameraView,
    duration: number,
    onComplete: () => void,
) {
    const progress = { t: 0 };
    return gsap.to(progress, {
        t: 1,
        duration,
        ease: "power3.out",
        onUpdate: () => {
            controls.lerpLookAt(
                ...from.position.toArray(),
                ...from.target.toArray(),
                ...to.position.toArray(),
                ...to.target.toArray(),
                progress.t,
                false,
            );
        },
        onComplete,
    });
}
