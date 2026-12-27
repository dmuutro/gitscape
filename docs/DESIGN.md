# Gitscape: Design

A warm dusk miniature: a toy city on a floating island, lit windows, soft shadows. The UI is plain and stays out of the way.

## Principles

- **Scene first.** UI is small and appears only when needed.
- **Everything means something.** No decoration that isn't data, except the sky.
- **Calm motion.** Smooth and eased; the building reveal is the only bounce.
- **Plain UI.** The scene can be atmospheric; the UI is flat and crisp (rules below).
- **Themeable.** Every color comes from a theme token (how: [ARCHITECTURE › Theming](./ARCHITECTURE.md#theming)).

## UI Rules

These apply to the DOM UI only. The 3D scene keeps its sky gradient and subtle bloom. Loading clouds are an atmospheric exception: the DOM overlay may use sky gradients, shaded cloud shapes and slow motion so it can appear before WebGL loads. Reduced motion keeps the clouds still and fades them out.

- No glow: no colored shadows, no neon, no glowing borders or text.
- No gradients: flat fills only, including buttons, text and backgrounds.
- No blur or glass: panels are solid with a 1px border.
- No lift or scale on hover: hover changes color only.
- No decorative motion: nothing pulses, floats, shimmers or bounces.
- Shadows: none, or one small neutral shadow for menus that overlap content.

## Dusk Theme (default)

### UI tokens

| Token            | Value     | Use                               |
| ---------------- | --------- | --------------------------------- |
| `bg`             | `#0E0B16` | Page background, fallback         |
| `surface`        | `#17131F` | Panels, sheets                    |
| `surface-raised` | `#201B2B` | Menus, popovers, hover on surface |
| `border`         | `#2C2638` | 1px borders, dividers             |
| `text`           | `#F4EFE8` | Primary text                      |
| `text-muted`     | `#A59DB3` | Secondary text                    |
| `accent`         | `#FFB547` | Buttons, focus, selection         |
| `accent-hover`   | `#FFC772` | Hover                             |
| `accent-fg`      | `#1A1206` | Text on accent                    |
| `danger`         | `#FF6B6B` | Errors                            |

### Scene tokens

| Token                              | Value                             | Use                              |
| ---------------------------------- | --------------------------------- | -------------------------------- |
| `skyTop` / `skyMid` / `skyHorizon` | `#2B1E4A` / `#8A4F7D` / `#F29C6B` | Sky gradient                     |
| `sun`                              | `#FFB37A`                         | Directional light                |
| `hemiSky` / `hemiGround`           | `#C1B3DC` / `#6A536E`             | Hemisphere light                 |
| `fog`                              | `#3A2747`                         | Fog                              |
| `islandTop` / `islandSide`         | `#2E2638` / `#1F1A28`             | Island ground and cliffs         |
| `road`                             | `#1A1622`                         | Streets                          |
| `windowLit`                        | `#FFC56B`                         | Lit windows                      |
| `beacon`                           | `#FFE3A3`                         | Top-repo beacon                  |
| `selection`                        | `#FFB547`                         | Hovered / selected building tint |
| `outskirts`                        | `#6E6680`                         | Repos without a top language     |
| `label`                            | `#F4EFE8`                         | District labels                  |
| `cloud`                            | `#D9B8CF`                         | Loading clouds                   |

Language colors: GitHub's linguist colors, desaturated 20% and darkened 10%.

## Typography

| Role                 | Font              | Size / weight          |
| -------------------- | ----------------- | ---------------------- |
| Display              | Space Grotesk     | 56–72px / 600          |
| Heading              | Space Grotesk     | 20px / 600             |
| Body                 | Space Grotesk     | 14–16px / 400          |
| Numbers, repo names  | JetBrains Mono    | 12–14px / 500, tabular |
| District labels (3D) | Space Grotesk SDF | Scales with distance   |

## Spacing

- Scale: 4, 8, 12, 16, 24, 32, 48 px.
- Radius: 12px controls, 16px panels.
- Panels float 16px from screen edges.

## Screen Layout

```
┌──────────────────────────────────────────────┐
│ [logo]  [ search username ]        [⋯] [?]   │  top bar (no panel)
│                                   ┌────────┐ │
│               3D city             │ repo   │ │  repo panel (on select)
│                                   │ panel  │ │
│                                   └────────┘ │
│ [+42 more]                                   │  "+N more" note
└──────────────────────────────────────────────┘
```

- Mobile: repo panel becomes a bottom sheet. Tap selects; there is no hover or tooltip.
- `⋯` menu: forks/archived toggles, share, postcard, quality.
- `?`: legend.

## Components

| Component    | Content / behavior                                                     |
| ------------ | ---------------------------------------------------------------------- |
| Search       | Large on landing; morphs into the compact top-bar version after submit |
| Tooltip      | Repo name + stars, positioned next to the cursor                       |
| Repo panel   | Name, description, language, stars, commits, last push, GitHub link    |
| Legend       | The data → city mapping from SPEC, with small icons                    |
| Share menu   | Copy link, postcard landscape / portrait                               |
| Error scenes | Empty lot, tent, "try again at HH:MM", "busy, try again"               |

## Logo

- Wordmark: "gitscape", Space Grotesk 600, lowercase.
- Icon: three bars of rising height, an amber dot (lit window) on the tallest.
- Favicon = icon. Colors come from `text` and `accent`.

## World

- The city sits on a floating island: a rounded slab with darker cliffs, in fog.
- Island size = layout bounds + margin.
- Orbit is limited: never below the island, never too far out.
- Districts are tinted ground patches with a floating label.
- Beacon: a steady lamp on a short mast with a soft halo, on the roof of the #1 repo. It rises, dims and hides with its building.
- Loading: the camera rises into clouds with step labels ("Surveying land… Raising towers…").

## Motion

| Token         | Value                            | Use                  |
| ------------- | -------------------------------- | -------------------- |
| `fast`        | 150ms                            | Hover, tooltips      |
| `base`        | 250ms                            | Panels, menus        |
| `slow`        | 500ms                            | Page transitions     |
| `camera`      | 0.8–1.6s                         | Intro, fly-to        |
| `ease`        | `cubic-bezier(0.22, 1, 0.36, 1)` | Default              |
| `ease-reveal` | `back.out(1.4)`                  | Building reveal only |
- Reveal: largest first, whole wave ≤ 1.5 s (timing in ARCHITECTURE).
- Building hover: tints 30% toward `selection`, cursor becomes a pointer, tooltip appears. No movement.
- Building select: tints fully to `selection`, other buildings dim to 40%.
- UI hover: color change only (`fast`).
- Tooltip: fades in and out (`fast`).
- Panels: fade in with a short 8px slide (`base`) and leave the same way. Switching repos swaps the content in place.
- Menus and popovers: fade in while dropping 8px from their trigger (`base`), and leave the same way.
- Search: after a landing submit, the large search slides and shrinks into the top-bar search (`slow`).
- Reduced motion: fades only, no slides, search morph or camera flights.

## Postcard

- Tilt-shift on, UI hidden, framed 3/4 view.
- Bottom-left: logo, `@username`, repos, stars, top language, founded year.

## OG Image

- Avatar, `@username`, key stats and a flat 2D skyline silhouette on the `bg` color.
