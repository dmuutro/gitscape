import { expect, type Page, test } from "@playwright/test";

const landingSearch = (page: Page) => page.getByRole("main").locator("search");
const topBarSearch = (page: Page) => page.locator("header search");

async function submitFromLanding(page: Page) {
    await page.goto("/");
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    await page
        .getByRole("textbox", { name: "GitHub username" })
        .fill("torvalds");
    await page.getByRole("button", { name: "Go" }).click();
    await expect(page).toHaveURL("/u/torvalds");
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`landing search settles into the top bar with ${reducedMotion} motion`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion });
        await page.goto("/");
        const landing = await landingSearch(page).boundingBox();

        await submitFromLanding(page);
        await expect(
            page.getByRole("link", { name: "gitscape" }),
        ).toBeVisible();
        await expect
            .poll(() =>
                topBarSearch(page).evaluate((el) => el.getAnimations().length),
            )
            .toBe(0);

        const settled = await topBarSearch(page).boundingBox();
        expect(settled?.y).toBe(16);
        expect(settled?.height).toBe(44);
        expect(settled?.width).toBeLessThan(landing?.width ?? 0);
    });
}

test("menus play their exit before leaving the page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/u/torvalds");
    await expect(page.getByText("Raising towers…")).toHaveCount(0);

    await page.getByRole("button", { name: "City options" }).click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    // Still attached and fading right after closing.
    await expect(menu).toBeAttached();
    await expect(menu).toHaveCount(0);
    await expect(
        page.getByRole("button", { name: "City options" }),
    ).toBeFocused();
});
