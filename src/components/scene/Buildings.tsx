import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
    InstancedBufferAttribute,
    InstancedInterleavedBuffer,
    InterleavedBufferAttribute,
} from "three";
import { ATTRS_SIZE, GROUP_CODES, SHAPES } from "@/constants/layout";
import { CLICK_SLOP } from "@/constants/scene";
import type { CityLayout, Shape, ShapeMesh } from "@/lib/types";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { defaultThemeId, themes } from "@/themes";
import {
    type BuildingUniforms,
    createBuildingMaterial,
    createBuildingUniforms,
} from "./buildingMaterial";
import { createShapeGeometry } from "./shapes";

const sceneColors = themes[defaultThemeId].scene;
const index = (repo: number | null) => repo ?? -1;

export function Buildings({ meshes }: { meshes: CityLayout["meshes"] }) {
    const hovered = useSelection((state) => state.hovered);
    const canvas = useThree((state) => state.gl.domElement);
    const uniforms = useMemo(() => createBuildingUniforms(sceneColors), []);

    useEffect(() => {
        const sync = () => {
            const selection = useSelection.getState();
            const settings = useSettings.getState();
            uniforms.uHovered.value = index(selection.hovered);
            uniforms.uFocused.value = index(selection.focused);
            uniforms.uSelected.value = index(selection.selected);
            uniforms.uForceShown.value = index(selection.forceShown);
            uniforms.uShowForks.value = Number(settings.showForks);
            uniforms.uShowArchived.value = Number(settings.showArchived);
        };
        sync();
        const unsubscribeSelection = useSelection.subscribe(sync);
        const unsubscribeSettings = useSettings.subscribe(sync);
        return () => {
            unsubscribeSelection();
            unsubscribeSettings();
        };
    }, [uniforms]);

    useEffect(() => {
        canvas.style.cursor = hovered === null ? "" : "pointer";
        return () => {
            canvas.style.cursor = "";
        };
    }, [canvas, hovered]);

    return SHAPES.map((shape) =>
        meshes[shape].count > 0 ? (
            <ShapeInstances
                key={shape}
                shape={shape}
                mesh={meshes[shape]}
                uniforms={uniforms}
            />
        ) : null,
    );
}

// Hidden instances still raycast, so events on them pass through.
function visibleRepo(mesh: ShapeMesh, instance: number | undefined) {
    if (instance === undefined) return null;
    const repo = mesh.repoIndex[instance];
    const group = mesh.attrs[instance * ATTRS_SIZE + 5];
    const { showForks, showArchived } = useSettings.getState();
    const { selected, focused, forceShown } = useSelection.getState();
    const hidden =
        (group === GROUP_CODES.forks && !showForks) ||
        (group === GROUP_CODES.archived && !showArchived);
    const pinned = repo === selected || repo === focused || repo === forceShown;
    return hidden && !pinned ? null : repo;
}

function ShapeInstances({
    shape,
    mesh,
    uniforms,
}: {
    shape: Shape;
    mesh: ShapeMesh;
    uniforms: BuildingUniforms;
}) {
    const geometry = useMemo(() => {
        const next = createShapeGeometry(shape);
        const attrs = new InstancedInterleavedBuffer(mesh.attrs, ATTRS_SIZE);
        next.setAttribute(
            "aColor",
            new InterleavedBufferAttribute(attrs, 3, 0),
        );
        next.setAttribute("aData", new InterleavedBufferAttribute(attrs, 3, 3));
        next.setAttribute(
            "aRepo",
            new InstancedBufferAttribute(mesh.repoIndex, 1),
        );
        return next;
    }, [shape, mesh]);
    const material = useMemo(
        () =>
            createBuildingMaterial(uniforms, { curved: shape === "cylinder" }),
        [uniforms, shape],
    );

    useEffect(() => () => geometry.dispose(), [geometry]);
    useEffect(() => () => material.dispose(), [material]);

    const onPointerOver = (event: ThreeEvent<PointerEvent>) => {
        if (event.pointerType !== "mouse") return;
        const repo = visibleRepo(mesh, event.instanceId);
        if (repo === null) return;
        event.stopPropagation();
        useSelection.setState({ hovered: repo });
    };

    return (
        // biome-ignore lint/a11y/noStaticElementInteractions: a three.js object, not DOM; keyboard access is the repo list.
        <instancedMesh
            args={[geometry, material, mesh.count]}
            onPointerOver={onPointerOver}
            onPointerOut={() => useSelection.setState({ hovered: null })}
            onClick={(event) => {
                if (event.delta > CLICK_SLOP) return;
                const repo = visibleRepo(mesh, event.instanceId);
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
}
