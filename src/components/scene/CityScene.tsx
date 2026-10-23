"use client";

import { CameraControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { wrap } from "comlink";
import { useEffect, useMemo, useState } from "react";
import { BoxGeometry, Sphere, Vector3 } from "three";
import type { CityData, CityLayout } from "@/lib/types";
import { defaultThemeId, themes } from "@/themes";
import type { LayoutWorkerApi } from "@/workers/layout.worker";

const colors = themes[defaultThemeId].scene;
const GROUND_MARGIN = 2;

export default function CityScene({ data }: { data: CityData }) {
    const [layout, setLayout] = useState<CityLayout>();

    useEffect(() => {
        const worker = new Worker(
            new URL("../../workers/layout.worker.ts", import.meta.url),
            { type: "module" },
        );
        wrap<LayoutWorkerApi>(worker).buildLayout(data).then(setLayout);
        return () => worker.terminate();
    }, [data]);

    if (!layout) return null;

    const { minX, minZ, maxX, maxZ } = layout.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const radius = Math.hypot(width, depth) / 2;

    return (
        <Canvas camera={{ position: [radius, radius, radius], fov: 45 }}>
            <color attach="background" args={[colors.skyTop]} />
            <hemisphereLight args={[colors.hemiSky, colors.hemiGround, 1.5]} />
            <directionalLight color={colors.sun} position={[1, 2, 1]} />
            <mesh rotation-x={-Math.PI / 2}>
                <planeGeometry
                    args={[
                        width + GROUND_MARGIN * 2,
                        depth + GROUND_MARGIN * 2,
                    ]}
                />
                <meshStandardMaterial color={colors.islandTop} />
            </mesh>
            <Buildings matrices={layout.matrices} />
            <CameraControls
                makeDefault
                ref={(controls) => {
                    controls?.fitToSphere(
                        new Sphere(new Vector3(), radius),
                        false,
                    );
                }}
                minDistance={radius / 2}
                maxDistance={radius * 6}
                maxPolarAngle={Math.PI / 2.2}
            />
        </Canvas>
    );
}

function Buildings({ matrices }: { matrices: Float32Array }) {
    // Layout puts each building's base at y = 0, so the box sits on it.
    const geometry = useMemo(
        () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        [],
    );

    return (
        <instancedMesh args={[geometry, undefined, matrices.length / 16]}>
            <instancedBufferAttribute
                attach="instanceMatrix"
                args={[matrices, 16]}
            />
            <meshStandardMaterial color={colors.outskirts} />
        </instancedMesh>
    );
}
