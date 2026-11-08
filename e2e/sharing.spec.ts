import { expect, test } from "@playwright/test";

test("restores selection on back and forward", async ({ page }) => {
    await page.goto("/u/torvalds?repo=linux");
    await expect(
        page.getByRole("complementary", {
            name: "Repository linux",
            exact: true,
        }),
    ).toBeVisible();
    await page.evaluate(() => {
        history.pushState(history.state, "", "?repo=uemacs");
        window.dispatchEvent(
            new PopStateEvent("popstate", { state: history.state }),
        );
    });
    await expect(
        page.getByRole("complementary", {
            name: "Repository uemacs",
            exact: true,
        }),
    ).toBeVisible();
    await page.goBack();
    await expect(
        page.getByRole("complementary", {
            name: "Repository linux",
            exact: true,
        }),
    ).toBeVisible();
    await page.goForward();
    await expect(
        page.getByRole("complementary", {
            name: "Repository uemacs",
            exact: true,
        }),
    ).toBeVisible();
});

test("shared selection works when the worker fails", async ({ page }) => {
    await page.addInitScript(() => {
        window.Worker = class {
            constructor() {
                throw new Error("Worker unavailable");
            }
        } as unknown as typeof Worker;
    });
    await page.goto("/u/gaearon?repo=ama");
    await expect(
        page.getByRole("complementary", {
            name: "Repository ama",
            exact: true,
        }),
    ).toBeVisible();
    await expect(
        page.getByRole("listbox", { name: "Repositories (58)" }),
    ).toBeVisible();
});

test("reports clipboard failure without claiming success", async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
            value: {
                writeText: async () => {
                    throw new Error("Denied");
                },
            },
        });
    });
    await page.goto("/u/torvalds");
    await page.getByRole("button", { name: "City options" }).click();
    await page
        .getByRole("menuitem", { name: "Copy link", exact: true })
        .click();
    await expect(
        page.getByRole("status").filter({ hasText: "Could not copy link" }),
    ).toBeVisible();
});

for (const name of ["ama", "react-transform-boilerplate"]) {
    test(`shared hidden repo ${name} does not change saved filters`, async ({
        page,
    }) => {
        await page.goto(`/u/gaearon?repo=${name}`);
        await expect(
            page.getByRole("complementary", {
                name: `Repository ${name}`,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("listbox", { name: "Repositories (58)" }),
        ).toBeAttached();
        const settings = await page.evaluate(
            () =>
                JSON.parse(localStorage.getItem("gitscape:settings") ?? "{}")
                    .state,
        );
        expect(settings.showForks).toBe(false);
        expect(settings.showArchived).toBe(false);
        await page.getByRole("button", { name: "Close", exact: true }).click();
        await expect(
            page.getByRole("listbox", { name: "Repositories (57)" }),
        ).toBeAttached();
        await expect(page).toHaveURL("/u/gaearon");
    });
}

test("opens a shared selection and clears the URL on close", async ({
    page,
}) => {
    await page.goto("/u/torvalds?other=keep&repo=linux#city");
    await expect(
        page.getByRole("complementary", {
            name: "Repository linux",
            exact: true,
        }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(page).toHaveURL("/u/torvalds?other=keep#city");
});

test("ignores unknown repos and writes keyboard selection", async ({
    page,
}) => {
    await page.goto("/u/torvalds?repo=not-a-repository");
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByText("Raising towers…")).toHaveCount(0);
    await expect(page.getByRole("complementary")).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?repo=linux$/);
});

test("copies the current selection link", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    // On mobile the repo panel sits below the menu.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/u/torvalds?repo=linux");
    await expect(
        page.getByRole("complementary", {
            name: "Repository linux",
            exact: true,
        }),
    ).toBeVisible();
    await page.getByRole("button", { name: "City options" }).click();
    await page
        .getByRole("menuitem", { name: "Copy link", exact: true })
        .click();
    await expect(
        page.getByRole("status").filter({ hasText: "Link copied" }),
    ).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        page.url(),
    );
});
