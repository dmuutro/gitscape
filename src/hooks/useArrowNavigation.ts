import { useEffect } from "react";
import { ARROW_DIRECTIONS } from "@/constants/navigation";
import { INTERACTIVE } from "@/constants/ui";
import { gridDirection, nearestInDirection } from "@/lib/navigation";
import type { Vec2 } from "@/lib/types";
import { hasModifier, isWithin } from "@/lib/utils";
import { useSelection } from "@/store/selection";

// `getView` returns the ground direction ([x, z]) the viewer is looking along.
export function useArrowNavigation(
    points: Vec2[] | undefined,
    getView: () => Vec2,
    visible?: boolean[],
) {
    useEffect(() => {
        if (!points || points.length === 0) return;

        const onKeyDown = (event: KeyboardEvent) => {
            const arrow = ARROW_DIRECTIONS[event.key];
            if (!arrow || hasModifier(event) || isWithin(event, INTERACTIVE))
                return;
            event.preventDefault();

            const { focused, selected } = useSelection.getState();
            const first = visible ? visible.indexOf(true) : 0;
            if (first === -1) return;
            const current = focused ?? selected ?? first;
            if (focused === null) {
                useSelection.setState({ focused: current });
                return;
            }

            const next = nearestInDirection(
                points,
                current,
                gridDirection(arrow, getView()),
                visible,
            );
            if (next !== null) useSelection.setState({ focused: next });
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [points, getView, visible]);
}
