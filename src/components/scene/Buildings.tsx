import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, Color, type InstancedBufferAttribute } from "three";
import { useSelection } from "@/store/selection";
import { defaultThemeId, themes } from "@/themes";

const colors = themes[defaultThemeId].scene;
const base = new Color(colors.outskirts);
const selection = new Color(colors.selection);
const HOVER_TINT = 0.3;
const DIMMED = 0.4;
// Pixels the pointer may move between down and up and still count as a click.
const CLICK_SLOP = 5;

export function Buildings({ matrices }: { matrices: Float32Array }) {
    const count = matrices.length / 16;
    const { hovered, selected } = useSelection();
    const canvas = useThree((state) => state.gl.domElement);

    // Layout puts each building's base at y = 0, so the box sits on it.
    const geometry = useMemo(
        () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        [],
    );
    const instanceColors = useMemo(() => new Float32Array(count * 3), [count]);
    const colorAttribute = useRef<InstancedBufferAttribute>(null);

    useEffect(() => {
        const color = new Color();
        for (let i = 0; i < count; i++) {
            color.copy(i === selected ? selection : base);
            if (i === hovered && i !== selected) {
                color.lerp(selection, HOVER_TINT);
            }
            if (selected !== null && i !== selected) {
                color.multiplyScalar(DIMMED);
            }
            color.toArray(instanceColors, i * 3);
        }
        if (colorAttribute.current) colorAttribute.current.needsUpdate = true;
    }, [count, hovered, selected, instanceColors]);

    useEffect(() => {
        canvas.style.cursor = hovered === null ? "" : "pointer";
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
                useSelection.setState({ selected: event.instanceId ?? null });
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
