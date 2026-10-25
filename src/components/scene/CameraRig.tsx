import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Sphere, Spherical, Vector3 } from "three";
import {
    CAMERA_DRAG_SMOOTH_TIME,
    CAMERA_SMOOTH_TIME,
    LINE_HEIGHT,
    PINCH_SPEED,
    WHEEL_SPEED,
} from "@/constants/scene";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Vec3 } from "@/lib/types";

export function CameraRig({
    radius,
    center: [x, y, z],
}: {
    radius: number;
    center: Vec3;
}) {
    const controls = useRef<CameraControlsImpl>(null);
    const canvas = useThree((state) => state.gl.domElement);
    const reducedMotion = useReducedMotion();

    useEffect(() => {
        controls.current?.fitToSphere(
            new Sphere(new Vector3(x, y, z), radius),
            false,
        );
    }, [radius, x, y, z]);

    // camera-controls maps trackpad pinch to lens zoom and scales wheel input
    // differently per device, so wheel input is handled here instead.
    useEffect(() => {
        const spherical = new Spherical();
        const onWheel = (event: WheelEvent) => {
            if (!controls.current) return;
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
            mouseButtons-wheel={CameraControlsImpl.ACTION.NONE}
            smoothTime={reducedMotion ? 0 : CAMERA_SMOOTH_TIME}
            draggingSmoothTime={reducedMotion ? 0 : CAMERA_DRAG_SMOOTH_TIME}
            minDistance={radius / 2}
            maxDistance={radius * 6}
            maxPolarAngle={Math.PI / 2.2}
        />
    );
}
