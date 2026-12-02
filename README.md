# Starfall Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/kaamuhdi/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/kaamuhdi/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for make.fun's **"Make the best arcade game"** bounty
(`best-arcade-game-20261201-2000`).

You fly a salvage drone along the bottom of a night sky, catching falling star
shards while dodging asteroids. One rule learned in ten seconds, a hundred rounds
to master: catch in a row and the combo multiplier climbs (x2, x3, x5); let a
shard hit the ground and the streak breaks. Every 25 catches the wave climbs —
faster falls, denser skies, zigzag gold shards, burst spawns — and a bonus comet
sweeps in low, worth +250 points and a life back.

- **Move:** `←` / `→` or `A` / `D`, or drag with mouse / touch
- **Start / restart:** `Space` or click · **Pause:** `P` or `Esc`
- **Scoring:** shard +10, gold shard +50, comet +250 — all times the live combo
  multiplier. 3 lives, up to 5 with comets.
- **Sound:** all WebAudio synthesis, no audio files. Menu arpeggio, catch blips
  that rise with the combo, gold arpeggios, comet chimes, game-over descent.

Play it: serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) — no build step, no network requests, everything loads
from inside `game/`.

## Layout

- `game/index.html` — canvas + UI shell
- `game/src/config.js` — tuning numbers, palette, field size
- `game/src/random.js` — seeded RNG (repeatable screenshot scenes)
- `game/src/input.js` — keyboard + pointer
- `game/src/shards.js` — faller kinds and wave spawn patterns
- `game/src/physics.js` — drone steering and overlap tests
- `game/src/scoring.js` — score, combo, lives, waves
- `game/src/audio.js` — WebAudio synth SFX + menu music
- `game/src/render.js` — canvas drawing, HUD, title / pause / game-over screens
- `game/src/world.js` — rules and state, fixed-step simulation
- `game/src/shots.js` — deterministic `?shot=` scenes + autopilot
- `game/src/main.js` — boot, game loop, screen state machine
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json`
- `serve.ts` — tiny static dev server

## License

MIT — see `LICENSE`.
