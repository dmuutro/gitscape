Gitscape: a GitHub profile rendered as a 3D city.

All project rules live in `docs/`. Read the doc for the area you touch. If code and docs disagree, ask.

## Commands

- `pnpm dev`
- `pnpm check` (Biome), `pnpm typecheck`, `pnpm test`, `pnpm e2e`

Run `check`, `typecheck` and `test` before finishing.

## Git

Branches, by how many tasks they cover:

- One task: `<task-id>/<short-title>`, e.g. `gs-12/district-layout`
- Two tasks: `<id1>-<id2>/<shared-title>`, e.g. `gs-12-13/layout-and-streets`
- More: `<type>/<shared-title>`, e.g. `feat/city-lighting`

Lowercase, kebab-case, titles shortened when long.

Commits: Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`), imperative, ≤ 72 chars. No task IDs in commits; the branch carries them. PRs are squash-merged with a Conventional Commit title.
