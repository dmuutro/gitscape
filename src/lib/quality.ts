import { QUALITY_LEVELS } from "@/constants/scene";

import type { Quality } from "./types";

export function initialQuality(coarsePointer: boolean): Quality {
    return coarsePointer ? "medium" : "high";
}

export function stepQuality(quality: Quality, step: 1 | -1): Quality {
    const index = QUALITY_LEVELS.indexOf(quality) + step;
    return QUALITY_LEVELS[
        Math.min(QUALITY_LEVELS.length - 1, Math.max(0, index))
    ];
}
