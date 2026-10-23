import { expose, transfer } from "comlink";
import { buildLayout } from "@/lib/layout/grid";
import type { CityData } from "@/lib/types";

const api = {
    buildLayout(data: CityData) {
        const layout = buildLayout(data);
        const buffers = [
            layout.instanceOf.buffer,
            layout.streets.buffer,
            ...Object.values(layout.meshes).flatMap((mesh) => [
                mesh.repoIndex.buffer,
                mesh.matrices.buffer,
                mesh.attrs.buffer,
            ]),
        ];
        return transfer(layout, buffers);
    },
};

expose(api);

export type LayoutWorkerApi = typeof api;
