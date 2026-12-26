import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AppleIcon, {
    contentType as appleIconContentType,
    size as appleIconSize,
} from "@/app/apple-icon";
import Icon, {
    contentType as iconContentType,
    size as iconSize,
} from "@/app/icon";
import OpengraphImage, {
    alt as ogAlt,
    contentType as ogContentType,
    size as ogSize,
} from "@/app/opengraph-image";
import {
    APPLE_ICON_PADDING,
    APPLE_ICON_SCALE,
    APPLE_ICON_SIZE,
    ICON_PADDING,
    ICON_SIZE,
    LANDING_OG_SKYLINE,
    LOGO_BAR_GAP,
    LOGO_BAR_WIDTH,
    LOGO_BARS,
    LOGO_VIEWBOX_SIZE,
    LOGO_WINDOW,
} from "@/constants/brand";
import { OG_HEIGHT, OG_WIDTH } from "@/constants/sharing";
import { Logo, LogoMark } from "./Logo";

describe("Logo", () => {
    it("renders lowercase wordmark and three rising bars with a lit window", () => {
        const html = renderToStaticMarkup(<Logo size="lg" />);
        expect(html).toContain("gitscape");
        expect(html).toContain("lowercase");
        expect(html).toContain("font-semibold");
        expect(html).toContain('aria-hidden="true"');
        expect(html).toContain("fill-text");
        expect(html).toContain("fill-accent");
        expect(html.match(/<rect\b/g)).toHaveLength(3);
        expect(html.match(/<circle\b/g)).toHaveLength(1);
    });

    it("renders LogoMark with exact rising heights and centered amber dot", () => {
        const html = renderToStaticMarkup(<LogoMark />);
        expect(html).toContain(
            `viewBox="0 0 ${LOGO_VIEWBOX_SIZE} ${LOGO_VIEWBOX_SIZE}"`,
        );
        expect(html).toContain(`cx="19"`);
        expect(html).toContain(`cy="5"`);
        expect(html).toContain(`r="${LOGO_WINDOW.size / 2}"`);
        expect(html).toContain("fill-accent");
    });

    it("keeps shared brand icon geometry exact across sizes", () => {
        expect(LOGO_BARS).toHaveLength(3);
        expect(LOGO_BARS[0].height).toBeLessThan(LOGO_BARS[1].height);
        expect(LOGO_BARS[1].height).toBeLessThan(LOGO_BARS[2].height);

        const totalWidth =
            LOGO_BAR_WIDTH * LOGO_BARS.length +
            LOGO_BAR_GAP * (LOGO_BARS.length - 1);
        expect(totalWidth).toBe(LOGO_VIEWBOX_SIZE);
        expect(LOGO_BARS[2].height).toBe(LOGO_VIEWBOX_SIZE);
        expect(LOGO_VIEWBOX_SIZE + ICON_PADDING * 2).toBe(ICON_SIZE);
        expect(
            LOGO_VIEWBOX_SIZE * APPLE_ICON_SCALE + APPLE_ICON_PADDING * 2,
        ).toBe(APPLE_ICON_SIZE);
        expect(LANDING_OG_SKYLINE.length).toBeGreaterThan(0);
    });

    it("exports matching metadata for favicon, apple icon, and landing OG image", () => {
        expect(iconSize).toEqual({ width: 32, height: 32 });
        expect(iconContentType).toBe("image/png");
        expect(appleIconSize).toEqual({ width: 180, height: 180 });
        expect(appleIconContentType).toBe("image/png");
        expect(ogSize).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
        expect(ogContentType).toBe("image/png");
        expect(ogAlt.toLowerCase()).toContain("gitscape");
    });

    it("renders valid PNGs with expected dimensions via Satori", async () => {
        const cases = [
            { response: Icon(), width: 32, height: 32 },
            { response: AppleIcon(), width: 180, height: 180 },
            {
                response: await OpengraphImage(),
                width: OG_WIDTH,
                height: OG_HEIGHT,
            },
        ];

        for (const { response, width, height } of cases) {
            expect(response.headers.get("content-type")).toContain("image/png");
            const bytes = Buffer.from(await response.arrayBuffer());
            expect(bytes.subarray(0, 8).toString("hex")).toBe(
                "89504e470d0a1a0a",
            );
            expect(bytes.readUInt32BE(16)).toBe(width);
            expect(bytes.readUInt32BE(20)).toBe(height);
        }
    });
});
