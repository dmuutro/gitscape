"use client";

import { Popover } from "@base-ui/react/popover";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { popupMotion } from "./popupMotion";

// Small line icons, drawn in the text color.
const icon = (path: ReactNode) => (
    <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5 shrink-0 fill-none stroke-current text-text-muted"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
    >
        {path}
    </svg>
);

// SPEC › Data → City.
const MAPPING = [
    {
        data: "Language",
        city: "District (top 6; the rest go to Outskirts)",
        icon: icon(
            <path d="M3 3h6v6H3zM11 3h6v9h-6zM3 11h6v6H3zM11 14h6v3h-6z" />,
        ),
    },
    {
        data: "Commits",
        city: "Height, log scale, 1–40 floors",
        icon: icon(<path d="M4 17V11M10 17V6M16 17V3M2 17h16" />),
    },
    {
        data: "Disk size",
        city: "Footprint, 1–3 lots",
        icon: icon(<path d="M3 13h4v4H3zM10 8h7v9h-7z" />),
    },
    {
        data: "Stars",
        city: "Lit windows; the top repo gets a beacon",
        icon: icon(
            <>
                <path d="M5 2h10v16H5z" />
                <path d="M8 5h1M11 5h1M8 9h1M11 13h1" strokeWidth={2} />
            </>,
        ),
    },
    {
        data: "Last push",
        city: "Full color within 90 days, fading out by 2 years",
        icon: icon(
            <>
                <circle cx="10" cy="10" r="7" />
                <path d="M10 6v4l3 2" />
            </>,
        ),
    },
    {
        data: "Archived",
        city: "Grey, same shape",
        icon: icon(<path d="M3 5h14v3H3zM4 8v9h12V8M8 11h4" />),
    },
];

// SPEC › Building shapes, checked top to bottom.
const SHAPES = [
    ["House", "Fork"],
    ["Foundation", "Empty repo"],
    ["Glass tower", "Top 10% by stars, 10+ stars"],
    ["Tower", "Top third by commits; 1 in 5 is a cylinder"],
    ["Stepped", "Middle third by commits"],
    ["Low-rise", "Bottom third by commits"],
] as const;

export function Legend() {
    // Controlled and kept mounted so Motion can play the exit (see CityMenu).
    const [open, setOpen] = useState(false);

    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
                aria-label="Legend"
                className="pointer-events-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface font-semibold text-lg transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 aria-expanded:bg-surface-raised"
            >
                <span aria-hidden="true">?</span>
            </Popover.Trigger>
            <AnimatePresence>
                {open && (
                    <Popover.Portal keepMounted>
                        <Popover.Positioner
                            side="bottom"
                            align="end"
                            sideOffset={8}
                            collisionPadding={16}
                            className="z-30"
                        >
                            <Popover.Popup
                                render={<motion.div {...popupMotion} />}
                                className="max-h-[calc(100dvh-6rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface-raised p-4 text-sm outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                            >
                                <Popover.Title className="font-semibold text-base">
                                    How to read the city
                                </Popover.Title>
                                <dl className="mt-3 flex flex-col gap-3">
                                    {MAPPING.map((row) => (
                                        <div
                                            key={row.data}
                                            className="flex gap-3"
                                        >
                                            {row.icon}
                                            <div>
                                                <dt className="font-medium">
                                                    {row.data}
                                                </dt>
                                                <dd className="text-text-muted">
                                                    {row.city}
                                                </dd>
                                            </div>
                                        </div>
                                    ))}
                                </dl>
                                <h3 className="mt-4 font-medium">Shapes</h3>
                                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                                    {SHAPES.map(([shape, rule]) => (
                                        <div key={shape} className="contents">
                                            <dt>{shape}</dt>
                                            <dd className="text-text-muted">
                                                {rule}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </Popover.Popup>
                        </Popover.Positioner>
                    </Popover.Portal>
                )}
            </AnimatePresence>
        </Popover.Root>
    );
}
