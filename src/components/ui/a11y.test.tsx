import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { demoCity } from "@/lib/demo";

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    useParams: () => ({ username: "torvalds" }),
}));

import { CityMenu } from "./CityMenu";
import { EmptyCity } from "./EmptyCity";
import { Legend } from "./Legend";
import { MessageScreen } from "./MessageScreen";
import { AllHiddenNote } from "./MoreNote";
import { RepoList } from "./RepoList";
import { SearchForm } from "./SearchForm";
import {
    formatSelectionAnnouncement,
    SelectionAnnouncer,
} from "./SelectionAnnouncer";

describe("landmark and heading structure", () => {
    it("places TopBar header as a sibling outside main in MessageScreen and EmptyCity", () => {
        const html = renderToStaticMarkup(
            <MessageScreen
                username="torvalds"
                title="Test heading"
                detail="Test detail"
            />,
        );
        expect(html).toContain("<header");
        expect(html).toContain("<main");
        expect(html.indexOf("</header>")).toBeLessThan(html.indexOf("<main"));
        expect(html.match(/<h1[\s>]/g)?.length).toBe(1);

        const emptyHtml = renderToStaticMarkup(
            <EmptyCity username="torvalds" />,
        );
        expect(emptyHtml.indexOf("</header>")).toBeLessThan(
            emptyHtml.indexOf("<main"),
        );
        expect(emptyHtml.match(/<h1[\s>]/g)?.length).toBe(1);
    });
});

describe("keyboard and screen reader semantics", () => {
    it("wires SearchForm with accessible label and slash shortcut hint", () => {
        const html = renderToStaticMarkup(<SearchForm size="large" />);
        expect(html).toContain("<search");
        expect(html).toContain('aria-label="GitHub username"');
        expect(html).toContain('aria-keyshortcuts="/"');
        expect(html).toContain('aria-invalid="false"');
    });

    it("labels icon-only CityMenu and Legend triggers and hides raw glyphs", () => {
        const menuHtml = renderToStaticMarkup(<CityMenu data={demoCity} />);
        expect(menuHtml).toContain('aria-label="City options"');
        expect(menuHtml).toContain('<span aria-hidden="true">⋯</span>');
        expect(menuHtml).toContain("focus-visible:outline-accent");

        const legendHtml = renderToStaticMarkup(<Legend />);
        expect(legendHtml).toContain('aria-label="Legend"');
        expect(legendHtml).toContain('<span aria-hidden="true">?</span>');
        expect(legendHtml).toContain("focus-visible:outline-accent");
    });

    it("keeps hidden RepoList class strictly sr-only and exposes focus ring when visible", () => {
        const shown = demoCity.repos.map(() => true);
        const hiddenHtml = renderToStaticMarkup(
            <RepoList repos={demoCity.repos} shown={shown} visible={false} />,
        );
        expect(hiddenHtml).toContain('class="sr-only"');
        expect(hiddenHtml).toContain('role="listbox"');

        const visibleHtml = renderToStaticMarkup(
            <RepoList repos={demoCity.repos} shown={shown} visible={true} />,
        );
        expect(visibleHtml).toContain("focus-visible:outline-accent");
        expect(visibleHtml).toContain('role="option"');
    });

    it("formats polite selection and focus announcements without role=status", () => {
        const repo = demoCity.repos[0];
        expect(formatSelectionAnnouncement(repo, "selected")).toContain(
            `Selected ${repo.name},`,
        );
        expect(formatSelectionAnnouncement(repo, "focused")).toBe(
            formatSelectionAnnouncement(repo, "selected").replace(
                /^Selected /,
                "",
            ),
        );
        const noLang = { ...repo, language: null };
        expect(formatSelectionAnnouncement(noLang, "selected")).toContain(
            "no language",
        );

        const announcerHtml = renderToStaticMarkup(
            <SelectionAnnouncer repos={demoCity.repos} />,
        );
        expect(announcerHtml).toContain('aria-live="polite"');
        expect(announcerHtml).toContain('aria-atomic="true"');
        expect(announcerHtml).not.toContain('role="status"');
    });

    it("announces when all repos are hidden by filters", () => {
        const html = renderToStaticMarkup(<AllHiddenNote count={12} />);
        expect(html).toContain('role="status"');
        expect(html).toContain('aria-live="polite"');
    });
});
