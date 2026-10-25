import gsap from "gsap";
import { afterEach, expect, it } from "vitest";
import { HIGHLIGHT_OUT_MS, SELECTION_MS } from "@/constants/scene";
import { animateHighlight } from "./selectionAnimation";

afterEach(() => {
    gsap.globalTimeline.clear();
});

it("fades before changing repo IDs, including an interrupted selection", () => {
    const index = { value: 2 };
    const amount = { value: 1 };
    const first = animateHighlight(index, amount, 8, 0.25).pause();
    first.time(HIGHLIGHT_OUT_MS / 2000, false);
    expect(index.value).toBe(2);
    expect(amount.value).toBeGreaterThan(0);
    expect(amount.value).toBeLessThan(1);
    first.kill();

    const next = animateHighlight(index, amount, 12, 0.25).pause();
    next.time(HIGHLIGHT_OUT_MS / 1000, false);
    expect(index.value).toBe(12);
    expect(amount.value).toBe(0);
    next.progress(1, false);
    expect(amount.value).toBe(1);

    const clear = animateHighlight(index, amount, -1, 0.25).pause();
    clear.progress(1, false);
    expect(index.value).toBe(-1);
    expect(amount.value).toBe(0);
});

it("reverses a fading highlight without jumping its brightness", () => {
    const index = { value: 3 };
    const amount = { value: 0.4 };
    const animation = animateHighlight(index, amount, 3, 0.15).pause();
    expect(amount.value).toBe(0.4);
    animation.progress(0.5, false);
    expect(amount.value).toBeGreaterThan(0.4);
    animation.progress(1, false);
    expect(index.value).toBe(3);
    expect(amount.value).toBe(1);
});

it("clears over the full duration and retains the index until the fade ends", () => {
    const index = { value: 4 };
    const amount = { value: 1 };
    const duration = SELECTION_MS / 1000;
    const clear = animateHighlight(index, amount, -1, duration).pause();
    clear.time(HIGHLIGHT_OUT_MS / 1000, false);
    expect(index.value).toBe(4);
    expect(amount.value).toBeGreaterThan(0);
    expect(clear.duration()).toBe(duration);
    expect(
        clear
            .getChildren(false, true, false)
            .filter((child) => child.duration() > 0),
    ).toHaveLength(1);
    clear.progress(1, false);
    expect(index.value).toBe(-1);
    expect(amount.value).toBe(0);

    const empty = animateHighlight(index, amount, -1, duration).pause();
    expect(empty.duration()).toBe(0);
});
