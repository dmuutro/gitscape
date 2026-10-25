import { expose, transfer } from "comlink";
import { buildLayout } from "@/lib/layout";
import type { CityData } from "@/lib/types";

const api = {
    buildLayout(data: CityData) {
        const layout = buildLayout(data);
        return transfer(layout, [
            ...Object.values(layout.meshes).flatMap((mesh) => [
                mesh.matrices.buffer,
                mesh.repoIndex.buffer,
                mesh.attrs.buffer,
            ]),
            layout.instanceOf.buffer,
            layout.streets.buffer,
        ]);
    },
};

export type LayoutWorkerApi = typeof api;

expose(api);
