import {
    Bloom,
    EffectComposer,
    ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { memo } from "react";
import { BLOOM_SMOOTHING } from "@/constants/scene";
import { useTuning } from "@/store/tuning";

// EffectComposer turns renderer tone mapping off, so ToneMapping puts ACES
// back and the scene looks the same with or without bloom.
// Lazy-loaded by CityCanvas only when bloom is enabled, so medium/low quality
// devices (phones) skip downloading `postprocessing` altogether.
const Effects = memo(function Effects() {
    const bloomIntensity = useTuning((state) => state.bloomIntensity);
    const bloomThreshold = useTuning((state) => state.bloomThreshold);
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
});

export default Effects;
