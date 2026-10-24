import { useEffect } from "react";
import { INTERACTIVE } from "@/constants/ui";
import { isWithin } from "@/lib/utils";
import { useSelection } from "@/store/selection";

export function KeyboardShortcuts({
    count,
    linear = false,
}: {
    count: number;
    linear?: boolean;
}) {
    useEffect(() => {
        if (count === 0) return;
        const last = count - 1;
        const onKeyDown = (event: KeyboardEvent) => {
            if (isWithin(event, INTERACTIVE) && event.key !== "Escape") return;
            const { focused, selected } = useSelection.getState();

            if (
                linear &&
                ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
                    event.key,
                )
            ) {
                event.preventDefault();
                const direction =
                    event.key === "ArrowUp" || event.key === "ArrowLeft"
                        ? -1
                        : 1;
                useSelection.setState({
                    focused:
                        focused === null
                            ? (selected ?? 0)
                            : Math.max(0, Math.min(last, focused + direction)),
                });
            } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                useSelection.setState({
                    focused: event.key === "Home" ? 0 : last,
                });
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                useSelection.setState({ selected: focused ?? selected ?? 0 });
            } else if (event.key === "Escape") {
                useSelection.setState({ selected: null, focused: null });
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [count, linear]);

    return null;
}
