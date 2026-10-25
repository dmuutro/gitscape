import type { Rect, Repo, Vec2 } from "@/lib/types";

export type IndexedRepo = {
    index: number;
    repo: Repo;
    height: number;
    footprint: number;
};

export type DistrictGroup = {
    language: string;
    repos: IndexedRepo[];
};

export type DistrictLeaf = {
    group: DistrictGroup;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    cols: number;
    rows: number;
    scale: number;
};

export type LotPlacement = {
    index: number;
    position: Vec2;
    footprint: number;
    height: number;
};

export type CoreLayout = {
    districts: {
        language: string;
        bounds: Rect;
        labelPos: [number, number, number];
    }[];
    placements: LotPlacement[];
    streets: Rect[];
    coreHalf: number;
};
