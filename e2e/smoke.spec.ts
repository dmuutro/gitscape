import { expect, test } from "@playwright/test";

test("selects a repo by keyboard and shows it in the panel", async ({
    page,
}) => {
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");

    const panel = page.getByRole("complementary", {
        name: "Repository linux",
    });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Linux kernel source tree");
});
