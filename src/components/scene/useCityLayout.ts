import { wrap } from "comlink";
import { useEffect, useState } from "react";
import type { CityData, CityLayout } from "@/lib/types";
import type { LayoutWorkerApi } from "@/workers/layout.worker";

// Builds the layout in a worker. `failed` covers a worker that can't start,
// load or calculate.
export function useCityLayout(data: CityData) {
    const [layout, setLayout] = useState<CityLayout>();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        let worker: Worker | undefined;
        setLayout(undefined);
        setFailed(false);
        const onError = () => {
            if (active) setFailed(true);
            worker?.terminate();
        };
        try {
            worker = new Worker(
                new URL("../../workers/layout.worker.ts", import.meta.url),
                { type: "module" },
            );
            worker.addEventListener("error", onError);
            worker.addEventListener("messageerror", onError);
            wrap<LayoutWorkerApi>(worker)
                .buildLayout(data)
                .then((next) => {
                    if (active) setLayout(next);
                })
                .catch(onError);
        } catch {
            onError();
        }
        return () => {
            active = false;
            worker?.terminate();
        };
    }, [data]);

    return { layout, failed };
}
