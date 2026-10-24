"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { USERNAME_PATTERN } from "@/constants/github";
import { EDITABLE } from "@/constants/ui";
import { isWithin } from "@/lib/utils";

export function SearchForm({
    defaultValue = "",
}: {
    defaultValue?: string;
} = {}) {
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const errorId = useId();
    const [invalid, setInvalid] = useState(false);

    useEffect(() => {
        if (input.current) input.current.value = defaultValue;
        setInvalid(false);
    }, [defaultValue]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "/" || isWithin(event, EDITABLE)) return;
            event.preventDefault();
            input.current?.focus();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const username = input.current?.value.trim() ?? "";
        if (!USERNAME_PATTERN.test(username)) {
            setInvalid(true);
            return;
        }
        if (
            input.current &&
            username.toLowerCase() === defaultValue.toLowerCase()
        ) {
            input.current.value = defaultValue;
        }
        input.current?.blur();
        router.push(`/u/${username}`);
    };

    return (
        <search className="pointer-events-auto w-full max-w-sm">
            <form onSubmit={onSubmit} className="flex flex-col gap-2">
                <div className="flex gap-2">
                    <Input
                        ref={input}
                        defaultValue={defaultValue}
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
