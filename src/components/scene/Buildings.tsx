import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, type InstancedBufferAttribute } from "three";
import { SHAPES } from "@/constants/layout";
import { CLICK_SLOP, DIMMED, HOVER_TINT } from "@/constants/scene";
import type { CityLayout, Shape, ShapeMesh } from "@/lib/types";
import { useSelection } from "@/store/selection";
import { defaultThemeId, themes } from "@/themes";
import { createShapeGeometry } from "./shapes";

export function Buildings({ meshes }: { meshes: CityLayout["meshes"] }) {
    const hovered = useSelection((state) => state.hovered);
    const canvas = useThree((state) => state.gl.domElement);

    useEffect(() => {
        canvas.style.cursor = hovered === null ? "" : "pointer";
        return () => {
            canvas.style.cursor = "";
        };
    }, [canvas, hovered]);

    return SHAPES.map((shape) =>
        meshes[shape].count > 0 ? (
            <ShapeInstances key={shape} shape={shape} mesh={meshes[shape]} />
        ) : null,
    );
}

function ShapeInstances({ shape, mesh }: { shape: Shape; mesh: ShapeMesh }) {
    const { count, repoIndex, matrices } = mesh;
    const { hovered, focused, selected } = useSelection();

    const geometry = useMemo(() => createShapeGeometry(shape), [shape]);
    const instanceColors = useMemo(() => new Float32Array(count * 3), [count]);
    const colorAttribute = useRef<InstancedBufferAttribute>(null);

    useEffect(() => () => geometry.dispose(), [geometry]);

    useEffect(() => {
        const color = new Color();
        const sceneColors = themes[defaultThemeId].scene;
        const buildingColor = new Color(sceneColors.outskirts);
        const selectionColor = new Color(sceneColors.selection);
        for (let i = 0; i < count; i++) {
            const repo = repoIndex[i];
            color.copy(repo === selected ? selectionColor : buildingColor);
            if ((repo === hovered || repo === focused) && repo !== selected) {
                color.lerp(selectionColor, HOVER_TINT);
            }
            if (selected !== null && repo !== selected) {
                color.multiplyScalar(DIMMED);
            }
            color.toArray(instanceColors, i * 3);
        }
        if (colorAttribute.current) colorAttribute.current.needsUpdate = true;
    }, [count, repoIndex, hovered, focused, selected, instanceColors]);

    const repoAt = (instanceId: number | undefined) =>
        instanceId === undefined ? null : repoIndex[instanceId];

    return (
        // biome-ignore lint/a11y/noStaticElementInteractions: a three.js object, not DOM; keyboard access is the repo list.
        <instancedMesh
            args={[geometry, undefined, count]}
            onPointerOver={(event) => {
                if (event.pointerType !== "mouse") return;
                event.stopPropagation();
                useSelection.setState({ hovered: repoAt(event.instanceId) });
            }}
            onPointerOut={() => useSelection.setState({ hovered: null })}
            onClick={(event) => {
                if (event.delta > CLICK_SLOP) return;
                event.stopPropagation();
                const repo = repoAt(event.instanceId);
                useSelection.setState({ selected: repo, focused: repo });
            }}
        >
            <instancedBufferAttribute
                attach="instanceMatrix"
                args={[matrices, 16]}
            />
            <instancedBufferAttribute
                ref={colorAttribute}
                attach="instanceColor"
                args={[instanceColors, 3]}
            />
            <meshStandardMaterial />
        </instancedMesh>
    );
}
