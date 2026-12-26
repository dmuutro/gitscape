import { expect, test } from "@playwright/test";

const FIXTURE_CITIES = [
    { username: "torvalds", listName: "Repositories (8)" },
    { username: "gaearon", listName: "Repositories (57)" },
    { username: "sindresorhus", listName: "Repositories (300)" },
] as const;

for (const { username, listName } of FIXTURE_CITIES) {
    test(`visual baseline for ${username}`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 720 });
        // Exercise `?test=1` independently of prefers-reduced-motion.
        await page.emulateMedia({ reducedMotion: "no-preference" });
        const labelFont = page
            .waitForResponse(
                (response) =>
                    response.url().includes("/fonts/space-grotesk-600.woff") &&
                    response.ok(),
            )
            .catch(() => null);
        await page.goto(`/u/${username}?test=1`);

        await expect(
            page.getByRole("listbox", { name: listName }),
        ).toBeAttached();
        await expect(page.getByRole("main").locator("canvas")).toBeVisible();
        await expect(page.locator(".animate-cloud-rise")).toHaveCount(0);
        await labelFont;
        await page.evaluate(async () => {
            await document.fonts.ready;
            for (let i = 0; i < 6; i++) {
                await new Promise<void>((resolve) =>
                    requestAnimationFrame(() => resolve()),
                );
            }
        });

        await expect(page).toHaveScreenshot(`${username}.png`);
    });
}
