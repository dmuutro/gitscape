import { expose, transfer } from "comlink";
import { buildLayout } from "@/lib/layout/grid";
import type { CityData } from "@/lib/types";

const api = {
    buildLayout(data: CityData) {
        const layout = buildLayout(data);
        return transfer(layout, [layout.matrices.buffer]);
    },
};

expose(api);

export type LayoutWorkerApi = typeof api;
