vec3 base = vColor.r < 0.0 ? uOutskirts : vColor;
float grey = dot(base, vec3(0.2126, 0.7152, 0.0722));
if (vData.w > 0.5) base = vec3(grey);
float fade = 1.0 - vData.y;
base = mix(base, vec3(grey), fade * (1.0 - FADED_COLOR_KEEP));
base *= mix(1.0, FADED_SHADE, fade);

float windowMask = 0.0;
float windowLit = 0.0;
if (abs(vWallNormal.y) < 0.5) {
    vec2 n = normalize(vWallNormal.xz);
#ifdef CURVED_WALLS
    float radius = length(vWallPos.xz);
    float columns = max(1.0, floor(6.2832 * radius / WINDOW_SPACING));
    float across = (atan(vWallPos.z, vWallPos.x) / 6.2832 + 0.5) * columns;
    float face = 0.0;
#else
    float halfWidth = dot(vWallPos.xz, n);
    float along = dot(vWallPos.xz, vec2(-n.y, n.x));
    float columns = max(1.0, floor(2.0 * halfWidth / WINDOW_SPACING));
    float across = (along / (2.0 * halfWidth) + 0.5) * columns;
    float face = dot(floor(n + 0.5), vec2(1.0, 3.0));
#endif
    vec2 cell = vec2(across, vWallPos.y);
    vec2 f = fract(cell);
    windowMask =
        step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75);
    float roll = buildingHash(vec3(floor(cell), vRepo * 7.0 + face));
    windowLit = windowMask * step(roll, vData.x - 0.0001);
}

float isSelected = float(vRepo == uSelected) * uSelectAmount;
float isHot = max(
    float(vRepo == uHovered) * uHoverAmount,
    float(vRepo == uFocused) * uFocusAmount
);
base = mix(base, uSelection, max(isHot * uHoverTint, isSelected));
// While clearing, keep the outgoing repo bright until the city has recovered.
// Its tint fades independently; the index is released at the end of that fade.
float strength = uClearStrength < 0.0 ? uSelectAmount : uClearStrength;
float undimmed = float(vRepo == uSelected) * strength;
float dim = mix(uDimmed, 1.0, undimmed);
diffuseColor.rgb =
    base * dim * mix(1.0, UNLIT_WINDOW_SHADE, windowMask - windowLit);
