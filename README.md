[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/indraHA01/makefun-best-curling-game-20261228-2125/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/indraHA01/makefun-best-curling-game-20261228-2125/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

# AURORA BUTTON — curling under the northern lights

**AURORA BUTTON** is an original curling game built for the [make.fun](https://make.fun/c/best-curling-game-20261228-2125) **best-curling-game-20261228-2125** bounty ("Make the best curling game"). It plays offline in a desktop browser from static files — no build step, no network request, no library. Every picture is drawn in code and every sound is synthesized live with WebAudio.

The sheet belongs to the little Kiviharju Ice Club, est. 1962, where the aurora does the lighting and the wood stove does the heating. You skip the teal Aurora rink. Across the house stands Sanna Ember, visiting skip of the reds, who reads the ice like a letter from home.

## The match

- **A real end, not a target range.** Both rinks throw 8 stones an end over 4, 6 or 8 ends. Closest stone scores, one point per stone beating the other rink's best. The hammer throws last and changes hands when a team scores; a blank end keeps it. Tied after the last end? One extra end decides the club cup.
- **Sanna actually thinks.** The AI skip simulates candidate draws, guards, freezes, takeouts and hit-and-rolls on the same physics the game runs, grades each resting position (points, guards, hammer value), and plays the best line she finds — with a human error set by difficulty: Club Night, Skip's Game, or Aurora Pro.
- **Curl you can steer.** Stones veer late as they slow, exactly when it hurts. The dotted preview shows the bend before you commit. Sweeping — hold Space or the mouse, shout HURRY HARD with H — makes the stone carry farther and hold its line, leaving a glossy brush trail on the ice. Let go, and the curl bites.
- **Shot calls.** Keys 1–4 call draw, guard, takeout or freeze weights; mouse aims the broom, wheel or W/S trims the weight, A/D chooses the turn. The hog-line rule is enforced: stop short touching nothing and the stone comes off.
- **Club atmosphere.** Pebbled ice, painted crest at centre ice, string lights, pine silhouettes, drifting aurora, a commentary ticker with opinions, measuring callipers when an end is counted, and synthesized granite clacks, brush swishes, sliding rumble and crowd gasps.

## Controls

| Input | Action |
|---|---|
| Mouse | aim the broom |
| Wheel / W / S | weight |
| A / D | turn (curl direction) |
| 1–4 | draw / guard / takeout / freeze |
| Space | deliver, then hold to sweep |
| H | shout HURRY HARD |
| ? | help · M mute · R restart |

## Play it

Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

## Layout

- `game/index.html` + `game/style.css` — the page frame
- `game/src/sheet-geometry.js` — sheet dimensions, teams, scoring count
- `game/src/stone-physics.js` — friction, curl, collisions, delivery simulation
- `game/src/ai-skip.js` — Sanna's shot search and position grading
- `game/src/render-sheet.js` — ice, house, stones, brush trail, sweepers
- `game/src/render-hud.js` — scoreboard, control bar, panels
- `game/src/club-audio.js` — synthesized WebAudio sound
- `game/src/game.js` — match state, input, turn flow
- `game/src/screenshot-scenes.js` — deterministic poses for the screenshots
- `main.ts` — hands the game in: copies `game/` and `screenshots/` out and writes `dossier.json`

MIT licensed. Original club, skips, art and sounds; any resemblance to a real rink is the aurora's fault.
