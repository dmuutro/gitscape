import { expect, test } from "@playwright/test";

test("searches for a user, renders their city and selects a repo by keyboard", async ({
    page,
}) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();

    await page
        .getByRole("textbox", { name: "GitHub username" })
        .fill("gaearon");
    await page.getByRole("button", { name: "Go" }).click();
    await expect(page).toHaveURL("/u/gaearon");
    // 161 repos; the 100 forks and 4 archived are hidden by default.
    await expect(
        page.getByRole("listbox", { name: "Repositories (57)" }),
    ).toBeAttached();
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    // The loading clouds part once the city is drawn.
    await expect(page.getByText("Raising towers…")).toHaveCount(0);

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");

    const panel = page.getByRole("complementary", {
        name: "Repository react-hot-loader",
    });
    await expect(panel).toBeVisible();
    expect(errors).toEqual([]);
});
