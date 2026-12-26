import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { CityData, Vec3 } from "@/lib/types";
import { type PostcardExporter, usePostcard } from "@/store/postcard";

// Registers the offscreen WebGL postcard exporter while the 3D scene is active.
// Dynamically imports the renderer on demand so `postprocessing` stays out of
// the initial 3D scene chunk.
export function PostcardCapture({
    data,
    center,
    radius,
}: {
    data: CityData;
    center: Vec3;
    radius: number;
}) {
    const gl = useThree((state) => state.gl);
    const scene = useThree((state) => state.scene);
    const [x, y, z] = center;

    useEffect(() => {
        const exporter: PostcardExporter = async (format) => {
            const { capturePostcard } = await import("./postcardRenderer");
            await capturePostcard({
                gl,
                scene,
                data,
                center: [x, y, z],
                radius,
                format,
            });
        };
        usePostcard.setState({ exporter });
        return () => {
            if (usePostcard.getState().exporter === exporter) {
                usePostcard.setState({ exporter: null });
            }
        };
    }, [gl, scene, data, x, y, z, radius]);

    return null;
}
