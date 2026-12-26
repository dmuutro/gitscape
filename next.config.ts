import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    cacheComponents: true,
    turbopack: { rules: { "*.glsl": { type: "raw" } } },
    partialPrefetching: true,
    experimental: {
        optimizePackageImports: [
            "@base-ui/react",
            "@react-three/drei",
            "@react-three/postprocessing",
            "postprocessing",
            "three",
        ],
    },
    // Our AGENTS.md is hand-written; don't let `next dev` inject its block.
    agentRules: false,
};

export default nextConfig;
