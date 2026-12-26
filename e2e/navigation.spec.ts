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
    await expect(page).toHaveURL("/u/gaearon?repo=react-hot-loader");
    await expect(input).toHaveValue("gaearon");
    await expect(
        page.getByRole("complementary", {
            name: "Repository react-hot-loader",
        }),
    ).toBeVisible();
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

test("case-only searches restore the canonical username", async ({ page }) => {
    await page.goto("/u/torvalds");
    const input = page.getByRole("textbox", { name: "GitHub username" });
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    await input.fill("TORVALDS");
    await input.press("Enter");
    await expect(page).toHaveURL("/u/TORVALDS");
    await expect(input).toHaveValue("torvalds");
    await input.fill("TORVALDS");
    await input.press("Enter");
    await expect(input).toHaveValue("torvalds");
});

test("not-found pages retain the requested username", async ({ page }) => {
    await page.goto("/u/missing-fixture-user");
    await expect(
        page.getByRole("heading", { name: "No city here… yet" }),
    ).toBeVisible();
    await expect(
        page.getByRole("textbox", { name: "GitHub username" }),
    ).toHaveValue("missing-fixture-user");
});

test("organization pages show an error and retain the username", async ({
    page,
    request,
}) => {
    const apiResponse = await request.get("/api/city/fixture-org");
    expect(apiResponse.status()).toBe(404);

    await page.goto("/u/fixture-org");
    await expect(
        page.getByRole("heading", { name: "Orgs aren't supported yet" }),
    ).toBeVisible();
    await expect(
        page.getByText("Enter a personal GitHub username instead."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(
        0,
    );
    const input = page.getByRole("textbox", { name: "GitHub username" });
    await expect(input).toHaveValue("fixture-org");

    await input.fill("torvalds");
    await input.press("Enter");
    await expect(page).toHaveURL("/u/torvalds");
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
});

test("empty cities show the tent screen and retain the username", async ({
    page,
}) => {
    await page.goto("/u/fixture-empty");
    await expect(
        page.getByRole("heading", { name: "@fixture-empty" }),
    ).toBeVisible();
    await expect(
        page.getByText(
            "No public repositories yet — just a tent on an empty plot.",
        ),
    ).toBeVisible();
    await expect(
        page.getByRole("textbox", { name: "GitHub username" }),
    ).toHaveValue("fixture-empty");
});

test("layout loading keeps the list focused without flashing the visible fallback", async ({
    page,
}) => {
    await page.addInitScript(() => {
        const NativeWorker = window.Worker;
        window.Worker = class extends NativeWorker {
            postMessage(
                message: unknown,
                options: Transferable[] | StructuredSerializeOptions = {},
            ) {
                window.addEventListener(
                    "release-layout",
                    () =>
                        super.postMessage(
                            message,
                            Array.isArray(options)
                                ? { transfer: options }
                                : options,
                        ),
                    { once: true },
                );
            }
        };
    });
    await page.goto("/u/gaearon");
    const list = page.getByRole("listbox");
    await expect(list).toHaveClass("sr-only");
    await expect(
        page.getByText("The 3D city is unavailable.", { exact: false }),
    ).toHaveCount(0);
    await list.focus();
    await expect(list).toBeFocused();
    const original = await list.elementHandle();
    await page.evaluate(() =>
        window.dispatchEvent(new Event("release-layout")),
    );
    await expect(page.getByRole("main").locator("canvas")).toBeVisible();
    await expect(list).toBeFocused();
    expect(
        await list.evaluate((node, previous) => node === previous, original),
    ).toBe(true);
});
