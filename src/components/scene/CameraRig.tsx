import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import { Box3, Sphere, Spherical, Vector3 } from "three";
import {
    CAMERA_DRAG_SMOOTH_TIME,
    CAMERA_SMOOTH_TIME,
    INTRO_DISTANCE,
    INTRO_MS,
    INTRO_POLAR,
    INTRO_SWING,
    LINE_HEIGHT,
    PINCH_SPEED,
    REVEAL_MS,
    WHEEL_SPEED,
} from "@/constants/scene";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Rect, Vec3 } from "@/lib/types";
import { useIntro } from "@/store/intro";

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

// Owns the camera and the intro: once `play` turns true (the first frame is
// drawn) one GSAP timeline raises the buildings (`reveal`) and flies the
// camera in, then input is enabled. Reduced motion skips straight to the end.
export function CameraRig({
    radius,
    center: [x, y, z],
    bounds,
    reveal,
    play,
}: {
    radius: number;
    center: Vec3;
    // The orbit target stays over this area.
    bounds: Rect;
    reveal: { value: number };
    play: boolean;
}) {
    const controls = useRef<CameraControlsImpl>(null);
    const framed = useRef<Spherical | null>(null);
    const canvas = useThree((state) => state.gl.domElement);
    const reducedMotion = useReducedMotion();
    const interactive = useIntro((state) => state.interactive);

    // Frame the city, then (before the intro) back the camera off to where
    // the flight starts.
    useEffect(() => {
        const current = controls.current;
        if (!current) return;
        current.fitToSphere(new Sphere(new Vector3(x, y, z), radius), false);
        if (useIntro.getState().interactive) return;
        framed.current = current.getSpherical(new Spherical()).clone();
        if (reducedMotion) return;
        const { theta, phi, radius: distance } = framed.current;
        current.rotateTo(theta + INTRO_SWING, phi * INTRO_POLAR, false);
        current.dollyTo(distance * INTRO_DISTANCE, false);
    }, [radius, x, y, z, reducedMotion]);

    useEffect(() => {
        if (!play) return;
        const current = controls.current;
        const to = framed.current;
        const finish = () => useIntro.setState({ interactive: true });
        if (reducedMotion || !current || !to) {
            reveal.value = 1;
            if (current && to) {
                current.rotateTo(to.theta, to.phi, false);
                current.dollyTo(to.radius, false);
            }
            finish();
            return;
        }
        const from = current.getSpherical(new Spherical()).clone();
        const flight = { t: 0 };
        const timeline = gsap
            .timeline({ onComplete: finish })
            .to(
                reveal,
                { value: 1, duration: REVEAL_MS / 1000, ease: "none" },
                0,
            )
            .to(
                flight,
                {
                    t: 1,
                    duration: INTRO_MS / 1000,
                    ease: "power3.out",
                    onUpdate: () => {
                        current.rotateTo(
                            lerp(from.theta, to.theta, flight.t),
                            lerp(from.phi, to.phi, flight.t),
                            false,
                        );
                        current.dollyTo(
                            lerp(from.radius, to.radius, flight.t),
                            false,
                        );
                    },
                },
                0,
            );
        return () => {
            timeline.kill();
        };
    }, [play, reducedMotion, reveal]);

    useEffect(() => {
        controls.current?.setBoundary(
            new Box3(
                new Vector3(bounds.minX, 0, bounds.minZ),
                new Vector3(bounds.maxX, y * 2, bounds.maxZ),
            ),
        );
    }, [bounds, y]);

    // camera-controls maps trackpad pinch to lens zoom and scales wheel input
    // differently per device, so wheel input is handled here instead.
    useEffect(() => {
        const spherical = new Spherical();
        const onWheel = (event: WheelEvent) => {
            if (!controls.current || !useIntro.getState().interactive) return;
            event.preventDefault();
            const pixels =
                event.deltaMode === WheelEvent.DOM_DELTA_LINE
                    ? event.deltaY * LINE_HEIGHT
                    : event.deltaY;
            const speed = event.ctrlKey ? PINCH_SPEED : WHEEL_SPEED;
            const { radius: distance } =
                controls.current.getSpherical(spherical);
            controls.current.dollyTo(distance * Math.exp(pixels * speed), true);
        };
        canvas.addEventListener("wheel", onWheel, { passive: false });
        return () => canvas.removeEventListener("wheel", onWheel);
    }, [canvas]);

    return (
        <CameraControls
            makeDefault
            ref={controls}
            enabled={interactive}
            mouseButtons-wheel={CameraControlsImpl.ACTION.NONE}
            smoothTime={reducedMotion ? 0 : CAMERA_SMOOTH_TIME}
            draggingSmoothTime={reducedMotion ? 0 : CAMERA_DRAG_SMOOTH_TIME}
            minDistance={radius / 2}
            maxDistance={radius * 6}
            maxPolarAngle={Math.PI / 2.2}
        />
    );
}
