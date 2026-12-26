import {
    ICON_PADDING,
    ICON_RADIUS,
    ICON_SIZE,
    LOGO_BAR_WIDTH,
    LOGO_BARS,
    LOGO_VIEWBOX_SIZE,
    LOGO_WINDOW,
    SITE_TITLE,
} from "@/constants/brand";
import { POSTCARD_OVERLAY } from "@/constants/sharing";
import { type PostcardStats, postcardOverlayLayout } from "@/lib/postcard";
import { formatNumber } from "@/lib/utils";
import type { UiTokens } from "@/themes";

export type PostcardFonts = {
    sans: string;
    mono: string;
};

const DEFAULT_FONTS: PostcardFonts = {
    sans: '"Space Grotesk", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
};

export function readCanvasFonts(): PostcardFonts {
    if (typeof document === "undefined") return DEFAULT_FONTS;
    const styles = getComputedStyle(document.documentElement);
    const sans = styles.getPropertyValue("--font-space-grotesk").trim();
    const mono = styles.getPropertyValue("--font-jetbrains-mono").trim();
    return {
        sans: sans ? `${sans}, ${DEFAULT_FONTS.sans}` : DEFAULT_FONTS.sans,
        mono: mono ? `${mono}, ${DEFAULT_FONTS.mono}` : DEFAULT_FONTS.mono,
    };
}

// DESIGN › Logo: three rising bars in `text` with a lit `accent` window on the
// tallest bar, using the shared geometry from `src/constants/brand.ts`.
export function drawLogoMark(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    colors: Pick<UiTokens, "bg" | "text" | "accent">,
) {
    const corner = Math.round((ICON_RADIUS / ICON_SIZE) * size);
    ctx.fillStyle = colors.bg;
    drawRoundedRect(ctx, x, y, size, size, corner);
    ctx.fill();

    const pad = (ICON_PADDING / ICON_SIZE) * size;
    const scale = (size - pad * 2) / LOGO_VIEWBOX_SIZE;
    const barWidth = LOGO_BAR_WIDTH * scale;

    ctx.fillStyle = colors.text;
    for (const bar of LOGO_BARS) {
        const barHeight = bar.height * scale;
        const barX = x + pad + bar.x * scale;
        const barY = y + pad + (LOGO_VIEWBOX_SIZE - bar.height) * scale;
        ctx.fillRect(barX, barY, barWidth, barHeight);
    }

    const tallest = LOGO_BARS[LOGO_BARS.length - 1];
    const dotSize = LOGO_WINDOW.size * scale;
    const dotX =
        x + pad + (tallest.x + (LOGO_BAR_WIDTH - LOGO_WINDOW.size) / 2) * scale;
    const dotY =
        y +
        pad +
        (LOGO_VIEWBOX_SIZE - tallest.height + LOGO_WINDOW.offsetTop) * scale;
    ctx.fillStyle = colors.accent;
    ctx.fillRect(dotX, dotY, dotSize, dotSize);
}

function drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

type StatItem = {
    label: string;
    value: string;
    mono: boolean;
};

export function postcardStatItems(stats: PostcardStats): StatItem[] {
    const items: StatItem[] = [
        { label: "REPOS", value: formatNumber(stats.repos), mono: true },
        { label: "STARS", value: formatNumber(stats.stars), mono: true },
    ];
    if (stats.topLanguage) {
        items.push({
            label: "TOP LANGUAGE",
            value: stats.topLanguage,
            mono: false,
        });
    }
    if (stats.foundedYear !== null) {
        items.push({
            label: "FOUNDED",
            value: String(stats.foundedYear),
            mono: true,
        });
    }
    return items;
}

export function drawPostcardOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    stats: PostcardStats,
    colors: UiTokens,
    fonts: PostcardFonts = DEFAULT_FONTS,
) {
    const layout = postcardOverlayLayout(width, height);
    const items = postcardStatItems(stats);

    const wordmarkFont = `600 ${layout.wordmarkSize}px ${fonts.sans}`;
    const usernameFont = `600 ${layout.usernameSize}px ${fonts.sans}`;
    const valueMonoFont = `500 ${layout.statValueSize}px ${fonts.mono}`;
    const valueSansFont = `600 ${layout.statValueSize}px ${fonts.sans}`;
    const labelFont = `500 ${layout.statLabelSize}px ${fonts.sans}`;

    ctx.save();
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    ctx.font = wordmarkFont;
    const brandWidth =
        layout.logoSize + layout.logoGap + ctx.measureText(SITE_TITLE).width;

    ctx.font = usernameFont;
    const usernameWidth = ctx.measureText(stats.username).width;

    const itemWidths = items.map((item) => {
        ctx.font = item.mono ? valueMonoFont : valueSansFont;
        const valWidth = ctx.measureText(item.value).width;
        ctx.font = labelFont;
        const lblWidth = ctx.measureText(item.label).width;
        return Math.max(valWidth, lblWidth);
    });
    const statsRowWidth =
        itemWidths.reduce((sum, itemWidth) => sum + itemWidth, 0) +
        Math.max(0, items.length - 1) * layout.statGap;

    const maxCardWidth = width - layout.margin * 2;
    const contentWidth = Math.max(brandWidth, usernameWidth, statsRowWidth);
    const cardWidth = Math.min(
        maxCardWidth,
        Math.ceil(contentWidth + layout.paddingX * 2),
    );

    const brandRowHeight = Math.max(layout.logoSize, layout.wordmarkSize);
    const statsRowHeight =
        layout.statLabelSize + layout.statLabelGap + layout.statValueSize;
    const cardHeight = Math.ceil(
        layout.paddingY * 2 +
            brandRowHeight +
            layout.rowGap +
            layout.usernameSize +
            layout.rowGap +
            statsRowHeight,
    );

    const cardX = layout.margin;
    const cardY = height - layout.margin - cardHeight;

    // Flat panel fill + 1px border (DESIGN › UI Rules).
    ctx.save();
    ctx.globalAlpha = POSTCARD_OVERLAY.surfaceAlpha;
    ctx.fillStyle = colors.surface;
    drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, layout.radius);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = layout.borderWidth;
    drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, layout.radius);
    ctx.stroke();

    // Row 1: logo mark + lowercase wordmark
    const contentX = cardX + layout.paddingX;
    let cursorY = cardY + layout.paddingY;

    drawLogoMark(ctx, contentX, cursorY, layout.logoSize, colors);
    ctx.font = wordmarkFont;
    ctx.fillStyle = colors.text;
    const wordmarkY = cursorY + (brandRowHeight - layout.wordmarkSize) / 2;
    ctx.fillText(
        SITE_TITLE,
        contentX + layout.logoSize + layout.logoGap,
        wordmarkY,
    );

    // Row 2: @username
    cursorY += brandRowHeight + layout.rowGap;
    ctx.font = usernameFont;
    ctx.fillStyle = colors.text;
    ctx.fillText(
        stats.username,
        contentX,
        cursorY,
        cardWidth - layout.paddingX * 2,
    );

    // Row 3: stats
    cursorY += layout.usernameSize + layout.rowGap;
    let statX = contentX;
    items.forEach((item, index) => {
        ctx.font = labelFont;
        ctx.fillStyle = colors.textMuted;
        ctx.fillText(item.label, statX, cursorY);

        ctx.font = item.mono ? valueMonoFont : valueSansFont;
        ctx.fillStyle = colors.text;
        ctx.fillText(
            item.value,
            statX,
            cursorY + layout.statLabelSize + layout.statLabelGap,
        );
        statX += itemWidths[index] + layout.statGap;
    });

    ctx.restore();
}
