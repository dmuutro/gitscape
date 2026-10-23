"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EDITABLE } from "@/constants/ui";
import { usernameSchema } from "@/lib/schema";

export function SearchForm() {
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const errorId = useId();
    const [invalid, setInvalid] = useState(false);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "/") return;
            if (
                event.target instanceof Element &&
                event.target.closest(EDITABLE)
            ) {
                return;
            }
            event.preventDefault();
            input.current?.focus();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const username = usernameSchema.safeParse(input.current?.value);
        if (!username.success) {
            setInvalid(true);
            return;
        }
        router.push(`/u/${username.data}`);
    };

    return (
        <search className="pointer-events-auto w-full max-w-sm">
            <form onSubmit={onSubmit} className="flex flex-col gap-2">
                <div className="flex gap-2">
                    <Input
                        ref={input}
                        aria-label="GitHub username"
                        placeholder="Enter a GitHub username"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={invalid}
                        aria-describedby={invalid ? errorId : undefined}
                        onChange={() => setInvalid(false)}
                        className="h-11 bg-surface px-3 text-base md:text-base"
                    />
                    <Button type="submit" className="h-11 px-4 text-base">
                        Go
                    </Button>
                </div>
                {invalid && (
                    <p id={errorId} className="text-danger text-sm">
                        That isn't a valid GitHub username.
                    </p>
                )}
            </form>
        </search>
    );
}
