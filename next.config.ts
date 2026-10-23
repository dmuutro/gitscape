import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    cacheComponents: true,
    partialPrefetching: true,
    // Our AGENTS.md is hand-written; don't let `next dev` inject its block.
    agentRules: false,
};

export default nextConfig;
