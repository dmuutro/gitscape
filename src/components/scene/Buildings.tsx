import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, Color, type InstancedBufferAttribute } from "three";
import { CLICK_SLOP, DIMMED, HOVER_TINT } from "@/constants/scene";
import { useSelection } from "@/store/selection";

import { defaultThemeId, themes } from "@/themes";

export function Buildings({ matrices }: { matrices: Float32Array }) {
    const count = matrices.length / 16;
    const { hovered, focused, selected } = useSelection();
    const canvas = useThree((state) => state.gl.domElement);

    // Layout puts each building's base at y = 0, so the box sits on it.
    const geometry = useMemo(
        () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        [],
    );
    const instanceColors = useMemo(() => new Float32Array(count * 3), [count]);
    const colorAttribute = useRef<InstancedBufferAttribute>(null);

    useEffect(() => () => geometry.dispose(), [geometry]);

    useEffect(() => {
        const color = new Color();
        const sceneColors = themes[defaultThemeId].scene;
        const buildingColor = new Color(sceneColors.outskirts);
        const selectionColor = new Color(sceneColors.selection);
        for (let i = 0; i < count; i++) {
            color.copy(i === selected ? selectionColor : buildingColor);
            if ((i === hovered || i === focused) && i !== selected) {
                color.lerp(selectionColor, HOVER_TINT);
            }
            if (selected !== null && i !== selected) {
                color.multiplyScalar(DIMMED);
            }
            color.toArray(instanceColors, i * 3);
        }
        if (colorAttribute.current) colorAttribute.current.needsUpdate = true;
    }, [count, hovered, focused, selected, instanceColors]);

    useEffect(() => {
        canvas.style.cursor = hovered === null ? "" : "pointer";
        return () => {
            canvas.style.cursor = "";
        };
    }, [canvas, hovered]);

    return (
        // biome-ignore lint/a11y/noStaticElementInteractions: a three.js object, not DOM; keyboard access is the repo list.
        <instancedMesh
            args={[geometry, undefined, count]}
            onPointerOver={(event) => {
                if (event.pointerType !== "mouse") return;
                event.stopPropagation();
                useSelection.setState({ hovered: event.instanceId ?? null });
            }}
            onPointerOut={() => useSelection.setState({ hovered: null })}
            onClick={(event) => {
                if (event.delta > CLICK_SLOP) return;
                event.stopPropagation();
                const repo = event.instanceId ?? null;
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
