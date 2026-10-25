export type SceneTokens = {
    skyTop: string;
    skyMid: string;
    skyHorizon: string;
    sun: string;
    hemiSky: string;
    hemiGround: string;
    fog: string;
    islandTop: string;
    islandSide: string;
    road: string;
    windowLit: string;
    beacon: string;
    selection: string;
    outskirts: string;
    label: string;
    cloud: string;
};

export type Theme = {
    id: string;
    scene: SceneTokens;
};
