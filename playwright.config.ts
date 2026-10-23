import { defineConfig, devices } from "@playwright/test";

const port = 3100;

export default defineConfig({
    testDir: "e2e",
    forbidOnly: Boolean(process.env.CI),
    use: { baseURL: `http://localhost:${port}` },
    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
                // CI has no GPU; software WebGL behaves the same everywhere.
                launchOptions: {
                    args: [
                        "--use-angle=swiftshader",
                        "--enable-unsafe-swiftshader",
                    ],
                },
            },
        },
    ],
    webServer: {
        command: `pnpm build && pnpm start --port ${port}`,
        url: `http://localhost:${port}`,
        reuseExistingServer: !process.env.CI,
        env: { USE_FIXTURES: "1" },
        timeout: 180_000,
    },
});
