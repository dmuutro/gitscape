import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import {
    ATTRS_SIZE,
    DISTRICT_LABEL_GAP,
    DISTRICT_WEIGHT_PADDING,
    LOT_SIZE,
    MAIN_ROAD_WIDTH,
    REVEAL_ORDER_OFFSET,
    SHAPES,
} from "@/constants/layout";
import {
    districtLanguage,
    rankDistrictLanguages,
    repoAttrs,
    repoFootprint,
    repoGroup,
    repoHeight,
    repoShapes,
    shapeHeight,
} from "@/lib/mapping";
import type {
    CityData,
    CityLayout,
    District,
    Rect,
    Repo,
    Shape,
    ShapeMesh,
} from "@/lib/types";
import type {
    CoreLayout,
    DistrictGroup,
    DistrictLeaf,
    IndexedRepo,
    LotPlacement,
} from "./types";
import {
    gridDimensions,
    internalStreets,
    lotCenters,
    outerRingLots,
    packStreets,
    repoJitter,
    revealOrder,
    spanForLots,
    writeMatrix,
} from "./utils";

type TreemapInput = {
    group?: DistrictGroup;
    weight?: number;
    children?: TreemapInput[];
};

function groupSourceRepos(
    sources: IndexedRepo[],
    allRepos: Repo[],
): DistrictGroup[] {
    const topLanguages = rankDistrictLanguages(allRepos);
    const topSet = new Set(topLanguages);
    const buckets = new Map<string, IndexedRepo[]>();
    for (const language of topLanguages) buckets.set(language, []);

    for (const item of sources) {
        const language = districtLanguage(item.repo, topSet);
        const list = buckets.get(language) ?? [];
        list.push(item);
        buckets.set(language, list);
    }

    return [...buckets.entries()]
        .filter(([, repos]) => repos.length > 0)
        .map(([language, repos]) => ({ language, repos }));
}

function placeDistrictLots(
    group: DistrictGroup,
    cols: number,
    rows: number,
    bounds: Rect,
    login: string,
): { placements: LotPlacement[]; streets: Rect[] } {
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerZ = (bounds.minZ + bounds.maxZ) / 2;
    const xs = lotCenters(cols, centerX);
    const zs = lotCenters(rows, centerZ);

    const lots = zs
        .flatMap((z) =>
            xs.map((x) => ({
                x,
                z,
                distSq: (x - centerX) ** 2 + (z - centerZ) ** 2,
            })),
        )
        .sort((a, b) => a.distSq - b.distSq || a.z - b.z || a.x - b.x);

    const sortedRepos = group.repos.toSorted(
        (a, b) => b.height - a.height || a.index - b.index,
    );

    const placements: LotPlacement[] = sortedRepos.map((item, i) => {
        const lot = lots[i];
        const [jx, jz] = repoJitter(login, item.repo.name);
        return {
            index: item.index,
            position: [lot.x + jx, lot.z + jz],
            footprint: item.footprint,
            height: item.height,
        };
    });

    const streets: Rect[] = [
        ...internalStreets(cols, centerX).map(([minX, maxX]) => ({
            minX,
            maxX,
            minZ: bounds.minZ,
            maxZ: bounds.maxZ,
        })),
        ...internalStreets(rows, centerZ).map(([minZ, maxZ]) => ({
            minX: bounds.minX,
            maxX: bounds.maxX,
            minZ,
            maxZ,
        })),
    ];

    return { placements, streets };
}

function layoutDistrictCore(
    groups: DistrictGroup[],
    login: string,
): CoreLayout {
    if (groups.length === 0) {
        return { districts: [], placements: [], streets: [], coreHalf: 0 };
    }

    const root = hierarchy<TreemapInput>({
        children: groups.map((group) => ({
            group,
            weight: group.repos.length + DISTRICT_WEIGHT_PADDING,
        })),
    }).sum((node) => node.weight ?? 0);

    const tree = treemap<TreemapInput>().tile(treemapSquarify).size([1, 1])(
        root,
    );

    const leaves: DistrictLeaf[] = tree.leaves().map((leaf) => {
        const group = leaf.data.group as DistrictGroup;
        const du = leaf.x1 - leaf.x0;
        const dv = leaf.y1 - leaf.y0;
        const { cols, rows } = gridDimensions(group.repos.length, du / dv);
        const reqW = spanForLots(cols) + MAIN_ROAD_WIDTH;
        const reqD = spanForLots(rows) + MAIN_ROAD_WIDTH;
        return {
            group,
            x0: leaf.x0,
            y0: leaf.y0,
            x1: leaf.x1,
            y1: leaf.y1,
            cols,
            rows,
            scale: Math.max(reqW / du, reqD / dv),
        };
    });

    const coreSpan = Math.max(...leaves.map((leaf) => leaf.scale));
    const halfSpan = coreSpan / 2;
    const halfRoad = MAIN_ROAD_WIDTH / 2;
    const coreHalf = halfSpan + halfRoad;

    const districts: District[] = [];
    const placements: LotPlacement[] = [];
    const streets: Rect[] = [
        {
            minX: -coreHalf,
            maxX: coreHalf,
            minZ: -coreHalf,
            maxZ: -halfSpan + halfRoad,
        },
        {
            minX: -coreHalf,
            maxX: coreHalf,
            minZ: halfSpan - halfRoad,
            maxZ: coreHalf,
        },
        {
            minX: -coreHalf,
            maxX: -halfSpan + halfRoad,
            minZ: -halfSpan + halfRoad,
            maxZ: halfSpan - halfRoad,
        },
        {
            minX: halfSpan - halfRoad,
            maxX: coreHalf,
            minZ: -halfSpan + halfRoad,
            maxZ: halfSpan - halfRoad,
        },
    ];

    const eps = 1e-6;
    for (const leaf of leaves) {
        const cellMinX = (leaf.x0 - 0.5) * coreSpan;
        const cellMaxX = (leaf.x1 - 0.5) * coreSpan;
        const cellMinZ = (leaf.y0 - 0.5) * coreSpan;
        const cellMaxZ = (leaf.y1 - 0.5) * coreSpan;
        const bounds: Rect = {
            minX: cellMinX + halfRoad,
            maxX: cellMaxX - halfRoad,
            minZ: cellMinZ + halfRoad,
            maxZ: cellMaxZ - halfRoad,
        };
        const centerX = (bounds.minX + bounds.maxX) / 2;
        const centerZ = (bounds.minZ + bounds.maxZ) / 2;

        districts.push({
            language: leaf.group.language,
            bounds,
            labelPos: [
                centerX,
                Math.max(...leaf.group.repos.map((item) => item.height)) +
                    DISTRICT_LABEL_GAP,
                centerZ,
            ],
        });

        if (leaf.x1 < 1 - eps) {
            streets.push({
                minX: cellMaxX - halfRoad,
                maxX: cellMaxX + halfRoad,
                // Include junctions where adjoining road segments meet.
                minZ: cellMinZ - halfRoad,
                maxZ: cellMaxZ + halfRoad,
            });
        }
        if (leaf.y1 < 1 - eps) {
            streets.push({
                minX: cellMinX + halfRoad,
                maxX: cellMaxX - halfRoad,
                minZ: cellMaxZ - halfRoad,
                maxZ: cellMaxZ + halfRoad,
            });
        }

        const inner = placeDistrictLots(
            leaf.group,
            leaf.cols,
            leaf.rows,
            bounds,
            login,
        );
        placements.push(...inner.placements);
        streets.push(...inner.streets);
    }

    return { districts, placements, streets, coreHalf };
}

function buildMeshes(
    data: CityData,
    shapes: Shape[],
    placements: LotPlacement[],
): Pick<CityLayout, "meshes" | "instanceOf"> {
    const counts = new Map<Shape, number>(SHAPES.map((shape) => [shape, 0]));
    for (const shape of shapes) counts.set(shape, (counts.get(shape) ?? 0) + 1);

    const meshes = Object.fromEntries(
        SHAPES.map((shape) => {
            const count = counts.get(shape) ?? 0;
            const mesh: ShapeMesh = {
                count,
                repoIndex: new Uint16Array(count),
                matrices: new Float32Array(count * 16),
                attrs: new Float32Array(count * ATTRS_SIZE),
            };
            return [shape, mesh];
        }),
    ) as Record<Shape, ShapeMesh>;

    // Instances follow repo order, so a repo's slot never depends on layout.
    const instanceOf = new Int32Array(shapes.length);
    const next = new Map<Shape, number>(SHAPES.map((shape) => [shape, 0]));
    const topLanguages = new Set(rankDistrictLanguages(data.repos));
    shapes.forEach((shape, index) => {
        const instance = next.get(shape) ?? 0;
        next.set(shape, instance + 1);
        meshes[shape].repoIndex[instance] = index;
        meshes[shape].attrs.set(
            repoAttrs(data.repos[index], topLanguages, data.fetchedAt),
            instance * ATTRS_SIZE,
        );
        instanceOf[index] = (SHAPES.indexOf(shape) << 16) | instance;
    });

    const order = revealOrder(placements);
    for (const placement of placements) {
        const shape = shapes[placement.index];
        const instance = instanceOf[placement.index] & 0xffff;
        meshes[shape].attrs[instance * ATTRS_SIZE + REVEAL_ORDER_OFFSET] =
            order.get(placement.index) ?? 0;
        writeMatrix(
            meshes[shape].matrices,
            instance,
            placement.position,
            placement.footprint,
            placement.height,
        );
    }

    return { meshes, instanceOf };
}

export function buildLayout(data: CityData): CityLayout {
    const shapes = repoShapes(data.repos, data.user.login);

    const sources: IndexedRepo[] = [];
    const outer: IndexedRepo[] = [];
    data.repos.forEach((repo, index) => {
        const indexed: IndexedRepo = {
            index,
            repo,
            height: shapeHeight(shapes[index], repoHeight(repo.commits)),
            footprint: repoFootprint(repo.diskKb),
        };
        if (repoGroup(repo) === "sources") sources.push(indexed);
        else outer.push(indexed);
    });

    const groups = groupSourceRepos(sources, data.repos);
    const core = layoutDistrictCore(groups, data.user.login);
    const ringLots = outerRingLots(outer.length, core.coreHalf);

    const outerPlacements: LotPlacement[] = outer.map((item, i) => {
        const [lotX, lotZ] = ringLots[i];
        const [jx, jz] = repoJitter(data.user.login, item.repo.name);
        return {
            index: item.index,
            position: [lotX + jx, lotZ + jz],
            footprint: item.footprint,
            height: item.height,
        };
    });

    const placements = [...core.placements, ...outerPlacements];
    let maxExtent = placements.length > 0 ? core.coreHalf : 0.5;
    for (const { position } of placements) {
        const [x, z] = position;
        maxExtent = Math.max(
            maxExtent,
            Math.abs(x) + LOT_SIZE / 2,
            Math.abs(z) + LOT_SIZE / 2,
        );
    }

    return {
        ...buildMeshes(data, shapes, placements),
        districts: core.districts,
        streets: packStreets(core.streets),
        bounds: {
            minX: -maxExtent,
            minZ: -maxExtent,
            maxX: maxExtent,
            maxZ: maxExtent,
        },
    };
}
