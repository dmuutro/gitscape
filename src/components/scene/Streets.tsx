import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import { ROAD_Y } from "@/constants/scene";
import { defaultThemeId, themes } from "@/themes";
import { groundQuads, unpackRects } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

export function Streets({ streets }: { streets: Float32Array }) {
    const geometry = useMemo(() => {
        const next = new BufferGeometry();
        next.setAttribute(
            "position",
            new BufferAttribute(groundQuads(unpackRects(streets), ROAD_Y), 3),
        );
        next.computeVertexNormals();
        return next;
    }, [streets]);
    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <mesh geometry={geometry} receiveShadow>
            <meshStandardMaterial
                color={sceneColors.road}
                polygonOffset
                polygonOffsetFactor={-2}
                polygonOffsetUnits={-2}
            />
        </mesh>
    );
}
