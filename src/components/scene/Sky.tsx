import { useFrame } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef } from "react";
import {
    BackSide,
    BufferAttribute,
    Color,
    type Mesh,
    SphereGeometry,
} from "three";
import { SKY_NAME, SKY_SEGMENTS } from "@/constants/scene";
import { skyColor } from "./utils";

// A vertex-colored dome that follows the camera, so it never clips or drifts.
export const Sky = memo(function Sky({ radius }: { radius: number }) {
    const ref = useRef<Mesh>(null);
    const geometry = useMemo(() => {
        const next = new SphereGeometry(1, SKY_SEGMENTS, SKY_SEGMENTS);
        const positions = next.getAttribute("position");
        const colors = new Float32Array(positions.count * 3);
        const color = new Color();
        for (let i = 0; i < positions.count; i++) {
            skyColor(positions.getY(i), color).toArray(colors, i * 3);
        }
        next.setAttribute("color", new BufferAttribute(colors, 3));
        return next;
    }, []);
    useEffect(() => () => geometry.dispose(), [geometry]);

    useFrame(({ camera }) => {
        ref.current?.position.copy(camera.position);
    });

    return (
        <mesh
            ref={ref}
            name={SKY_NAME}
            geometry={geometry}
            scale={radius}
            renderOrder={-1}
        >
            <meshBasicMaterial
                vertexColors
                side={BackSide}
                fog={false}
                depthWrite={false}
            />
        </mesh>
    );
});
