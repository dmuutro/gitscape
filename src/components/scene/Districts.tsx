import { Billboard, Text } from "@react-three/drei";
import { memo, Suspense, useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import {
    DISTRICT_GROUND_Y,
    LABEL_FONT_URL,
    LABEL_OUTLINE,
} from "@/constants/scene";
import type { CityData, District } from "@/lib/types";
import { sceneColors } from "@/themes";
import { DISTRICT_BILLBOARD_NAME } from "./postcardRenderer";
import { districtTint, groundQuads, labelFontSize } from "./utils";

export const Districts = memo(function Districts({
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
            <mesh geometry={geometry} receiveShadow>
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
});

const DistrictLabel = memo(function DistrictLabel({
    district,
}: {
    district: District;
}) {
    const fontSize = useMemo(() => labelFontSize(district), [district]);
    return (
        <Billboard name={DISTRICT_BILLBOARD_NAME} position={district.labelPos}>
            <Text
                font={LABEL_FONT_URL}
                fontSize={fontSize}
                anchorY="bottom"
                color={sceneColors.label}
                outlineWidth={LABEL_OUTLINE}
                outlineColor={sceneColors.islandSide}
            >
                {district.language}
            </Text>
        </Billboard>
    );
});
