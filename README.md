# Gitscape

Type a GitHub username and fly into a 3D city built from their public repositories.

Built as a warm dusk miniature on a floating island, every building, district, window, and street maps directly to real GitHub data.

## Demo

> **Demo video coming soon.** A 15-second capture (`landing → search → cloud load → reveal wave → fly-to building → postcard export`) will live here before launch.

```text
[ Demo GIF / video placeholder — 1920×1080 (16:9), 15s ]
```

## How GitHub Data Maps to the City

Gitscape includes **public repositories owned by the user** (no organization repos or contributed-to repos). Time-based values are computed relative to the snapshot's `fetchedAt` timestamp, and all randomness is seeded by the username—so the same data always builds the same city.

| GitHub Data                           | City Representation                                                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Primary language                      | **District** — top 6 languages get named districts; the rest go to **Outskirts**                                        |
| Repository                            | **Building** — up to 300 sources, 100 forks, and 100 archived (forks & archived hidden by default, toggleable from `⋯`) |
| Commits (default branch, all authors) | **Height** — logarithmic scale, 1–40 floors                                                                             |
| Disk size                             | **Footprint** — square-root scale, 1–3 lot units                                                                        |
| Stars                                 | **Lit windows** — `#1` repo gets a rooftop beacon                                                                       |
| Last push                             | **Freshness** — `≤ 90 days` = full color, `≥ 2 years` = fully faded, linear between                                     |
| Archived (incl. archived forks)       | **Grey material** — shape stays unchanged                                                                               |

**Building shapes** are matched top to bottom (percentiles computed over all non-fork repos so toggling filters never changes a shape):

- **House** — fork
- **Foundation** — empty repo (no default branch or 0 commits)
- **Glass tower** — top 10% by stars, with `≥ 10` stars
- **Tower** — top third by commits (1 in 5 seeded as a cylinder)
- **Stepped** — middle third by commits
- **Low-rise** — bottom third by commits

The UI shows exact `+N more` counts when a group exceeds its cap, and shared `?repo=<name>` links fly straight to that building (temporarily showing it even if its group filter is off).

## Tech Stack & Architecture Highlights

- **Next.js 16 (App Router, Turbopack) + React 19 + TypeScript (strict)** — Server Components fetch and cache city data, stream the loading shell, and expose `/api/city/<username>` and `/api/og/<username>` (1200×630 PNG cards via `next/og`).
- **React Three Fiber 9 + drei + postprocessing** — WebGL2 rendering with a dusk sky shader, floating island, instanced buildings (one `InstancedMesh` per shape), SDF district labels, subtle bloom, and tilt-shift for postcard exports.
- **Web Worker + Comlink (`d3-hierarchy`)** — Treemap district packing, street grids, lot placement, and typed-array buffers are built off the main thread and transferred without copying.
- **Custom GLSL instanced shader** — Extends `MeshStandardMaterial` via `onBeforeCompile` for the reveal wave, lit windows, freshness fade, archived greying, hover/select tinting, dimming, and filter visibility without React re-renders.
- **Upstash Redis cache, locks & rate limiting** — Caches `city:v1:<login>` (6 h fresh, 7 d stale-while-revalidate via `after()`), deduplicates cold misses with ownership-token locks (`SET NX EX 30` with a 25 s fetch deadline), and enforces 10 fetches/min/IP. If Redis is down, city fetches fail closed; `/api/og` reads Redis only and never calls GitHub.
- **State, motion & validation** — Zustand for render-loop-safe state, GSAP for camera flights and shader uniforms, Motion for flat UI transitions (`prefers-reduced-motion` aware), Tailwind CSS 4 + Base UI, and Zod 4 at every boundary.
- **Themeable by token** — All color literals live in `src/themes/` (enforced by `pnpm check:colors`).

For full details, see the docs in [`docs/`](./docs):
[`SPEC.md`](./docs/SPEC.md) · [`DESIGN.md`](./docs/DESIGN.md) · [`STACK.md`](./docs/STACK.md) · [`ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`ROADMAP.md`](./docs/ROADMAP.md)

## Local Development

**Requirements:** Node 26 LTS (see `.nvmrc`) and `pnpm` (Corepack-pinned via `package.json`).

```bash
pnpm install
```

### Fixture mode (default for `pnpm dev`)

`.env.development` sets `USE_FIXTURES=1`, so you can run the app immediately with no GitHub token or Redis credentials. In fixture mode:

- GitHub queries are served from `tests/fixtures/github/` (`torvalds`, `gaearon`, `sindresorhus`).
- Caching uses an in-memory map, and rate limiting is disabled.
- `NEXT_PUBLIC_SITE_URL` defaults to `http://localhost:3000`.

```bash
pnpm dev
```

Open `http://localhost:3000`, or jump directly to `/u/torvalds`, `/u/gaearon`, or `/u/sindresorhus`.

### Live mode (`.env.local`)

To fetch real GitHub profiles, copy `.env.example` to `.env.local`, set `USE_FIXTURES=0` (required to override `.env.development` during `pnpm dev`), and fill in all four required variables:

```bash
cp .env.example .env.local
```

| Variable                   | Description                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN`             | Fine-grained GitHub personal access token with public read access only                                                    |
| `UPSTASH_REDIS_REST_URL`   | Upstash Redis REST endpoint for caching, locks, and rate limiting                                                         |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token                                                                                                  |
| `NEXT_PUBLIC_SITE_URL`     | Canonical origin for share links, metadata, and OG images (e.g. `http://localhost:3000` or `https://gitscape.vercel.app`) |

`src/lib/env.ts` validates these with Zod at startup and fails fast if anything required is missing in live mode.

## Scripts

| Command             | Description                                                                  |
| ------------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`          | Start Next.js dev server (uses `.env.development` fixture mode)              |
| `pnpm build`        | Build production bundle (use `USE_FIXTURES=1 pnpm build` without live creds) |
| `pnpm start`        | Start production server                                                      |
| `pnpm check`        | Run Biome lint/format checks and `check:colors`                              |
| `pnpm check:fix`    | Auto-fix Biome lint/format issues                                            |
| `pnpm typecheck`    | Run `next typegen` and `tsc --noEmit`                                        |
| `pnpm test`         | Run Vitest unit tests                                                        |
| `pnpm e2e`          | Run Playwright end-to-end and visual tests                                   |
| `pnpm check:colors` | Fail if any color literal appears outside `src/themes/`                      |

## Accessibility & Keyboard

- `Tab` moves through UI controls; `/` focuses the username search.
- Arrow keys step through buildings, `Enter` selects, and `Esc` deselects and returns the camera.
- An accessible repository list mirrors the 3D city and acts as the fallback if WebGL is unavailable or its context is lost.
- Respects `prefers-reduced-motion` (fades only, no camera flights or search morph).

## License

[MIT](./LICENSE)
