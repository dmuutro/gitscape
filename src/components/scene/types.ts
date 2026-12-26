import type { Vector3 } from "three";
import type { createBuildingUniforms } from "./buildingUniforms";

export type BuildingUniforms = ReturnType<typeof createBuildingUniforms>;

export type CameraView = { position: Vector3; target: Vector3 };
