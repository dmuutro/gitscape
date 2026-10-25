import { Billboard, Text } from "@react-three/drei";
import { Suspense, useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color } from "three";
import {
    DISTRICT_GROUND_Y,
    DISTRICT_TINT,
    LABEL_CHAR_WIDTH,
    LABEL_FONT_SIZE,
    LABEL_FONT_URL,
    LABEL_OUTLINE,
} from "@/constants/scene";
import { languageColor } from "@/lib/mapping";
import type { CityData, District } from "@/lib/types";
import { defaultThemeId, themes } from "@/themes";
import { groundQuads } from "./utils";

const sceneColors = themes[defaultThemeId].scene;

function districtTint(language: string, repos: CityData["repos"]): Color {
    const hex = repos.find((repo) => repo.language?.name === language)?.language
        ?.color;
    const rgb = languageColor(hex);
    const color = rgb
        ? new Color().setRGB(...rgb)
        : new Color(sceneColors.outskirts);
    return new Color(sceneColors.islandTop).lerp(color, DISTRICT_TINT);
}

export function Districts({
    districts,
    repos,
}: {
    districts: District[];
    repos: CityData["repos"];
}) {
    const geometry = useMemo(() => {
        const positions = groundQuads(
            districts.map((district) => district.bounds),
            DISTRICT_GROUND_Y,
        );
        const colors = new Float32Array(positions.length);
        districts.forEach((district, i) => {
            const tint = districtTint(district.language, repos);
            for (let v = 0; v < 6; v++) tint.toArray(colors, (i * 6 + v) * 3);
        });
        const next = new BufferGeometry();
        next.setAttribute("position", new BufferAttribute(positions, 3));
        next.setAttribute("color", new BufferAttribute(colors, 3));
        next.computeVertexNormals();
        return next;
    }, [districts, repos]);
    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <>
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    vertexColors
                    polygonOffset
                    polygonOffsetFactor={-1}
                    polygonOffsetUnits={-1}
                />
            </mesh>
            <Suspense fallback={null}>
                {districts.map((district) => (
                    <DistrictLabel
                        key={district.language}
                        district={district}
                    />
                ))}
            </Suspense>
        </>
    );
}

export function labelFontSize({ language, bounds }: District): number {
    const width = Math.min(
        bounds.maxX - bounds.minX,
        bounds.maxZ - bounds.minZ,
    );
    return Math.min(
        LABEL_FONT_SIZE,
        width / (language.length * LABEL_CHAR_WIDTH),
    );
}

function DistrictLabel({ district }: { district: District }) {
    return (
        <Billboard position={district.labelPos}>
            <Text
                font={LABEL_FONT_URL}
                fontSize={labelFontSize(district)}
                anchorY="bottom"
                color={sceneColors.label}
                outlineWidth={LABEL_OUTLINE}
                outlineColor={sceneColors.islandSide}
            >
                {district.language}
            </Text>
        </Billboard>
    );
}
