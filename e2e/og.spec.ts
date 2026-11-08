import { expect, test } from "@playwright/test";

test("serves a generic PNG on cache misses without fetching a city", async ({
    request,
}) => {
    const response = await request.get("/api/og/missing-fixture-user");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    const bytes = await response.body();
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
});

test("city HTML includes social metadata and a working image endpoint", async ({
    page,
    request,
}) => {
    await page.goto("/u/torvalds");
    await expect(page).toHaveTitle("@torvalds · gitscape");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        "@torvalds · gitscape",
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
    );
    const image = page.locator('meta[property="og:image"]');
    await expect(image).toHaveAttribute("content", /\/api\/og\/torvalds$/);
    const imageUrl = new URL((await image.getAttribute("content")) ?? "");
    const response = await request.get(imageUrl.pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    const generic = await request.get("/api/og/another-missing-user");
    expect((await response.body()).equals(await generic.body())).toBe(false);
});

test("bot requests receive metadata in the initial HTML", async ({
    request,
}) => {
    const response = await request.get("/u/torvalds", {
        headers: { "User-Agent": "Twitterbot/1.0" },
    });
    const html = await response.text();
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html.indexOf('property="og:image"')).toBeLessThan(
        html.indexOf("</head>"),
    );
});
