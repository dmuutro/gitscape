import { useEffect, useState } from "react";

// three.js restores a lost context by itself; only the fallback needs
// toggling. Removing the listeners on cleanup avoids catching the context
// loss R3F forces when the canvas unmounts or StrictMode replays.
export function useContextLost(canvas: HTMLCanvasElement | null): boolean {
    const [lost, setLost] = useState(false);

    useEffect(() => {
        if (!canvas) return;
        const onLost = () => setLost(true);
        const onRestored = () => setLost(false);
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", onRestored);
        return () => {
            canvas.removeEventListener("webglcontextlost", onLost);
            canvas.removeEventListener("webglcontextrestored", onRestored);
        };
    }, [canvas]);

    return lost;
}
