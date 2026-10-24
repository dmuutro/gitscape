import { expect, test } from "@playwright/test";

test("search reflects the current city after navigating back and forward", async ({
    page,
}) => {
    await page.goto("/u/torvalds");
    // Cached routes retain hidden inputs; interact with the active page only.
    const input = page.getByRole("textbox", { name: "GitHub username" });
    await expect(input).toHaveValue("torvalds");
    await input.fill("gaearon");
    await input.press("Enter");
    await expect(page).toHaveURL("/u/gaearon");
    await expect(input).toHaveValue("gaearon");
    await expect(input).not.toBeFocused();
    await expect(page.getByRole("listbox")).toBeAttached();
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("complementary")).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL("/u/torvalds");
    await expect(input).toHaveValue("torvalds");
    await expect(page.getByRole("complementary")).toHaveCount(0);
    await page.goForward();
    await expect(page).toHaveURL("/u/gaearon");
    await expect(input).toHaveValue("gaearon");
});

test("repositories remain usable when the layout worker cannot start", async ({
    page,
}) => {
    await page.addInitScript(() => {
        window.Worker = class {
            constructor() {
                throw new Error("Worker blocked");
            }
        } as unknown as typeof Worker;
    });
    await page.goto("/u/gaearon");
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    await expect(
        page.getByText("The 3D city is unavailable.", { exact: false }),
    ).toBeVisible();
    await list.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("complementary")).toBeVisible();
});
