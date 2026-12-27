# Gitscape: Roadmap

Order and checkpoints only. Tasks live in Linear (one milestone per step). No time estimates.

1. **Working slice** (fixture data only): fixture → layout → boxes → orbit → select → repo panel. Includes keyboard access, reduced motion, WebGL fallback, one Playwright smoke test, and measuring FPS on the reference phone.
   _In parallel:_ spike the GitHub queries against real accounts: latency, rate-limit cost, edge cases (empty repos, archived forks, star ties at a cap, 300+ repos, orgs).
   **Done:** the demo city is selectable by mouse, touch and keyboard, and phone FPS is known.
2. **Live data:** fetcher per the ARCHITECTURE contract, Redis cache, locks, rate limiting, error pages.
   **Done:** first public deploy; any username works and every GitHub-backed path is protected.
3. **City feel:** districts, streets, island, building shapes, windows, lighting, filters.
   **Done:** screenshots look like a miniature city, not a bar chart.
4. **Motion:** loading sequence, reveal, intro, fly-to, hover/select states, UI transitions.
   **Done:** interactive within the SPEC targets; the intro is worth a 15-second video.
5. **Sharing:** `?repo=`, OG image, postcard.
   **Done:** a shared link opens on the selected building with a proper preview card.
6. **Launch:** performance pass, accessibility review, visual tests, logo, README, demo video.
