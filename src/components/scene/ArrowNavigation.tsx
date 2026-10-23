import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Vector3 } from "three";
import { ARROW_DIRECTIONS } from "@/constants/navigation";
import { INTERACTIVE } from "@/constants/ui";
import type { Vec2 } from "@/lib/types";
import { isWithin, nearestInDirection } from "@/lib/utils";
import { useSelection } from "@/store/selection";

// Arrow keys move the keyboard cursor to the nearest building in that
// direction as currently seen from the camera.
export function ArrowNavigation({ matrices }: { matrices: Float32Array }) {
    const get = useThree((state) => state.get);

    useEffect(() => {
        const point = new Vector3();
        const onKeyDown = (event: KeyboardEvent) => {
            const direction = ARROW_DIRECTIONS[event.key];
            if (!direction || isWithin(event, INTERACTIVE)) return;
            event.preventDefault();

            const { focused, selected } = useSelection.getState();
            const current = focused ?? selected ?? 0;
            if (focused === null) {
                useSelection.setState({ focused: current });
                return;
            }

            const { camera, size } = get();
            const points: Vec2[] = [];
            for (let i = 0; i < matrices.length; i += 16) {
                point.fromArray(matrices, i + 12).project(camera);
                points.push([point.x * size.width, point.y * size.height]);
            }
            const next = nearestInDirection(points, current, direction);
            if (next !== null) useSelection.setState({ focused: next });
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [get, matrices]);

    return null;
}
