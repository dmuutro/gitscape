export const formatNumber = new Intl.NumberFormat("en").format;

export const formatDate = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
}).format;

export const formatTime = new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
}).format;

export { cn } from "cn";

export function isWithin(event: Event, selector: string): boolean {
    return (
        event.target instanceof Element &&
        event.target.closest(selector) !== null
    );
}

// Browser and OS shortcuts such as Alt+Left are never ours to handle.
export function hasModifier(event: KeyboardEvent): boolean {
    return event.altKey || event.ctrlKey || event.metaKey;
}

export function chunk<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
    }
    return chunks;
}
