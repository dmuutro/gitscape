vColor = aColor;
vData = aData;
vRepo = aRepo;
vec3 instanceScale = vec3(
    length(instanceMatrix[0].xyz),
    length(instanceMatrix[1].xyz),
    length(instanceMatrix[2].xyz)
);
vWallPos = transformed * instanceScale;
vWallNormal = normal;
