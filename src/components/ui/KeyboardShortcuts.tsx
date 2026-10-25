import { useEffect } from "react";
import { INTERACTIVE } from "@/constants/ui";
import { isWithin } from "@/lib/utils";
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
                const at = focused === null ? -1 : indices.indexOf(focused);
                useSelection.setState({
                    focused:
                        at === -1
                            ? (selected ?? first)
                            : indices[
                                  Math.max(
                                      0,
                                      Math.min(
                                          indices.length - 1,
                                          at + direction,
                                      ),
                                  )
                              ],
                });
            } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                useSelection.setState({
                    focused: event.key === "Home" ? first : last,
                });
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                useSelection.setState({
                    selected: focused ?? selected ?? first,
                });
            } else if (event.key === "Escape") {
                useSelection.setState({ selected: null, focused: null });
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [indices, linear]);

    return null;
}
