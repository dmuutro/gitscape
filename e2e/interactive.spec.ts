import { expect, test } from "@playwright/test";

test("measures search through the full reveal and enabled input", async ({
    page,
}, testInfo) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible();
    await page
        .getByRole("textbox", { name: "GitHub username" })
        .fill("torvalds");
    await page.getByRole("button", { name: "Go" }).click();
    await expect(page).toHaveURL("/u/torvalds");
    await expect
        .poll(
            () =>
                page.evaluate(
                    () =>
                        performance.getEntriesByName(
                            "gitscape:time-to-interactive",
                        ).length,
                ),
            { timeout: 30_000 },
        )
        .toBe(1);
    const duration = await page.evaluate(
        () =>
            performance.getEntriesByName("gitscape:time-to-interactive")[0]
                .duration,
    );
    // Software WebGL + fixture data is a regression check, not a reference
    // device or a live cached/uncached performance acceptance result.
    expect(duration).toBeGreaterThan(0);
    console.info(`Fixture full-motion interactive: ${duration.toFixed(0)} ms`);
    await testInfo.attach("interactive-timing", {
        body: JSON.stringify({
            durationMs: duration,
            fixtureMode: true,
            fullMotion: true,
        }),
        contentType: "application/json",
    });
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(
        page.getByRole("complementary", { name: /^Repository / }),
    ).toBeVisible();
});
