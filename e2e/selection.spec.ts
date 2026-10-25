import { expect, type Page, test } from "@playwright/test";
import { DIMMED, FLY_TO_MS, SELECTION_MS } from "../src/constants/scene";

declare global {
    interface Window {
        selectionViewMatrix?: number[];
        firstSelectionViewMatrix?: number[];
        selectionUniforms?: Record<string, number>;
    }
}

// Observe the actual camera sent to WebGL, without adding app test hooks.
// Software-rendered CI runs these multi-flight tests several times slower.
test.setTimeout(90_000);

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        const names = new WeakMap<WebGLUniformLocation, string>();
        const proto = WebGL2RenderingContext.prototype;
        const getLocation = proto.getUniformLocation;
        proto.getUniformLocation = function (program, name) {
            const location = getLocation.call(this, program, name);
            if (
                location &&
                [
                    "modelViewMatrix",
                    "uDimmed",
                    "uSelectAmount",
                    "uClearStrength",
                    "uSelected",
                ].includes(name) &&
                getLocation.call(this, program, "uSelectAmount") !== null
            )
                names.set(location, name);
            return location;
        };
        const setFloat = proto.uniform1f;
        proto.uniform1f = function (location, value) {
            const name = location && names.get(location);
            if (name) {
                window.selectionUniforms ??= {};
                window.selectionUniforms[name] = value;
            }
            setFloat.call(this, location, value);
        };
        const setMatrix = proto.uniformMatrix4fv;
        proto.uniformMatrix4fv = function (location, transpose, data, ...rest) {
            if (location && names.get(location) === "modelViewMatrix") {
                window.selectionViewMatrix = Array.from(data);
                window.firstSelectionViewMatrix ??= Array.from(data);
            }
            setMatrix.call(this, location, transpose, data, ...rest);
        };
    });
});

async function settledView(page: Page) {
    // Observe stability over several frames, including after orbit damping.
    let previous = "";
    let stable = 0;
    await expect
        .poll(
            async () => {
                const matrix = await page.evaluate(() =>
                    JSON.stringify(window.selectionViewMatrix),
                );
                stable = matrix && matrix === previous ? stable + 1 : 0;
                previous = matrix;
                return stable;
            },
            { intervals: [200], timeout: 10000 },
        )
        .toBeGreaterThanOrEqual(3);
    const view = await page.evaluate(() => window.selectionViewMatrix ?? []);
    expect(view).toHaveLength(16);
    return view;
}

async function viewDistance(page: Page, saved: number[]) {
    return page.evaluate((view) => {
        const current = window.selectionViewMatrix ?? [];
        return Math.max(...current.map((v, i) => Math.abs(v - view[i])));
    }, saved);
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`selection and Escape respect ${reducedMotion} motion`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion });
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("console", (message) => {
            if (message.type() === "error") errors.push(message.text());
        });
        await page.goto("/u/torvalds");
        const canvas = page.getByRole("main").locator("canvas");
        await expect(canvas).toBeVisible();
        await expect(page.getByRole("status")).toHaveCount(0);
        const home = await settledView(page);
        const distance = () => viewDistance(page, home);
        if (reducedMotion === "no-preference") {
            const first = await page.evaluate(
                () => window.firstSelectionViewMatrix ?? [],
            );
            expect(first).toHaveLength(16);
            // The first frame is already backed off, before playback starts.
            expect(await viewDistance(page, first)).toBeGreaterThan(0.5);
        }

        const list = page.getByRole("listbox");
        await list.focus();
        await page.keyboard.press("Home");
        await page.keyboard.press("Enter");
        await expect(page.getByRole("complementary")).toBeVisible();
        await expect
            .poll(() => page.evaluate(() => window.selectionUniforms))
            .toMatchObject({ uDimmed: DIMMED, uSelectAmount: 1 });
        if (reducedMotion === "reduce")
            expect(await distance()).toBeLessThan(0.001);
        if (reducedMotion === "no-preference") {
            await expect.poll(distance).toBeGreaterThan(0.5);
        }
        // Change selection through the list while a flight may still be active.
        await page.getByRole("option").nth(1).dispatchEvent("click");
        await expect(page.getByRole("option").nth(1)).toHaveAttribute(
            "aria-selected",
            "true",
        );
        await page.keyboard.press("Escape");
        await expect(page.getByRole("complementary")).toHaveCount(0);
        await expect.poll(distance).toBeLessThan(0.001);
        await expect
            .poll(() => page.evaluate(() => window.selectionUniforms))
            .toMatchObject({ uDimmed: 1, uSelectAmount: 0 });
        expect(errors).toEqual([]);
    });
}

for (const input of ["orbit", "zoom"] as const) {
    test(`a cancelled return flight saves a fresh home after ${input}`, async ({
        page,
    }) => {
        await page.clock.install();
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.goto("/u/torvalds");
        await expect(page.getByRole("status")).toHaveCount(0);
        const original = await settledView(page);
        const option = page.getByRole("option").first();
        await option.dispatchEvent("click");
        await expect
            .poll(() => viewDistance(page, original))
            .toBeGreaterThan(0.5);
        const selected = await settledView(page);
        const canvas = page.getByRole("main").locator("canvas");
        const bounds = await canvas.boundingBox();
        if (!bounds) throw new Error("Canvas has no bounds");
        await page.mouse.move(
            bounds.x + bounds.width / 2,
            bounds.y + bounds.height / 2,
        );
        // Freeze time, start the return, then advance into (but not through) it.
        // Input is delivered while the clock remains paused at that exact point.
        await page.clock.pauseAt(
            await page.evaluate(() => Date.now() + 60_000),
        );
        await page.keyboard.press("Escape");
        await page.clock.runFor(FLY_TO_MS / 4);
        expect(await viewDistance(page, selected)).toBeGreaterThan(0.001);
        expect(await viewDistance(page, original)).toBeGreaterThan(0.001);
        if (input === "zoom") {
            // mouse.wheel waits on a frame, which never comes on a paused clock.
            await canvas.dispatchEvent("wheel", { deltaY: -120 });
        } else {
            await page.mouse.down();
            await page.mouse.move(
                bounds.x + bounds.width / 2 + 100,
                bounds.y + bounds.height / 2 + 40,
                { steps: 5 },
            );
            await page.mouse.up();
        }
        await page.clock.resume();
        const home = await settledView(page);
        expect(await viewDistance(page, original)).toBeGreaterThan(0.5);
        await option.dispatchEvent("click");
        await expect.poll(() => viewDistance(page, home)).toBeGreaterThan(0.5);
        await page.keyboard.press("Escape");
        await expect.poll(() => viewDistance(page, home)).toBeLessThan(0.001);
    });
}

test("motion preference changes preserve the selected repo's return view", async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/u/torvalds");
    await expect(page.getByRole("status")).toHaveCount(0);
    const home = await settledView(page);
    await page.getByRole("option").first().dispatchEvent("click");
    await expect.poll(() => viewDistance(page, home)).toBeGreaterThan(0.5);
    const selected = await settledView(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await settledView(page);
    expect(await viewDistance(page, selected)).toBeLessThan(0.001);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await settledView(page);
    await page.keyboard.press("Escape");
    await expect.poll(() => viewDistance(page, home)).toBeLessThan(0.001);
});

test("deselect keeps the outgoing repo bright throughout the full clear fade", async ({
    page,
}) => {
    await page.clock.install();
    await page.goto("/u/torvalds");
    await settledView(page);
    await page.getByRole("option").first().dispatchEvent("click");
    await expect
        .poll(() => page.evaluate(() => window.selectionUniforms))
        .toMatchObject({
            uSelectAmount: 1,
            uClearStrength: -1,
            uDimmed: DIMMED,
        });
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
    await page.keyboard.press("Escape");
    await page.clock.runFor(SELECTION_MS / 2);
    const uniforms = await page.evaluate(() => window.selectionUniforms ?? {});
    expect(uniforms.uSelected).toBeGreaterThanOrEqual(0);
    expect(uniforms.uClearStrength).toBe(1);
    expect(uniforms.uSelectAmount).toBeGreaterThan(0);
    expect(uniforms.uSelectAmount).toBeLessThan(1);
    expect(uniforms.uDimmed).toBeGreaterThan(DIMMED);
    await page.clock.runFor(SELECTION_MS);
    expect(await page.evaluate(() => window.selectionUniforms)).toMatchObject({
        uSelected: -1,
        uSelectAmount: 0,
        uDimmed: 1,
    });
    // Deselecting halfway through the tint fade must not jump to full brightness.
    await page.getByRole("option").first().dispatchEvent("click");
    await page.clock.runFor(SELECTION_MS / 4);
    const partial = await page.evaluate(
        () => window.selectionUniforms?.uSelectAmount,
    );
    expect(partial).toBeGreaterThan(0);
    expect(partial).toBeLessThan(1);
    await page.keyboard.press("Escape");
    await page.clock.runFor(SELECTION_MS / 4);
    // Escape lands a few ticks after the read, so the captured strength may
    // have advanced slightly; it must continue from the partial value.
    const strength = await page.evaluate(
        () => window.selectionUniforms?.uClearStrength,
    );
    expect(strength).toBeGreaterThanOrEqual(partial ?? 0);
    expect(strength).toBeLessThan(1);
});
