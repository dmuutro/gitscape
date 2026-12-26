import { useThree } from "@react-three/fiber";
import { useTuning } from "@/store/tuning";
import { sceneColors } from "@/themes";
import { portraitBackoff } from "./utils";

export function Fog({ radius }: { radius: number }) {
    const aspect = useThree(({ size }) => size.width / size.height);
    const near = useTuning((state) => state.fogNear);
    const far = useTuning((state) => state.fogFar);
    const reach = radius * portraitBackoff(aspect);

    return (
        <fog attach="fog" args={[sceneColors.fog, reach * near, reach * far]} />
    );
}
