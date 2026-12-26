"use client";

import {
    lazy,
    Suspense,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";
import WebGL from "three/examples/jsm/capabilities/WebGL.js";
import { CityFallback } from "@/components/ui/CityFallback";
import { KeyboardShortcuts } from "@/components/ui/KeyboardShortcuts";
import { AllHiddenNote, MoreNote } from "@/components/ui/MoreNote";
import { RepoList } from "@/components/ui/RepoList";
import { RepoPanel } from "@/components/ui/RepoPanel";
import { SelectionAnnouncer } from "@/components/ui/SelectionAnnouncer";
import { Tooltip } from "@/components/ui/Tooltip";
import { useRepoVisibility } from "@/hooks/useRepoVisibility";
import { finishInteractiveMeasurement } from "@/lib/interactive";
import type { CityData } from "@/lib/types";
import { SHOW_ALL } from "@/lib/visibility";
import { useIntro } from "@/store/intro";
import { useLoadingStep } from "@/store/loading";
import { syncRepoLink } from "@/store/repoLink";
import { resetSelection } from "@/store/selection";
import { rehydrateSettings } from "@/store/settings";
import { CityCanvas } from "./CityCanvas";
import { useCityLayout } from "./useCityLayout";
import { useContextLost } from "./useContextLost";

const DevPanel =
    process.env.NODE_ENV === "development"
        ? lazy(() => import("./DevPanel"))
        : () => null;

// `showAll` ignores the saved filters and shows every group (the landing
// demo).
export default function CityScene({
    data,
    showAll = false,
}: {
    data: CityData;
    showAll?: boolean;
}) {
    const filters = showAll ? SHOW_ALL : undefined;
    const [supported] = useState(() => WebGL.isWebGL2Available());
    const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
    const [drawn, setDrawn] = useState(false);
    const contextLost = useContextLost(canvas);
    const { layout, failed } = useCityLayout(data);

    useEffect(() => {
        if (showAll) return;
        return useIntro.subscribe((state, previous) => {
            if (state.interactive && !previous.interactive) {
                finishInteractiveMeasurement(data.user.login);
            }
        });
    }, [data.user.login, showAll]);

    useEffect(() => {
        rehydrateSettings();
    }, []);

    useEffect(() => {
        setDrawn(false);
        useIntro.setState({ interactive: false });
        resetSelection();
        return showAll ? undefined : syncRepoLink(data);
    }, [data, showAll]);

    const fallback = !supported || contextLost || failed;
    useLoadingStep(
        fallback ? null : !layout ? "layout" : !drawn ? "upload" : null,
    );
    const shown = useRepoVisibility(data.repos, filters);
    const shownIndices = useMemo(
        () => shown.flatMap((isShown, index) => (isShown ? [index] : [])),
        [shown],
    );

    const onDrawn = useCallback(() => setDrawn(true), []);

    return (
        <>
            {supported && layout && (
                <CityCanvas
                    ref={setCanvas}
                    data={data}
                    layout={layout}
                    shown={shown}
                    filters={filters}
                    hidden={fallback}
                    drawn={drawn}
                    onDrawn={onDrawn}
                />
            )}
            <div
                className={
                    fallback
                        ? "absolute inset-0 flex flex-col items-center gap-6 overflow-auto bg-bg px-4 pt-40 pb-8"
                        : undefined
                }
            >
                {fallback && (
                    <>
                        <CityFallback
                            data={data}
                            layout={layout}
                            shown={shown}
                        />
                        <MoreNote data={data} inline filters={filters} />
                    </>
                )}
                <RepoList repos={data.repos} shown={shown} visible={fallback} />
            </div>
            {!fallback && <Tooltip repos={data.repos} />}
            <KeyboardShortcuts indices={shownIndices} linear={!layout} />
            <SelectionAnnouncer repos={data.repos} />
            {!fallback && <MoreNote data={data} filters={filters} />}
            {shownIndices.length === 0 && (
                <AllHiddenNote count={data.repos.length} />
            )}
            <Suspense fallback={null}>
                <DevPanel />
            </Suspense>
            <RepoPanel data={data} />
        </>
    );
}
