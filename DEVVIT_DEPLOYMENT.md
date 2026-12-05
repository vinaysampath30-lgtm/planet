# Last Habitat — Reddit Devvit Web Deployment Guide

## Current status

This repository is the standalone React/Vite prototype. The `dist/` output and `last-habitat-dist.tar.gz` are build artifacts for the client experience; they are not, by themselves, a Reddit-deployable Devvit app. A production Reddit submission needs a Devvit Web project with a client, server endpoints, and `devvit.json` configuration. Devvit Web uses a standard web stack, server endpoints, and a client/server/configuration split. [1]

## 1. Create the Devvit Web host project

Use the official React template wizard at [developers.reddit.com/new](https://developers.reddit.com/new) and authenticate with the Reddit account that owns the app. The official quickstart currently lists Node.js 24.18.0 or newer and describes the wizard as the supported starting path. [2]

Keep the new Devvit project separate from this prototype until the Reddit-specific scaffold is created. The target structure should follow the Devvit Web convention:

```text
last-habitat-devvit/
├── src/
│   ├── client/      # React UI and styles copied/adapted from this prototype
│   ├── server/      # score validation, Redis writes, post creation endpoints
│   └── shared/      # engine types and deterministic challenge/scoring rules
├── devvit.json
├── package.json
└── README.md
```

Copy `src/game/engine.ts` into `src/shared/engine.ts` and import it from both the client and server. Keep the rules in one shared module so a browser cannot silently use a different score formula than the server.

## 2. Port the client

Copy the React experience from `src/main.tsx` and `src/styles.css` into the template's client entrypoint. Keep the existing CSS-first visual system and the 7-column board. Replace local-only completion behavior with calls to Devvit server endpoints. All server endpoints must use an `/api/` path. [1]

The prototype currently uses local state for the selected tile, energy, moves, community counter and leaderboard preview. In the Devvit build, the client should send an action request containing only the challenge ID, current board hash or action history, selected tile ID, action ID, and an idempotency key. Do not accept a client-provided final score as authoritative.

## 3. Add server validation

Create a server endpoint such as `POST /api/challenge/action` that:

1. Gets the authenticated Reddit user and current post/subreddit context from the Devvit server context.
2. Loads the deterministic challenge by challenge ID.
3. Replays the submitted action history with `applyAction` from the shared engine.
4. Rejects invalid tile transitions, invalid action costs, stale challenge IDs, exhausted resources, malformed payloads, or an action history that does not reproduce the submitted board hash.
5. Returns the canonical board state, score breakdown, remaining energy, remaining moves, and a server-generated revision.

Create a second endpoint such as `POST /api/challenge/complete` that repeats validation, checks that the daily result has not already been recorded for the current Reddit user and challenge ID, stores the result, and atomically updates the community aggregate. Treat retries as expected: the idempotency key and a unique `userId:challengeId` record should make duplicate completion safe.

Keep all endpoints within Devvit Web's request constraints. The official overview documents a 30-second maximum request time, 4 MB maximum request payload, 10 MB maximum response payload, and no client-side external requests outside the app webview domain. [1]

## 4. Persist results in Redis

Use Redis for player state, daily results, and leaderboard structures. Reddit's Redis documentation lists sorted sets as a suitable leaderboard primitive, hashes for collections of related records, and transactions for read-check-write correctness. [3]

A practical key layout is:

```text
challenge:{challengeId}                 -> deterministic challenge metadata
result:{subredditId}:{challengeId}:{userId} -> canonical completed result JSON
leaderboard:daily:{challengeId}         -> sorted set, score = final score
leaderboard:overall                     -> sorted set, score = personal best
community:score:{challengeId}            -> integer aggregate
community:milestone:{challengeId}       -> milestone state JSON
```

Devvit Redis data is namespaced per app installation/subreddit. If the hackathon requires a global cross-community leaderboard, do not assume one installation can read another installation's Redis keys. The official documentation recommends an explicitly shared service over HTTP Fetch for cross-community data. [3]

Use a transaction when completion depends on checking whether a result exists and then writing the result plus community increment. Keep temporary records bounded with expiration and cap displayed leaderboard entries. Never store the final score without the validated action history or a reproducible board hash.

Post data is appropriate only for small shared metadata. Interactive posts support up to 2 KB of JSON post data; use Redis for larger or durable state. [4]

### 4.1 The write path, request by request

The prototype keeps the whole game in React state, so a refresh loses the board. On Devvit the same `applyAction` and `scoreBoard` functions from `src/game/engine.ts` move behind an endpoint, and Redis becomes the only authority on what a player has already done today. One restore request runs through six stages.

**Resolve identity and challenge.** The endpoint reads the Reddit user from the Devvit server context rather than from the request body, and derives `challengeId` from the UTC date. Both are therefore impossible to spoof and stable across retries, which is what makes an idempotency key meaningful later.

**Load canonical state.** A single `hGetAll` on `state:{challengeId}:{userId}` returns energy, moves, score, the tile map as a compact string, and a revision counter. If the hash is missing, the handler seeds it from the challenge record so a first move and a returning move take the same code path.

**Re-validate with the engine.** The handler rebuilds the board from the stored tiles and calls the shared `applyAction`. Tile identity, action legality, energy cost, and remaining moves are all re-checked server-side; an illegal request returns 409 with the reason and no write occurs. This is the step that keeps the client from ever dictating a score.

**Guard the write in a transaction.** Devvit Redis exposes `watch`, `multi`, and `exec`, which is the documented pattern for read-check-write. The handler watches the state key, re-reads the revision, queues the state hash write, the daily leaderboard `zAdd`, and the community counter `hIncrBy` in one `multi()`, then calls `exec()`. A null result means another request touched the key first, so the handler retries the whole read-validate-commit cycle rather than merging partial results.

**Commit aggregates together.** Because the community total and the personal result are queued in the same transaction, the collective progress number can never drift away from the individual results that produced it. A crash between the two writes is not possible; either the whole move lands or none of it does.

**Return a snapshot.** The response carries the recomputed board, the score breakdown by pillar, remaining energy and moves, the new revision, and the community percentage. The client renders it directly, so two tabs on the same account converge on the same board after each move.

```ts
// src/server/routes/restore.ts (sketch — validate against the live @devvit/server types)
const key = `state:${challengeId}:${userId}`;
await redis.watch(key);
const state = await loadState(key);            // hGetAll + parse
const next = applyAction(state.board, { tileId, action }, state.budget);
if (!next.ok) { await redis.unwatch(); return json({ error: next.reason }, 409); }
const tx = await redis.multi()
  .hSet(key, serialize(next.state))
  .zAdd(`leaderboard:daily:${challengeId}`, { score: next.score, member: username })
  .hIncrBy(`community:score:${challengeId}`, "points", delta)
  .exec();
if (tx === null) return retryOnce();
return json(snapshot(next));
```

### 4.2 Edge cases the workflow has to survive

| Situation | What happens | Why it is safe |
|---|---|---|
| Two taps race from two tabs | Second transaction sees a changed revision, `exec` returns null, request retries | Energy is debited once, not twice |
| Client retries a timed-out move | The retry re-validates against the already-committed state | The action is rejected as illegal, not replayed |
| Player finishes twice | `result:{subredditId}:{challengeId}:{userId}` is written inside the transaction | One recorded result per user per day |
| Day rolls over mid-session | `challengeId` comes from the server clock, so the next request targets new keys | Yesterday's board stays readable, nothing is deleted |
| Client clock or timezone is wrong | The client's date is ignored entirely | Everyone plays the same challenge at the same moment |
| Leaderboard grows without bound | Only the top 50 are read; personal bests live in their own sorted set | Response stays far under the 10 MB ceiling |

Two operational limits shape the code more than the game rules do. Devvit Redis allows no pipelining and caps concurrent transaction blocks, with a five-second transaction timeout, so the retry loop is short and bounded rather than optimistic and infinite. Request payloads cap at 4 MB and responses at 10 MB, which is comfortable for a 49-tile board but rules out ever returning full history to the client. [3]

Expiration is used only where a record is genuinely disposable: daily claim guards expire after 48 hours so a late replay cannot re-award a bonus, while results and personal bests persist because they are the player's history. No key is ever discovered by scanning; every key is addressed from a stable prefix plus the challenge and user identifiers, which is the pattern the Redis documentation recommends instead of scattering ad-hoc keys. [3]

## 5. Create the interactive post

Use `reddit.submitCustomPost()` from server code in response to a moderator action, app install trigger, or other authorized action. The official interactive-post documentation describes splash screens, post data, and user actions as the core pieces of an interactive post. [4]

For Last Habitat, start with a custom launch/splash screen that explains “The planet needs you” and has a clear “Start playing” action. This is safer for the initial submission than an inline web view. The Reddit launch guide recommends a custom first screen for games and warns against inline scrolling in inline web views. [5]

A post-creation handler should set the title, subreddit, entry point, and small deterministic post data such as the active challenge ID and challenge date. Never put the full leaderboard or user result history in post data.

## 6. Local playtest loop

Use the Devvit project's standard scripts:

```bash
npm install
npm run dev
```

The official quickstart says `npm run dev` creates a development subreddit and test post for the app, and prints a playtest URL. Backend calls should be tested through this playtest environment rather than treating the standalone Vite preview as proof that Reddit context and permissions work. [2]

Test the following before publishing:

- A new user can open the splash screen and start the daily challenge.
- The same challenge ID produces the same initial board for every user on the same date.
- Invalid actions and forged scores are rejected server-side.
- Refreshing and retrying completion does not create duplicate results.
- Two users completing at the same time do not lose community increments.
- Daily and overall leaderboards reflect server-validated results.
- The layout works on mobile and web.
- The board does not require an inner scrolling region in an inline web view.
- Developer, moderator, and regular-user permissions behave as intended.

## 7. Publish for Reddit review

Add the required app `README.md` to the Devvit project. When the playtest is stable, submit it through the CLI with:

```bash
npx devvit publish --bump patch
```

Use `--bump major` or `--bump minor` only when appropriate, or supply a stable version with `--version 1.0.1`. The official launch guide states that each version intended for launch must be published and that the app enters Reddit review after submission. [5]

For a hackathon/community-specific game, keep the app unlisted unless the distribution goal is broad. The official guide says published apps are unlisted by default and can be installed by selected communities through the appropriate visibility flow. [5]

Do not claim the app is deployed to Reddit until a real Devvit playtest URL, app version, and review/publish result exist. This prototype's managed preview and exported `dist` archive are separate from that Reddit deployment state.

## References

[1]: https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview "Devvit Web overview"
[2]: https://developers.reddit.com/docs/quickstart "Devvit app quickstart"
[3]: https://developers.reddit.com/docs/capabilities/server/redis "Devvit Redis"
[4]: https://developers.reddit.com/docs/capabilities/interactive-posts/interactive_posts_overview "Interactive posts overview"
[5]: https://developers.reddit.com/docs/guides/launch/launch-guide "Devvit launch guide"
