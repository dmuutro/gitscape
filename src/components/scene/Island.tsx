import { useEffect, useMemo } from "react";
import { ExtrudeGeometry, Shape } from "three";
import { ISLAND_CORNER_RADIUS, ISLAND_DEPTH } from "@/constants/scene";
import type { Rect } from "@/lib/types";
import { defaultThemeId, themes } from "@/themes";
import { islandRect } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

function roundedRect({ minX, minZ, maxX, maxZ }: Rect): Shape {
    const r = Math.min(
        ISLAND_CORNER_RADIUS,
        (maxX - minX) / 2,
        (maxZ - minZ) / 2,
    );
    return new Shape()
        .moveTo(minX + r, minZ)
        .lineTo(maxX - r, minZ)
        .quadraticCurveTo(maxX, minZ, maxX, minZ + r)
        .lineTo(maxX, maxZ - r)
        .quadraticCurveTo(maxX, maxZ, maxX - r, maxZ)
        .lineTo(minX + r, maxZ)
        .quadraticCurveTo(minX, maxZ, minX, maxZ - r)
        .lineTo(minX, minZ + r)
        .quadraticCurveTo(minX, minZ, minX + r, minZ);
}

// A slab whose top face is at y = 0. Extrusion runs along +z, so rotating
// it a quarter turn about x sends the depth downward and maps shape y to z.
export function Island({ bounds }: { bounds: Rect }) {
    const geometry = useMemo(
        () =>
            new ExtrudeGeometry(roundedRect(islandRect(bounds)), {
                depth: ISLAND_DEPTH,
                bevelEnabled: false,
                curveSegments: 8,
            }).rotateX(Math.PI / 2),
        [bounds],
    );
    useEffect(() => () => geometry.dispose(), [geometry]);

    // Extrude groups: 0 is the top and bottom caps, 1 is the cliffs.
    return (
        <mesh geometry={geometry}>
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
