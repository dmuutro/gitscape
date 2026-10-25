import { describe, expect, it } from "vitest";
import { gridDirection, nearestInDirection } from "./navigation";
import type { Vec2 } from "./types";

// 3×3 grid, index = row * 3 + col, row 0 at the top.
const grid: Vec2[] = [0, 1, 2].flatMap((row) =>
    [0, 1, 2].map((col): Vec2 => [col, -row]),
);
const center = 4;

describe("nearestInDirection", () => {
    it("skips points that are not allowed", () => {
        const row: [number, number][] = [
            [0, 0],
            [1, 0],
            [2, 0],
        ];
        expect(nearestInDirection(row, 0, [1, 0], [true, false, true])).toBe(2);
        expect(
            nearestInDirection(row, 0, [1, 0], [true, false, false]),
        ).toBeNull();
    });

    it.each([
        ["right", [1, 0], 5],
        ["left", [-1, 0], 3],
        ["up", [0, 1], 1],
        ["down", [0, -1], 7],
    ] as const)("moves %s to the neighbour", (_, direction, expected) => {
        expect(nearestInDirection(grid, center, [...direction])).toBe(expected);
    });

    it("prefers a straight neighbour over a closer diagonal one", () => {
        const points: Vec2[] = [
            [0, 0],
            [0.8, 0.8],
            [1.5, 0],
        ];
        expect(nearestInDirection(points, 0, [1, 0])).toBe(2);
    });

    it("returns null at the edge", () => {
        expect(nearestInDirection(grid, 2, [1, 0])).toBeNull();
    });
});

describe("gridDirection", () => {
    const arrows: Vec2[] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
    ];

    it("maps arrows onto the grid for a camera looking along -z", () => {
        expect(arrows.map((arrow) => gridDirection(arrow, [0, -1]))).toEqual([
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0],
        ]);
    });

    it("keeps the four arrows on four different axes at 45 degrees", () => {
        const axes = arrows.map((arrow) =>
            gridDirection(arrow, [-Math.SQRT1_2, -Math.SQRT1_2]).join(),
        );
        expect(new Set(axes).size).toBe(4);
    });
});
