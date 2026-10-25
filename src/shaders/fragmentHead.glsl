uniform float uHovered;
uniform float uFocused;
uniform float uSelected;
uniform float uHoverTint;
uniform float uDimmed;
uniform float uHoverAmount;
uniform float uFocusAmount;
uniform float uSelectAmount;
uniform float uClearStrength;
uniform vec3 uOutskirts;
uniform vec3 uSelection;
uniform vec3 uWindowLit;
varying vec3 vColor;
varying vec4 vData;
varying float vRepo;
varying vec3 vWallPos;
varying vec3 vWallNormal;

float buildingHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
}
