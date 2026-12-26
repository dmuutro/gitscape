// Enables deterministic, animation-free rendering when `?test=1` is set
// (used by Playwright visual screenshot tests).
export function isTestMode(): boolean {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("test") === "1";
}
