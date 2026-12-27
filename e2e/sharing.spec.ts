import { readFile } from "node:fs/promises";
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
        page.getByRole("alert").filter({ hasText: "Could not copy link" }),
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

test("exports landscape and portrait postcards from the city menu", async ({
    page,
}) => {
    await page.goto("/u/torvalds?test=1");
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    await expect(page.locator(".animate-cloud-rise")).toHaveCount(0);

    await page.getByRole("button", { name: "City options" }).click();
    const formats = [
        {
            label: "Landscape",
            dimensions: "1920×1080",
            filename: "gitscape-torvalds-landscape.png",
            width: 1920,
            height: 1080,
        },
        {
            label: "Portrait",
            dimensions: "1080×1350",
            filename: "gitscape-torvalds-portrait.png",
            width: 1080,
            height: 1350,
        },
    ] as const;

    for (const format of formats) {
        const item = page.getByRole("menuitem", {
            name: new RegExp(`${format.label}.*${format.dimensions}`),
        });
        await expect(item).toBeVisible();
        await expect(item).toBeEnabled();

        const [download] = await Promise.all([
            page.waitForEvent("download"),
            item.click(),
        ]);
        expect(download.suggestedFilename()).toBe(format.filename);
        await expect(
            page
                .getByRole("status")
                .filter({ hasText: `${format.label} postcard saved` }),
        ).toBeVisible();

        const stream = await download.createReadStream();
        if (!stream) throw new Error("Download stream unavailable");
        const chunks: Buffer[] = [];
        for await (const chunk of stream) chunks.push(Buffer.from(chunk));
        const bytes = Buffer.concat(chunks);
        expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
        expect(bytes.readUInt32BE(16)).toBe(format.width);
        expect(bytes.readUInt32BE(20)).toBe(format.height);
    }
});

test("the postcard doesn't depend on the live camera", async ({ page }) => {
    await page.goto("/u/torvalds?test=1");
    const canvas = page.getByRole("main").locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(page.locator(".animate-cloud-rise")).toHaveCount(0);

    const menu = page.getByRole("button", { name: "City options" });
    const landscape = page.getByRole("menuitem", { name: /Landscape/ });
    const exportPostcard = async () => {
        if (!(await landscape.isVisible())) await menu.click();
        const [download] = await Promise.all([
            page.waitForEvent("download"),
            landscape.click(),
        ]);
        return readFile(await download.path());
    };

    const before = await exportPostcard();
    await page.keyboard.press("Escape");
    await expect(landscape).toBeHidden();
    const view = await canvas.screenshot();
    await page.mouse.move(640, 300);
    await page.mouse.down();
    await page.mouse.move(900, 200, { steps: 5 });
    await page.mouse.up();
    await page.mouse.wheel(0, 1000);
    await expect
        .poll(async () => (await canvas.screenshot()).equals(view))
        .toBe(false);

    expect((await exportPostcard()).equals(before)).toBe(true);
});
