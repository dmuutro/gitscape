// uReveal runs 0 → 1 over the whole wave; each building rises over its own
// slice, largest first, with a back.out bounce. It grows up from its base.
float revealT = clamp(
    (uReveal * REVEAL_MS - aReveal * REVEAL_STAGGER_MS) / REVEAL_RISE_MS,
    0.0,
    1.0
);
float revealS = revealT - 1.0;
transformed.y *= 1.0 + (REVEAL_OVERSHOOT + 1.0) * revealS * revealS * revealS
    + REVEAL_OVERSHOOT * revealS * revealS;
