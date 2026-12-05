# Verified facts — Devvit Web, Redis, and Last Habitat build

## Devvit Web (https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview)
- Devvit Web provides a standard web app (React, Three.js, Phaser), server endpoints defined by the developer, and Devvit configuration with a client/server split.
- Capabilities live in `devvit.json` (app metadata, permissions, capabilities), `@devvit/client` (client SDK), and `@devvit/server` (Redis, Reddit API).
- Folder structure: `src/client` (webview code), `src/server` (endpoints), `devvit.json`.
- Client calls the server with `fetch()` on `/api/` endpoints. All server endpoints must start with `/api/`.
- Limitations: serverless endpoints (no long-running connections/streaming); no `fs` or external native packages; single request/single response (no websockets); no external requests from client other than the app webview domain (CSP-locked); `localStorage` clears on app updates, so use Redis for persistence.
- Limits: max request time 30s, max payload 4MB, max response 10MB, HTML/CSS/JS only.

## Interactive posts (https://developers.reddit.com/docs/capabilities/interactive-posts/interactive_posts_overview)
- Three features: first screen customization (splash screens, or experimental inline web views), post data (up to 2KB JSON attached to the post), user actions.
- Create with `reddit.submitCustomPost()` from `@devvit/web/server`, using `context.subredditName`.
- Example uses `splash: { appDisplayName, backgroundUri, buttonLabel, description, heading }` and `postData`.

## Quickstart (https://developers.reddit.com/docs/quickstart)
- Requires Node.js 24.18.0+.
- Start at https://developers.reddit.com/new and choose the React template; wizard creates account connection and prints a saved Devvit auth token.
- `npm run dev` starts playtest; automatically creates a dev subreddit and test post; prints playtest URL and version.
- Structure: `src/client`, `src/server`, `src/shared`, `devvit.json`.
- Backend calls do not work when testing locally; use playtest.
- `npm run launch` uploads app for review.

## Launch guide (https://developers.reddit.com/docs/guides/launch/launch-guide)
- Add required app README.md; run `npx devvit publish`; optional `--bump major|minor|patch` (patch default) or `--version 1.0.1` (stable only).
- Apps enter Reddit review queue; aim for 1–2 business days for most apps.
- Published apps are unlisted by default.
- Games must work across platforms with responsive design, include a custom launch/first screen, avoid inline scrolling inside inline webviews, have a dedicated non-test subreddit, and be immediately understandable.

## Redis (https://developers.reddit.com/docs/capabilities/server/redis)
- Supports strings, hashes, sorted sets, numbers, bitfields, transactions; not plain sets/lists.
- Leaderboard: sorted set with score as ranking value. Unique unordered collection: sorted set with same score. FIFO queue: sorted set with timestamp score.
- Redis is namespaced per app installation; no single source of truth across installations. Cross-community data should use a shared service via HTTP Fetch.
- No global key scan; use stable collection keys and hashes (`hSet`, `hScan`) instead of scattering keys.
- Limits: 5MB request size; 5GB storage for published apps, 100MB for unpublished; 40,000 commands/sec per installation; no pipelining; transactions 20–30 concurrent blocks with 5-second timeout.
- Use `redisCompressed` for large JSON values; don't mix clients on the same key.
- Use transactions for read-check-write (balances, one-entry-per-user, duplicate prevention).

## Last Habitat build verification (local, Dec 2026)
- `npm test -- --reporter=dot`: 7 tests passed, 1 file, ~278ms.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed; dist/index.html 0.58 kB (gzip 0.35), CSS 26.13 kB (gzip 6.52), JS 246.56 kB (gzip 75.76), 16 modules transformed.
- `npm audit --omit=dev --audit-level=high`: 0 vulnerabilities.
- Preview root: HTTP 200. `/manus-routes.json`: 184 bytes valid JSON.
- Live browser simulation: home → daily challenge → selected damaged tile (R1 C3) → Reforest → score 605→646, energy 100→84, moves 12→11 → results screen grade B, community 68.4%→68.5%. Browser console: no output, no runtime errors.
- Managed `GET logs` returns `not_applicable`: "this project has no live deployment; publish first, then read logs".
- Checkpoint: 4310399.
