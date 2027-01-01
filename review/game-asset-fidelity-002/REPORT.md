# Rack room: Data hall A's server room stands in the measured kit racks

GAME-ASSET-FIDELITY-002, standalone. For Dot (release owner) and John (art direction).

## What it is

In Total Demolition, the server room of Data hall A has 22 painted rack blocks. On a desktop at Medium, High or Ultra
they are now shown as 88 measured ORv3 racks from KIT-001, four to a block, each filled with 11 chassis and 88 cards.
The front row faces the doors, the back row turns its back to it, so the aisle between them is the hot aisle.

On Low and on touch devices nothing changes and nothing is fetched. The kit itself is not touched.

## Branch and scope

- Branch `game-asset-fidelity-002-standalone`, cut from main `0c0f622`. It holds no MAT-002 file.
- Not pushed to main, not published.
- Commits: `f3efc94` the rows module, `b0ad0cf` the placement, `af3e078` detail where the player looks and all the work
  at the main menu, `bb05668` the pictures, `e2f9104` the walking check, then this report.

| file | change against `0c0f622` | ships |
|---|---|---|
| `cms/cast/kit-rows.js` | new, 22,293 bytes | yes, with the rest of `cms/cast` |
| `cms/rampage/rampage.js` | +46 −2: the `racks` block, one call in the frame loop, one entry in `__demo` | yes |
| `cms/rampage/tests/kit-rows.test.mjs` | new, 7 checks in Node | no |
| `cms/rampage/tests/kit-rows.test.cjs` | new, 7 checks in the real game | no |
| `cms/rampage/tests/kit.test.cjs` | opens the game with `racks=0`, so it still tests the kit alone | no |
| `review/game-asset-fidelity-002/` | this report and the pictures | no |

The Workbench lines in `rampage.js` are as they were (`mBench` appears 6 times on main and 6 times here), and no
`tech-race-*` file is touched. The three kit models are the ones already live.

## Pictures

Real frames of the game on the RTX 4070 at 1920×1080, High, `?calm`. Left with `?racks=0` (the painted blocks, as on
main), right with the racks.

- [pairs-1.jpg](pairs-1.jpg): from the door, front of a bay, fronts at an angle, end of the rows.
- [pairs-2.jpg](pairs-2.jpg): in the aisle, middle of the aisle, rear of a bay, from outside the room.

## Same collision, same aisles

The racks are a picture laid over the game's own blocks. Nothing about the blocks changes.

- The town has 19,364 chunks with and without the racks. The 22 blocks are still the game's chunks, 2.5 × 2.3 × 0.95 m,
  still solid.
- Walking with the real keys, the player is stopped at the same place with and without the racks: before a bay at z âˆ’68.337 with racks and âˆ’68.336 without,
  the same between two bays, and the aisle is walked freely either way.
- Breaking a block takes its four racks with it and scores as it always did. Starting over stands them again.
- The rows and the aisle are where they were: rows at z −69.2 and −71.9, aisle centre at z −70.55.

## The drawn versions

A full room of real kit parts would be 3,222,384 triangles in 20,768 draws. The room is drawn instead from three versions
of one rack, made in the browser from the kit files, in five instanced meshes.

| version | triangles a rack | what it keeps |
|---|---|---|
| near | 10,176 front or 14,774 rear | every face of the end the player can see, 80 mm deep, closed by a dark sheet |
| mid | 2,138 front or 3,810 rear | faces of 400 mm² and more, the status lights, and a sheet in the colour of what was left out |
| far | 54 | one face for each chassis end in its average colour |

Only the end of a rack that faces the player is drawn. The racks cast their shadow through four plain boxes each
(48 triangles), not through the drawn versions.

| graphics | near | mid | most triangles a walk through the room draws | draws |
|---|---|---|---|---|
| Low, touch | painted blocks, as before | | 0 | 0 |
| Medium | 6 racks within 4 m | 16 within 10 m | 153,168 | at most 10 |
| High | 12 within 6 m | 32 within 16 m | 301,584 | at most 10 |
| Ultra | 18 within 8 m | 52 within 22 m | 465,024 | at most 10 |

Racks the camera cannot see wear the far version and take no place, so the detail goes where the player looks. A rack
keeps its version against a challenger 12% nearer and stays in the reckoning a few degrees past the edge of the view,
so a trembling aim changes nothing (tested over 120 aims at three places: no rack changes version).

## Frames and draw calls

RTX 4070, 1920×1080, frame rate uncapped, `?calm`. Each figure is the mean over 3 seconds of frames.

High, before and after, each from its own load of the game:

| where the player stands | draws before | after | triangles before | after | racks near / mid / far | rack triangles | ms a frame before | after |
|---|---|---|---|---|---|---|---|---|
| at the door | 63 | 72 | 476,841 | 632,429 | 5 / 32 / 51 | 147,130 | 4.05 | 4.43 |
| front of a bay, close | 61 | 70 | 466,632 | 673,510 | 12 / 18 / 58 | 198,422 | 3.87 | 4.08 |
| fronts at an angle | 78 | 89 | 672,876 | 918,120 | 12 / 32 / 44 | 236,794 | 4.14 | 4.22 |
| end of the rows | 131 | 134 | 1,140,437 | 1,274,551 | 12 / 32 / 44 | 239,720 | 4.97 | 4.73 |
| in the aisle | 164 | 164 | 1,700,393 | 1,869,757 | 12 / 32 / 44 | 301,584 | 5.25 | 5.02 |
| middle of the aisle | 152 | 156 | 1,517,577 | 1,749,672 | 12 / 28 / 48 | 286,560 | 5.10 | 4.82 |
| rear of a bay, close | 298 | 303 | 3,147,139 | 3,295,567 | 8 / 0 / 80 | 122,512 | 5.97 | 5.61 |
| outside the room | 73 | 75 | 615,865 | 607,077 | 0 / 0 / 88 | 4,752 | 4.51 | 4.45 |

Two loads of the town differ a little by themselves (the crowd, passing cars), which is why some rows show fewer
triangles or less time with the racks. The exact cost is the second table: the same page, the same frame, racks drawn
against racks hidden.

| graphics | draws added | triangles added | ms a frame added, mean of the eight views | range over the views |
|---|---|---|---|---|
| Medium | 3 to 9 | 13,200 to 161,616 | +0.06 | −0.10 to +0.24 |
| High | 3 to 11 | 13,200 to 310,032 | +0.09 | −0.05 to +0.17 |
| Ultra | 5 to 12 | 100,340 to 473,472 | +0.01 | −0.26 to +0.22 |

The added draws and triangles include the shadow boxes. On frames of 4 to 6 ms the racks cost a quarter of a
millisecond at most in any view, which is inside the noise of the measurement.

## What it costs at the main menu, once

Everything happens at the main menu and nowhere else. A game asks for nothing, builds nothing and sends nothing new to
the card; it only chooses which version each rack wears.

| | |
|---|---|
| asked for | after the rest of the scenery is in: `kit-rows.js` 22,293 bytes, `kit.js` 6,576, three models 271,348. 300,217 bytes in all |
| making the versions | 130 to 172 ms of work, in slices with a frame drawn between them; longest slice 31 to 46 ms |
| shaders | 2 programs, one for each number of lights the game has; 181 to 261 ms in the background, the picture does not stop |
| the switch itself | 8 to 10 ms, no shader built in it |
| on the card | 3.22 MB of vertex and instance data |

If a game begins before the racks are ready, that whole game keeps the painted blocks and asks for nothing. The room
changes at the next main menu. Pausing is not the main menu.

In a game, the rack materials have the same shader programs at the end as at the menu (tested on High: the set of
program ids is equal). Worst gap between two frames in the 1.5 seconds after arriving at each place, High:

| | door | front close | fronts angled | row end | aisle | aisle middle | rear close | outside |
|---|---|---|---|---|---|---|---|---|
| painted blocks | 34.6 | 8.1 | 8.4 | 12.5 | 9.0 | 11.8 | 441.6 | 11.5 |
| racks | 34.4 | 12.0 | 10.1 | 9.3 | 8.2 | 13.7 | 456.5 | 17.3 |

The 0.45 s gap at the rear of the room is there with and without the racks: the game builds two shaders of its own at
that first sight. See "Finding" below.

## Art notes, for John

1. The fronts are the gain: from the door and along the rows the room now reads as bays of real racks, with chassis,
   handles and status lights under the blue cap strips.
2. The hot aisle is darker than it was. The painted blocks had lit windows all the way down; a real rack's equipment
   sits back between the cabinet sides, so down the aisle you see cabinet edges, and the status lights reflect light
   but do not give any. The rear of a bay seen square on is good.
3. Proposed next, as its own small step: status lights that glow, in the rows module, at no extra draw. Lighting the
   aisle itself is a lighting step and should follow the fix in "Finding", because it changes the number of lights.

## Known limits

- A rack is 6 to 7 cm deeper than its block at the front and at the rear. The player is stopped by the block.
- All 88 racks are the same, fully filled.
- From the door side, the back row is hidden by the front row but still takes mid places.
- The vent grid of a chassis is in the near version only, so on High it goes at 6 m.
- `textures.test.mjs` fails on main and here at its last check, because main does not have `tools/td_ledger.py`.
  Not part of this change.

## Finding: the game has two numbers of lights

The gun's flash light hangs on the player's hand, and the hand is hidden at the main menu and in a vehicle. So the
picture has 3 point lights there and 4 on foot. three.js builds a separate shader for each number of lights, so a
shader warmed at the menu is built again the first time its material is seen on foot.

- The rack shaders showed it: until both were built at the menu, each rack material got a second program in play,
  differing from the first only in the number of point lights.
- The game's own materials show it in the table above (0.45 s at the rear of the room, 2 programs, racks or not).

This is my lead for the held MAT-002 gap. It is not proven for it yet. Next step: paired traces of main and the
candidate, and a fix only if the traces show it.

## Checks

On the RTX 4070 (Edge, ANGLE on Direct3D 11), against this branch:

| test | result |
|---|---|
| `kit-rows.test.cjs` (the room in the real game, real clicks and keys) | 7 passed |
| `kit.test.cjs` | 4 passed |
| `surfaces.test.cjs` | 6 passed |
| `gamepad.test.cjs` | 14 passed |
| `missions.test.cjs` | 16 passed |
| `panel.test.cjs` | 15 passed |
| `arsenal.test.cjs` | 25 passed in 3 runs of 4; see below |

The one `arsenal` run that failed stopped at its first check: the shotgun did not drop its target. That check
fires nine pellets with a random spread at 14 m in the town centre, in a game started at once, so the room still
had its painted blocks. Main's build passed it 3 times of 3 in the same hour. I read it as chance in the test, but
I have not proved it.

In Node: `kit-rows` 7 passed, `kit` 14, `look` 18, `surfaces` 9, `gamepad` 6, `gear` 7, `missions` 6,
`save-checkpoint` 5, `tech-race-adapter` 8, `tech-race-kit-bridge` 6. `textures` fails as on main (see above).

Not measured: a touch device in the hand (the racks are off there and nothing is fetched, which is tested in phone
mode), and a slow connection for the 300 KB asked at the menu.

## Rollback

- For one session: add `?racks=0` to the address.
- For good: take `cms/rampage/rampage.js` from `0c0f622`. `kit-rows.js` is then never asked for and can stay or go.
