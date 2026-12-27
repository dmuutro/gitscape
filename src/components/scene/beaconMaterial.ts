import {
    AdditiveBlending,
    type BufferGeometry,
    Color,
    CylinderGeometry,
    PlaneGeometry,
    ShaderMaterial,
    SphereGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
    BEACON_GLOW,
    BEACON_HALO_MIN_SIZE,
    BEACON_HALO_OPACITY,
    BEACON_HALO_RADIUS,
    BEACON_LAMP_MIN_SIZE,
    BEACON_LAMP_RADIUS,
    BEACON_MAST_HEIGHT,
    BEACON_MAST_RADIUS,
} from "@/constants/scene";
import beaconFragment from "@/shaders/beaconFragment.glsl";
import beaconVertex from "@/shaders/beaconVertex.glsl";
import revealBody from "@/shaders/revealBody.glsl";
import { sceneColors } from "@/themes";
import { REVEAL_DEFINES } from "./buildingMaterial";
import type { BeaconSpot, BuildingUniforms } from "./types";

const LAMP_HEIGHT = BEACON_MAST_HEIGHT + BEACON_LAMP_RADIUS;

export function createLampGeometry(): BufferGeometry {
    const mast = new CylinderGeometry(
        BEACON_MAST_RADIUS,
        BEACON_MAST_RADIUS,
        BEACON_MAST_HEIGHT,
        8,
    ).translate(0, BEACON_MAST_HEIGHT / 2, 0);
    const lamp = new SphereGeometry(BEACON_LAMP_RADIUS, 16, 12).translate(
        0,
        LAMP_HEIGHT,
        0,
    );
    const merged = mergeGeometries([mast, lamp]);
    mast.dispose();
    lamp.dispose();
    return merged;
}

export const createHaloGeometry = () => new PlaneGeometry(2, 2);

// Shares the buildings' uniform objects, so the beacon follows the reveal,
// selection dimming and postcard export without any work of its own.
export function createBeaconMaterials(
    shared: BuildingUniforms,
    { repo, roof, reveal }: BeaconSpot,
) {
    const options = {
        uniforms: {
            uReveal: shared.uReveal,
            uSelected: shared.uSelected,
            uDimmed: shared.uDimmed,
            uSelectAmount: shared.uSelectAmount,
            uClearStrength: shared.uClearStrength,
            uRepo: { value: repo },
            uRoof: { value: roof[1] },
            aReveal: { value: reveal },
            uBeacon: { value: new Color(sceneColors.beacon) },
            uMast: { value: new Color(sceneColors.road) },
        },
        vertexShader: beaconVertex.replace("REVEAL_BODY", revealBody),
        fragmentShader: beaconFragment,
    };
    const defines = {
        ...REVEAL_DEFINES,
        MAST_HEIGHT: BEACON_MAST_HEIGHT.toFixed(4),
        LAMP_HEIGHT: LAMP_HEIGHT.toFixed(4),
        LAMP_RADIUS: BEACON_LAMP_RADIUS.toFixed(4),
        LAMP_MIN_SIZE: BEACON_LAMP_MIN_SIZE.toFixed(4),
        HALO_MIN_SIZE: BEACON_HALO_MIN_SIZE.toFixed(4),
        LAMP_GLOW: BEACON_GLOW.toFixed(4),
        HALO_RADIUS: BEACON_HALO_RADIUS.toFixed(4),
        HALO_OPACITY: BEACON_HALO_OPACITY.toFixed(4),
    };
    return {
        lamp: new ShaderMaterial({ ...options, defines }),
        halo: new ShaderMaterial({
            ...options,
            defines: { ...defines, HALO: "" },
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
        }),
    };
}
