# Saltmere Crossing

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Xcryptoid/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Xcryptoid/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**Saltmere Crossing — cross a coastal vale on foot and by pedal-cart, delivering parcels between lighthouse, windmill and harbour.**

You are Wren, parcel courier of the Saltmere vale: a wide coastal valley of
meadow, pinewood, marsh and beach, split by a river with two stone bridges
and one slow marshy ford. Seven named landmarks pull you across it — the
Gullspire Lighthouse, Barleycorn Windmill, Vesper Observatory, Saltmere
Market Square, the Old Tidemill Wheel, the Nine Sisters Stones and the
Lowwater Harbour Crane. Cross freely, on foot or in your pedal-cart; the
roads are quick, the marsh is slow, and choosing bridge, ford or
cross-country is the heart of every delivery.

## How to play

- A chain of **six deliveries** sends you landmark to landmark. Collect the
  parcel, follow the gold route (it runs along real lanes), and beat the par
  time for a coin bonus.
- **Stamp the discovery log** by visiting all seven landmarks.
- Finish the chain with a full log to become **Vale Master**.
- Brass **compass-rose tokens** (24) hide off-road for couriers who detour.
- Villagers stroll the lanes and greet you; the day cycles from dawn to
  dusk, lamps glow, fireflies rise over the marsh, and every sound —
  footsteps, cart bell, chimes, fanfares, wind and birds — is synthesised
  live with WebAudio. No audio files, no network, no external assets.

## The delivery chain

1. Lamp oil — Market Square → Gullspire Lighthouse
2. Tide charts — Gullspire Lighthouse → Lowwater Harbour
3. Sailcloth — Lowwater Harbour → Old Tidemill (bridge or ford?)
4. Telescope lens — Old Tidemill → Vesper Observatory
5. Star tablets — Vesper Observatory → Nine Sisters Stones
6. Festival bunting — Nine Sisters Stones → Market Square

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move / steer the cart |
| Shift | Sprint on foot, pedal hard in the cart |
| E | Climb on / hop off the pedal-cart |
| B | Ring the cart bell |
| M / Tab | Full vale map (gold route, labels, stamps) |
| P / Esc | Pause |
| Mouse click | Drop / clear a waypoint pin (click minimap for the map) |
| Mouse wheel | Camera zoom; mouse also leans the camera |

Terrain matters: roads and bridges are fastest, meadow is honest, pinewood
and beach drag, and marsh and the Reed Ford are slow going — especially in
the cart, which drifts through corners and hates wet ground.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

The world is seeded and deterministic: `?seed=7` (any number) grows the same
vale every time. Screenshot setups used for the entry images live at
`?shot=cover`, `?shot=map`, `?shot=quest` and `?shot=cart` — real moments of
the game, arranged mid-delivery.

## Tech notes

Plain ES modules on a single canvas, split into single-job files under
`game/src/` (`world-data`, `terrain`, `landmarks`, `props`, `player`,
`cart`, `quests`, `npcs`, `minimap`, `hud`, `render`, `camera`, `input`,
`audio`, `shots`, `main`). The painted ground is pre-rendered once to an
offscreen canvas that the camera, minimap and full map all slice from, so
the map always matches the world. Route-finding is Dijkstra over the road
network. `main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` via the vendored make.fun library in `vendor/`, unchanged.

MIT licensed — see `LICENSE`.
