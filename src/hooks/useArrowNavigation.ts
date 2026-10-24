import { useEffect } from "react";
import { ARROW_DIRECTIONS } from "@/constants/navigation";
import { INTERACTIVE } from "@/constants/ui";
import type { Vec2 } from "@/lib/types";
import { gridDirection, isWithin, nearestInDirection } from "@/lib/utils";
import { useSelection } from "@/store/selection";

// `getView` returns the ground direction ([x, z]) the viewer is looking along.
export function useArrowNavigation(
    matrices: Float32Array,
    getView: () => Vec2,
) {
    useEffect(() => {
        if (matrices.length === 0) return;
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

            const points: Vec2[] = [];
            for (let i = 0; i < matrices.length; i += 16) {
                points.push([matrices[i + 12], matrices[i + 14]]);
            }
            const next = nearestInDirection(
                points,
                current,
                gridDirection(arrow, getView()),
            );
            if (next !== null) useSelection.setState({ focused: next });
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [matrices, getView]);
}
