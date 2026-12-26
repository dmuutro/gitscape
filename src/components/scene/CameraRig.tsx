import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Box3, MathUtils, Sphere, Spherical, Vector3 } from "three";
import {
    CAMERA_DRAG_SMOOTH_TIME,
    CAMERA_SMOOTH_TIME,
    FLY_TO_MS,
    FLY_TO_PADDING,
    INTRO_MS,
    LINE_HEIGHT,
    PINCH_SPEED,
    REVEAL_MS,
    WHEEL_SPEED,
} from "@/constants/scene";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { repoMatrix } from "@/lib/layout/instances";
import { isTestMode } from "@/lib/testMode";
import type { CityLayout, Rect, Vec3 } from "@/lib/types";
import { useIntro } from "@/store/intro";
import { useSelection } from "@/store/selection";
import { flyToView, frameCityView, prepareIntroView } from "./cameraFlight";
import type { CameraView } from "./types";

// Owns the camera and the intro: once `play` turns true (the first frame is
// drawn) one GSAP timeline raises the buildings (`reveal`) and flies the
// camera in, then input is enabled. Reduced motion skips straight to the end.
export function CameraRig({
    radius,
    layout,
    center: [x, y, z],
    bounds,
    reveal,
    play,
}: {
    radius: number;
    layout: CityLayout;
    center: Vec3;
    // The orbit target stays over this area.
    bounds: Rect;
    reveal: { value: number };
    play: boolean;
}) {
    const controls = useRef<CameraControlsImpl>(null);
    const currentLayout = useRef(layout);
    useEffect(() => {
        currentLayout.current = layout;
    }, [layout]);
    const home = useRef<CameraView | null>(null);
    const flight = useRef<gsap.core.Tween | null>(null);
    const selected = useSelection((state) => state.selected);
    const framed = useRef<Spherical | null>(null);
    const canvas = useThree((state) => state.gl.domElement);
    const reducedMotion = useReducedMotion();
    const instant = reducedMotion || isTestMode();
    const interactive = useIntro((state) => state.interactive);

    const cancelFlight = useCallback(() => {
        flight.current?.kill();
        // Once deselected, manual input establishes a new exploration view.
        if (useSelection.getState().selected === null) home.current = null;
    }, []);

    useLayoutEffect(() => {
        controls.current?.setBoundary(
            new Box3(
                new Vector3(bounds.minX, 0, bounds.minZ),
                new Vector3(bounds.maxX, y * 2, bounds.maxZ),
            ),
        );
    }, [bounds, y]);

    // Bounds changes must not steal a selected view or discard its return view.
    useLayoutEffect(() => {
        const current = controls.current;
        if (!current) return;
        const next = frameCityView(
            current,
            new Sphere(new Vector3(x, y, z), radius),
            useIntro.getState().interactive &&
                useSelection.getState().selected !== null,
        );
        if (!next) return;
        flight.current?.kill();
        home.current = null;
        framed.current = next;
    }, [radius, x, y, z]);

    // Set the backed-off pose before any frame can be drawn, not at `play`.
    // biome-ignore lint/correctness/useExhaustiveDependencies: bounds changes replace framed.current in the preceding effect.
    useLayoutEffect(() => {
        const current = controls.current;
        const to = framed.current;
        if (!current || !to || useIntro.getState().interactive) return;
        prepareIntroView(current, to, instant);
    }, [radius, x, y, z, instant]);

    useEffect(() => {
        if (!play || useIntro.getState().interactive) return;
        const current = controls.current;
        const to = framed.current;
        const finish = () => useIntro.setState({ interactive: true });
        if (instant || !current || !to) {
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
                            MathUtils.lerp(from.theta, to.theta, flight.t),
                            MathUtils.lerp(from.phi, to.phi, flight.t),
                            false,
                        );
                        current.dollyTo(
                            MathUtils.lerp(from.radius, to.radius, flight.t),
                            false,
                        );
                    },
                },
                0,
            );
        return () => {
            timeline.kill();
        };
    }, [play, instant, reveal]);

    // All input paths select through the same store. Keep the original view
    // until the return flight finishes, including when flights are interrupted.
    useEffect(() => {
        const current = controls.current;
        if (!current || !interactive) return;
        if (instant) {
            if (selected === null) home.current = null;
            return;
        }
        current.stop();
        const from = {
            position: current.getPosition(new Vector3(), false),
            target: current.getTarget(new Vector3(), false),
        };
        let to = home.current;
        if (selected !== null) {
            home.current ??= from;
            const m = repoMatrix(currentLayout.current, selected);
            const target = new Vector3(m[12], m[13] + m[5] / 2, m[14]);
            const distance = Math.max(
                current.minDistance,
                current.getDistanceToFitSphere(
                    Math.hypot(m[0], m[5], m[10]) / 2,
                ) * FLY_TO_PADDING,
            );
            to = {
                target,
                position: from.position
                    .clone()
                    .sub(from.target)
                    .setLength(distance)
                    .add(target),
            };
        }
        if (!to) return;
        flight.current = flyToView(current, from, to, FLY_TO_MS / 1000, () => {
            if (selected === null) home.current = null;
        });
        return () => {
            flight.current?.kill();
        };
    }, [selected, interactive, instant]);

    // camera-controls maps trackpad pinch to lens zoom and scales wheel input
    // differently per device, so wheel input is handled here instead.
    useEffect(() => {
        const spherical = new Spherical();
        const onWheel = (event: WheelEvent) => {
            if (!controls.current || !useIntro.getState().interactive) return;
            event.preventDefault();
            cancelFlight();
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
    }, [canvas, cancelFlight]);

    return (
        <CameraControls
            makeDefault
            ref={controls}
            enabled={interactive}
            onControlStart={cancelFlight}
            mouseButtons-wheel={CameraControlsImpl.ACTION.NONE}
            touches-one={CameraControlsImpl.ACTION.TOUCH_ROTATE}
            touches-two={CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK}
            touches-three={CameraControlsImpl.ACTION.TOUCH_TRUCK}
            smoothTime={instant ? 0 : CAMERA_SMOOTH_TIME}
            draggingSmoothTime={instant ? 0 : CAMERA_DRAG_SMOOTH_TIME}
            minDistance={radius / 2}
            maxDistance={radius * 6}
            maxPolarAngle={Math.PI / 2.2}
        />
    );
}
