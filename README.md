# Fjordpost — Aurora Mail Run

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/owlvans/fjordpost-aurora-mail-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/owlvans/fjordpost-aurora-mail-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A dawn mail flight game for the make.fun `best-flight-game-20261220-1200`
bounty, entered at [make.fun](https://make.fun). You fly the FJ-20, a
cream-and-coral mail plane, out of Fjordpost Field over a teal fjord
under a fading aurora: thread seven mail rings, drop a medicine crate
into Brinehaven, mark a burning wreck in a squall — then bring her home
and grease the landing.

Canvas 2D, ES modules, no libraries, no network, no external assets.
Terrain, aircraft, instruments and sound are all generated in code.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

## Sorties

1. **Aurora Ring Run** — seven mail rings in order, dead-centre pays double.
2. **Brinehaven Delivery** — drop the medicine crate (SPACE) into the amber green.
3. **Skerry Rescue** — overfly the wreck beacon low and slow in rain and gusts.
4. **Free Flight** — buzz Gullspire Light and explore.

Every sortie ends with a mail manifest: score, time, fuel, hull damage,
touchdown grade and stars. Fuel burns, hull damage is real, and a scored
landing is only finished once the aircraft stops on the strip.

## Controls

W/S throttle · ↑/↓ pitch · ←/→ or A/D bank (mouse steers too) ·
F flaps · G gear · SPACE drop crate · C cockpit/chase · B brakes ·
P pause · R restart · M mute · H handbook.

## Flight model

Throttle and pitch trade energy: climbs bleed speed, dives build it.
Below ~52 kt (less with flaps) the wing stalls and the horn sounds.
Bank turns the aircraft, tighter when slow. Gear and flaps add drag,
gusts push you off line, and touchdowns are judged like a check ride —
BUTTER, FIRM, HARD, BELLY LANDING, DITCHED or CRASH — from sink rate,
speed, gear state, alignment and surface.

## Layout

- `game/src/config.js` — palette, tuning, projection math
- `game/src/world.js` — fjord, ridges, villages, runway, rings (pure height function)
- `game/src/flight-model.js` — physics, stall, touchdown judging
- `game/src/missions.js` — four sorties, objectives, scoring
- `game/src/render-world.js` — sky, aurora, terrain facets, villages, rings, rain
- `game/src/render-plane.js` — chase-view FJ-20 and cockpit shell
- `game/src/instruments.js` — lit six-pack gauges, throttle quadrant, lamps
- `game/src/hud.js` — HUD tapes, compass, minimap, title, debrief, handbook
- `game/src/audio-synth.js` — WebAudio engine, wind and event synthesis
- `game/src/shots.js` — deterministic `?shot=cover|cockpit|delivery|storm` scenes
- `main.ts` — hands `game/` + `screenshots/` to `/output` with `dossier.json`

MIT licensed. Screenshots are real renders of the game's own code via
the `?shot=` scenes above.
