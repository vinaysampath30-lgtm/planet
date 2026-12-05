<div align="center">

<img src="./last-habitat-logo.svg" alt="Last Habitat logo" width="120" />

# LAST HABITAT

### One Planet. One Puzzle. One Community.

*A daily ecosystem-restoration puzzle. Everyone gets the same broken landscape, twelve moves and a limited pool of energy. What you repair becomes part of a shared recovery meter for the whole community.*

`React 19` · `TypeScript` · `Vite` · `Vitest` · `Built for Reddit's Game of the Day Hackathon`

</div>

---

## The pitch in 20 seconds

Most daily puzzle games ask *"can you beat your friends?"* Last Habitat asks *"can we heal one place together?"*

Each day the board drops you into a damaged biome (today: **Rainforest Recovery**, challenge `LH-2026-338`). You have **100 energy** and **12 moves**. You cannot fix everything, so every move is a trade-off: clear a toxic river, or plant the forest that will thrive beside it? When you finish, your score is added to a community restoration bar that fills as more players take part.

## How a round plays

```
 ┌───────────────────────────────────────────────────────────┐
 │  1. Read the board     7 × 5 grid, 7 terrain types        │
 │  2. Tap a tile         see what it is and what it needs   │
 │  3. Pick an action     only legal actions are offered     │
 │  4. Spend resources    energy + one of your 12 moves      │
 │  5. Watch the score    5 pillars update live              │
 │  6. Finish or undo     grade, breakdown, share card       │
 └───────────────────────────────────────────────────────────┘
```

### The board

| Tile | Meaning |
|---|---|
| ♣ Forest | Canopy. Biggest single boost to biodiversity |
| ≈ River | Clean water. Feeds water balance and connectivity |
| ✳ Grassland | Open habitat and wildlife corridors |
| ⌃ Mountain | Fixed anchor terrain |
| × Polluted water | Drags down water balance and pollution control |
| · Empty land | A blank canvas |
| ! Damaged habitat | Fragile, can be rebuilt several ways |

### The five restoration actions

| Action | Energy | Works on | Becomes |
|---|---:|---|---|
| Protect habitat | 10 | Forest, Grassland, Damaged | Forest |
| Seed grassland | 12 | Empty, Damaged | Grassland |
| Reforest | 16 | Empty, Damaged, Grassland | Forest |
| Clear pollution | 18 | Polluted | River |
| Reconnect river | 20 | Polluted, Empty, Damaged | River |

Cheap actions let you do more; expensive ones swing the score further. With 100 energy you can never afford all twelve moves at the top price, and that tension is the whole game.

### How you are scored (1000 points max)

| Pillar | Cap | What drives it |
|---:|---:|---|
| Biodiversity | 350 | Forests (+24 each) and grassland (+10), minus damaged tiles |
| Water balance | 250 | Rivers (+31 each, with a bonus at 5+), minus polluted tiles |
| Habitat connectivity | 200 | Adjacent pairs of forest / grassland / river tiles |
| Pollution control | 120 | Starts at 120, loses 32 per polluted tile left |
| Resource efficiency | 80 | Energy and moves you did not waste |

Grades run **D → C → B → A → A+** at 430, 580, 720 and 860 points. An ecosystem-health percentage (score ÷ 10) is shown beside the board as you play.

## Screens

Landing with daily-challenge card and countdown · interactive 30-second tutorial · playable board with undo · results with grade, pillar breakdown and share card · daily / overall leaderboard · about page.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 7 engine tests
npm run build      # type-check + production bundle
```

A ready-made production build and checksum live in [`artifacts/`](./artifacts) if you only want to look at it.

## Under the hood

```
src/
├── game/engine.ts   Pure, UI-free rules: map, applyAction, scoreBoard, gradeFor
├── main.tsx         The React app: every screen and the game state
└── styles.css       Hand-written CSS; no UI framework, no external fonts
tests/
└── game-engine.test.ts   Placement, costs, exhaustion, score caps, multi-move runs
```

The design choice that matters most: **all game rules are pure functions in one file.** The UI and the tests call the same `applyAction` and `scoreBoard`, so a rule can't quietly differ between what you see and what is verified. It also means the exact same file can later run on a server to validate scores.

The shipped bundle is small: about **76 kB gzipped JavaScript** and **6.5 kB gzipped CSS**, with no third-party font request. Details are in [PERFORMANCE_AUDIT.md](./PERFORMANCE_AUDIT.md).

## What is real and what is a preview

Honesty matters more than a shiny demo, so here is the line:

| Real, playable today | Preview only |
|---|---|
| Board, actions, costs, undo | Leaderboard rows are sample data, labelled as such |
| Live scoring, grades, results screen | Community progress bar is local to your browser session |
| Engine unit tests | Challenge date, ID and streak are fixed values, not yet derived from the calendar |
| | No Reddit login, no saved progress, no server-side score checking |

The Reddit layer (identity, Redis persistence, validated scores, one-result-per-user-per-day) is designed in [DEVVIT_DEPLOYMENT.md](./DEVVIT_DEPLOYMENT.md) but **not built yet**. Nothing here should be presented as live Reddit data.

## Roadmap

- [ ] Devvit Web wrapper with a custom splash screen
- [ ] Server-side replay and validation of every move
- [ ] Redis leaderboard and shared community meter
- [ ] Calendar-driven daily boards (new layout and modifier each day)
- [ ] Applying the daily *environmental modifier* in scoring, not just displaying it

## Project map

| File | Purpose |
|---|---|
| [TODO.md](./TODO.md) | Delivery checklist |
| [DEVVIT_DEPLOYMENT.md](./DEVVIT_DEPLOYMENT.md) | Step-by-step plan to move onto Reddit |
| [PERFORMANCE_AUDIT.md](./PERFORMANCE_AUDIT.md) | Bundle sizes and optimisation decisions |
| [RESEARCH_NOTES.md](./RESEARCH_NOTES.md) | Verified Devvit facts and build results |

---

<div align="center">

*The planet doesn't need one perfect player. It needs everyone to make one good move.*

</div>
