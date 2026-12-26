import { expect, type Page, test } from "@playwright/test";

const panel = (page: Page) => page.getByRole("complementary");

async function openCity(page: Page) {
    await page.goto("/u/gaearon");
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0);
}

test("keys pressed in the city menu never reach the city", async ({ page }) => {
    await openCity(page);
    await page.getByRole("button", { name: "City options" }).click();
    const forks = page.getByRole("menuitemcheckbox", { name: /forks/ });
    await forks.focus();
    await page.keyboard.press("Enter");
    await expect(forks).toBeChecked();
    await expect(panel(page)).toHaveCount(0);
});

test("the legend keeps its keys and Escape closes only the legend", async ({
    page,
}) => {
    await openCity(page);
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(panel(page)).toBeVisible();

    const list = page.getByRole("listbox");
    await page.getByRole("button", { name: "Legend" }).click();
    const legend = page.getByRole("dialog");
    await expect(legend).toBeFocused();
    const focused = await list.getAttribute("aria-activedescendant");
    await page.keyboard.press("End");
    expect(await list.getAttribute("aria-activedescendant")).toBe(focused);
    await page.keyboard.press("Escape");
    await expect(legend).toHaveCount(0);
    await expect(panel(page)).toBeVisible();
});

test("browser shortcuts with arrows are left to the browser", async ({
    page,
}) => {
    await openCity(page);
    const prevented = await page.evaluate(() =>
        [{ altKey: true }, { metaKey: true }, { ctrlKey: true }, {}].map(
            (modifier) => {
                const event = new KeyboardEvent("keydown", {
                    key: "ArrowLeft",
                    bubbles: true,
                    cancelable: true,
                    ...modifier,
                });
                document.body.dispatchEvent(event);
                return event.defaultPrevented;
            },
        ),
    );
    expect(prevented).toEqual([false, false, false, true]);
});

test("the fallback list scrolls to the focused repo", async ({ page }) => {
    await page.addInitScript(() => {
        window.Worker = class {
            constructor() {
                throw new Error("Worker blocked");
            }
        } as unknown as typeof Worker;
    });
    await page.goto("/u/gaearon");
    await page.getByRole("listbox").focus();
    await page.keyboard.press("End");
    await expect(page.getByRole("option").last()).toBeInViewport();
});
