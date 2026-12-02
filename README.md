# Aurora Apex — Neon Coast Grand Prix

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Banxia8023/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Banxia8023/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A complete pseudo-3D racing game that runs offline in a desktop browser
from static files. Entry for the make.fun bounty
[Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000).

## The race

- **3 tracks** — Aurora Coast (sunset cliffs under the aurora), Pinecrest
  Pass (mountain switchbacks) and Neon Harbor (night docks), each with its
  own circuit map, scenery and corner rhythm.
- **3 cars** — Comet S, Viper GT and Mule Rally trade top speed,
  acceleration and grip against each other.
- **8-car field** over 3 laps, with a staggered grid, countdown lights,
  lap timing, live position, a circuit map with every car on it, and a
  full results table at the chequered flag.
- **Drift to charge nitro**: hold SPACE through a corner to slide and fill
  the boost meter, then spend it with SHIFT on the straight. Corners
  reward braking early; running wide onto the grass scrubs speed, and
  rivals fight back with gentle rubber-banding so the field stays close.
- Synthesized engine, countdown, crash and fanfare sound — no audio files.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Steer, accelerate, brake |
| SPACE | Drift |
| SHIFT or E | Nitro |
| Mouse hold | Accelerate and steer toward the pointer |
| P / ESC / R / M | Pause / menu / restart / mute |

## Run it

Serve the `game/` folder with any static HTTP server, or:

```sh
node serve.ts   # then open http://localhost:8080
```

The hand-in program copies `game/` and `screenshots/` to `/output` and
writes the judge's dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/tracks.js` — track recipes, palettes and road building
- `game/src/cars.js` — player cars and the rival grid
- `game/src/race.js` — physics, rival AI, laps and ranking
- `game/src/render.js` — pseudo-3D road projection and scene painting
- `game/src/car-art.js` / `game/src/scenery.js` — vector cars and roadside
- `game/src/hud.js` — lap/position plates, speed gauge, circuit map, menus
- `game/src/shots.js` — autopilot staging for the screenshots

MIT licensed. Original idea, art, sounds and names.
