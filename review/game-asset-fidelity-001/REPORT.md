# GAME-ASSET-FIDELITY-001 · rack, chassis and GPU kit

Owner: Fable (visual direction). Release owner: Dot. Branch `game-asset-fidelity-001`, on top of `189c5ab` (the materials head that went live as `8f02cf5`). Not merged, not published.

The kit is five models built to measure, a small helper module that joins them by named anchors, and tests that measure the models. **Nothing in the game loads the kit yet**: this milestone is the kit and its proof, not its placement in the data halls.

![The kit standing in the campus yard, drawn by the game](shots/14-in-game.png)

*The kit in the real game (High, day, dry), put there by the in-game test: the 19 inch rack on the left, the Open Rack on the right, the hero for scale. The racks under the canopy are the ones the game has today.*

## What is in it

| File in `cms/cast` | What it is | Triangles | Size |
|---|---|---:|---:|
| `kit-rack-eia.glb` | 19 inch EIA-310 rack, 42 units, square-hole rails front and rear, power strip | 5,564 | 431 KB |
| `kit-rack-orv3.glb` | 21 inch Open Rack V3 frame, 44 units, slotted posts, rear busbar | 1,132 | 95 KB |
| `kit-chassis-4u-eia.glb` | 4U GPU chassis with ears, ear bolts, handles, slide rails and four AC supplies | 2,480 | 189 KB |
| `kit-chassis-4u-orv3.glb` | 4U GPU chassis for the Open Rack: latches, ledges and a busbar clip | 2,090 | 157 KB |
| `kit-gpu-fhfl.glb` | Full-height, double-width card, 267 mm long | 142 | 13 KB |
| `kit.js` | The kit's numbers and the snap helpers (`mount`, `seat`, `snap`, `refusal`, `anchors`) | | 6 KB |
| `source/kit-rack-gpu.blend` | Source, every part in its own collection (not published by the Studio build) | | 199 KB |

884 KB and 11,408 triangles for the five models. They carry no pictures: colour is per vertex, through two materials (`kit_matte`, `kit_metal`), so there is no texture to license and nothing to add to the texture ledger beyond their names. Positions are plain 32-bit floats with no compression extension, so the game's existing loader reads them as it is.

`tools/td_kit.py` builds all of it from the numbers written at its top: `blender --background --factory-startup --python tools/td_kit.py`. It runs in a Blender process of its own and opens no existing file. Two builds in a row gave byte-identical models (Blender 5.3.0).

## How the two mountings differ

| | 19 inch, EIA-310 | 21 inch, Open Rack V3 |
|---|---|---|
| Unit | 44.45 mm (1.75 in) | 48 mm |
| What holds the gear | Two pairs of rails with three square holes per unit | Posts with one latch slot per unit, and ledges |
| How a chassis fixes | Ears bolted to the front rails (eight bolts), slide rails to the rear rails | Rests on two ledges, a latch each side hooks a post slot |
| Width of the gear | 482.6 mm panel, 438 mm body through a 450.85 mm opening | 533.4 mm body in a 538 mm bay |
| Power | Four AC supplies in each chassis, fed from a power strip | One busbar up the rear centre; each chassis ends in a clip that meets it |
| 4U in this rack | 177.8 mm | 192 mm (the same 174 mm body, 18 mm to spare) |

`kit.js` will not mount one kind in the other: `mount()` throws with the reason, for example "ORv3 gear does not mount in an EIA-310 rack". The physical reasons are checked too: the 21 inch body is wider than the 19 inch opening, and 19 inch ears reach nothing in a 21 inch bay.

## Pictures

Drawn by `tools/td-kit-shots.cjs` from `viewer.html` on the RTX 4070. The page loads the models with the game's loader, joins them with `kit.js` and lights them with the game's sky, so each picture is also a loading test. Its exposure is its own; picture 14 above is the game's look.

| | |
|---|---|
| ![](shots/01-racks-front.png) Both racks from the front | ![](shots/02-racks-rear.png) Both from the rear |
| ![](shots/03-eia-mount.png) EIA mounting: square holes, ears, bolts | ![](shots/04-orv3-mount.png) ORv3 mounting: slots and latches |
| ![](shots/05-eia-side-cutaway.png) EIA rack, side panels off, front on the left | ![](shots/06-orv3-busbar.png) ORv3 busbar and clips, side panels off |
| ![](shots/07-chassis-eia-front.png) EIA chassis, front | ![](shots/08-chassis-eia-rear.png) EIA chassis, rear |
| ![](shots/09-chassis-eia-cutaway.png) EIA chassis, cover off | ![](shots/12-chassis-orv3-cutaway.png) ORv3 chassis, cover off |
| ![](shots/10-chassis-orv3-front.png) ORv3 chassis, front | ![](shots/11-chassis-orv3-rear.png) ORv3 chassis, rear |
| ![](shots/13-gpu.png) The card | |

To turn the models yourself: serve the repository root with any static server and open `review/game-asset-fidelity-001/viewer.html`. Drag to turn, wheel to zoom.

## Dimension record

Millimetres. "Standard" is a figure from the named standard; "vendor" is from a maker's published sheet; "modelled" is a choice made for this kit and is not a standard figure.

### 19 inch rack

| Dimension | Value | From |
|---|---:|---|
| Unit | 44.45 | Standard (EIA-310) |
| Holes in each unit, above its bottom | 6.35, 22.225, 38.1 | Standard (spacing 15.875, 15.875, 12.7) |
| Hole centres, side to side | 465.12 | Standard |
| Panel width | 482.6 | Standard (19 in) |
| Opening between rails | 450.85 | The figure usually quoted (17.75 in). The standard asks for 450 or more; I did not confirm 450.85 against its text |
| Square hole | 9.5 | The usual cage-nut hole |
| Frame, width × depth × height | 600 × 1200 × 2000 | Modelled: a common 42U enclosure |
| Units | 42, the first 66.55 above the floor | Modelled |
| Front rail face behind the frame front | 100 | Modelled |
| Front rail face to rear rail face | 736.6 (29 in) | Modelled; real racks let you set this |

### Open Rack V3

| Dimension | Value | From |
|---|---:|---|
| Unit | 48 | Standard (Open Rack) |
| Frame, width × depth × height | 600 × 1068 × 2286 | Vendor sheets for ORv3 frames |
| Units | 44 | Vendor sheets; the first is 87 above the floor (modelled) |
| Clear bay between posts | 538 | Modelled to pass 21 inch (533.4) gear; not confirmed against the specification |
| Latch slot | 13 × 24, one per unit in each post | Modelled |
| Busbar | Rear centre, contact plane 800 behind the post fronts, two bars 4 to 14 each side of centre | Position at the rear centre is the specification's; the figures are modelled |

### 4U chassis

| Dimension | 19 inch | 21 inch | From |
|---|---:|---:|---|
| Pitch it takes | 177.8 | 192 | Standard (four units) |
| Body, width × height × depth | 438 × 174 × 800 | 533.4 × 174 × 770 | The 174 mm body is the brief's; widths follow the standards; depths are modelled on 8-GPU 4U servers |
| Front panel | 482.6 × 177.0 | none | Standard width; four units less 0.8 clearance |
| Ear holes above its bottom | 6.35, 38.1, 139.7, 171.45 | none | First and third hole of its lowest and highest unit |
| Sheet thickness | 1.2 | 1.2 | Modelled |
| **Usable inside, measured** | **435.6 × 171.6 × 797.6** | **531.0 × 171.6 × 767.6** | Measured by the validator with rays, wall to wall |
| Card positions | 8 at 40.64 pitch | 8 at 40.64 pitch | Two PCIe slots each |
| **Clear length for a card, measured** | **386.8** | **358.8** | Measured from the rear panel forward to the first obstruction; a full-length card needs 312 |
| Clear height above the card seat, measured | 121.7 | 121.7 | The bracket needs 114.9 |
| Slide rails reach | a rear rail 736.6 behind the front | | Matches the rack |
| Busbar clip reaches | | 800 behind the post fronts | Matches the rack |

### Card

| Dimension | Value | From |
|---|---:|---|
| Height with contacts | 111.15 | Standard (PCIe full height) |
| Length | 267 | Modelled (10.5 in); the full-length limit is 312 |
| Thickness | 39, in two slots of 20.32 | Standard slot pitch |
| Bracket | 120 long, tab 11.43 folded outward | Standard bracket |

### Where the figures come from

- EIA-310 / IEC 60297: [racksolutions.com, EIA-310 definition](https://www.racksolutions.com/news/data-center-optimization/eia-310-definition/), [Vertiv, not all 19-inch racks are created equal](https://www.vertiv.com/en-us/about/news-and-insights/articles/educational-articles/not-all-19-inch-racks-are-created-equal/), [CyberPower, what is EIA-310](https://www.cyberpowersystems.com/faqs/what-is-eia-310/).
- Open Rack V3: [Open Compute Project, Open Rack base specification version 3](https://opencompute.org/documents/open-rack-base-specification-version-3-pdf), [Open Rack V3 contribution family](https://www.opencompute.org/contribution-family/openrack-v3/), [Rittal Open Rack V3 on the OCP marketplace](https://www.opencompute.org/products/440/rittal-open-rack-v3-orv3), [Gigabyte DO22-ST0](https://www.gigabyte.com/Enterprise/Data-Center/DO22-ST0-rev-100).
- PCI Express card sizes: [Altium, PCIe edge cards](https://resources.altium.com/p/pcb-design-and-pinout-pcie-edge-cards).

These are the pages the figures were taken from or checked against. I did not read the text of EIA-310 or IEC 60297 themselves, which are sold, nor the whole Open Rack specification.

## Snap anchors

Each model carries empty nodes named `snap_*`. Two parts join by putting one anchor exactly on another; `kit.js` does it and keeps the child under the anchor, so a chassis moved to another unit takes its cards with it.

| Part | Anchors |
|---|---|
| EIA rack | `snap_u01` to `snap_u42` (bottom of each unit, on the front rail face), `snap_rear` (rear rail face) |
| ORv3 rack | `snap_ou01` to `snap_ou44` (bottom of each unit, on the post fronts), `snap_busbar` |
| EIA chassis | `snap_mount` (its origin), `snap_gpu1` to `snap_gpu8`, `snap_rail_rear` |
| ORv3 chassis | `snap_mount`, `snap_gpu1` to `snap_gpu8`, `snap_busbar` |
| Card | `snap_mount` (outer face of its bracket, at the seat) |

Pieces that can be left out: `part_sides` (rack side panels), `part_cover` (chassis cover), `part_bolts` (the ear bolts, for a chassis shown on a bench). Every model's root also carries its own numbers, so a tool can read them without `kit.js`.

## Checks

All run on this branch at its head.

**`node cms/rampage/tests/kit.test.mjs`: 14 passed.** No browser. Each file is read by the game's loader (`cms/cast/loader.js`) and measured with rays:

1. The five files are the ones the build recorded (SHA-256), within their triangle and size budgets, with no pictures and no extensions.
2. Each loads, carries the numbers `kit.js` states, exactly the anchors it should, and faces +Z in metres.
3. Outer sizes match.
4. EIA rack: 42 units at 44.45; all 504 holes are open and the webs between them are solid; hole 9.5 square, centres 465.12, opening 450.85, rails 736.6 apart.
5. EIA chassis at units 1, 5, 9, 20 and 39: every ear hole lines up with a rail hole and carries a bolt, nothing cuts through a rail, the body passes the opening, the slide rails end on the rear rails, stacked panels leave 0.8 mm, positions off the rack are refused.
6. ORv3 rack: 44 units at 48; a slot in each post at every unit; bay 538; busbar bars where stated, past every unit.
7. ORv3 chassis at units 1, 5, 9, 20 and 41: body passes the bay, latch hooks stand in slots and not in steel, the clip meets the busbar, nothing passes the busbar plane.
8. The two mountings refuse each other, with reasons.
9. and 10. Eight cards in each chassis: air between neighbours, inside the walls and under the cover, brackets closing the rear openings, tabs on the lip, contacts in the connectors, and the clear length measured.
11. and 12. Inside of each chassis measured against the numbers it carries.
13. Cover and side panels are pieces of their own and what is under them is open when they are left out.
14. Snapping holds in a rack that has been moved and turned.

**`node cms/rampage/tests/kit.test.cjs`: 4 passed, on the RTX 4070.** The real game page, opened as a new player gets it (High, day, dry, no material layers):

1. The game itself fetches nothing of the kit.
2. The game's loader fetches the five models over HTTP (14 ms from this machine); two racks, six chassis and 48 cards join by their anchors; the wrong chassis is refused.
3. The game's renderer draws them: 137 meshes, 27,222 triangles (54,444 with the shadow pass), 274 more draw calls, 2 new shaders, first frame about 0.1 s, no shader error.
4. Taken out again, the scene draws what it drew before and the game goes on.

The other tests of the game still pass here: surfaces 9, look 18, textures 7, gamepad 6, gear 7, missions 6, save checkpoint 5, and both ledger checks.

## Known limits

- **Not in the game yet.** Placing racks in the data halls means editing `cms/rampage/rampage.js`, which another agent is working in. That is the next step and needs agreeing first.
- **Draw calls.** Joined from parts, one rack with three chassis and 24 cards is about 68 draw calls a pass. That is fine for a few racks in a close-up and too many for rows of them. A row needs a populated rack merged into one mesh, or the cards drawn as instances. Not done.
- No simpler versions for distance, no pieces for the game's demolition, no cables, doors, labels or unit numbers (those would need pictures).
- Plates with holes (rails, ears, post faces, panel skins, brackets) are sheets without thickness, drawn on both sides. Edge-on they have no thickness to see.
- The slide rails and the ORv3 ledges belong to the chassis model, not to the rack.
- The card is generic, not any maker's, and is cooled by the chassis fans.
- The figures marked "modelled" above are choices. Two I would like confirmed against the standards' own text: the 450.85 mm EIA opening and the ORv3 bay width and busbar position.
- The in-game test ran on High on the desktop card. I did not run the kit on Low or Medium, or on a touch device.
- If this branch is merged, the Studio build will carry six more files in `cast/` (891 KB) that no page fetches.

## Rollback

Nothing outside the kit refers to it. Reverting the branch's commits, or not merging it, leaves the game exactly as `189c5ab`. The only files it changes that it did not add are `cms/rampage/TEXTURES.md` and `TEXTURES.json`, which gain the five model names in the list of models without pictures.

## Next

1. Agree the `rampage.js` placement with the pause-menu work in progress, then stand the racks in one data hall as a first scene, with a before and after picture.
2. A merged, populated rack for rows, and a simpler version for distance.
3. Labels and unit numbers as one small shared picture, recorded in the texture ledger.
