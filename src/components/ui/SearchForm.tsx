"use client";

import { useRouter } from "next/navigation";
import {
    type FormEvent,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { USERNAME_PATTERN } from "@/constants/github";
import { EDITABLE, UI_EASE, UI_SLOW } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { startInteractiveMeasurement } from "@/lib/interactive";
import { cn, hasModifier, isWithin } from "@/lib/utils";
import { handOffSearchBox, takeSearchBox } from "./searchMorph";

// `large` is the landing search; after submit the top-bar (`compact`) search
// on the next page grows out of its box.
export function SearchForm({
    defaultValue = "",
    size = "compact",
}: {
    defaultValue?: string;
    size?: "large" | "compact";
} = {}) {
    const router = useRouter();
    const box = useRef<HTMLElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const large = size === "large";
    const reducedMotion = useReducedMotion();
    const errorId = useId();
    const [invalid, setInvalid] = useState(false);

    useEffect(() => {
        if (input.current) input.current.value = defaultValue;
        setInvalid(false);
    }, [defaultValue]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                event.key !== "/" ||
                hasModifier(event) ||
                isWithin(event, EDITABLE)
            )
                return;
            event.preventDefault();
            input.current?.focus();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    useLayoutEffect(() => {
        const element = box.current;
        if (large || !element) return;
        const from = takeSearchBox();
        if (!from || reducedMotion) return;
        const to = element.getBoundingClientRect();
        // Native WAAPI rather than Motion: the first frame applies at once and
        // the slide runs on the compositor, so it holds up while the city
        // mounts and blocks the main thread.
        const animation = element.animate(
            [
                {
                    transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`,
                    maxWidth: "none",
                    width: `${from.width}px`,
                    "--search-h": `${from.height}px`,
                },
                {
                    transform: "none",
                    maxWidth: "none",
                    width: `${to.width}px`,
                    "--search-h": `${to.height}px`,
                },
            ],
            {
                duration: UI_SLOW * 1000,
                easing: `cubic-bezier(${UI_EASE.join(", ")})`,
            },
        );
        // Loading and city pages each mount their own top bar, so an
        // unfinished morph is handed on from where it got to.
        return () => {
            if (animation.playState === "finished") return;
            handOffSearchBox(
                animation.currentTime ? element.getBoundingClientRect() : from,
            );
            animation.cancel();
        };
    }, [large, reducedMotion]);

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const username = input.current?.value.trim() ?? "";
        if (!USERNAME_PATTERN.test(username)) {
            setInvalid(true);
            input.current?.focus();
            return;
        }
        if (
            input.current &&
            username.toLowerCase() === defaultValue.toLowerCase()
        ) {
            input.current.value = defaultValue;
        }
        input.current?.blur();
        if (large && box.current) {
            handOffSearchBox(box.current.getBoundingClientRect());
        }
        startInteractiveMeasurement(username);
        router.push(`/u/${username}`);
    };

    return (
        <search
            ref={box}
            className={cn(
                "pointer-events-auto w-full",
                large ? "max-w-md" : "sm:max-w-sm",
            )}
        >
            <form onSubmit={onSubmit} className="flex flex-col gap-2">
                <div className="flex gap-2">
                    <Input
                        ref={input}
                        defaultValue={defaultValue}
                        aria-label="GitHub username"
                        aria-keyshortcuts="/"
                        placeholder="Enter a GitHub username"
                        autoComplete="off"
                        spellCheck={false}
                        enterKeyHint="go"
                        aria-invalid={invalid}
                        aria-describedby={invalid ? errorId : undefined}
                        onChange={() => setInvalid(false)}
                        className={cn(
                            "bg-surface",
                            large
                                ? "h-14 px-3 text-base sm:px-4 sm:text-lg md:text-lg"
                                : "h-(--search-h) px-3 text-base md:text-base",
                        )}
                    />
                    <Button
                        type="submit"
                        className={cn(
                            large
                                ? "h-14 px-4 text-base sm:px-5 sm:text-lg"
                                : "h-(--search-h) px-4 text-base",
                        )}
                    >
                        Go
                    </Button>
                </div>
                {invalid && (
                    <p
                        id={errorId}
                        role="alert"
                        className="text-danger text-sm"
                    >
                        That isn't a valid GitHub username.
                    </p>
                )}
            </form>
        </search>
    );
}
