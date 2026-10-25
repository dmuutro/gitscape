import { PANEL_SLIDE } from "@/constants/ui";

// Menus and popovers drop in from their trigger in the top bar.
export const popupMotion = {
    initial: { opacity: 0, y: -PANEL_SLIDE },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -PANEL_SLIDE },
} as const;
