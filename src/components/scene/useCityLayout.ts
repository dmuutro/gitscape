import { type Remote, releaseProxy, wrap } from "comlink";
import { useEffect, useState } from "react";
import type { CityData, CityLayout } from "@/lib/types";
import type { LayoutWorkerApi } from "@/workers/layout.worker";

type WorkerLike = Pick<
    Worker,
    "addEventListener" | "removeEventListener" | "terminate"
>;

// Runs a one-shot layout worker and terminates it as soon as the result
// transfers back, on error, or when the returned cancel function is called.
export function runLayoutWorker(
    data: CityData,
    callbacks: {
        onLayout: (layout: CityLayout) => void;
        onError: () => void;
    },
    deps: {
        createWorker?: () => WorkerLike;
        wrapWorker?: (worker: WorkerLike) => Remote<LayoutWorkerApi>;
    } = {},
): () => void {
    const createWorker =
        deps.createWorker ??
        (() =>
            new Worker(
                new URL("../../workers/layout.worker.ts", import.meta.url),
                { type: "module" },
            ));
    const wrapWorker =
        deps.wrapWorker ??
        ((worker: WorkerLike) => wrap<LayoutWorkerApi>(worker as Worker));

    let active = true;
    let worker: WorkerLike | undefined;
    let proxy: Remote<LayoutWorkerApi> | undefined;
    let disposed = false;

    const disposeWorker = () => {
        if (disposed) return;
        disposed = true;
        worker?.removeEventListener("error", handleError);
        worker?.removeEventListener("messageerror", handleError);
        proxy?.[releaseProxy]();
        worker?.terminate();
    };

    const handleError = () => {
        if (active) callbacks.onError();
        disposeWorker();
    };

    try {
        worker = createWorker();
        worker.addEventListener("error", handleError);
        worker.addEventListener("messageerror", handleError);
        proxy = wrapWorker(worker);
        proxy
            .buildLayout(data)
            .then((next) => {
                if (active) callbacks.onLayout(next);
                disposeWorker();
            })
            .catch(handleError);
    } catch {
        handleError();
    }

    return () => {
        active = false;
        disposeWorker();
    };
}

// Builds the layout in a one-shot worker and terminates it as soon as the
// result transfers back (or on error / unmount). `failed` covers a worker
// that can't start, load or calculate.
export function useCityLayout(data: CityData) {
    const [layout, setLayout] = useState<CityLayout>();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setLayout(undefined);
        setFailed(false);
        return runLayoutWorker(data, {
            onLayout: setLayout,
            onError: () => setFailed(true),
        });
    }, [data]);

    return { layout, failed };
}
