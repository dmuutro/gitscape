import { expect, test } from "@playwright/test";

test("searches for a user, renders their city and selects a repo by keyboard", async ({
    page,
}) => {
    await page.goto("/");
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();

    await page
        .getByRole("textbox", { name: "GitHub username" })
        .fill("gaearon");
    await page.getByRole("button", { name: "Go" }).click();
    await expect(page).toHaveURL("/u/gaearon");
    await expect(
        page.getByRole("listbox", { name: "Repositories (161)" }),
    ).toBeAttached();
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");

    const panel = page.getByRole("complementary", {
        name: "Repository react-hot-loader",
    });
    await expect(panel).toBeVisible();
});
