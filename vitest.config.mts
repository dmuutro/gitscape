import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        tsconfigPaths: true,
    },
    test: {
        include: ["**/*.test.ts", "**/*.test.tsx"],
        exclude: ["node_modules", ".next", "e2e"],
        env: { USE_FIXTURES: "1" },
        passWithNoTests: true,
    },
});
