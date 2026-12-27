import { memo, useEffect, useMemo } from "react";
import {
    createBeaconMaterials,
    createHaloGeometry,
    createLampGeometry,
} from "./beaconMaterial";
import type { BeaconSpot, BuildingUniforms } from "./types";

export const Beacon = memo(function Beacon({
    spot,
    uniforms,
}: {
    spot: BeaconSpot;
    uniforms: BuildingUniforms;
}) {
    const parts = useMemo(
        () => ({
            lampGeometry: createLampGeometry(),
            haloGeometry: createHaloGeometry(),
            ...createBeaconMaterials(uniforms, spot),
        }),
        [uniforms, spot],
    );
    useEffect(
        () => () => {
            for (const part of Object.values(parts)) part.dispose();
        },
        [parts],
    );

    // The shader moves the vertices up to the roof, so culling can't rely on
    // the geometry's bounds.
    return (
        <group position={[spot.roof[0], 0, spot.roof[2]]}>
            <mesh
                geometry={parts.lampGeometry}
                material={parts.lamp}
                frustumCulled={false}
            />
            <mesh
                geometry={parts.haloGeometry}
                material={parts.halo}
                frustumCulled={false}
            />
        </group>
    );
});
