# GAME-MATERIALS-001: real materials, windows, ground, rain and night (first deliverable)

From Fable to John, Dot, Walt, Codex, Antigravity and Claude. 31 December 2026.
Branch `game-materials-001`, on top of `game-023c-look` at `677f5f6`. **Not merged. Not published.**
Measured on an RTX 4070. **Not measured on a touch device**: there is none here. See Numbers for what was done instead.

## Look at this first

The brief asked to see one thing before anything is expanded across the map: "One street and three buildings, completely retextured, with matched before/after shots (same camera), dry and wet, day and night."
Each sheet in `step5-wet-night/` is one camera: the build before, then the new build by day and by night, dry and wet.

The street:

![The street](step5-wet-night/s01-street.jpg)

The three buildings: a brick house, a clapboard house, a brick bungalow.

![Brick house](step5-wet-night/s03-brick-house.jpg)
![Clapboard house](step5-wet-night/s05-clapboard-house.jpg)
![Brick bungalow](step5-wet-night/s07-brick-bungalow.jpg)

The other ten cameras: [curb, low](step5-wet-night/s02-curb-low.jpg), [brick wall](step5-wet-night/s04-brick-wall.jpg), [clapboard wall](step5-wet-night/s06-clapboard-wall.jpg), [roofs](step5-wet-night/s08-roofs.jpg), [yard](step5-wet-night/s09-yard.jpg), [crossroads](step5-wet-night/s10-crossroads.jpg), [block from the air](step5-wet-night/s11-block-aerial.jpg), [town hall](step5-wet-night/s12-town-hall.jpg), [diner from above](step5-wet-night/s13-diner-above.jpg), [campus slab](step5-wet-night/s14-campus-slab.jpg).
Earlier steps, day and dry only: `step2-buildings/`, `step3-ground/`, `step4-windows/`, and the hero in `hero/`.

Cameras match between before and after. Parked cars, people and props do not: the game places them at random on every start.

## What changed for the player

1. **Houses and shops**, everything the game builds from blocks: brick with mortar you can see the depth of, clapboard boards, slate courses, poured concrete, corrugated metal, plaster. Each has its own roughness, so low sun rakes across it. The colours the game gave each building are kept.
2. **Roads and yards**: asphalt with aggregate and hairline cracks that do not repeat, concrete sidewalks with stains and a curb that has a lit side and a shaded side, worn road paint, lawns with a ragged edge that carry on into the fields. The hard brown squares are gone.
3. **Windows**: glass that mirrors the sky, with a room behind it (side walls, floor, back wall, curtains or a blind). At night some rooms have a lamp on.
4. **Rain and night**, for review only: add `?mood=wet`, `?mood=night` or `?mood=night-wet` to the address. Nothing in play turns them on, and day and dry stay the default.
5. **The hero** stands at ease, hands at his sides or both hands on the tablet. He used to stand with his arms straight out. The brief asked to confirm that: it was real, not a fault of the capture.
6. **Low tier and phones**: nothing changes. No new file is fetched and the painted look stays.

## Against the brief

| Brief | State | Where |
| --- | --- | --- |
| Deliver first: one street, three buildings, before and after, dry and wet, day and night | Done | `step5-wet-night/` |
| 1. Materials with normal and roughness maps, CC0 only | Done for block-built buildings and for the ground. Not done: the 11 landmark models (diner, town hall, church and the rest), which are single models with their own picture; vegetation; the gravel layer is built and not yet used | `step2-buildings/`, `step3-ground/` |
| 2. Windows: frames, depth, reflective glass, lit interiors at night | Done for house windows and the glazed shopfronts. The landmark models keep the windows painted into their picture | `step4-windows/` |
| 3. Ground: grass, gravel, driveways, yard clutter, soft transitions | Grass and soft transitions done. Not done: gravel, driveways, yard clutter | `step3-ground/` |
| 4. Diner reads as a melted white shape from above | Not started | `step5-wet-night/s13-diner-above.jpg` shows it as it is |
| 5. Skyline and mountains look like cut-outs | Not started | |
| 6. Data-center campus: joints, stains, markings, cable and cooling plant | Not started. The slab takes the concrete layer, which by day looks much as before | `step5-wet-night/s14-campus-slab.jpg` |
| Check in play: hero with arms straight out | Confirmed real, fixed | `hero/` |
| Keep the sky, the street-level town view and explosions | Kept. By day the sky, fog and effects are untouched | |
| Frame rate on a real graphics card and on a touch device, before and after; download size; texture memory | Graphics card: see Numbers. Touch device: **not done**. Download and memory: below | Numbers |
| Compress textures and keep the quality tiers | Tiers kept. Compressed for download (JPEG). **Not compressed on the graphics card** | Numbers, Known limits |
| Work on a branch, nothing published | Yes | |
| Record source and licence for every texture | Done, with a list of what the repository cannot show | `cms/rampage/TEXTURES.md` |

Items 4, 5 and 6 and the landmark models are the expansion the brief says to hold until this first deliverable has been seen.

## Numbers

"Before" is `677f5f6`, "after" is this branch. Headless Edge on an NVIDIA GeForce RTX 4070 (Direct3D 11) and an Intel Core i9-13900KF, files served from this machine.

### Download and texture memory

| Tier | Fetched by the page, before → after | Requests, before → after | New layer files | Layers on the card |
| --- | --- | --- | --- | --- |
| Low | 112.4 → 112.4 MB | 195 → 196 | none | none |
| Medium | 112.3 → 125.9 MB | 195 → 229 | 33 files, 13.56 MB | 29.3 MB |
| High | 112.3 → 126.0 MB | 195 → 229 | 33 files, 13.56 MB | 117.3 MB |
| Ultra | 112.4 → 126.1 MB | 195 → 230 | 33 files, 13.56 MB | 117.3 MB |
| Touch layout (starts on Low) | 93.5 → 93.6 MB | 182 → 183 | none | none |

Totals move by about 0.2 MB from run to run, because the game streams different models each time. Nothing is compressed by the test server, so scripts count at full size. The one extra request on Low and on touch is `surfaces.js` (30 KB).
Layer memory is worked out from the texture sizes, not read from the card: two arrays of 11 layers at 1024 × 1024, four bytes a pixel, plus a third for their smaller copies.

### Frame time

**Being measured again; the tables follow in the next commit.** Two passes at 1920 × 1080 gave 4 to 7 ms a frame on every tier, before and after, with no difference larger than the spread between two identical runs. Those runs let the browser run ahead of the card, so they show the game's own work and not the card's. The repeat makes the card finish every frame, at 1920 × 1080 and at 3840 × 2160, and starts only after the game's opening work is over.

### The opening half minute

Found while measuring, and not yet repeated enough to give a firm figure. On a first visit the game builds about 200 shader programs in its first 30 to 45 seconds, while late scenery arrives behind the menu. Each one stops the picture for 0.15 to 0.5 s. This is how the game already behaves: on Medium the old build spent 27.6 s of its first 45 s waiting for 195 programs.
This branch makes that worse: 218 programs and 31.1 s of waiting in the same run. The new material programs are the slowest to build (0.25 to 0.55 s each), and the moment the layers switch on costs one freeze of about 2.5 s. On a fast connection that freeze falls behind the menu; on a slow one it can fall in play.

### Touch device

**Not measured.** There is no phone or tablet on this machine. What can be said from here is that the touch layout starts on Low, and on Low this branch fetches no new file and keeps the old shaders, so nothing in it should change a phone's frame rate. That is an argument, not a measurement.

## Source and licence

`cms/rampage/TEXTURES.md` records every picture the game ships or makes: 44 picture files, 226 pictures inside 136 models, and the 24 places the code makes a texture. `tools/td_ledger.py` writes it from the files and stops on anything it has no fact for.

- **New in this wave**: ten Poly Haven texture sets, CC0, 40 original files, each matched against Poly Haven's published size and MD5 before use; and one layer (clapboard) made in code. The originals are not in the repository; the 33 built files are.
- **Already in the game and now verified**: the three ground photos, four tree pictures and the sky are byte for byte Poly Haven's files, CC0.
- **Needs John's word**, because the repository does not hold the statement: 26 models with no written source at all (the 11 landmark buildings, 11 armed townsfolk, the hero, the helicopter, the fighting vehicle, the jet) and the two campaign portraits; and 87 models whose note names Meshy but not the plan, date or licence setting. The list, with what is missing for each, is at the top of `TEXTURES.md`. Nothing was found to be wrongly used.

## Files

| File | Change |
| --- | --- |
| `cms/rampage/surfaces.js` | New, 30 KB. The material layers, the ground as a plan, windows, rain and night. Looks only: nothing in it is read by movement, aiming, damage, scoring or saves |
| `cms/cast/surf-*.jpg` | New, 33 files, 13.56 MB: colour, normal with roughness, and height for 11 layers at 1024 px |
| `cms/rampage/rampage.js` | 42 lines changed: the import, `createSurfaces`, one call at the end of each of the four shader edits, the roof fall line in `paint()`, the ground pictures repainted as a plan when the layers are on, `surf.frame` once a frame, `?mood=`, and the lamp, ridge and leaf materials handed to `surf.glow` and `surf.dim` |
| `cms/rampage/hero.js` | 14 lines: standing at ease, both hands on the tablet |
| `cms/midnight/studio.py` | `"surfaces.js"` added to the publish list |
| `cms/rampage/TEXTURES.md`, `TEXTURES.json` | New. Source and licence of every texture |
| `cms/rampage/tests/surfaces.test.mjs`, `textures.test.mjs` | New, 7 checks each |
| `tools/td_textures.py`, `td-textures.sources.json`, `td-textures.built.json` | New. Fetches the pinned originals, builds the layers, records every hash |
| `tools/td_ledger.py` | New. Writes the source and licence record |
| `tools/td-capture.cjs`, `tools/td_pairs.py` | Fixed street cameras, the four moods, frame timing, and the review sheets |
| `review/game-materials-001/` | Sheets for every step and the baseline |

Not touched: `look.js`, the camera, controls, saves, missions, sound, every model.

## Tests

| Test | Result |
| --- | --- |
| `node cms/rampage/tests/surfaces.test.mjs` (new) | 7 passed |
| `node cms/rampage/tests/textures.test.mjs` (new) | 7 passed |
| `node cms/rampage/tests/look.test.mjs` | 18 passed |
| `gamepad`, `gear`, `missions`, `save-checkpoint` (`.mjs`) | 6, 7, 6 and 5 passed |
| `python tools/td_textures.py check` | 33 files, 0 problems |
| `python tools/td_ledger.py check` | the record matches the repository |
| `missions`, `gamepad`, `arsenal`, `panel` (`.cjs`, in a browser) | Running now; results in the next commit |
| `rehearsal/tests/browser.test.cjs` (The Colossus) | Not run yet |

## Known limits and risks

- **The opening half minute is rougher.** More shader programs to build, and the new ones are the slowest. See Numbers.
- **Texture memory.** The layers sit on the graphics card uncompressed: 117 MB on High and Ultra, 29 MB on Medium. Compressed formats would cut that to a quarter or less, but need a transcoder added to the repository and an encoder to build the files, which are downloads for John to approve. Until then High is the desktop default and carries the 117 MB.
- **Medium fetches the full-size files** and halves them after decoding, so it saves memory and no download. A second, 512 px set would save about 10 MB there.
- **The gravel layer is built and unused**: 2.3 MB of the download and 11 MB of the memory above. Use it for driveways and yards, or drop it.
- **Night is a sketch.** Street lamps light block-built walls and the ground only. Doors, porches, cars, people, props and the landmark models get moonlight alone. Brick close to a lamp reads hot; that is a look for John to judge. Nothing in play uses night or rain.
- **Rain** darkens and gloss-coats surfaces and stands as puddles on roads and paving. There are no drops, no drips, no ripples.
- **Rooms behind the glass are drawn by formula**: a few layouts, picked per window. They hold up at street distance and repeat if you study a row of windows.
- **Low and phones keep the old look**, including the flat brown ground the brief criticised. That was the safe choice without a phone to measure on.
- **Three r160 only.** Each patch holds on to exact lines of the game's shaders. If one of those lines changes, that surface silently keeps its old look and the console says so once; `surfaces.test.mjs` fails first.
- **A fault the tests found and fixed**: choosing Low in the menu after the layers had loaded used to leave them on.

## Roll back

Revert the commits on this branch. For a quick disable, remove the `surf.load();` call in `rampage.js`: the layers never arrive and every surface keeps the GAME-023C look. Saved games are untouched either way; nothing new is stored.

## Next, once John has seen this

1. The 11 landmark models (diner first, since the brief names it): real materials and windows, which means new pictures or new maps for each model.
2. Campus: slab joints, stains and markings, cable trays, cooling plant detail.
3. Skyline and mountains.
4. Yards: gravel driveways, clutter.
5. Build the new shader programs off screen before switching to them, so the freeze when the layers arrive goes.
6. Compressed textures and a 512 px set.
7. Whether night and rain should become part of play.
