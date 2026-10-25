import { describe, expect, it } from "vitest";
import { SEARCH_MORPH_TTL_MS } from "@/constants/ui";
import { handOffSearchBox, takeSearchBox } from "./searchMorph";

const box = { left: 10, top: 200, width: 448, height: 56 };

describe("search morph handoff", () => {
    it("hands the box to the next search once", () => {
        handOffSearchBox(box, 0);
        expect(takeSearchBox(100)).toEqual(box);
        expect(takeSearchBox(100)).toBeNull();
    });

    it("drops a box the next page mounted too late for", () => {
        handOffSearchBox(box, 0);
        expect(takeSearchBox(SEARCH_MORPH_TTL_MS + 1)).toBeNull();
        expect(takeSearchBox(SEARCH_MORPH_TTL_MS + 1)).toBeNull();
    });

    it("keeps only the latest box", () => {
        handOffSearchBox(box, 0);
        handOffSearchBox({ ...box, top: 300 }, 10);
        expect(takeSearchBox(20)?.top).toBe(300);
    });
});
