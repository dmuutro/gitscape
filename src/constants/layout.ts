export const TOP_LANGUAGES = 6;
export const OUTSKIRTS_DISTRICT = "Outskirts";

export const MIN_FLOORS = 1;
export const MAX_FLOORS = 40;
export const COMMITS_CAP = 10_000;

export const MIN_FOOTPRINT = 1;
export const MAX_FOOTPRINT = 3;
export const DISK_KB_CAP = 100_000;

// Each lot cell is 4×4 units so a max 3×3 building with ±0.25 jitter still
// leaves at least 0.25 units of margin inside its lot on every side.
export const LOT_SIZE = 4;
export const LOT_JITTER = 0.25;

export const STREET_EVERY_LOTS = 3;
export const STREET_WIDTH = 1.5;
export const MAIN_ROAD_WIDTH = 2.5;
export const OUTER_RING_GAP = 3;

export const DISTRICT_WEIGHT_PADDING = 1;
// District labels float this far above the district's tallest building.
export const DISTRICT_LABEL_GAP = 4;

// Order is the shape index packed into `CityLayout.instanceOf`.
export const SHAPES = [
    "house",
    "foundation",
    "glass",
    "tower",
    "cylinder",
    "stepped",
    "lowrise",
] as const;

export const GLASS_TOP_SHARE = 0.1;
export const GLASS_MIN_STARS = 10;
export const CYLINDER_SHARE = 0.2;
export const HOUSE_MAX_FLOORS = 3;
export const FOUNDATION_FLOORS = 0.25;

export const FRESH_DAYS = 90;
export const FADED_DAYS = 730;
export const LIT_STARS_CAP = 10_000;
export const LANGUAGE_DESATURATE = 0.2;
export const LANGUAGE_DARKEN = 0.1;

// Per instance in `ShapeMesh.attrs`: color rgb, lit window share,
// freshness, group code, archived flag, reveal order. A negative red means
// "use the outskirts color".
export const ATTRS_SIZE = 8;
export const GROUP_OFFSET = 5;
export const REVEAL_ORDER_OFFSET = 7;
export const OUTSKIRTS_COLOR = -1;
export const GROUP_CODES = { sources: 0, forks: 1, archived: 2 } as const;

export const DAY_MS = 24 * 60 * 60 * 1000;
