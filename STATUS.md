# FELLKIN: build status

Started 2026-12-30 14:35. All frame rates below are from headless Chrome on a Radeon RX 7700 XT.

| Milestone | State | Evidence |
|---|---|---|
| Toolchain: Blender 5.3, Node 24, headless Chrome on the real graphics card | done | `tests/gpu.mjs` |
| Design and contracts | done | `docs/DESIGN.md`, `docs/CONTRACTS.md` |
| Core, cel shader, animator, sculpting kit | done | `compare/models/` |
| Art: 30 creatures, 21 people, 86 props, each creature and person reviewed by a second artist | done | `compare/models/_lineup_*.png` |
| Audio: music, ambience, effects, cries (all synthesised) | done, measured but not yet heard by a person | `tests/unit/audio.test.mjs` |
| Game systems: world, towns, grounds, dens, battles, menus, dev panel, story | done | `tests/unit`, `tests/harness` |
| Integration: first full boot, whole story arc with stubbed battles | done | `tests/play/boot.mjs`, `tests/play/story.mjs logic` |
| Automated playthrough of the built game, every stage | done | `tests/play/playthrough.mjs` |
| Blind critique, round 1 | done: ours 6.59, references 7.28 | `compare/round1/findings.md` |
| Round 1 fixes (eight areas) | in progress | |
| Blind critique, round 2 | pending | |
| Player request: shops and healing places easy to find | done | `tests/play/signs.mjs` |
| Player request: calmer trainers, shorter sight | done | `tests/play/trainers.mjs` |
| Final regression and PLAY.bat | pending | |

## Test results

| Check | Result |
|---|---|
| Unit tests (rules, balance, data, saves, audio) | 104 of 104 pass |
| Story from new game to free roam, every flag and reload (battles stubbed) | pass |
| Title → registration → prologue → village → starter → first match, real keys, built game | pass |
| Wild Area: sprint, jump, camera, bike, six weathers, four hours, spawn, catch, XP and level-up, evolution | pass |
| Barrow raid with three partners, shield, final catch | pass |
| Mossgate: steward, challenge room, walk-out, captain match with Surge | pass (the puzzle itself is skipped here and tested separately) |
| Save, reload the page, continue: party, bag, money, crests and position identical | pass |
| `PLAY.bat` started from another folder, serves the game | pass |

## Bugs

| # | Found | Bug | State |
|---|---|---|---|
| 1 | integration | Surge sky faded in by itself a second after boot | fixed (`environment.js`) |
| 2 | integration | HUD could read a missing quest target | fixed (`hud.js`) |
| 3 | integration | Light beams and flames could go black at edges (powers of negative numbers) | fixed in 6 shaders |
| 4 | art review | Fainted creatures sank into or floated above the ground | fixed: the animator now measures each body and rests it on the ground |
| 5 | art review | Bird wings cut through the body in flight; seated people sank; long tails dug into the ground in attacks | fixed (`animator.js`) |
| 6 | playthrough | 243 ms hitch in the first battle | improved: shader logs are no longer read in release builds; to be re-measured |
| 7 | tour | Camera can sit inside a cart or hut after a teleport | open |
| 8 | tour | Snow falls but never settles on grass | open |
| 9 | tour | Barrow crystals glow flat yellow, with no facets | open |
| 10 | tour | Player's neck shows as jagged white points under the hair from behind | open |
| 11 | tour | Village and lane draw 2.6 to 2.7 M triangles (budget 2.5 M) | open |
| 12 | player | Shops and healing places were not on the map or compass and had no clear sign | fixed: red heart and teal bag over the doors, on the compass and the map; painted boards and a signpost in Brasswick (`services.js`) |
| 13 | player | Trainers challenged from 8.5 m away at once | fixed: 4.5 m (4 m in the challenge rooms), a narrower view, about a second's look first, and 6 seconds of peace after a match (`npcs.js`) |

## Blind critique scores (three critics, shuffled and unlabelled)

| Round | Lighting | Colour | Cel shading | UI | Models | Environment | Clarity | All |
|---|---|---|---|---|---|---|---|---|
| References | 7.32 | 7.57 | 7.15 | 6.43 | 7.77 | 7.00 | 7.19 | 7.28 |
| Ours, round 1 | 6.64 | 6.97 | 6.43 | 7.03 | 6.02 | 6.82 | 6.23 | 6.59 |

## Performance readings (1600×900, High)

| When | Scene | Average fps | 99th percentile frame | Worst frame | Draw calls | Triangles |
|---|---|---|---|---|---|---|
| 16:12 | Title | 143 | 7.1 ms | 21 ms | 259 | 1.51 M |
| 16:12 | Prologue and doorstep | 142 | 13.8 ms | 42 ms | 360 | 2.61 M |
| 16:12 | Village on foot | 130 | 20.8 ms | 49 ms | 312 | 2.39 M |
| 16:12 | Starter choice and first match | 136 | 14.0 ms | 243 ms | 322 | 2.64 M |
| 16:18 | Wold: sprint, all weathers, all hours | 144 | 7.2 ms | 14 ms | 425 | 2.76 M |
| 16:18 | Wold by bike | 142 | 7.2 ms | 35 ms | 478 | 2.96 M |
| 16:23 | Barrow raid, start to finish | 142 | 7.2 ms | 139 ms | 235 | 1.65 M |
| 16:27 | Captain match with Surge | 143 | 7.1 ms | 111 ms | 429 | 3.40 M |
| 16:25 | Brasswick on foot | 144 | 7.1 ms | 8 ms | 337 | 2.44 M |
| 16:10 | Tour of 17 places (other tests running) | 122 to 144, quay 68 | | | 155 to 389 | 1.1 to 2.7 M |

A new "Keep it smooth" setting (on by default) trims drawing resolution in small steps if play drops below 50 fps.
