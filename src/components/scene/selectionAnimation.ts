import gsap from "gsap";
import { HIGHLIGHT_OUT_MS } from "@/constants/scene";

// Fade the old repo out before reusing its index. IDs themselves must never
// tween: fractional IDs would highlight unrelated instances along the way.
export function animateHighlight(
    index: { value: number },
    amount: { value: number },
    next: number,
    duration: number,
) {
    const timeline = gsap.timeline();
    if (next < 0) {
        if (amount.value > 0) {
            timeline.to(amount, { value: 0, duration, ease: "power2.out" });
        }
        return timeline.call(() => {
            index.value = next;
        });
    }

    const outgoing =
        index.value !== next && amount.value > 0
            ? Math.min(duration / 2, HIGHLIGHT_OUT_MS / 1000)
            : 0;
    if (outgoing > 0) {
        timeline.to(amount, {
            value: 0,
            duration: outgoing,
            ease: "power2.out",
        });
    }
    return timeline
        .call(() => {
            index.value = next;
        })
        .to(amount, {
            value: 1,
            duration: duration - outgoing,
            ease: "power2.out",
        });
}
