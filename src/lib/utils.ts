import { OFF_AXIS_WEIGHT } from "@/constants/navigation";
import type { Vec2 } from "./types";

export const formatNumber = new Intl.NumberFormat("en").format;

export const formatDate = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
}).format;

export const formatTime = new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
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

// Turns an arrow's screen direction ([x, y], y = away from the viewer) into a
// ground direction ([x, z]) along the grid axis closest to it for a camera
// looking along `view` ([x, z]). The four arrows always map to four axes.
export function gridDirection([sx, sy]: Vec2, [vx, vz]: Vec2): Vec2 {
    const quarter = Math.PI / 2;
    const view = Math.round(Math.atan2(vz, vx) / quarter) * quarter;
    const angle = view + Math.atan2(sx, sy);
    // `+ 0` turns -0 into 0.
    return [Math.round(Math.cos(angle)) + 0, Math.round(Math.sin(angle)) + 0];
}

export function chunk<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
    }
    return chunks;
}
