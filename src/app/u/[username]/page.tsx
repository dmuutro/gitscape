import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CityScene } from "@/components/scene";
import { CityErrorView } from "@/components/ui/CityErrorView";
import { CityMenu } from "@/components/ui/CityMenu";
import { EmptyCity } from "@/components/ui/EmptyCity";
import { Legend } from "@/components/ui/Legend";
import { TopBar } from "@/components/ui/TopBar";
import { FetchError, parseFetchError } from "@/lib/city/errors";
import { getCityData } from "@/lib/city/getCityData";
import { cityMetadata } from "@/lib/city/metadata";
import { env } from "@/lib/env";
import type { CityData } from "@/lib/types";

export async function generateMetadata({
    params,
}: Pick<PageProps<"/u/[username]">, "params">) {
    await connection();
    const { username } = await params;
    try {
        // React cache shares this call with the page, including cache misses.
        const data = await getCityData(username);
        return cityMetadata(env.NEXT_PUBLIC_SITE_URL, data.user.login);
    } catch (error) {
        if (!(error instanceof FetchError)) throw error;
        return {
            title: "gitscape",
            description: "Explore GitHub as a miniature city.",
            robots: { index: false, follow: false },
        };
    }
}

export default async function CityPage({
    params,
}: Pick<PageProps<"/u/[username]">, "params">) {
    await connection();
    const { username } = await params;
    let data: CityData;
    try {
        data = await getCityData(username);
    } catch (error) {
        if (!(error instanceof FetchError)) throw error;
        if (error.reason === "not-found") notFound();
        return (
            <CityErrorView
                failure={parseFetchError(error)}
                username={username}
            />
        );
    }

    if (data.repos.length === 0) {
        return <EmptyCity username={data.user.login} />;
    }

    return (
        <>
            <TopBar
                username={data.user.login}
                actions={
                    <>
                        <CityMenu data={data} />
                        <Legend />
                    </>
                }
            />
            <main className="relative h-full">
                <h1 className="sr-only">@{data.user.login}</h1>
                <div className="absolute inset-0">
                    <CityScene data={data} />
                </div>
            </main>
        </>
    );
}
