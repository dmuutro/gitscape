import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";

// Calls `onDrawn` once, after the first frame has rendered (so instance data
// is on the GPU).
export function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
    const done = useRef(false);
    const raf = useRef<number | null>(null);

    useEffect(
        () => () => {
            if (raf.current !== null) {
                cancelAnimationFrame(raf.current);
                raf.current = null;
            }
        },
        [],
    );

    useFrame(() => {
        if (done.current) return;
        done.current = true;
        // useFrame runs before the render; wait for the next tick.
        raf.current = requestAnimationFrame(() => {
            raf.current = null;
            onDrawn();
        });
    });
    return null;
}
