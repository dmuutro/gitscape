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

export default async function CityPage({
    params,
}: {
    params: Promise<{ username: string }>;
}) {
    await connection();
    const { username } = await params;
    let data: Awaited<ReturnType<typeof getCityData>>;
    try {
        data = await getCityData(username);
    } catch (error) {
        if (error instanceof FetchError && error.reason === "not-found") {
            notFound();
        }
        if (error instanceof FetchError) {
            return (
                <CityErrorView
                    failure={parseFetchError(error)}
                    username={username}
                />
            );
        }
        throw error;
    }

    if (data.repos.length === 0) {
        return <EmptyCity username={data.user.login} />;
    }

    return (
        <main className="relative h-full">
            <div className="absolute inset-0">
                <CityScene data={data} />
            </div>
            <TopBar
                username={data.user.login}
                actions={
                    <>
                        <CityMenu data={data} />
                        <Legend />
                    </>
                }
            />
        </main>
    );
}
