import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        tsconfigPaths: true,
        alias: {
            "server-only": fileURLToPath(
                new URL("node_modules/server-only/empty.js", import.meta.url),
            ),
        },
    },
    test: {
        include: ["**/*.test.ts", "**/*.test.tsx"],
        exclude: ["node_modules", ".next", "e2e"],
        env: { USE_FIXTURES: "1" },
        passWithNoTests: true,
    },
});
