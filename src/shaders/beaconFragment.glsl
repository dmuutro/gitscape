uniform vec3 uBeacon;
uniform vec3 uMast;
uniform float uRepo;
uniform float uSelected;
uniform float uDimmed;
uniform float uSelectAmount;
uniform float uClearStrength;
varying vec3 vLocal;

void main() {
    // Same dimming rule as the buildings (fragmentColor.glsl).
    float strength = uClearStrength < 0.0 ? uSelectAmount : uClearStrength;
    float dim = mix(uDimmed, 1.0, float(uRepo == uSelected) * strength);
#ifdef HALO
    float falloff = max(0.0, 1.0 - length(vLocal.xy));
    gl_FragColor = vec4(uBeacon * dim, falloff * falloff * HALO_OPACITY);
#else
    float lit = step(MAST_HEIGHT, vLocal.y);
    gl_FragColor = vec4(mix(uMast, uBeacon * LAMP_GLOW, lit) * dim, 1.0);
#endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
