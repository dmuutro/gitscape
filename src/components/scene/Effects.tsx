import {
    Bloom,
    EffectComposer,
    ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { BLOOM_SMOOTHING, QUALITY } from "@/constants/scene";
import { useSettings } from "@/store/settings";
import { useTuning } from "@/store/tuning";

// EffectComposer turns renderer tone mapping off, so ToneMapping puts ACES
// back and the scene looks the same with or without bloom.
export function Effects() {
    const quality = QUALITY[useSettings((state) => state.quality)];
    const { bloomIntensity, bloomThreshold } = useTuning();
    if (!quality.bloom) return null;
    return (
        <EffectComposer>
            <Bloom
                mipmapBlur
                intensity={bloomIntensity}
                luminanceThreshold={bloomThreshold}
                luminanceSmoothing={BLOOM_SMOOTHING}
            />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
    );
}
