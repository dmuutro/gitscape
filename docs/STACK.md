# Gitscape: Stack

How these fit together: [ARCHITECTURE](./ARCHITECTURE.md). Major versions as of October 2026; use the latest minor at setup.

## App

| Area            | Choice                               | Why                                                                               |
| --------------- | ------------------------------------ | --------------------------------------------------------------------------------- |
| Language        | TypeScript (strict)                  | Safety across data, layout and rendering                                          |
| Framework       | Next.js 16 (App Router, Turbopack)   | Server data fetching, share pages with metadata, OG images in one app             |
| 3D              | React Three Fiber 9 + drei           | Declarative three.js with ready-made controls, text, perf monitor                 |
| Rendering       | WebGL2 + custom GLSL                 | Works everywhere, full R3F ecosystem support (R3F 10 with WebGPU is still alpha)  |
| Post-processing | `@react-three/postprocessing`        | Subtle bloom, tilt-shift                                                          |
| 3D animation    | GSAP                                 | Camera paths, timelines, tweening uniforms                                        |
| UI animation    | Motion                               | Panels, tooltips, input transitions                                               |
| UI              | Tailwind CSS 4 + shadcn/ui (Base UI) | Fast styling, accessible components; Base UI is shadcn's default for new projects |
| Fonts           | `next/font`                          | Self-hosted Space Grotesk + JetBrains Mono                                        |
| State           | Zustand                              | Small, readable from the render loop without re-renders                           |
| Validation      | Zod 4                                | GitHub responses, env vars, URL params                                            |
| GitHub API      | `@octokit/graphql`                   | Official GraphQL client                                                           |
| Cache           | Upstash Redis                        | Serverless, simple TTLs                                                           |
| Rate limiting   | `@upstash/ratelimit`                 | Protects the GitHub quota                                                         |
| Layout          | `d3-hierarchy`                       | Treemap for districts                                                             |
| Worker          | Web Worker + `comlink`               | Layout off the main thread                                                        |
| Social images   | `next/og`                            | OG cards from JSX                                                                 |
| Hosting         | Vercel                               | Native Next.js, preview deploys                                                   |

## Tooling

| Area              | Choice                                                  | Why                                                                                                                                         |
| ----------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Package manager   | pnpm                                                    | Fast, strict                                                                                                                                |
| Node version      | Node 26 LTS via `.nvmrc` + `engines` + `packageManager` | Vercel's default and newest supported; Corepack pins pnpm                                                                                   |
| Lint + format     | Biome 2                                                 | One fast tool instead of ESLint + Prettier                                                                                                  |
| Git hooks         | Lefthook                                                | Biome on staged files before commit                                                                                                         |
| Unit tests        | Vitest                                                  | Data, layout and cache logic                                                                                                                |
| E2E + screenshots | Playwright                                              | User flows and visual checks                                                                                                                |
| CI                | GitHub Actions                                          | Biome, typecheck, tests on every PR                                                                                                         |
| 3D debugging      | Leva, drei `<StatsGl>` + `gl.info`                      | Live tweaking, FPS and draw calls, dev builds only. r3f-perf was tried and dropped: it breaks Turbopack dev source maps and pulls in drei 9 |

## Conventions

- Dependencies are added when the feature that needs them is built, not upfront.
- Dependencies are updated manually.

## Not Used

| Tool                        | Reason                           |
| --------------------------- | -------------------------------- |
| ESLint, Prettier            | Replaced by Biome                |
| TanStack Query              | Data is fetched on the server    |
| WebGPU / TSL                | Maybe after launch               |
| Database, auth              | Not needed in v1                 |
| Storybook                   | Too few components to justify it |
| Renovate / Dependabot       | Manual updates                   |
| Analytics, error monitoring | Later                            |
