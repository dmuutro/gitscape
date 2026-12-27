# Gitscape: Architecture

One Next.js app. The server fetches and caches GitHub data; the browser builds the layout and renders the city.

## Flow

```
Browser                          Next.js (Vercel)                      External
GET /u/<login> ────────────────► page.tsx (server component)
                                   loading.tsx streams first
                                   getCityData(login)
                                     ├─ Redis ────────────────────────► Upstash
                                     └─ on miss: GraphQL ─────────────► GitHub
◄──────── HTML + CityData ─────────┘
<CityScene>
  ├─ worker: buildLayout(data) → CityLayout
  └─ <Canvas> renders it

GET /api/city/<login> ─────────► getCityData → JSON
GET /api/og/<login> ───────────► Redis only → OG image (never calls GitHub)
```

## Folders

App code lives in `src/`; tooling and tests stay at the root. Paths elsewhere in the docs (`lib/…`, `themes/…`) are relative to `src/`. The `@/` import alias points to `src/`.

```
src/
  app/
    page.tsx                  landing
    u/[username]/             page, loading, error, not-found
    api/city/[username]/      JSON
    api/og/[username]/        OG image
  components/
    scene/                    everything inside <Canvas>
    ui/                       DOM overlay
    og/                       link preview card
  lib/
    env.ts                    Zod-validated env vars
    github/                   queries, Zod schemas, normalize
    cache/                    Redis and memory stores, locks
    city/getCityData.ts       cache + fetch orchestration
    city/errors.ts            shared application failure contract
    navigation.ts             pure directional navigation helpers
    random.ts                 seeded randomness for layout and mapping
    layout/                   pure layout functions (run in the worker)
    mapping/                  data → visual values (SPEC rules)
    schema.ts                 CityData Zod schema
    types.ts                  CityData, CityLayout
    utils.ts                  shared helpers (formatting)
  constants/                  tuning values, one file per area (scene, ui, layout)
  hooks/                      React hooks shared by scene and UI
  themes/                     one file per theme + registry
  workers/layout.worker.ts
  shaders/                    *.glsl, imported as strings (Turbopack rule `type: 'raw'`)
  store/
tests/
  fixtures/                   recorded GitHub responses, landing demo city
scripts/                      repo tooling (e.g. the color-literal check)
```

### Boundaries

- `lib/env`, `lib/github`, `lib/cache`, `lib/city` import `server-only`.
- `lib/layout` and `lib/mapping` are pure: no React, no three.js, no server code. So is `constants/layout`, which they import.
- `components/ui` never imports three.js; `components/scene` never imports server code.
- No color literals outside `themes/` (CI check).

### File conventions

- Constants (speeds, margins, tints and other tuning values) live in `constants/`, one file per area, never in components.
- Types go in `types.ts` and helpers in `utils.ts`, kept apart from the code that uses them; shared ones live in `lib/`.
- Component props stay inline.
- shadcn components are added with the shadcn CLI into `components/ui/` (lowercase files, e.g. `button.tsx`) and may be edited there. Their color tokens are mapped onto the theme in `globals.css`.

## Config

| Env var                                              | Purpose                              |
| ---------------------------------------------------- | ------------------------------------ |
| `GITHUB_TOKEN`                                       | Fine-grained token, public read only |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Cache, locks, rate limiting          |
| `NEXT_PUBLIC_SITE_URL`                               | Absolute URLs for share links and OG |
| `USE_FIXTURES`                                       | Fixture mode (below)                 |

`lib/env.ts` parses them with Zod at startup and fails fast if anything required is missing.

**Fixture mode** (`USE_FIXTURES=1`): GitHub is replaced by `tests/fixtures`, the cache by an in-memory map, rate limiting is off. `GITHUB_TOKEN` and Redis vars are not required. Used by local dev without credentials, tests and CI.

## Data

```ts
type CityData = {
    version: 1;
    user: {
        login: string;
        name: string | null;
        avatarUrl: string;
        createdAt: string;
    };
    repos: {
        name: string;
        description: string | null;
        language: { name: string; color: string | null } | null;
        stars: number;
        commits: number; // default branch, all authors; 0 if empty
        diskKb: number;
        pushedAt: string | null; // null if never pushed
        isFork: boolean;
        isArchived: boolean;
    }[]; // already capped and ranked (SPEC › Ranking)
    totals: { sources: number; forks: number; archived: number }; // before caps, for "+N more"
    fetchedAt: string; // reference date for all time-based values
};
```

### Fetching (`getCityData`)

1. Validate the username (Zod), else `notFound()`.
2. **List per group:** three queries on owned repos, ordered by stars, light fields only, run in parallel:
    - sources: `isFork: false, isArchived: false`
    - forks: `isFork: true` (archived forks included)
    - archived: `isFork: false, isArchived: true`

    Each pages (100 per page) until its cap is reached. While the last fetched repo ties on stars with the cap-th repo, fetch more, at most 2 extra pages; when the cap falls on a page boundary this always costs one extra page. `totalCount` of each query is the group total.

    The first query also asks for `repositoryOwner(login:) { __typename }`: `user` is `null` with a `NOT_FOUND` error both for organizations and for unknown logins, and `__typename` (`Organization` or `null`) tells them apart.
3. **Rank and cap** locally with the full SPEC tie-break.
4. **Commits:** for the selected repos only (≤ 500), fetch `history.totalCount` via `nodes(ids:)`, 25 per request, in parallel. Counting history is slow on big repos: 100 per request took up to 9 s, close to GitHub's 10 s limit. `defaultBranchRef: null` means an empty repo (0 commits).
5. Parse with Zod, normalize, return.

Every query requests `rateLimit { cost remaining resetAt }`; costs are logged.

Every request costs 1 point: a fresh fetch is 4 points for a small account and about 24 for one with 1,000+ repos, out of 5,000 per hour. GitHub occasionally answers with an HTML error page instead of JSON; retry once.

### Caching

| Layer                   | Scope             | Purpose                                                                        |
| ----------------------- | ----------------- | ------------------------------------------------------------------------------ |
| React `cache()`         | One server render | `generateMetadata` + page share one call. Does **not** cover separate requests |
| Redis `city:v1:<login>` | All requests      | Real cache. Fresh 6 h, kept 7 days                                             |
- **Fresh:** return.
- **Stale (6 h – 7 d):** return it. Refresh with Next.js `after()` only if the lock is free and the requester is under their rate limit; otherwise just serve stale.
- **Miss:** take lock `lock:city:<login>` (`SET NX EX 30`). The winner fetches and writes. Locks carry a unique ownership token; release atomically deletes only a matching token. Live GitHub work shares a 25-second abort deadline, shorter than the 30-second lease. Others poll the key every 250 ms for up to 8 s, then show "busy, try again".
- **Redis down:** fail closed. No GitHub calls (there's no shared limiter to protect the quota); every city page shows "temporarily unavailable"; the landing demo still works. Logged.

### Protection

- Per-IP rate limit (Upstash) on every GitHub fetch, whatever triggers it: cache misses (page or `/api/city`) and background refreshes. 10 fetches/min/IP.
- `/api/og` reads Redis only. On a miss or Redis error it returns a generic Gitscape card.
- In place before the first public deploy with live data.

### Errors

Expected `FetchError` failures are caught by the server page and passed as a safe, serializable payload to `CityErrorView`. Unknown users still use `notFound()`. The client `error.tsx` boundary handles unexpected failures only; it does not decode server exception messages, which production sanitizes. Retry on an expected failure refreshes the server route. Reset times use explicitly labeled UTC to keep server rendering and client hydration identical. Search inputs retain the route username on loading and error views.

| Case                                | Page                                      | API                 |
| ----------------------------------- | ----------------------------------------- | ------------------- |
| Unknown user                        | `not-found.tsx`                           | 404                 |
| Organization                        | `CityErrorView`                           | 404                 |
| GitHub rate limited, nothing cached | `CityErrorView` with reset time           | 429 + `Retry-After` |
| Our rate limit hit                  | `CityErrorView`                           | 429                 |
| Lock wait timed out                 | `CityErrorView` "busy"                    | 503                 |
| Redis down                          | `CityErrorView` "temporarily unavailable" | 503                 |
| GitHub down                         | `CityErrorView`                           | 502                 |

## Client

### Boot

1. `<CityScene>` (dynamic import, `ssr: false`) gets `CityData` as a prop.
2. The worker builds `CityLayout`, seeded with a hash of the username.
3. Instance data uploads to the GPU once.
4. Reveal + intro camera play. Input enables when the reveal ends (= "interactive").

The landing page passes the bundled demo fixture to the same `<CityScene>`.

One repository list stays mounted while layout loads and if the worker fails to start, load, or calculate, preserving DOM focus. It remains screen-reader accessible during normal 3D loading; the visible fallback appears only when WebGL is unavailable, its context is lost, or the worker fails. Without layout it uses linear keyboard navigation; with layout the fallback adds the top-down map and spatial navigation. Worker failure never hides the repository panel or list.

### Store (Zustand)

One small store per concern, in `store/`:

| Store       | Holds                                                 |
| ----------- | ----------------------------------------------------- |
| `selection` | hovered, focused, selected and force-shown repo index |
| `settings`  | quality, pinned quality, showForks, showArchived      |
| `intro`     | whether the city is interactive yet                   |
| `loading`   | current loading step                                  |
| `postcard`  | exporter and the format being exported                |
| `tuning`    | light, fog and bloom values, adjustable in dev        |

- City data and layout are not in a store: `<CityScene>` passes them down as props.
- `settings` persists the filters and pinned quality to `localStorage`.
- Reduced motion is read from the media query, not stored.
- `?repo=<name>` is parsed with Zod on load, resolved to a repo index, and written back with `history.replaceState`.
- No per-frame React state; per-frame values go to uniforms via `getState()`.

Shared selection is synchronized after the city resets its store, before layout
finishes. `?repo=` accepts one Zod-validated repository name and resolves it
case-insensitively; unknown or malformed names are ignored. Selection changes
use `history.replaceState`, preserving router state, other query parameters and
the hash. Back/forward reads the URL again. A shared repo bypasses its group's
filter only while selected; saved filters never change. The city menu copies the
current URL with success or clipboard-failure feedback.

## Layout (worker)

1. Compute height, footprint, shape, color, freshness per repo (`lib/mapping`, SPEC rules, `fetchedAt` as "now").
2. Group **source** repos by language: top 6 + Outskirts.
3. Districts: squarified treemap, inset for main roads.
4. Lots: grid per district, tallest near the center, a street every few lots, small seeded jitter.
5. Forks and archived repos go in an outer ring around the city.

All repos in `CityData` are always laid out; filters only hide instances. Toggling a filter never moves another building.

```ts
type Shape =
    | "house"
    | "foundation"
    | "glass"
    | "tower"
    | "cylinder"
    | "stepped"
    | "lowrise";

type CityLayout = {
    meshes: Record<
        Shape,
        {
            count: number;
            repoIndex: Uint16Array; // instance → repo
            matrices: Float32Array; // 16 per instance
            attrs: Float32Array; // color rgb, stars, freshness, group (source/fork/archived), archived flag, reveal order
        }
    >;
    instanceOf: Int32Array; // repo → (shape << 16 | instance)
    districts: { language: string; bounds: Rect; labelPos: Vec3 }[];
    streets: Float32Array; // 4 per road segment: minX, minZ, maxX, maxZ
    bounds: Rect;
};
```

Typed arrays are transferred from the worker without copying. Hover and selection resolve `instanceId → repoIndex` and back through `instanceOf`.

## Rendering

```
<Canvas>
  <PerformanceMonitor/>   sets quality
  <Fog/>
  <Sky/>                  vertex-colored gradient dome
  <Lights/>               hemisphere, sun with shadows, fill
  <Island/>               slab + cliffs
  <Districts/> <Streets/> merged geometry + labels
  <Buildings/>            one InstancedMesh per shape, hover / click
  <CameraRig/>            CameraControls + GSAP
  <ArrowNavigation/>      arrow keys step through buildings
  <PostcardCapture/>      offscreen postcard render
  <Effects/>              subtle bloom (high quality only)
  <FirstFrame/>           starts the intro after the first frame
</Canvas>
```

**Buildings:** `MeshStandardMaterial` + `onBeforeCompile`. The shader handles reveal (`uReveal` + per-instance delay), windows, freshness, grey for archived (including forks, via an independent attribute), hover/select tint, dimming and hidden groups (`uShowForks`, `uShowArchived`, plus a per-instance "force show" for a shared hidden repo).

**Reveal:** delay per building = rank × (1200 ms / count), each animates 300 ms. Total ≤ 1.5 s.

**Animation ownership** (one owner per property):

| What                         | Owner                                |
| ---------------------------- | ------------------------------------ |
| Intro, fly-to                | GSAP on the camera                   |
| Reveal                       | GSAP on `uReveal`                    |
| Hover / select tint, dimming | GSAP on uniforms                     |
| Camera damping               | CameraControls (its own update loop) |
| DOM UI                       | Motion                               |
| UI hover colors              | CSS transitions (`fast`, `ease`)     |
| Search morph                 | Web Animations API                   |

DOM UI motion tokens live in `constants/ui.ts`; `MotionConfig` in the root layout sets the `base` duration, the default ease and `reducedMotion="user"`, which drops slides so panels, menus and the tooltip only fade. Menus and popovers are controlled Base UI components inside `AnimatePresence`, with kept-mounted portals so the exit plays before unmounting. The landing search hands its box to the next top-bar search (`components/ui/searchMorph.ts`), which animates from it with native WAAPI: the first frame applies on mount and the slide runs on the compositor while the city mounts. The loading and city pages each mount their own top bar, so an unfinished morph is handed on from its current box.

Selection flights listen to the shared selection store, so building clicks, keyboard selection and the repo list use the same camera path. Esc or closing the panel returns to the view saved before the first selection. A new selection replaces the current flight; manual orbit or zoom cancels it. Cancelling a return flight clears the saved view, so the next selection returns to the new exploration view. Reduced motion keeps the camera still and preserves the return view while a repo remains selected. Bounds changes reframe the overview independently of motion preferences, but preserve an active selection and its saved return view; layout identity changes alone do not start a flight. Hover, focus and selection strengths fade via uniforms; repository IDs change only once the outgoing highlight has faded (at most 40 ms on a switch). Deselecting uses the full 250 ms fade and keeps the outgoing building bright while the city recovers. The backed-off intro pose is applied before the first frame, ahead of playback.

**Quality levels:**

| Level  | DPR     | Shadows | Bloom |
| ------ | ------- | ------- | ----- |
| high   | up to 2 | on      | on    |
| medium | 1.5     | on      | off   |
| low    | 1       | off     | off   |

Phones start at medium; `PerformanceMonitor` moves up or down and keeps sampling for the lifetime of the scene. Repeated notifications at a quality limit do not stop monitoring.

## Theming

- A theme is two files in `themes/`. Token names and values: [DESIGN](./DESIGN.md).
    - `<id>.css`: UI tokens as `--ui-*` CSS variables under `[data-theme="<id>"]`, imported in `app/globals.css`.
    - `<id>.ts`: `{ id, ui, scene }`, registered in `themes/index.ts`.
- Tailwind 4 `@theme inline` and shadcn reference only the `--ui-*` variables.
- Scene components import `sceneColors`, the default theme's scene tokens, from `themes/`.
- There is one theme and no runtime switching. A new one needs two files, a registry line, a CSS import and a new `defaultThemeId`.

## Sharing

- `generateMetadata` on `/u/[username]` sets `og:image` to `/api/og/<login>`. The OG skyline is drawn in 2D from repo heights.
- OG images are 1200×630 PNGs, cached by browsers/CDNs for five minutes. The
  endpoint reads the shared city cache only; it never acquires locks, refreshes
  stale data or calls GitHub queries. Missing, invalid or unavailable cache data
  produces a generic card. Avatar assets are restricted to GitHub's avatar host
  with a short timeout; failure omits the avatar without losing the city card.
- Metadata includes absolute canonical and image URLs, Open Graph tags and a
  Twitter large-image card. Metadata and the server page share `getCityData`
  through React cache. Stars on the image are explicitly scoped to repos in the
  city; the repository count uses uncapped group totals.
- Postcard: switch camera and effects to postcard mode, render one frame to an offscreen target at the export size, `toBlob()`, download.

## Testing

| What                     | Tool       | Checks                                                                                   |
| ------------------------ | ---------- | ---------------------------------------------------------------------------------------- |
| normalize, ranking, caps | Vitest     | Fixture snapshots, tie-breaks at the cutoff, totals                                      |
| mapping, layout          | Vitest     | Determinism, clamps, shape precedence, no overlapping lots, filters don't move buildings |
| getCityData              | Vitest     | Fresh / stale / miss / lock contention / Redis down / rate limit                         |
| Smoke                    | Playwright | Landing → city → select via keyboard → panel                                             |
| Flows + visuals          | Playwright | Share, error pages, screenshots of 3 fixture cities with animations off (`?test=1`)      |

Tests and CI run in fixture mode.

### Interactive timing

Valid search submissions start the browser User Timing mark `gitscape:search`.
The matching city's completed intro (reveal finished and input enabled) writes
`gitscape:interactive` and the measure `gitscape:time-to-interactive`. The landing
demo and fallback views do not complete this measure. A new search replaces the
previous measurement. These entries stay in the browser; nothing is uploaded.

`pnpm e2e e2e/interactive.spec.ts` exercises the full-motion flow and keyboard
selection, prints the duration and attaches it to the Playwright results. Its
fixture server, pinned low quality and software WebGL do **not** verify live
cached/uncached or reference-device targets.

For acceptance, use a production build on the SPEC reference devices with normal
motion and automatic quality. Measure a search after confirming a server cache
miss, then repeat in a fresh browser context against the now-cached city (do not
warm it with an API request before the miss run). On the phone use Chrome Fast
4G throttling. Record device, network, account/repo count, cache state and repeated
durations from `performance.getEntriesByName("gitscape:time-to-interactive")`.
Compare cached runs to 2500 ms and uncached runs to 5000 ms. Fixture and emulated
phone measurements must be labeled separately from real-device/live results.
