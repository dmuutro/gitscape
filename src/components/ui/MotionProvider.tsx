"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { UI_BASE, UI_EASE } from "@/constants/ui";

// "user" drops transforms under reduced motion, so UI motion becomes fades.
export function MotionProvider({ children }: { children: ReactNode }) {
    return (
        <MotionConfig
            reducedMotion="user"
            transition={{ duration: UI_BASE, ease: UI_EASE }}
        >
            {children}
        </MotionConfig>
    );
}
