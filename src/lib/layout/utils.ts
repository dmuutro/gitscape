import {
    LOT_JITTER,
    LOT_SIZE,
    OUTER_RING_GAP,
    STREET_EVERY_LOTS,
    STREET_WIDTH,
} from "@/constants/layout";
import type { Rect, Vec2 } from "@/lib/types";
import type { LotPlacement } from "./types";

export function hashSeed(input: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}

export function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function repoJitter(login: string, repoName: string): Vec2 {
    const rand = seededRandom(hashSeed(`${login.toLowerCase()}/${repoName}`));
    return [(rand() * 2 - 1) * LOT_JITTER, (rand() * 2 - 1) * LOT_JITTER];
}

export function gridDimensions(
    count: number,
    aspect: number,
): { cols: number; rows: number } {
    const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
    let cols = Math.max(1, Math.round(Math.sqrt(count * safeAspect)));
    const rows = Math.max(1, Math.ceil(count / cols));
    cols = Math.max(1, Math.ceil(count / rows));
    return { cols, rows };
}

export function spanForLots(lots: number): number {
    if (lots <= 0) return 0;
    const streets = Math.floor((lots - 1) / STREET_EVERY_LOTS);
    return lots * LOT_SIZE + streets * STREET_WIDTH;
}

export function lotCenters(lots: number, center: number): number[] {
    const span = spanForLots(lots);
    const start = center - span / 2;
    const centers: number[] = [];
    for (let i = 0; i < lots; i++) {
        const streetOffset = Math.floor(i / STREET_EVERY_LOTS) * STREET_WIDTH;
        centers.push(start + i * LOT_SIZE + LOT_SIZE / 2 + streetOffset);
    }
    return centers;
}

export function internalStreets(
    lots: number,
    center: number,
): [number, number][] {
    const centers = lotCenters(lots, center);
    const streets: [number, number][] = [];
    for (let i = STREET_EVERY_LOTS - 1; i < lots - 1; i += STREET_EVERY_LOTS) {
        const min = centers[i] + LOT_SIZE / 2;
        streets.push([min, min + STREET_WIDTH]);
    }
    return streets;
}

export function outerRingLots(count: number, coreHalf: number): Vec2[] {
    const lots: Vec2[] = [];
    for (let ring = 0; lots.length < count; ring++) {
        const d =
            coreHalf +
            OUTER_RING_GAP +
            LOT_SIZE / 2 +
            ring * (LOT_SIZE + STREET_WIDTH);
        const topBottomCols = Math.max(
            2,
            Math.floor((2 * d + LOT_SIZE) / LOT_SIZE),
        );
        const rowSpan = topBottomCols * LOT_SIZE;
        const sideRows = Math.max(0, Math.floor((2 * d - LOT_SIZE) / LOT_SIZE));
        const colSpan = sideRows * LOT_SIZE;

        // North row (left to right)
        for (let c = 0; c < topBottomCols && lots.length < count; c++) {
            lots.push([-rowSpan / 2 + (c + 0.5) * LOT_SIZE, -d]);
        }
        // East column (top to bottom, strictly between North and South rows)
        for (let r = 0; r < sideRows && lots.length < count; r++) {
            lots.push([d, -colSpan / 2 + (r + 0.5) * LOT_SIZE]);
        }
        // South row (right to left)
        for (let c = topBottomCols - 1; c >= 0 && lots.length < count; c--) {
            lots.push([-rowSpan / 2 + (c + 0.5) * LOT_SIZE, d]);
        }
        // West column (bottom to top, strictly between North and South rows)
        for (let r = sideRows - 1; r >= 0 && lots.length < count; r--) {
            lots.push([-d, -colSpan / 2 + (r + 0.5) * LOT_SIZE]);
        }
    }
    return lots;
}

export function writeMatrix(
    matrices: Float32Array,
    index: number,
    [x, z]: Vec2,
    footprint: number,
    height: number,
) {
    matrices.set(
        [footprint, 0, 0, 0, 0, height, 0, 0, 0, 0, footprint, 0, x, 0, z, 1],
        index * 16,
    );
}

// Per repo: when it starts rising in the reveal, from 0 (the largest
// building) to just under 1, largest first; ties go by repo order.
export function revealOrder(placements: LotPlacement[]): Map<number, number> {
    const volume = ({ footprint, height }: LotPlacement) =>
        footprint * footprint * height;
    const ranked = placements.toSorted(
        (a, b) => volume(b) - volume(a) || a.index - b.index,
    );
    return new Map(
        ranked.map(({ index }, rank) => [index, rank / ranked.length]),
    );
}

export function packStreets(streets: Rect[]): Float32Array<ArrayBuffer> {
    const buffer = new Float32Array(streets.length * 4);
    streets.forEach(({ minX, minZ, maxX, maxZ }, i) => {
        buffer.set([minX, minZ, maxX, maxZ], i * 4);
    });
    return buffer;
}
