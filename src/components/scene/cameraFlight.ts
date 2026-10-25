import type { CameraControlsImpl } from "@react-three/drei";
import gsap from "gsap";
import { type Sphere, Spherical } from "three";
import { INTRO_DISTANCE, INTRO_POLAR, INTRO_SWING } from "@/constants/scene";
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

export function frameCityView(
    controls: CameraControlsImpl,
    sphere: Sphere,
    preserveSelection: boolean,
) {
    if (preserveSelection) return null;
    controls.fitToSphere(sphere, false);
    return controls.getSpherical(new Spherical()).clone();
}

export function prepareIntroView(
    controls: CameraControlsImpl,
    to: Spherical,
    reducedMotion: boolean,
) {
    controls.rotateTo(
        to.theta + (reducedMotion ? 0 : INTRO_SWING),
        to.phi * (reducedMotion ? 1 : INTRO_POLAR),
        false,
    );
    controls.dollyTo(to.radius * (reducedMotion ? 1 : INTRO_DISTANCE), false);
}
