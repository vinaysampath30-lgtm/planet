# Last Habitat Performance Audit

## Scope

This audit covers the production Vite build, the client dependency graph, preview delivery, the browser-facing asset path, and the board engine's runtime behavior. It was run after the restoration engine refactor and test-suite addition.

## Final measurements

The optimized build produces a 246.56 kB JavaScript asset, a 26.14 kB CSS asset, a 589 byte HTML shell, and a 184 byte route manifest. Vite reports 75.76 kB gzip for JavaScript and 6.52 kB gzip for CSS. The full production build completes successfully with TypeScript checking enabled.

The baseline was 246.56 kB JavaScript, 26.30 kB CSS, 589 byte HTML, and 75.76 kB / 6.61 kB gzip for JavaScript / CSS. The bundle is already small for a React game UI. The largest avoidable startup cost was not JavaScript size: it was the external Google Fonts request imported from CSS.

## Optimizations applied

The Google Fonts `@import` was removed. The app now uses local system-safe UI and serif fallbacks, so first paint does not wait on a third-party font stylesheet and the app has no external font dependency in the client bundle.

The Vite build targets modern browsers and includes a vendor-chunk rule for React runtime caching. The current small graph is emitted as a single JavaScript asset by Vite, so the rule is retained as a future-proof cache boundary rather than claimed as a current byte reduction.

The board and scoring rules now live in `src/game/engine.ts`. The UI consumes the same pure functions that the tests exercise. This avoids duplicating mechanics in a test-only implementation and keeps the server-side Devvit port straightforward.

## Verification results

`npm test -- --reporter=verbose` passes 7 tests in 1 file. The suite covers deterministic 35-tile map creation, 7-column coverage, valid restoration costs, invalid placement rejection, energy and move exhaustion, pollution-control improvement, score caps, and a multi-move restoration flow.

`npx tsc --noEmit --pretty false` passes. `npm run build` passes. `npm audit --omit=dev --audit-level=high` reports zero high-severity vulnerabilities. The preview root returns HTTP 200, and `/manus-routes.json` returns 184 bytes of valid JSON.

## Remaining production recommendations

The app is not yet a Devvit Web application. Its current Vite output is suitable as the client source to migrate into a Devvit Web React template, but it is not itself a deployable Reddit app until `devvit.json`, server endpoints, Reddit authentication context, and Devvit persistence are added.

For a later production pass, add a browser performance budget to CI: fail if the gzip JavaScript asset exceeds 100 kB, the CSS asset exceeds 10 kB, or the HTML shell exceeds 5 kB. If the UI grows, split the results, leaderboard and about views into lazy-loaded modules and keep the first-screen client focused on the home/game path.

The current preview uses CSS illustrations and no large raster assets. Keep that constraint in the Devvit port because Devvit Web limits client requests to the app webview domain and requires HTML, CSS and JavaScript only. [1]

## Reproducible commands

```bash
npm ci
npm test -- --reporter=verbose
npx tsc --noEmit --pretty false
npm run build
npm audit --omit=dev --audit-level=high
```

## References

[1]: https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview "Devvit Web overview"
