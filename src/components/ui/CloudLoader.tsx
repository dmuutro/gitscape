"use client";

import { useEffect, useId, useState } from "react";
import {
    CLOUD_BANKS,
    CLOUD_BASE,
    CLOUD_PART_MS,
    LOADING_LABELS,
} from "@/constants/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { type LoadingStep, useLoading } from "@/store/loading";
import { defaultThemeId, themes } from "@/themes";

const sceneColors = themes[defaultThemeId].scene;

const SKY = `linear-gradient(${sceneColors.skyTop}, ${sceneColors.skyMid} 65%, ${sceneColors.skyHorizon})`;

const CLOUD_PATH =
    "M0 400 C0 270 82 176 136 191 C130 135 183 97 243 119 C262 37 380 25 421 101 C473 73 536 103 547 151 C596 115 680 131 700 188 C772 157 833 181 853 224 C910 202 1000 270 1000 400 Z";
// The cloud path's width to height.
const CLOUD_ASPECT = 2.5;

// Drifting banks thin out gradually toward their base, in their own color, so
// there is no visible line where the fade starts.
const FADE_STOPS: [offset: number, opacity: number][] = [
    [0, 1],
    [0.3, 1],
    [0.5, 0.82],
    [0.68, 0.48],
    [0.84, 0.18],
    [1, 0],
];

const bankWidth = (width: string, minHeight: string) =>
    `max(${width}, calc(${minHeight} * ${CLOUD_ASPECT}))`;

// `fill` crops the cloud to cover its box instead of keeping its height.
function Cloud({
    gradientId,
    fade,
    fill = false,
}: {
    gradientId: string;
    fade: boolean;
    fill?: boolean;
}) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 1000 400"
            preserveAspectRatio={fill ? "xMidYMin slice" : undefined}
            className={fill ? "block size-full" : "block w-full"}
        >
            <defs>
                <linearGradient id={gradientId} x2="0" y2="1">
                    {(fade ? FADE_STOPS : [[0, 1] as const]).map(
                        ([offset, opacity]) => (
                            <stop
                                key={offset}
                                offset={offset}
                                stopColor={sceneColors.cloud}
                                stopOpacity={opacity}
                            />
                        ),
                    )}
                </linearGradient>
            </defs>
            <path fill={`url(#${gradientId})`} d={CLOUD_PATH} />
        </svg>
    );
}

// Full-screen clouds over the city page while it loads, from the server
// fetch until the first frame is drawn. Mounted in the route layout so it
// survives the loading.tsx → page hand-off. Starts visible so the server
// HTML is already covered; parts as soon as no screen claims a step.
export function CloudLoader() {
    const gradientId = useId();
    const step = useLoading((state) => state.step);
    const reducedMotion = useReducedMotion();
    const [label, setLabel] = useState<LoadingStep>("fetch");
    const [phase, setPhase] = useState<"shown" | "parting" | "gone">("shown");

    useEffect(() => {
        if (step !== null) {
            // Also brings the clouds back when the next city starts loading.
            setLabel(step);
            setPhase("shown");
            return;
        }
        setPhase((current) => (current === "shown" ? "parting" : current));
    }, [step]);

    useEffect(() => {
        if (phase !== "parting") return;
        const timer = window.setTimeout(() => setPhase("gone"), CLOUD_PART_MS);
        return () => window.clearTimeout(timer);
    }, [phase]);

    if (phase === "gone") return null;
    const parting = phase === "parting";
    const move = (transform: string) => ({
        transform: parting && !reducedMotion ? transform : undefined,
        transitionDuration: `${CLOUD_PART_MS}ms`,
    });

    return (
        <div
            className="pointer-events-none fixed inset-0 z-10 overflow-hidden transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
                background: SKY,
                opacity: parting ? 0 : 1,
                transitionDuration: `${CLOUD_PART_MS}ms`,
            }}
        >
            {CLOUD_BANKS.map((bank, index) => (
                <div
                    key={bank.top}
                    className="absolute transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                        top: bank.top,
                        left: bank.left,
                        width: bankWidth(bank.width, bank.minHeight),
                        opacity: bank.opacity,
                        ...move(`translateX(${bank.exit})`),
                    }}
                >
                    <div
                        className="animate-cloud-rise motion-reduce:animate-none"
                        style={{
                            animationDuration: `${bank.period}s`,
                            animationDelay: `${bank.delay}s`,
                        }}
                    >
                        <Cloud gradientId={`${gradientId}-${index}`} fade />
                    </div>
                </div>
            ))}
            <div
                className="absolute inset-x-0 bottom-0 transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                    height: CLOUD_BASE.height,
                    opacity: CLOUD_BASE.opacity,
                    ...move("translateY(60%)"),
                }}
            >
                <Cloud gradientId={`${gradientId}-base`} fade={false} fill />
            </div>
            <p
                role="status"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-surface px-4 py-1.5 font-medium text-sm text-text empty:hidden"
            >
                {parting ? "" : LOADING_LABELS[label]}
            </p>
        </div>
    );
}
