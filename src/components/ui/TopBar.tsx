import Link from "next/link";
import { SearchForm } from "./SearchForm";

export function TopBar({ username }: { username?: string }) {
    return (
        <header className="pointer-events-none fixed inset-x-0 top-0 flex items-start gap-4 p-4">
            <Link
                href="/"
                className="pointer-events-auto flex h-11 items-center rounded-xl border border-border bg-surface px-4 font-semibold text-xl lowercase hover:bg-surface-raised"
            >
                gitscape
            </Link>
            <SearchForm defaultValue={username} />
        </header>
    );
}
