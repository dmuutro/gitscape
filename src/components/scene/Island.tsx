import { useEffect, useMemo } from "react";
import { ExtrudeGeometry } from "three";
import { ISLAND_CURVE_SEGMENTS, ISLAND_DEPTH } from "@/constants/scene";
import type { Rect } from "@/lib/types";
import { defaultThemeId, themes } from "@/themes";
import { islandRect, roundedRect } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

// A slab whose top face is at y = 0. Extrusion runs along +z, so rotating
// it a quarter turn about x sends the depth downward and maps shape y to z.
export function Island({ bounds }: { bounds: Rect }) {
    const geometry = useMemo(
        () =>
            new ExtrudeGeometry(roundedRect(islandRect(bounds)), {
                depth: ISLAND_DEPTH,
                bevelEnabled: false,
                curveSegments: ISLAND_CURVE_SEGMENTS,
            }).rotateX(Math.PI / 2),
        [bounds],
    );
    useEffect(() => () => geometry.dispose(), [geometry]);

    // Extrude groups: 0 is the top and bottom caps, 1 is the cliffs.
    return (
        <mesh geometry={geometry} receiveShadow>
            <meshStandardMaterial
                attach="material-0"
                color={sceneColors.islandTop}
            />
            <meshStandardMaterial
                attach="material-1"
                color={sceneColors.islandSide}
            />
        </mesh>
    );
}
