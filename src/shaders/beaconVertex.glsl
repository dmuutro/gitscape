uniform float uReveal;
// The top repo's place in the wave; revealBody reads it under this name.
uniform float aReveal;
uniform float uRoof;
varying vec3 vLocal;

void main() {
    vLocal = position;
    vec3 transformed = vec3(0.0, uRoof, 0.0);
REVEAL_BODY
    vec3 center = vec3(0.0, LAMP_HEIGHT, 0.0);
    float viewDistance =
        -(modelViewMatrix * vec4(transformed + center * revealT, 1.0)).z;
#ifdef HALO
    float radius = max(HALO_RADIUS, viewDistance * HALO_MIN_SIZE) * revealT;
    vec4 viewPosition =
        modelViewMatrix * vec4(transformed + center * revealT, 1.0);
    viewPosition.xy += position.xy * radius;
    // Slide toward the camera, or its own tower cuts the glow in half.
    viewPosition.xyz *= 1.0 - radius / viewDistance;
#else
    // Only the lamp grows with distance; the mast keeps its size.
    float grow = position.y < MAST_HEIGHT
        ? 1.0
        : max(1.0, viewDistance * LAMP_MIN_SIZE / LAMP_RADIUS);
    vec3 local = center + (position - center) * grow;
    vec4 viewPosition =
        modelViewMatrix * vec4(transformed + local * revealT, 1.0);
#endif
    gl_Position = projectionMatrix * viewPosition;
}
