import { useThree } from "@react-three/fiber";
import { useCallback } from "react";
import { Vector3 } from "three";
import { useArrowNavigation } from "@/hooks/useArrowNavigation";
import type { Vec2 } from "@/lib/types";

const view = new Vector3();

export function ArrowNavigation({
    points,
    visible,
}: {
    points: Vec2[];
    visible: boolean[];
}) {
    const get = useThree((state) => state.get);
    const getView = useCallback((): Vec2 => {
        get().camera.getWorldDirection(view);
        return [view.x, view.z];
    }, [get]);
    useArrowNavigation(points, getView, visible);
    return null;
}
