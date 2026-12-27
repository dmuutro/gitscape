# Gitscape

Type a GitHub username and get a 3D city built from their public repos.

**[Try it live](https://gitscape-brown.vercel.app)**

[![sindresorhus as a city](./docs/images/city.jpg)](https://gitscape-brown.vercel.app/u/sindresorhus)

## How to read a city

Each building is a repo.

| In the city   | On GitHub         |
| ------------- | ----------------- |
| District      | Main language     |
| Height        | Commits           |
| Footprint     | Repo size         |
| Lit windows   | Stars             |
| Rooftop light | Most-starred repo |
| Faded color   | No recent pushes  |
| Grey building | Archived          |

Forks and archived repos are hidden by default. You can turn them on in the `⋯` menu.

## How it works

The server gets repo data from the GitHub GraphQL API and caches it in Redis. A Web Worker works out the streets and lots, then React Three Fiber draws the city with one instanced mesh per building shape. Windows, fading and the intro animation all happen in a custom shader.

Built with Next.js, TypeScript, Three.js, Tailwind and Upstash Redis. There's more detail in [ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Running it locally

You'll need Node 26 and pnpm.

```bash
pnpm install
pnpm dev
```

This uses saved data, so no API keys are needed. Try `/u/torvalds`, `/u/gaearon` or `/u/sindresorhus`.

To load any profile, copy `.env.example` to `.env.local`, set `USE_FIXTURES=0` and fill in the rest.

## License

[MIT](./LICENSE)
