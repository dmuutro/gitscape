import { OFF_AXIS_WEIGHT } from "@/constants/navigation";
import type { Vec2 } from "./types";

export const formatNumber = new Intl.NumberFormat("en").format;

export const formatDate = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
}).format;

export { cn } from "cn";

export function isWithin(event: Event, selector: string): boolean {
    return (
        event.target instanceof Element &&
        event.target.closest(selector) !== null
    );
}

// The point nearest to points[from] in `direction` (a unit vector), favouring
// points close to that line. Null when nothing lies that way.
export function nearestInDirection(
    points: Vec2[],
    from: number,
    [dx, dy]: Vec2,
): number | null {
    const [fx, fy] = points[from];
    let best: number | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    points.forEach(([x, y], index) => {
        const along = (x - fx) * dx + (y - fy) * dy;
        if (along <= 0) return;
        const across = Math.abs((x - fx) * dy - (y - fy) * dx);
        const score = along + across * OFF_AXIS_WEIGHT;
        if (score < bestScore) {
            bestScore = score;
            best = index;
        }
    });
    return best;
}
