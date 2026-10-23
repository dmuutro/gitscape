import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Vector3 } from "three";
import { ARROW_DIRECTIONS } from "@/constants/navigation";
import { INTERACTIVE } from "@/constants/ui";
import type { Vec2 } from "@/lib/types";
import { gridDirection, isWithin, nearestInDirection } from "@/lib/utils";
import { useSelection } from "@/store/selection";

// Arrow keys move the keyboard cursor along the grid axis that best matches
// the arrow from the current camera angle, to the nearest building that way.
export function ArrowNavigation({ matrices }: { matrices: Float32Array }) {
    const get = useThree((state) => state.get);

    useEffect(() => {
        const view = new Vector3();
        const onKeyDown = (event: KeyboardEvent) => {
            const arrow = ARROW_DIRECTIONS[event.key];
            if (!arrow || isWithin(event, INTERACTIVE)) return;
            event.preventDefault();

            const { focused, selected } = useSelection.getState();
            const current = focused ?? selected ?? 0;
            if (focused === null) {
                useSelection.setState({ focused: current });
                return;
            }

            get().camera.getWorldDirection(view);
            const points: Vec2[] = [];
            for (let i = 0; i < matrices.length; i += 16) {
                points.push([matrices[i + 12], matrices[i + 14]]);
            }
            const next = nearestInDirection(
                points,
                current,
                gridDirection(arrow, [view.x, view.z]),
            );
            if (next !== null) useSelection.setState({ focused: next });
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [get, matrices]);

    return null;
}
