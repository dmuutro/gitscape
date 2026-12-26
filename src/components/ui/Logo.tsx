import {
    LOGO_BAR_WIDTH,
    LOGO_BARS,
    LOGO_VIEWBOX_SIZE,
    LOGO_WINDOW,
} from "@/constants/brand";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
    sm: {
        gap: "gap-2",
        mark: "size-[18px]",
        wordmark: "text-xl",
    },
    md: {
        gap: "gap-2.5",
        mark: "size-[22px]",
        wordmark: "text-2xl",
    },
    lg: {
        gap: "gap-3 sm:gap-4",
        mark: "size-10 sm:size-12",
        wordmark: "text-5xl sm:text-6xl",
    },
} as const;

// DESIGN › Logo: three bars of rising height with an amber dot (lit window)
// on the tallest bar. Colors come strictly from `text` and `accent` tokens.
export function LogoMark({ className }: { className?: string }) {
    const tallest = LOGO_BARS[LOGO_BARS.length - 1];
    const windowX = tallest.x + LOGO_BAR_WIDTH / 2;
    const windowY =
        LOGO_VIEWBOX_SIZE -
        tallest.height +
        LOGO_WINDOW.offsetTop +
        LOGO_WINDOW.size / 2;

    return (
        <svg
            viewBox={`0 0 ${LOGO_VIEWBOX_SIZE} ${LOGO_VIEWBOX_SIZE}`}
            aria-hidden="true"
            focusable="false"
            className={cn("shrink-0", className)}
        >
            {LOGO_BARS.map((bar) => (
                <rect
                    key={bar.x}
                    x={bar.x}
                    y={LOGO_VIEWBOX_SIZE - bar.height}
                    width={LOGO_BAR_WIDTH}
                    height={bar.height}
                    className="fill-text"
                />
            ))}
            <circle
                cx={windowX}
                cy={windowY}
                r={LOGO_WINDOW.size / 2}
                className="fill-accent"
            />
        </svg>
    );
}

export function Logo({
    size = "md",
    className,
}: {
    size?: keyof typeof SIZE_CLASSES;
    className?: string;
}) {
    const styles = SIZE_CLASSES[size];

    return (
        <span
            className={cn(
                "inline-flex select-none items-center",
                styles.gap,
                className,
            )}
        >
            <LogoMark className={styles.mark} />
            <span
                className={cn(
                    "font-sans font-semibold text-text leading-none tracking-tight lowercase",
                    styles.wordmark,
                )}
            >
                gitscape
            </span>
        </span>
    );
}
