import { expect, test } from "@playwright/test";

declare global {
    interface Window {
        selectionViewMatrix?: number[];
        selectionUniforms?: Record<string, number>;
    }
}

// Observe the actual camera sent to WebGL, without adding app test hooks.
test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        const names = new WeakMap<WebGLUniformLocation, string>();
        const proto = WebGL2RenderingContext.prototype;
        const getLocation = proto.getUniformLocation;
        proto.getUniformLocation = function (program, name) {
            const location = getLocation.call(this, program, name);
            if (
                location &&
                ["modelViewMatrix", "uDimmed", "uSelectAmount"].includes(
                    name,
                ) &&
                this.getAttribLocation(program, "aRepo") >= 0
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
            }
            setMatrix.call(this, location, transpose, data, ...rest);
        };
    });
});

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
        // Wait for the intro to settle, not just for the loading overlay to part.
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
        const home = await page.evaluate(
            () => window.selectionViewMatrix ?? [],
        );
        expect(home).toHaveLength(16);
        const distance = () =>
            page.evaluate((saved) => {
                const current = window.selectionViewMatrix ?? [];
                return Math.max(
                    ...current.map((v, i) => Math.abs(v - saved[i])),
                );
            }, home);

        const list = page.getByRole("listbox");
        await list.focus();
        await page.keyboard.press("Home");
        await page.keyboard.press("Enter");
        await expect(page.getByRole("complementary")).toBeVisible();
        await expect
            .poll(() => page.evaluate(() => window.selectionUniforms))
            .toMatchObject({ uDimmed: 0.4, uSelectAmount: 1 });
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
