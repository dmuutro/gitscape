import { type ThreeEvent, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo } from "react";
import {
    InstancedBufferAttribute,
    InstancedInterleavedBuffer,
    InterleavedBufferAttribute,
    type MeshDepthMaterial,
    type MeshStandardMaterial,
} from "three";
import { ATTRS_SIZE, REVEAL_ORDER_OFFSET, SHAPES } from "@/constants/layout";
import { CLICK_SLOP, TOUCH_CLICK_SLOP } from "@/constants/scene";
import { isCoarsePointer, shouldHoverPointer } from "@/hooks/useCoarsePointer";
import type { CityLayout, Shape, ShapeMesh } from "@/lib/types";
import type { Filters } from "@/lib/visibility";
import { useIntro } from "@/store/intro";
import { useSelection } from "@/store/selection";
import { sceneColors } from "@/themes";
import { Beacon } from "./Beacon";
import {
    createBuildingDepthMaterial,
    createBuildingMaterial,
} from "./buildingMaterial";
import {
    createBuildingUniforms,
    syncBuildingUniforms,
} from "./buildingUniforms";
import { createShapeGeometry } from "./shapes";
import type { BeaconSpot } from "./types";
import { visibleRepo } from "./utils";

// `filters` replaces the saved filters when given (the landing demo).
// `reveal` is the wave progress the intro tweens (see CameraRig).
export const Buildings = memo(function Buildings({
    meshes,
    filters,
    reveal,
    beacon,
}: {
    meshes: CityLayout["meshes"];
    filters?: Filters;
    reveal: { value: number };
    beacon: BeaconSpot | null;
}) {
    const canvas = useThree((state) => state.gl.domElement);
    const uniforms = useMemo(
        () => createBuildingUniforms(sceneColors, reveal),
        [reveal],
    );

    // Share 2 main materials (flat + curved) and 1 depth material across all
    // 7 shape InstancedMeshes instead of allocating 14 materials.
    const materials = useMemo(
        () => ({
            flat: createBuildingMaterial(uniforms, { curved: false }),
            curved: createBuildingMaterial(uniforms, { curved: true }),
            depth: createBuildingDepthMaterial(uniforms),
        }),
        [uniforms],
    );

    useEffect(
        () => () => {
            materials.flat.dispose();
            materials.curved.dispose();
            materials.depth.dispose();
        },
        [materials],
    );

    useEffect(
        () => syncBuildingUniforms(uniforms, filters),
        [uniforms, filters],
    );

    // Update the pointer cursor via store subscription so hovering buildings
    // triggers zero React re-renders.
    useEffect(() => {
        const syncCursor = (hovered: number | null) => {
            canvas.style.cursor = hovered === null ? "" : "pointer";
        };
        syncCursor(useSelection.getState().hovered);
        const unsubscribe = useSelection.subscribe((state, prev) => {
            if ((state.hovered === null) !== (prev.hovered === null)) {
                syncCursor(state.hovered);
            }
        });
        return () => {
            unsubscribe();
            canvas.style.cursor = "";
        };
    }, [canvas]);

    return (
        <>
            {SHAPES.map((shape) =>
                meshes[shape].count > 0 ? (
                    <ShapeInstances
                        key={shape}
                        shape={shape}
                        mesh={meshes[shape]}
                        material={
                            shape === "cylinder"
                                ? materials.curved
                                : materials.flat
                        }
                        depthMaterial={materials.depth}
                        filters={filters}
                    />
                ) : null,
            )}
            {beacon && <Beacon spot={beacon} uniforms={uniforms} />}
        </>
    );
});

const ShapeInstances = memo(function ShapeInstances({
    shape,
    mesh,
    material,
    depthMaterial,
    filters,
}: {
    shape: Shape;
    mesh: ShapeMesh;
    material: MeshStandardMaterial;
    depthMaterial: MeshDepthMaterial;
    filters?: Filters;
}) {
    const geometry = useMemo(() => {
        const next = createShapeGeometry(shape);
        const attrs = new InstancedInterleavedBuffer(mesh.attrs, ATTRS_SIZE);
        next.setAttribute(
            "aColor",
            new InterleavedBufferAttribute(attrs, 3, 0),
        );
        next.setAttribute("aData", new InterleavedBufferAttribute(attrs, 4, 3));
        next.setAttribute(
            "aReveal",
            new InterleavedBufferAttribute(attrs, 1, REVEAL_ORDER_OFFSET),
        );
        next.setAttribute(
            "aRepo",
            new InstancedBufferAttribute(mesh.repoIndex, 1),
        );
        return next;
    }, [shape, mesh]);

    useEffect(() => () => geometry.dispose(), [geometry]);

    const onPointerOver = (event: ThreeEvent<PointerEvent>) => {
        if (!shouldHoverPointer(event.pointerType)) return;
        if (!useIntro.getState().interactive) return;
        const repo = visibleRepo(mesh, event.instanceId, filters);
        if (repo === null) return;
        event.stopPropagation();
        useSelection.setState({ hovered: repo });
    };

    const onPointerOut = () => {
        if (useSelection.getState().hovered !== null) {
            useSelection.setState({ hovered: null });
        }
    };

    return (
        // biome-ignore lint/a11y/noStaticElementInteractions: a three.js object, not DOM; keyboard access is the repo list.
        <instancedMesh
            args={[geometry, material, mesh.count]}
            customDepthMaterial={depthMaterial}
            castShadow
            receiveShadow
            onPointerOver={onPointerOver}
            onPointerOut={onPointerOut}
            onClick={(event) => {
                const slop = isCoarsePointer() ? TOUCH_CLICK_SLOP : CLICK_SLOP;
                if (event.delta > slop) return;
                if (!useIntro.getState().interactive) return;
                const repo = visibleRepo(mesh, event.instanceId, filters);
                if (repo === null) return;
                event.stopPropagation();
                useSelection.setState({ selected: repo, focused: repo });
            }}
        >
            <instancedBufferAttribute
                attach="instanceMatrix"
                args={[mesh.matrices, 16]}
            />
        </instancedMesh>
    );
});
