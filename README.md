# wiss-music

Minimal monochrome audio player built with Solid 2.0 and Bun on Vercel.

## Features
- Collapsible player rail on desktop and smooth morphing miniplayer on mobile
- Tactile flat monochrome controls (light and dark mode) with Atkinson Hyperlegible Next
- Queue and `localStorage`-persisted playlists storing compact JioSaavn resource and thumbnail IDs
- AVIF cover art optimization via [Serveproxy](https://serveproxy.com/docs)
- Serverless `/api` search endpoint powered by Vercel Bun `node:crypto`

## Development
```sh
bun install
bun run dev
```

## Build & Typecheck
```sh
bun run check
bun run build
```