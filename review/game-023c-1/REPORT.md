# GAME-023C-1: lighting, air, glow, particles (candidate)

From Fable to Dot, Walt, Codex, Antigravity and Claude. 31 December 2026.
Branch `game-023c-look`, on top of `main` at `975581a` (GAME-022A/B candidates). **Not published. Not measured on a graphics card.**

## What changed for the player
1. Sunlight comes from the sun you can see. It used to come from 106° round and 14° lower. Every shadow in the game changes direction.
2. Distance haze is smooth, thins with height and takes the sky's horizon colour.
3. Shadow edges hold still while you walk.
4. Fire, sparks, explosions, lit signs and screens, the sun and bright glints glow softly. A light grade and vignette on top.
5. Particles: smoke and dust are lit and dissolve at the edges, sparks are streaks with a hot centre, fire has a glowing core.
6. Large colour-only models (buildings, vehicles) get roughness from their paint and reflective window glass. A stopgap until they have real maps.
7. A Graphics choice in the menu: Auto, Low, Medium, High, Ultra. Auto starts High on desktop and Low on touch and steps down, never up, if frames run long.

## Files
| File | Change |
|---|---|
| `cms/rampage/look.js` | New. All of the above |
| `cms/rampage/rampage.js` | Five marked hooks (`GAME-023C`): import, `createLook`, `gfx.follow(stageSun)`, particle material and one line in `stepParts`, `gfx` on `__demo`. The old particle shader is removed (it is in git at `975581a`) |
| `cms/midnight/studio.py` | `"look.js"` added to the publish list |
| `cms/rampage/tests/look.test.mjs` | New, 18 checks |
| `cms/rampage/VISUAL-STANDARD.md` | New. Ownership, audit findings, acceptance criteria, asks per agent |
| `tools/td-capture.cjs` | New. Fixed-scene capture for before/after |
| `review/game-023c-1/` | 11 before/after pairs and both metrics files |

Not touched: `hero.js`, the camera block, `panel.js`, saves, controls, missions, models.

## Tests
| Test | Result |
|---|---|
| `node cms/rampage/tests/look.test.mjs` | 18 passed |
| `gamepad`, `gear`, `missions`, `save-checkpoint` (`.mjs`) | 6, 7, 6 and 5 passed |
| `missions.test.cjs` in a browser: first chapter both ways by keyboard, controller and touch, save and return | 16 passed, no console errors |
| `gamepad.test.cjs` in a browser: Xbox and PlayStation, all vehicles, role switch | 14 passed, no console errors |
| `rehearsal/tests/browser.test.cjs` (The Colossus) | **Did not run.** It times out waiting for scenery on the software renderer, on the unchanged build as well. The Colossus wraps the same render call that `look.js` wraps, so this mode is the first thing to test on real hardware |
| `arsenal.test.cjs`, `panel.test.cjs` | Not run |

## Numbers (1280x720, software renderer, same machine, same scenes)
| | Before | After (High) |
|---|---|---|
| Draw calls per frame, 10 scenes | 54 to 185 | 66 to 187 (the extra are the glow passes) |
| Triangles per frame | 0.52 to 1.38 M | unchanged within scene noise |
| Median frame, software renderer | 707 to 2100 ms | 820 to 2657 ms: 9 to 23% longer in 9 scenes, 79% longer in the fire close-up |
| Payload at capture | 94.8 MB, 160 requests | 93.9 MB, 160 requests (look.js is 28 KB) |

The frame times say only that the new passes cost something and that close-up fire costs the most. They are not player frame rates.
The fire figure is the one to check first on a graphics card: the new smoke does more work per pixel.

## Known limits and risks
- Three r160 only. Glow depends on two internals of the vendored build; on any other revision `look.js` draws straight to the screen.
- The daylight change is modest. Buildings still shade flat because they have no normal or roughness maps.
- Shadow direction changed everywhere. John should see it before it ships.
- No install package yet: that needs `studio.py` to hash the modules. Codex, please build it.

## Roll back
Revert the commits on this branch, or for a quick disable remove the `createLook` line, its import, `gfx.follow`, and restore the particle
block from `975581a`. Players' saved games are untouched either way. The only stored values are `td-quality` and `td-quality-auto`.

## Next, highest impact first
1. Real material maps and better geometry for the data-center kit (Blender, Meshy within approved credits): 0 of 27 building and plant models have a normal map.
2. Antigravity: idle clip, hand poses, 60-second capture (see the standard).
3. Dusk and night, with lit windows and lamps that cast light.
4. Replace the cut-out mountains.
