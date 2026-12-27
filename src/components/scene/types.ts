import type { Vector3 } from "three";
import type { Vec3 } from "@/lib/types";
import type { createBuildingUniforms } from "./buildingUniforms";

export type BuildingUniforms = ReturnType<typeof createBuildingUniforms>;

// `reveal` is the repo's place in the reveal wave, 0 → 1.
export type BeaconSpot = { repo: number; roof: Vec3; reveal: number };

export type CameraView = { position: Vector3; target: Vector3 };
