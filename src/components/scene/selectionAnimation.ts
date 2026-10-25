import gsap from "gsap";

// Fade the old repo out before reusing its index. IDs themselves must never
// tween: fractional IDs would highlight unrelated instances along the way.
export function animateHighlight(
    index: { value: number },
    amount: { value: number },
    next: number,
    duration: number,
) {
    const timeline = gsap.timeline();
    if (index.value !== next && amount.value > 0) {
        timeline.to(amount, { value: 0, duration: duration / 2 });
    }
    return timeline
        .call(() => {
            index.value = next;
        })
        .to(amount, {
            value: next < 0 ? 0 : 1,
            duration: duration / 2,
            ease: "power2.out",
        });
}
