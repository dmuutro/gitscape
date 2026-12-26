import { useEffect } from "react";
import { LIST_STEPS } from "@/constants/navigation";
import { INTERACTIVE, POPUP } from "@/constants/ui";
import { hasModifier, isWithin } from "@/lib/utils";
import { useSelection } from "@/store/selection";

// `indices` are the repos that can be focused (not hidden), in list order.
export function KeyboardShortcuts({
    indices,
    linear = false,
}: {
    indices: number[];
    linear?: boolean;
}) {
    useEffect(() => {
        if (indices.length === 0) return;
        const first = indices[0];
        const last = indices[indices.length - 1];
        const onKeyDown = (event: KeyboardEvent) => {
            if (hasModifier(event) || isWithin(event, POPUP)) return;
            if (isWithin(event, INTERACTIVE) && event.key !== "Escape") return;
            const { focused, selected } = useSelection.getState();

            const step = linear ? LIST_STEPS[event.key] : undefined;
            if (step !== undefined) {
                event.preventDefault();
                const at = focused === null ? -1 : indices.indexOf(focused);
                useSelection.setState({
                    focused:
                        at === -1
                            ? (selected ?? first)
                            : (indices[at + step] ?? focused),
                });
            } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                useSelection.setState({
                    focused: event.key === "Home" ? first : last,
                });
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                const target = focused ?? selected ?? first;
                useSelection.setState({ selected: target, focused: target });
            } else if (event.key === "Escape") {
                useSelection.setState({ selected: null, focused: null });
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [indices, linear]);

    return null;
}
