# Last Habitat

A polished client-side prototype for the Reddit Game of the Day Hackathon concept: a daily ecosystem restoration strategy game where every move improves a shared world.

## Run locally

```bash
npm install
npm run dev
```

The app is a Vite + React + TypeScript single-page experience. Use **Play Today** to enter the daily challenge, select tiles, choose restoration actions, manage energy and moves, and finish to view your score and community contribution.

## What is implemented

- Responsive landing, game, results, tutorial, leaderboard and about views.
- Deterministic daily challenge metadata and a reproducible 7-column hex board.
- Seven ecosystem tile types: forest, river, grassland, mountain, polluted water, empty land and damaged habitat.
- Resource-based restoration actions with costs, valid-action feedback, undo, derived scoring and a live ecosystem-health summary.
- Community restoration progress and milestone feedback.
- Prototype leaderboard data is explicitly labeled as local preview data.

## Reddit Devvit boundary

This repository is the standalone prototype layer. The Reddit production layer still needs to be implemented in a Devvit Web Interactive Post using official Devvit APIs. That layer should provide authenticated Reddit user identity, persistent player records, server-side score validation, daily leaderboard writes, community restoration contributions and duplicate-submission prevention. Do not treat the prototype's local leaderboard or local community score as production data.

Recommended next step: embed the React client in a Devvit Web app, replace the local action/finish handlers with server-validated requests, and store challenge results and community contributions in Devvit Redis or the selected persistent store.

## Quality and deployment documents

Run `npm test -- --reporter=verbose` for the automated board-engine unit and integration suite. The [performance audit](./PERFORMANCE_AUDIT.md) records bundle measurements and optimization decisions, and the [Reddit Devvit deployment guide](./DEVVIT_DEPLOYMENT.md) explains how to move this standalone prototype into an official Devvit Web client/server project.
