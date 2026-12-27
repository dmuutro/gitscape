# Gitscape: Spec

Type a GitHub username and fly into a 3D city built from their repos.

| Doc                               | Answers                                          |
| --------------------------------- | ------------------------------------------------ |
| SPEC (this)                       | What we build and why                            |
| [DESIGN](./DESIGN.md)             | How it looks and moves                           |
| [STACK](./STACK.md)               | Which tools we use                               |
| [ARCHITECTURE](./ARCHITECTURE.md) | How it works inside                              |
| [ROADMAP](./ROADMAP.md)           | In what order we build it (tasks live in Linear) |

## Goals

- The city is interactive within 5 s of entering a username (see Performance).
- Every visual property maps to real data, explained in a legend.
- Every city has a stable, shareable URL and image.
- Runs smoothly on desktop and mid-range phones.

## User Flow

1. **Landing:** a slowly rotating demo city (`torvalds`) and one input: "Enter a GitHub username".
2. **Loading:** the camera rises into clouds while data loads.
3. **Reveal:** buildings rise in a quick wave and the camera flies in.
4. **Explore:** orbit, pan, zoom. Hover a building for a tooltip; click or tap it to fly there and open the repo panel.
5. **Share:** copy the link or download a postcard image.

## Data Scope

- **Repos:** public repos the user **owns**. No org repos, no repos they only contributed to.
- **Commits:** total commits on the default branch, by **all** authors.
- **Groups:** every repo is in exactly one.
    - **Source:** not a fork, not archived.
    - **Fork:** any fork, archived or not.
    - **Archived:** archived, not a fork.
- **Empty repo** (no default branch or 0 commits): a foundation slab, unless it's a fork (forks are always houses).
- **Snapshot date:** all time-based values (freshness) are relative to `fetchedAt`, not the viewer's clock, so the same data always renders the same city.

## Data → City

| GitHub data                     | City                                                                       |
| ------------------------------- | -------------------------------------------------------------------------- |
| Primary language                | District (top 6 languages; the rest go to "Outskirts")                     |
| Repo                            | Building                                                                   |
| Commits                         | Height: log scale, 1–40 floors                                             |
| Disk size                       | Footprint: sqrt scale, 1–3 lot units                                       |
| Stars                           | Lit windows; the #1 repo gets a beacon                                     |
| Last push                       | Freshness: ≤ 90 days = full color, ≥ 2 years = fully faded, linear between |
| Archived (incl. archived forks) | Grey color (shape unchanged)                                               |

### Building shapes

Checked top to bottom; the first match wins. Percentiles are computed over all non-fork repos in the data, so toggling filters never changes a shape.

| Shape       | Rule                                                     |
| ----------- | -------------------------------------------------------- |
| House       | Fork                                                     |
| Foundation  | Empty repo                                               |
| Glass tower | Top 10% by stars, and ≥ 10 stars                         |
| Tower       | Top third by commits; 1 in 5 becomes a cylinder (seeded) |
| Stepped     | Middle third by commits                                  |
| Low-rise    | Bottom third by commits                                  |

### Ranking

- **Repos:** stars desc → last push desc → name asc.
- **Languages (for districts):** repo count desc → total stars desc → name asc.

### Caps and filters

- Up to **300 sources**, **100 forks** and **100 archived**, each picked by repo ranking within its group.
- Forks and archived are hidden by default; each group has its own toggle.
- The UI shows "+N more" from exact per-group totals.
- Ranking at a cap is exact unless more than 200 repos tie on stars right at the cutoff; then the tie is broken among the repos fetched.
- A shared link to a hidden repo (`?repo=` pointing at a fork, say) shows that one building without changing the viewer's saved filters.
- Same data = same city (all randomness seeded by username).

## Features (v1)

- Username search and `/u/<username>` pages
- Stylized city: districts, streets, building shapes, lit windows, labels
- Intro, orbit camera with click-to-fly, hover and select states
- Repo panel and legend
- Postcard PNG (1920×1080 and 1080×1350) and OG image for link previews
- Shareable selection: `?repo=<name>`
- Mobile: same scene at lower quality, touch controls (tap = select)
- One theme (Dusk), built so more themes can be added

**Not in v1:** time-lapse, login, private repos, org repos, contributed-to repos, organizations as users, compare mode, traffic, weather, day/night, sound, light theme, analytics.

## Performance Targets

**"Interactive"** = reveal finished and input enabled.

| Metric                              | Target                          |
| ----------------------------------- | ------------------------------- |
| Interactive, cached                 | ≤ 2.5 s                         |
| Interactive, uncached               | ≤ 5 s                           |
| Route JS without the 3D scene       | < 150 KB gzipped                |
| 3D scene chunk (loaded in parallel) | < 450 KB gzipped                |
| Draw calls                          | < 60                            |
| FPS                                 | 60 desktop, 30+ reference phone |

**Reference devices:** a 2020+ laptop on desktop Chrome; a Pixel 6a-class Android on Chrome with Fast 4G throttling. Measured from the first working slice onward, not at the end.

## Accessibility

- Keyboard: Tab through UI, `/` focuses search, arrow keys step through repos, Enter selects, Esc deselects.
- A repo list mirrors the city for screen readers.
- UI text contrast ≥ 4.5:1.
- Respects `prefers-reduced-motion`.
- Without WebGL: the repo list and a static image.

## Edge Cases

| Case                  | Behavior                                               |
| --------------------- | ------------------------------------------------------ |
| User not found        | Empty lot: "No city here… yet"                         |
| No public repos       | A single tent on an empty plot                         |
| Organization          | "Orgs aren't supported yet"                            |
| Repo without language | Outskirts                                              |
| `?repo=` not found    | Ignored                                                |
| GitHub rate limit     | Cached data if any, else a "try again at HH:MM" screen |
| WebGL context lost    | Fallback view, restore when possible                   |

## Project

- Hosted at `gitscape.vercel.app`; buy a domain later if it takes off.
- Public repo, MIT license.
- No time estimates.
