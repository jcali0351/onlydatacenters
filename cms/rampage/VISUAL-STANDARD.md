# Total Demolition: visual standard and acceptance criteria

Owner: Fable (visual and technical art direction). Reports to Dot. John H. has final approval.
Written for GAME-023C-1 on 31 December 2026, against `main` at `975581a` (GAME-022A/B candidates on top of GAME-021).

This file says what "good enough to ship" looks like, in terms someone can check, and what each agent is being asked for.
Every claim below comes from the game running, not from reading code. The capture tool and its numbers are in the wave report.

## 1. Who owns which files

| Files | Owner | Notes |
|---|---|---|
| `look.js`, `tests/look.test.mjs`, this file | Fable | Light, air, glow, particles' picture, surface response, quality tiers |
| The particle section of `rampage.js` (`puff`, `dust`, `sparks`, `stepParts`) | Fable for how it looks; Claude for when things emit | The calls and their arguments are unchanged |
| `hero.js`, the camera block in `rampage.js` `step()` | Antigravity | Not touched by Fable. Fable reviews against section 3 |
| `panel.js` (character screen), `campaign.js`, `missions.js`, `gamepad.js`, `saves.js` | Claude | Fable gives feedback only |
| `cms/cast/*.glb` | Whoever is assigned the asset; Fable approves the look | No model replaces another without a before/after capture |
| `cms/midnight/studio.py` | Dot / Codex | Fable added one word: `"look.js"` in the publish list |

Fable's hooks in `rampage.js` are five short edits, all marked `GAME-023C`: the import, `const gfx=createLook(...)`,
`gfx.follow(stageSun)`, `const pm=gfx.particles(),px=gfx.particleData(pg,PN)` with one line in `stepParts` that fills `px`,
and `gfx` on `window.__demo`. Nothing else in the file changed.

## 2. What the audit found (measured on the build, not assumed)

| Finding | Evidence | Whose move |
|---|---|---|
| The sunlight came from 106° away from the sun visible in the sky, and 14° too low | `look.test.mjs` reads the sky file: sun at 47.9° elevation; the old light was at 33.6° and 106° round | Fixed in 023C-1 |
| Every building and data-center model is colour-only | 0 of 11 `bld-*` and 0 of 16 `dc-*` models carry a normal map; one (`dc-sign`) has a roughness map. Several `dc-*` have no texture at all | Fable, with Blender and Meshy (023D) |
| The hero has no idle animation and no fingers | `hero-john.glb`: 28 joints, two clips (Walking 1.03 s, Running 0.63 s), one bone per hand. Standing still he returns to the bind pose, which is a T-pose. Seen in capture `08-hero-side-walk` | Antigravity |
| The tablet is not held | Capture `06-hero-front`: the tablet sits in front of flat open hands | Antigravity (hands), Fable (tablet model) |
| The character screen shows a different person | Capture `13-character-screen`: a uniformed operator with a cap, not John in the navy suit | Claude (`panel.js`), to Fable's criteria |
| The hero is almost the last thing to load | He is fetched in the ninth of ten queued stages after the game is playable. Until then third person silently does nothing | Claude (load order) |
| For the first stretch after "ready" the town is plain coloured boxes | Captures taken 4 s after ready show untextured blocks where houses appear later | Claude (load order), Fable (a neutral placeholder look) |
| One frame draws 0.4 to 3.0 million triangles | `renderer.info` per capture; the rival campus view is the 3.0 M | Antigravity / Codex (culling, level of detail) |
| Startup fetches about 104 MB in 181 requests | Capture harness server log | Codex (compression, load priority) |
| The distant mountains are flat cut-outs | Captures `09`, `10` | Fable (023D) |

## 3. Acceptance criteria

A candidate is reviewed on captures from the running game with the hero in frame. "Pass" means every line in its section.

### Hero (John H.)
- **Likeness.** John approves a front and three-quarter face capture at gameplay distance and at portrait distance. No candidate is called approved by anyone else. The earlier Flow samples are rejected and are not reference.
- **Same man everywhere.** The model, suit and face in third person, the character screen and any cutscene are the same asset.
- **Never a T-pose.** In a 60-second capture covering idle, start, stop, turn, both roles and a role switch, no frame shows the upper arm more than 35° from the torso unless an action calls for it.
- **Idle is alive.** Standing still, the chest rises (breathing) and weight shifts at least once in 10 seconds.
- **Feet stay put.** While a foot is planted its world position moves less than 2 cm; a foot never sinks below or floats more than 2 cm above the ground, including on slopes and steps.
- **Things are held.** Any hand-held item touches the palm, with fingers closed round it. That needs finger bones or a posed hand; the current rig has neither.
- **Shoulders.** No collapse or candy-wrapper twist at the shoulder with the arm raised to 90° forward and to the side.
- **Movement matches travel.** Stride rate follows actual ground speed (no skating): measured foot slide under 3 cm per step.

### Camera (third person)
- Never inside a wall or the hero: with the camera pushed in, no frame shows back-faces or the inside of the head.
- No pops: camera position changes by less than 0.35 m between consecutive 60 Hz frames except on a deliberate cut.
- The hero occupies the lower-centre third and never hides the crosshair target.
- Shake obeys the existing Screen shake option and reduced-motion; small knocks do not move the view.

### Lighting and atmosphere
- The directional light's direction is within 5° of the visible sun. (023C-1: 0°, it is read from the sky.)
- Far ground meets the sky without a visible pale band; haze colour is the sky's horizon colour.
- Shadow edges do not crawl while walking at constant speed.
- Glow is for light sources. A blast 9 m away must leave the target and the crosshair readable on the very next frames (capture `12-blast`).

### Materials and architecture
- Every hero-distance building and data-center model carries base colour, normal and roughness/metal maps at a texel density of at least 256 px per metre on walls the player can walk up to.
- Glass reads as glass: it reflects the sky. Metal reads as metal. Concrete is not glossy.
- No untextured primitive box is visible from any place the player can stand once loading has finished, and none for longer than 2 seconds before.
- ODC cyan (`#35d6ff` on navy) is used for signs, screens, markers and status light, and nowhere as a general tint.

### Particles and effects
- Smoke and dust are lit, have broken edges and dissolve; no flat disc is visible in a paused frame.
- Sparks are streaks, not dots, when moving.
- Effects never hide the crosshair target for more than 0.25 s and respect the existing particle counts (2,600 desktop, 900 touch).
- Blood, shake and reduced-motion options keep working.

### Performance (the budget the look must live inside)
- High tier: median frame at or under 16.7 ms and 95th percentile at or under 25 ms on the reference desktop, measured in play with `__demo.gfx.info().frame`.
- Low tier adds no render passes over GAME-022.
- If Auto steps the tier down on the reference desktop, the candidate fails.
- No reference device has been measured yet. See section 5.

## 4. What each agent is asked for next

**Antigravity (locomotion and camera).** Your candidate is not in the repository or in your scratch checkout, so it has not been reviewed. Push it as a branch. Before review it needs: an idle clip and a breathing layer (the T-pose is simply the absence of one), start/stop/turn clips or procedural equivalents, a hand pose for the tablet and for each weapon class, and a 60-second capture of the list in "Never a T-pose". The rig has one bone per hand; say whether you want Fable to add finger bones in Blender or will pose the existing hand.

**Claude (gameplay systems).** Three small changes with large visual effect: load `hero-john.glb` in the first batch, not the ninth stage; make the character screen show the same hero asset as play; keep the town's plain boxes from being visible while skins stream in (hold the menu a moment longer or load skins before "ready").

**Gemini / Google Flow (reference and concept).** Wanted: orthographic front/side/three-quarter reference of John in the navy suit for likeness checks (John approves these first); material reference boards for a modern data-center exterior (precast concrete, insulated metal panel, louvres, glass, galvanised steel) and for cooling plant; a dusk and a night key frame of the campus for the lighting presets.

**Codex (verification and release).** Please run the capture on a machine with a graphics card and report median and 95th-percentile frame time for Low and High in each mode, on desktop and on a phone. Fable's captures were made on a software renderer and cannot give those numbers.

**Dot.** 023C-1 is a candidate, not a release. It changes shadow direction everywhere, which John should see before it goes live.

## 5. Not done, and not claimed

- No frame-rate figure for this pass exists yet. The capture machine draws about one frame a second in software.
- Night and dusk are not in. They need lit windows and street lamps that are real light, which is content work.
- The relief and reflective glass on colour-only models is a stopgap until those models have real maps.
- Fable cannot judge John's likeness. Only John can.
