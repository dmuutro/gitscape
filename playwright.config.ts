import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
    testDir: "e2e",
    snapshotPathTemplate:
        "{testDir}/{testFileName}-snapshots/{arg}-{projectName}{ext}",
    expect: {
        toHaveScreenshot: {
            // Tolerance for minor cross-OS (macOS vs Linux) font and
            // SwiftShader anti-aliasing differences.
            maxDiffPixelRatio: 0.02,
            threshold: 0.2,
            animations: "disabled",
        },
    },
    forbidOnly: Boolean(process.env.CI),
    use: {
        baseURL,
        // No drifting loading clouds: they cost CPU that CI's software
        // rendering can't spare.
        reducedMotion: "reduce",
        // CI renders WebGL in software, where shadows and bloom slow the page
        // enough to time out navigation. Pin low quality (filters stay at
        // their defaults).
        storageState: {
            cookies: [],
            origins: [
                {
                    origin: baseURL,
                    localStorage: [
                        {
                            name: "gitscape:settings",
                            value: JSON.stringify({
                                state: {
                                    showForks: false,
                                    showArchived: false,
                                    pinnedQuality: "low",
                                },
                                version: 1,
                            }),
                        },
                    ],
                },
            ],
        },
    },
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
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        env: { USE_FIXTURES: "1" },
        timeout: 180_000,
    },
});
