import gsap from "gsap";
import { Color } from "three";
import { DIMMED, HOVER_MS, HOVER_TINT, SELECTION_MS } from "@/constants/scene";
import { isTestMode } from "@/lib/testMode";
import type { Filters } from "@/lib/visibility";
import { useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { animateHighlight } from "./selectionAnimation";
import type { BuildingUniforms } from "./types";

type Selection = ReturnType<typeof useSelection.getState>;

// `reveal` is the GSAP-driven 0 → 1 wave progress (owned by the intro).
export function createBuildingUniforms(
    colors: {
        outskirts: string;
        selection: string;
        windowLit: string;
    },
    reveal: { value: number },
) {
    return {
        uReveal: reveal,
        // Repo indices; -1 is none.
        uHovered: { value: -1 },
        uFocused: { value: -1 },
        uSelected: { value: -1 },
        uForceShown: { value: -1 },
        uShowForks: { value: 0 },
        uShowArchived: { value: 0 },
        uHoverTint: { value: HOVER_TINT },
        uDimmed: { value: 1 },
        uHoverAmount: { value: 0 },
        uFocusAmount: { value: 0 },
        uSelectAmount: { value: 0 },
        uClearStrength: { value: 0 },
        uOutskirts: { value: new Color(colors.outskirts) },
        uSelection: { value: new Color(colors.selection) },
        uWindowLit: { value: new Color(colors.windowLit) },
    };
}

// Keeps the uniforms in step with the selection and filter stores without
// re-rendering React. Returns the cleanup.
export function syncBuildingUniforms(
    uniforms: BuildingUniforms,
    filters?: Filters,
): () => void {
    const testMode = isTestMode();
    const channels = [
        ["hovered", uniforms.uHovered, uniforms.uHoverAmount, HOVER_MS],
        ["focused", uniforms.uFocused, uniforms.uFocusAmount, HOVER_MS],
        ["selected", uniforms.uSelected, uniforms.uSelectAmount, SELECTION_MS],
    ] as const;
    const animations = new Map<string, gsap.core.Timeline>();
    const syncSelection = (selection: Selection, previous?: Selection) => {
        if (!previous || selection.selected !== previous.selected) {
            if (testMode) {
                uniforms.uClearStrength.value =
                    selection.selected === null ? 0 : -1;
            } else {
                // Freeze the outgoing brightness contribution while the city
                // recovers, including when deselecting a partially faded repo.
                uniforms.uClearStrength.value =
                    selection.selected === null
                        ? uniforms.uSelectAmount.value
                        : -1;
            }
        }
        for (const [key, index, amount, ms] of channels) {
            if (previous && selection[key] === previous[key]) continue;
            animations.get(key)?.kill();
            if (testMode) {
                const next = selection[key] ?? -1;
                index.value = next;
                amount.value = next < 0 ? 0 : 1;
                continue;
            }
            animations.set(
                key,
                animateHighlight(
                    index,
                    amount,
                    selection[key] ?? -1,
                    ms / 1000,
                ),
            );
        }
        if (!previous || selection.selected !== previous.selected) {
            const target = selection.selected === null ? 1 : DIMMED;
            if (testMode) {
                gsap.killTweensOf(uniforms.uDimmed);
                uniforms.uDimmed.value = target;
            } else {
                gsap.to(uniforms.uDimmed, {
                    value: target,
                    duration: SELECTION_MS / 1000,
                    ease: "power2.out",
                    overwrite: true,
                });
            }
        }
        uniforms.uForceShown.value = selection.forceShown ?? -1;
    };
    const syncSettings = () => {
        const settings = filters ?? useSettings.getState();
        uniforms.uShowForks.value = Number(settings.showForks);
        uniforms.uShowArchived.value = Number(settings.showArchived);
    };
    syncSelection(useSelection.getState());
    syncSettings();
    const unsubscribeSelection = useSelection.subscribe(syncSelection);
    const unsubscribeSettings = useSettings.subscribe(syncSettings);
    return () => {
        unsubscribeSelection();
        unsubscribeSettings();
        for (const animation of animations.values()) animation.kill();
        gsap.killTweensOf(uniforms.uDimmed);
    };
}
