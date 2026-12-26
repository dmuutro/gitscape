"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { USERNAME_PATTERN } from "@/constants/github";
import { Logo } from "./Logo";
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

// `actions` sit at the right end (the city page's menu and legend).
export function TopBar({
    username,
    actions,
}: {
    username?: string;
    actions?: ReactNode;
}) {
    return (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start gap-2 p-4 sm:gap-4">
            <Link
                href="/"
                className="pointer-events-auto flex h-11 shrink-0 items-center rounded-xl border border-border bg-surface px-3 transition-colors hover:bg-surface-raised sm:px-4"
            >
                <Logo size="sm" />
            </Link>
            {username !== undefined ? (
                <SearchForm defaultValue={username} />
            ) : (
                <Suspense fallback={null}>
                    <RouteSearchForm />
                </Suspense>
            )}
            {actions && <div className="ml-auto flex gap-2">{actions}</div>}
        </header>
    );
}
