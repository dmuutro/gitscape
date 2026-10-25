bool pinned = aRepo == uSelected || aRepo == uFocused || aRepo == uForceShown;
bool hidden =
    (aData.z == GROUP_FORKS && uShowForks < 0.5) ||
    (aData.z == GROUP_ARCHIVED && uShowArchived < 0.5);
if (hidden && !pinned) transformed = vec3(0.0);
