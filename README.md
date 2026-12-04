# makefun-space-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ayath666/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ayath666/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Vela Survey** — a complete space exploration game, built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.

Pilot the survey ship *Kestrel* across the Vela star system. Chart six uncharted worlds — desert, ocean, volcanic, ice, jungle and dark — scan anomalies, harvest fuel cells from the asteroid belt, and mind your fuel: dock at Meridian Station to refuel, or end the expedition stranded among the stars. Every survey writes to the expedition log, and every credit counts toward the final chart.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — the game is plain static files under `game/`.

### Controls

- **W / ↑** — thrust · **A D / ← →** — steer · **S / Space** — brake
- **E** — scan a planet in range · **Click** — set a nav beacon
- **Enter** — launch · **R** — fly again · **M** — mute · **P** — save a screenshot

### Screenshots

The three screenshots in `screenshots/` are real renders of the game's own code, staged by `game/src/shots.js` (`?shot=start|play|end&seed=1`): the title screen, a mid-expedition survey, and the completed chart.

## How it is built

- `game/src/config.js` — tuning constants, planet data and log lines
- `game/src/random.js` — the seeded generator, so one seed builds one system
- `game/src/world.js` — the star system, ship physics, scanning and the log
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — all canvas drawing: starfield, planets, ship, HUD
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/shots.js` — the autopilot that stages the screenshot scenes
- `game/src/main.js` — the game loop and wiring
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=dejpf3qp&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
