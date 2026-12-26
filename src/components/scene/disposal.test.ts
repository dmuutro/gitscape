import { type Remote, releaseProxy } from "comlink";
import gsap from "gsap";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SHAPES } from "@/constants/layout";
import type { CityData, CityLayout } from "@/lib/types";
import { resetSelection, useSelection } from "@/store/selection";
import { useSettings } from "@/store/settings";
import { sceneColors } from "@/themes";
import type { LayoutWorkerApi } from "@/workers/layout.worker";
import {
    createBuildingDepthMaterial,
    createBuildingMaterial,
} from "./buildingMaterial";
import {
    createBuildingUniforms,
    syncBuildingUniforms,
} from "./buildingUniforms";
import { createShapeGeometry } from "./shapes";
import { runLayoutWorker } from "./useCityLayout";

vi.mock("@/shaders/fragmentColor.glsl", () => ({ default: "" }));
vi.mock("@/shaders/fragmentEmissive.glsl", () => ({ default: "" }));
vi.mock("@/shaders/fragmentHead.glsl", () => ({ default: "" }));
vi.mock("@/shaders/hideBody.glsl", () => ({ default: "" }));
vi.mock("@/shaders/hideHead.glsl", () => ({ default: "" }));
vi.mock("@/shaders/revealBody.glsl", () => ({ default: "" }));
vi.mock("@/shaders/revealHead.glsl", () => ({ default: "" }));
vi.mock("@/shaders/vertexBody.glsl", () => ({ default: "" }));
vi.mock("@/shaders/vertexHead.glsl", () => ({ default: "" }));

afterEach(() => {
    gsap.globalTimeline.clear();
    resetSelection();
    useSettings.setState({ showForks: false, showArchived: false });
});

describe("building material and shape disposal", () => {
    it("assigns deterministic shader cache keys and disposes cleanly", () => {
        const uniforms = createBuildingUniforms(sceneColors, { value: 1 });
        const flat = createBuildingMaterial(uniforms, { curved: false });
        const curved = createBuildingMaterial(uniforms, { curved: true });
        const depth = createBuildingDepthMaterial(uniforms);

        expect(flat.customProgramCacheKey()).toBe("building-flat");
        expect(curved.customProgramCacheKey()).toBe("building-curved");
        expect(depth.customProgramCacheKey()).toBe("building-depth");

        const onDispose = vi.fn();
        flat.addEventListener("dispose", onDispose);
        curved.addEventListener("dispose", onDispose);
        depth.addEventListener("dispose", onDispose);

        flat.dispose();
        curved.dispose();
        depth.dispose();

        expect(onDispose).toHaveBeenCalledTimes(3);
    });

    it("builds and disposes geometry for every building shape", () => {
        for (const shape of SHAPES) {
            const geometry = createShapeGeometry(shape);
            const onDispose = vi.fn();
            geometry.addEventListener("dispose", onDispose);

            expect(geometry.getAttribute("position").count).toBeGreaterThan(0);
            expect(geometry.getAttribute("normal").count).toBeGreaterThan(0);

            geometry.dispose();
            expect(onDispose).toHaveBeenCalledTimes(1);
        }
    });
});

describe("syncBuildingUniforms lifecycle", () => {
    it("unsubscribes from stores and kills active tweens on cleanup", () => {
        const uniforms = createBuildingUniforms(sceneColors, { value: 1 });
        const cleanup = syncBuildingUniforms(uniforms);

        useSettings.setState({ showForks: true });
        expect(uniforms.uShowForks.value).toBe(1);

        useSelection.setState({ selected: 3, forceShown: 3 });
        expect(uniforms.uForceShown.value).toBe(3);

        cleanup();

        // Store mutations after cleanup must not touch disposed uniforms.
        useSettings.setState({ showForks: false, showArchived: true });
        useSelection.setState({ hovered: 5, selected: 7, forceShown: 7 });
        expect(uniforms.uShowForks.value).toBe(1);
        expect(uniforms.uShowArchived.value).toBe(0);
        expect(uniforms.uForceShown.value).toBe(3);
        expect(gsap.getTweensOf(uniforms.uDimmed)).toHaveLength(0);
    });
});

describe("runLayoutWorker lifecycle", () => {
    const dummyData = {} as CityData;
    const dummyLayout = {} as CityLayout;

    function createMockWorker() {
        const listeners = new Map<string, Set<EventListener>>();
        const worker = {
            addEventListener: vi.fn((type: string, fn: EventListener) => {
                if (!listeners.has(type)) listeners.set(type, new Set());
                listeners.get(type)?.add(fn);
            }),
            removeEventListener: vi.fn((type: string, fn: EventListener) => {
                listeners.get(type)?.delete(fn);
            }),
            terminate: vi.fn(),
            emit(type: string) {
                for (const fn of listeners.get(type) ?? []) {
                    fn(new Event(type));
                }
            },
            listenerCount(type: string) {
                return listeners.get(type)?.size ?? 0;
            },
        };
        return worker;
    }

    it("terminates the worker and releases the proxy immediately on resolve", async () => {
        const worker = createMockWorker();
        const release = vi.fn();
        const onLayout = vi.fn();
        const onError = vi.fn();

        const cancel = runLayoutWorker(
            dummyData,
            { onLayout, onError },
            {
                createWorker: () => worker,
                wrapWorker: () =>
                    ({
                        buildLayout: () => Promise.resolve(dummyLayout),
                        [releaseProxy]: release,
                    }) as unknown as Remote<LayoutWorkerApi>,
            },
        );

        await Promise.resolve();
        await Promise.resolve();

        expect(onLayout).toHaveBeenCalledWith(dummyLayout);
        expect(onError).not.toHaveBeenCalled();
        expect(release).toHaveBeenCalledTimes(1);
        expect(worker.terminate).toHaveBeenCalledTimes(1);
        expect(worker.listenerCount("error")).toBe(0);
        expect(worker.listenerCount("messageerror")).toBe(0);

        // Subsequent unmount cleanup is idempotent.
        cancel();
        expect(release).toHaveBeenCalledTimes(1);
        expect(worker.terminate).toHaveBeenCalledTimes(1);
    });

    it("terminates the worker and ignores stale results when cancelled in flight", async () => {
        const worker = createMockWorker();
        const release = vi.fn();
        const onLayout = vi.fn();
        const onError = vi.fn();
        let resolveBuild!: (layout: CityLayout) => void;

        const cancel = runLayoutWorker(
            dummyData,
            { onLayout, onError },
            {
                createWorker: () => worker,
                wrapWorker: () =>
                    ({
                        buildLayout: () =>
                            new Promise<CityLayout>((resolve) => {
                                resolveBuild = resolve;
                            }),
                        [releaseProxy]: release,
                    }) as unknown as Remote<LayoutWorkerApi>,
            },
        );

        cancel();
        expect(release).toHaveBeenCalledTimes(1);
        expect(worker.terminate).toHaveBeenCalledTimes(1);

        resolveBuild(dummyLayout);
        await Promise.resolve();
        await Promise.resolve();

        expect(onLayout).not.toHaveBeenCalled();
        expect(onError).not.toHaveBeenCalled();
    });

    it("terminates the worker and reports failure on worker error", () => {
        const worker = createMockWorker();
        const release = vi.fn();
        const onLayout = vi.fn();
        const onError = vi.fn();

        runLayoutWorker(
            dummyData,
            { onLayout, onError },
            {
                createWorker: () => worker,
                wrapWorker: () =>
                    ({
                        buildLayout: () => new Promise<CityLayout>(() => {}),
                        [releaseProxy]: release,
                    }) as unknown as Remote<LayoutWorkerApi>,
            },
        );

        worker.emit("error");

        expect(onError).toHaveBeenCalledTimes(1);
        expect(onLayout).not.toHaveBeenCalled();
        expect(release).toHaveBeenCalledTimes(1);
        expect(worker.terminate).toHaveBeenCalledTimes(1);
    });
});
