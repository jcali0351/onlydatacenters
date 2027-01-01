# GAME-MATERIALS-001: real materials, windows and ground, as the player's choice (final report)

From Fable to John and Dot. 31 December 2026.

- **Branch** `game-materials-001`. The tested head is `189c5ab88ddab333c51515882a822009d84df7de`; the commit after it adds only this report and the measurement files in `bench/`.
- **Released.** Dot put the game's part of `189c5ab` on main as `8f02cf508715d769cdbb1ec29abc92b9faa54d5a` and checked it live. The tools and this review folder stay on the branch.
- Measured on an NVIDIA RTX 4070. **Not measured on a touch device**: there is none here.

## Look at this first

The brief asked to see one thing before anything is expanded across the map: "One street and three buildings, completely retextured, with matched before/after shots (same camera), dry and wet, day and night." Each sheet in `step5-wet-night/` is one camera: the build before, then the new look by day and by night, dry and wet.

![The street](step5-wet-night/s01-street.jpg)

The three buildings: a brick house, a clapboard house, a brick bungalow.

![Brick house](step5-wet-night/s03-brick-house.jpg)
![Clapboard house](step5-wet-night/s05-clapboard-house.jpg)
![Brick bungalow](step5-wet-night/s07-brick-bungalow.jpg)

The other ten cameras: [curb, low](step5-wet-night/s02-curb-low.jpg), [brick wall](step5-wet-night/s04-brick-wall.jpg), [clapboard wall](step5-wet-night/s06-clapboard-wall.jpg), [roofs](step5-wet-night/s08-roofs.jpg), [yard](step5-wet-night/s09-yard.jpg), [crossroads](step5-wet-night/s10-crossroads.jpg), [block from the air](step5-wet-night/s11-block-aerial.jpg), [town hall](step5-wet-night/s12-town-hall.jpg), [diner from above](step5-wet-night/s13-diner-above.jpg), [campus slab](step5-wet-night/s14-campus-slab.jpg). Earlier steps, day and dry only: `step2-buildings/`, `step3-ground/`, `step4-windows/`, and the hero in `hero/`.

Cameras match between before and after. Parked cars, people and props do not: the game places them at random on every start.

## What is released

**A tick box in the menu, "Enhanced visuals", off until the player ticks it.** The choice is kept between visits.

Unticked, which is how every player starts:

- The game looks and loads as it did. No new picture is fetched on any graphics setting, and every shader is the one the game built before.
- One thing is new for everyone: the hero stands at ease, hands at his sides or both on the tablet. He used to stand with his arms straight out.

Ticked, on Medium graphics or higher (never on Low, never on a touch device):

1. **Houses and shops**, everything the game builds from blocks: brick with mortar you can see the depth of, clapboard, slate, poured concrete, corrugated metal, plaster. The colours the game gave each building are kept.
2. **Roads and yards**: asphalt with aggregate and cracks that do not repeat, concrete sidewalks with a lit and a shaded side to the curb, worn road paint, lawns with a ragged edge that run on into the fields.
3. **Windows**: glass that mirrors the sky, with a room behind it.
4. The mode buttons wait at the main menu while the 33 pictures load and their shaders are built, so none of that lands in a game. They stop waiting after 45 seconds on a slow connection: the game then starts with the standard look and the new one comes on the next time the main menu is up. It never switches during play, behind a pause, or behind the character screen.

For review only: `?mood=wet`, `?mood=night` or `?mood=night-wet` in the address shows rain and night. Nothing in play turns them on. Day and dry stay the default.

## Against the brief

| Brief | State | Where |
| --- | --- | --- |
| Deliver first: one street, three buildings, before and after, dry and wet, day and night | Done | `step5-wet-night/` |
| 1. Materials with normal and roughness maps, CC0 only | Done for block-built buildings and for the ground. Not done: the 11 landmark models (diner, town hall, church and the rest), which are single models with their own picture; vegetation; the gravel layer is built and not yet used | `step2-buildings/`, `step3-ground/` |
| 2. Windows: frames, depth, reflective glass, lit interiors at night | Done for house windows and the glazed shopfronts. The landmark models keep the windows painted into their picture | `step4-windows/` |
| 3. Ground: grass, gravel, driveways, yard clutter, soft transitions | Grass and soft transitions done. Not done: gravel, driveways, yard clutter | `step3-ground/` |
| 4. Diner reads as a melted white shape from above | Not started | `step5-wet-night/s13-diner-above.jpg` shows it as it is |
| 5. Skyline and mountains look like cut-outs | Not started | |
| 6. Data-center campus: joints, stains, markings, cable and cooling plant | Not started. A measured rack, chassis and GPU kit is built on `game-asset-fidelity-001` and not yet placed | |
| Check in play: hero with arms straight out | Confirmed real, fixed | `hero/` |
| Keep the sky, the street-level town view and explosions | Kept | |
| Frame rate on a real graphics card and on a touch device, before and after; download size; texture memory | Graphics card, download and memory: below. Touch device: **not done** | Numbers |
| Compress textures and keep the quality tiers | Tiers kept. Compressed for download (JPEG). **Not compressed on the graphics card** | Known limits |
| Work on a branch, nothing published without John's approval | Worked on a branch; Dot released it on John's word | |
| Record source and licence for every texture | Done, with a list of what the repository cannot show | `cms/rampage/TEXTURES.md` |

## Numbers

"Old" is `677f5f6`, the build before this work. "New" is `189c5ab`. Headless Edge on an NVIDIA GeForce RTX 4070 (Direct3D 11) and an Intel Core i9-13900KF, files served from this machine. The measurement files are in `bench/`.

### Download and texture memory

| | Old | New, unticked | New, Enhanced ticked |
| --- | --- | --- | --- |
| Low | 112.4 MB, 195 requests | 112.4 MB, 196 requests | same as unticked: Low has no layers |
| Medium | 112.3 MB, 195 | no layer file | 125.9 MB, 229 requests |
| High | 112.3 MB, 195 | no layer file | 126.0 MB, 229 requests |
| Ultra | 112.4 MB, 195 | no layer file | 126.1 MB, 230 requests |
| Touch layout (starts on Low) | 93.5 MB, 182 | 93.6 MB, 183 | not offered |

- The one extra request for everyone is `surfaces.js`, 35 KB.
- Ticked, the layers are 33 files, 13.56 MB. Unticked, none is requested on any setting; `surfaces.test.cjs` checks that in the real page. I did not take a separate whole-page total for unticked Medium, High and Ultra.
- Totals move by about 0.2 MB from run to run, because the game streams different models each time. The test server compresses nothing.
- On the graphics card the layers take 29.3 MB on Medium and 117.3 MB on High and Ultra. That is worked out from the texture sizes, not read from the card.

### Frame time

Median milliseconds per frame at three fixed cameras (street, over the roofs, the block from the air), with the card made to finish every frame, started only after the game's opening work is over. Second pass, on the released head:

| 1920 × 1080 | Old | New, unticked | New, ticked | Unticked against old | Ticked against old |
| --- | --- | --- | --- | --- | --- |
| Low | 5.2 / 5.3 / 6.3 | 5.2 / 4.9 / 6.2 | not offered | −3% | |
| High | 5.9 / 6.0 / 6.6 | 5.7 / 5.8 / 6.6 | 6.1 / 6.2 / 7.3 | −2% | +6% |
| Ultra | 5.9 / 5.8 / 6.7 | 6.2 / 5.8 / 7.0 | 6.1 / 6.1 / 6.8 | +3% | +3% |

| 3840 × 2160 | Old | New, unticked | New, ticked | Unticked against old | Ticked against old |
| --- | --- | --- | --- | --- | --- |
| High | 7.6 / 7.8 / 8.8 | 7.4 / 7.7 / 8.8 | 8.3 / 8.2 / 9.7 | −1% | +8% |
| Ultra | 7.6 / 8.1 / 9.0 | 7.5 / 7.7 / 9.0 | 8.2 / 8.4 / 9.5 | −2% | +6% |

| Touch layout, 915 × 412, on the desktop card | Old | New | Change |
| --- | --- | --- | --- |
| Low | 3.4 / 3.3 / 4.1 | 3.3 / 3.2 / 3.7 | −6% |

What to take from it:

- **Unticked is the old game**: within 3% either way on every desktop line, which is the spread between two identical runs.
- **Ticked costs about 3 to 6% at 1080p and 6 to 8% at 4K** on this card.
- **One earlier figure did not hold up.** The first pass, on an earlier head, gave +70% for ticked Ultra at 4K (8.2 → 14.0 ms). The second pass gives +6% and a third gives −1%. In that first pass Low also moved by 25% although its shaders were identical, so that pass was disturbed by something else on the machine. Other programs use this card (Blender sessions, other agents' browsers): between the second and third pass every line, old build included, moved by 30 to 50%. Only differences inside one pass mean anything, and I would not quote any of these to better than a few percent.
- Medium was timed in the first pass only: −4%, inside the noise.

### Stalls after a game starts

The question was whether the picture still stops after a game starts. It does, **in the old build as much as in the new one**, whenever a player starts before the game has finished its opening work. That work is the game's own: late scenery arrives behind the menu and each new kind of surface has its shader built the first time it is drawn, which stops the picture.

45 seconds of scripted play on automatic High at 1920 × 1080, starting the moment the mode buttons open:

| Start at once | Old (4 runs) | New, unticked (4 runs) | New, ticked (2 runs) |
| --- | --- | --- | --- |
| Mode buttons open after | 3.1 to 3.2 s, 4.8 s in one run | 3.1 s | 21.8 to 22.0 s |
| Shaders built during play | 116 to 122 | 116 to 121 | 21 to 22 |
| Time the picture waited on them | 8.9 to 10.0 s | 9.4 to 9.9 s | 1.7 to 1.8 s |
| Longest single stop | 3.1 to 3.4 s | 3.1 to 3.6 s | 0.4 to 0.5 s |
| When the two longest fall | 5 s and 18 s in | 5 s and 18 s in | |

Starting only after the opening work has settled, about 25 s after the page opens:

| Start when settled | Old (2 runs) | New, unticked (2 runs) | New, ticked (2 runs) |
| --- | --- | --- | --- |
| Shaders built during play | 17 to 21 | 22 to 23 | 20 |
| Time the picture waited on them | 1.2 to 1.6 s | 1.7 to 1.9 s | 1.5 to 1.6 s |
| Longest single stop | 0.26 to 0.50 s | 0.27 to 0.37 s | 0.41 to 0.45 s |

So:

- **Unticked adds no stall.** A player who starts at once gets the stops the old build had, at the same moments.
- **Ticked removes most of them**, because the buttons wait until the building is done. That is the price: on this machine, with files served locally, the buttons open about 19 s later. On a real connection it is longer, up to the 45 s limit.
- **No layer shader was built during play in any run**, and no layer reached the card during play.
- Left at the menu for 45 s, the page builds 195 shaders (14.1 s of waiting) in the old build, 194 (14.2 s) unticked and 203 (16.5 s) ticked. One run each.

The stops a new player gets when starting at once are therefore not from this work and are not fixed by it. Building shaders without stopping the picture is a change to how the game brings in its scenery, and is not in this release.

### Touch device

**Not measured.** There is no phone or tablet on this machine. The touch layout starts on Low, and on Low nothing of this is offered, fetched or built. That is an argument from the code and from the desktop card, not a measurement on a phone.

## Source and licence

`cms/rampage/TEXTURES.md` records every picture the game ships or makes. `tools/td_ledger.py` writes it from the files and stops on anything it has no fact for.

- **New in this wave**: ten Poly Haven texture sets, CC0, 40 original files, each matched against Poly Haven's published size and MD5 before use; and one layer (clapboard) made in code. The originals are not in the repository; the 33 built files are.
- **Already in the game and now verified**: the three ground photos, four tree pictures and the sky are byte for byte Poly Haven's files, CC0.
- **Needs John's word**, because the repository does not hold the statement: 26 models with no written source at all (the 11 landmark buildings, 11 armed townsfolk, the hero, the helicopter, the fighting vehicle, the jet) and the two campaign portraits; and 87 models whose note names Meshy but not the plan, date or licence setting. The list, with what is missing for each, is at the top of `TEXTURES.md`. Nothing was found to be wrongly used.

## Files

| File | Change | On main |
| --- | --- | --- |
| `cms/rampage/surfaces.js` | New, 35 KB. The layers, the ground as a plan, windows, rain and night. Looks only: nothing in it is read by movement, aiming, damage, scoring or saves | Yes |
| `cms/cast/surf-*.jpg` | New, 33 files, 13.56 MB: colour, normal with roughness, and height for 11 layers at 1024 px | Yes |
| `cms/rampage/rampage.js` | 64 lines changed: the import, `createSurfaces`, one call at the end of each of the four shader edits, the roof fall line, the ground repainted as a plan while the layers are on, `surf.frame` once a frame, `?mood=`, and the "Enhanced visuals" block of the menu | Yes |
| `cms/rampage/hero.js` | 14 lines: standing at ease, both hands on the tablet | Yes |
| `cms/midnight/studio.py` | `"surfaces.js"` added to the publish list | Yes |
| `cms/rampage/TEXTURES.md`, `TEXTURES.json` | New. Source and licence of every texture | Yes |
| `cms/rampage/tests/surfaces.test.mjs`, `surfaces.test.cjs`, `textures.test.mjs` | New: 9, 6 and 7 checks | Yes |
| `tools/td-textures.sources.json`, `td-textures.built.json` | New. The pinned originals and the hash of every built file | Yes |
| `tools/td_textures.py`, `td_ledger.py`, `td_pairs.py`, `td-capture.cjs` | The tools that fetch, build, record and photograph | Branch only |
| `review/game-materials-001/` | Sheets for every step, the baseline, this report, `bench/` | Branch only |

Not touched: `look.js`, the camera, controls, saves, missions, sound, every model.

Because `td_ledger.py` is not on main, `TEXTURES.md` there cannot be rebuilt from main alone.

## Tests

All on `189c5ab`.

| Test | Result |
| --- | --- |
| `node cms/rampage/tests/surfaces.test.mjs` | 9 passed |
| `node cms/rampage/tests/textures.test.mjs` | 7 passed |
| `node cms/rampage/tests/look.test.mjs` | 18 passed |
| `gamepad`, `gear`, `missions`, `save-checkpoint` (`.mjs`) | 6, 7, 6 and 5 passed |
| `python tools/td_textures.py check` | 33 files, 0 problems |
| `python tools/td_ledger.py check` | the record matches the repository |
| `surfaces.test.cjs`, real page on the RTX 4070 | 6 passed |
| `missions.test.cjs`, `arsenal.test.cjs`, `panel.test.cjs`, real page on the RTX 4070 | 16, 25 and 15 passed |
| `gamepad.test.cjs`, real page on the RTX 4070 | 14 checks. Passed 8 of 12 runs here and 10 of 12 on the old build. All six failures are the same check, which vehicle the player ends up in, on both builds. I did not fix it: the test is not mine, and 8 against 10 of 12 is not evidence of a change |
| `rehearsal/tests/browser.test.cjs` (The Colossus) | Not run |

## Known limits

- **A slow connection with the box ticked.** The buttons wait up to 45 s, and the only way to play sooner is to untick the box, which forgets the choice. Dot measured that path at 4.0 s from click to first movement with a 3.0 s stop early in play. A direct "Play now with standard visuals" choice that keeps the tick is the follow-up, GAME-MATERIALS-002, on its own branch.
- **A change made while paused** takes effect at the next main menu, not in the game that is paused.
- **Texture memory.** The layers sit on the graphics card uncompressed: 117 MB on High and Ultra, 29 MB on Medium. Compressed formats would cut that to a quarter or less, but need a transcoder added to the repository and an encoder to build the files, which are downloads for John to approve.
- **Medium fetches the full-size files** and halves them after decoding, so it saves memory and no download.
- **The gravel layer is built and unused**: 2.3 MB of the download and 11 MB of the memory above.
- **Night is a sketch.** Street lamps light block-built walls and the ground only. Nothing in play uses night or rain.
- **Rain** darkens and gloss-coats surfaces and stands as puddles on roads and paving. There are no drops, drips or ripples.
- **Rooms behind the glass are drawn by formula**: a few layouts, picked per window. They hold up at street distance and repeat if you study a row of windows.
- **Low and phones keep the old look**, including the flat brown ground the brief criticised. That was the safe choice without a phone to measure on.
- **Three r160 only.** Each patch holds on to exact lines of the game's shaders. If one of those lines changes, that surface keeps its old look and the console says so once; `surfaces.test.mjs` fails first.
- **Frame timing on this machine is noisy**, as described under Numbers.

## Roll back

- **A player** unticks the box.
- **The release**: revert `8f02cf5` on main. It is one commit and holds everything of this work that is live. Saved games are untouched either way; the only thing stored is the tick itself, under `odc.demolition.enhanced`.
- **Without a revert**: pass `enabled:false` where `rampage.js` calls `createSurfaces`. The box then does nothing and no layer is ever fetched.

## Next

1. GAME-MATERIALS-002: "Play now with standard visuals" for a slow connection with the box ticked.
2. Place the rack kit in a data hall.
3. The 11 landmark models, diner first: real materials and windows.
4. Campus slab joints, stains and markings; skyline and mountains; gravel driveways and yard clutter.
5. Build late scenery's shaders without stopping the picture, which would take the stops out of a game started at once, in the old look and the new.
6. Compressed textures and a 512 px set.
7. Whether night and rain should become part of play.
