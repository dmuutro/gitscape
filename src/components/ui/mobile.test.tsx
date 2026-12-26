import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BOTTOM_SHEET_DISMISS_PX } from "@/constants/ui";
import { demoCity } from "@/lib/demo";

const selectionState: {
    hovered: number | null;
    focused: number | null;
    selected: number | null;
    forceShown: number | null;
} = {
    hovered: null,
    focused: null,
    selected: null,
    forceShown: null,
};

const useCoarsePointerMock = vi.fn(() => false);

vi.mock("@/hooks/useCoarsePointer", () => ({
    useCoarsePointer: () => useCoarsePointerMock(),
}));

vi.mock("@/store/selection", () => {
    const useSelection = Object.assign(
        <T,>(selector: (state: typeof selectionState) => T): T =>
            selector(selectionState),
        {
            getState: () => selectionState,
            setState: (patch: Partial<typeof selectionState>) => {
                Object.assign(selectionState, patch);
            },
        },
    );
    return { useSelection };
});

import { RepoPanel, shouldDismissSheet } from "./RepoPanel";
import { Tooltip } from "./Tooltip";

afterEach(() => {
    selectionState.hovered = null;
    selectionState.focused = null;
    selectionState.selected = null;
    selectionState.forceShown = null;
    useCoarsePointerMock.mockReset();
    useCoarsePointerMock.mockReturnValue(false);
});

describe("Tooltip", () => {
    it("is suppressed on coarse-pointer devices even when hovered is set", () => {
        useCoarsePointerMock.mockReturnValue(true);
        selectionState.hovered = 0;
        const html = renderToStaticMarkup(<Tooltip repos={demoCity.repos} />);
        expect(html).toBe("");
    });

    it("renders the hovered repo on fine-pointer devices", () => {
        useCoarsePointerMock.mockReturnValue(false);
        selectionState.hovered = 0;
        const html = renderToStaticMarkup(<Tooltip repos={demoCity.repos} />);
        expect(html).toContain(demoCity.repos[0].name);
        expect(html).toContain("★");
    });
});

describe("RepoPanel mobile bottom sheet", () => {
    it("dismisses when swiped down past the threshold", () => {
        expect(shouldDismissSheet(0)).toBe(false);
        expect(shouldDismissSheet(BOTTOM_SHEET_DISMISS_PX - 1)).toBe(false);
        expect(shouldDismissSheet(BOTTOM_SHEET_DISMISS_PX)).toBe(true);
        expect(shouldDismissSheet(BOTTOM_SHEET_DISMISS_PX + 40)).toBe(true);
    });

    it("renders nothing when no repo is selected", () => {
        expect(renderToStaticMarkup(<RepoPanel data={demoCity} />)).toBe("");
    });

    it("renders a scrollable bottom sheet with a close button and desktop layout", () => {
        selectionState.selected = 0;
        const html = renderToStaticMarkup(<RepoPanel data={demoCity} />);
        expect(html).toContain(demoCity.repos[0].name);
        expect(html).toContain('aria-label="Close"');
        expect(html).toContain("inset-x-0");
        expect(html).toContain("bottom-0");
        expect(html).toContain("max-h-[60dvh]");
        expect(html).toContain("rounded-t-2xl");
        expect(html).toContain("overflow-y-auto");
        expect(html).toContain("overscroll-contain");
        expect(html).toContain("sm:top-20");
        expect(html).toContain("sm:right-4");
        expect(html).toContain("sm:w-80");
        expect(html).toContain("size-11");
    });
});
