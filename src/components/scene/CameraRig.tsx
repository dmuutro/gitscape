import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Sphere, Spherical, Vector3 } from "three";

// Zoom factor per pixel of scroll. Trackpad pinch sends far smaller deltas.
const WHEEL_SPEED = 0.003;
const PINCH_SPEED = 0.01;
const LINE_HEIGHT = 16;

export function CameraRig({ radius }: { radius: number }) {
    const controls = useRef<CameraControlsImpl>(null);
    const canvas = useThree((state) => state.gl.domElement);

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
            ref={(instance) => {
                controls.current = instance;
                instance?.fitToSphere(new Sphere(new Vector3(), radius), false);
            }}
            mouseButtons-wheel={CameraControlsImpl.ACTION.NONE}
            smoothTime={0.1}
            minDistance={radius / 2}
            maxDistance={radius * 6}
            maxPolarAngle={Math.PI / 2.2}
        />
    );
}
