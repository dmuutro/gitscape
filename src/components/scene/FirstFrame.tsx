import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

// Calls `onDrawn` once, after the first frame has rendered (so instance data
// is on the GPU).
export function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
    const done = useRef(false);
    useFrame(() => {
        if (done.current) return;
        done.current = true;
        // useFrame runs before the render; wait for the next tick.
        requestAnimationFrame(onDrawn);
    });
    return null;
}
