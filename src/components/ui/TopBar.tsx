"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { USERNAME_PATTERN } from "@/constants/github";
import { SearchForm } from "./SearchForm";

function RouteSearchForm() {
    const params = useParams<{ username?: string }>();
    const routeUsername = params.username ?? "";
    return (
        <SearchForm
            defaultValue={
                USERNAME_PATTERN.test(routeUsername) ? routeUsername : ""
            }
        />
    );
}

export function TopBar({ username }: { username?: string }) {
    return (
        <header className="pointer-events-none fixed inset-x-0 top-0 flex items-start gap-4 p-4">
            <Link
                href="/"
                className="pointer-events-auto flex h-11 items-center rounded-xl border border-border bg-surface px-4 font-semibold text-xl lowercase hover:bg-surface-raised"
            >
                gitscape
            </Link>
            {username !== undefined ? (
                <SearchForm defaultValue={username} />
            ) : (
                <Suspense fallback={null}>
                    <RouteSearchForm />
                </Suspense>
            )}
        </header>
    );
}
