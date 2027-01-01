# GAME-STEADY-LIGHTS-001 — a shader built once is the one the game keeps using

Report for Dot (release owner) and John. Branch `game-steady-lights-001`, on main `c741f10`.
Nothing of MAT-002 is in it. Nothing is published by me.

## What it is

On a slow connection the game froze for one to two seconds at three moments: at the first frame of a game on foot, when the sky
arrived, and when the vehicles arrived. Each time the cause was the same. three.js builds a separate shader for each number of
lights in the picture and for a picture with or without a sky light, and the game changed both while it was running. Every
material in view then built its shader again, all in one frame.

This branch keeps both constant from the first frame, so nothing is built twice. What is left is the first sight of scenery
that has just arrived.

Measured on the RTX 4070, live main against this branch:

| | main | this branch |
|---|---|---|
| 2 Mbps, desktop, game started 30 s after the menu opens: worst gap | 1,024 ms | 325 ms |
| the same: shaders built after the click | 13 (987 ms) | 2 (29 ms) |
| 2 Mbps, desktop, 5.5 minutes of play begun at once: worst gap | 1,843 ms | 428 ms |
| the same: shaders built again for a material that had one | 35 | 0 |
| 2 Mbps, phone mode, game started 30 s after the menu opens: worst gap | 864 ms | 243 ms |
| 2 Mbps, phone mode, play begun at once: the stall when the sky arrives (two pairs) | 1,137 · 1,185 ms | 102 · 117 ms |
| the same watch: the first sight of a group of props 218 s in, which this branch does not change | 1,020 ms | 749 ms |
| local speed, desktop: shader programs once everything is loaded | 194 | 96 |
| local speed, desktop: the last shader is built | 30 s after opening | 20 s after opening |
| frame time, desktop, 1920 × 1080 and 3840 × 2160 | 5.5 to 5.9 ms | 5.6 to 5.9 ms |

## Branch and scope

| | |
|---|---|
| branch | `game-steady-lights-001` |
| base | main `c741f10` (Tech Race 010), merged in at `103bdcb`. Main moved three times while this was measured (`60dd5c6`, `42c2e63`, `c741f10`), each time with Workbench files and the Studio list only and none of the files below, and was merged in each time. The 2 Mbps pairs were measured on main `f8f55b6` and `60dd5c6`, whose game files are those of `c741f10` |
| game files changed | `cms/rampage/rampage.js` (+16 −3 lines, +1,918 bytes), `cms/rampage/vehicles.js` (+3 −1 lines, +262 bytes) |
| record changed | `cms/rampage/TEXTURES.json`, `cms/rampage/TEXTURES.md`: the one texture this adds, made in code, is on the texture record |
| tests changed | `cms/rampage/tests/lights.test.cjs` (new), `cms/rampage/tests/kit-rows.test.cjs` (+6 −2) |
| tool added | `tools/td_ledger.py`, which writes the texture record; main did not have it. Not a game file |
| not touched | `arsenal.js` and every weapon, `look.js`, `surfaces.js`, `gamepad.js`, `cast/kit-rows.js` and the room's placement and collision, every `tech-race-*` file, `#mBench` (6 in `rampage.js`, as on main), saves, missions |
| new assets, downloads, paid calls | none |
| MAT-002 | not in this branch; `game-materials-002` is as it was on the remote, at `bfa2c8c` |

The four changes:

1. **A dark light stands in for the gun's flash light** while the hand is hidden (`rampage.js`, 2 lines). The flash light hangs on
   the player's hand, and the hand is hidden at the main menu and in a vehicle, so a game on foot had one point light more than
   the menu. The stand-in is visible exactly when the hand is not. Desktop only.
2. **The cab lamp is in the scene from start-up**, dark until someone sits inside (`vehicles.js`: the same line, moved out of the
   function that runs when the vehicle models arrive). Same light, same colour and range, same rule for when it is lit. Desktop
   only, as before: a phone has no cab lamp.
3. **A black sky light stands in until the real sky arrives** (`rampage.js`, 2 lines, and 1 where the real sky is put in). It is
   a 768 × 1,024 one-byte texture, 0.75 MB on the card, freed when the real sky is in. It lights nothing. Desktop and touch.
4. **Data hall A's room builds its shaders for the lights the picture has** (`rampage.js`, 3 lines in the room's block). It built
   two for each rack material, one for each number of lights. On a desktop it now builds one.

`?steady=0` puts both stand-ins away on any device: the game is then as it was, except that the cab lamp is there from the start.
`?steady=1` asks for the stand-in light on touch, where it is off unless asked for (see "Touch").

### Point lights a frame counts

| | loading screen | menu, before the vehicles are in | menu, vehicles in | in a vehicle | on foot |
|---|---|---|---|---|---|
| desktop, main | 3 | 2 | 3 | 3 | 4 (3 until the vehicles are in) |
| desktop, this branch | 4 | 4 | 4 | 4 | 4 |
| touch, main and this branch | 2 | 1 | 1 | 1 | 2 |
| touch, this branch with `?steady=1` | 2 | 2 | 2 | 2 | 2 |

## Paired runs at 2 Mbps

How they were made: the browser's own network limit at 2 Mbps with 40 ms delay, a fresh profile for every run (nothing cached),
Edge headless on the RTX 4070 (Direct3D 11), the mode button clicked by the mouse (tapped in phone mode), W held down. Campaign,
which starts on foot. One run at a time on the card. Every frame gap and every shader build is logged. The harness is
`tools/slow.cjs`; each run's record is in `runs/`.

Main is `f8f55b6` here and the branch is `1be426a`, which is that main plus the four changes. The second phone watch alone is on
main `60dd5c6` and the branch at `538aa71`.

### Desktop, 1920 × 1080, automatic quality (High)

| build | click after the menu opened | click to first movement | worst gap in 15 s | shaders built after the click | built again for a material that had one | shader programs at the end | run |
|---|---|---|---|---|---|---|---|
| main | 30 s | 1,109 ms | **1,024 ms** | 13 (987 ms) | 15, all "point lights 2 → 3" | 84 | `runs/f8f55b6/main-desk-30` |
| this branch | 30 s | 187 ms | **325 ms** | 2 (29 ms) | 0 | 42 | `runs/f8f55b6/fix-desk-30` |

### Phone mode, 844 × 390 at two pixels a point, Low quality

The browser's touch mode on this PC, not a phone: the numbers show what is built, not how long a phone takes over it.

| build | tap after the menu opened | tap to first movement | worst gap in 15 s | shaders built after the tap | built again for a material that had one | shader programs at the end | run |
|---|---|---|---|---|---|---|---|
| main | 30 s | 978 ms | **864 ms** | 17 (1,034 ms) | 19, all "point lights 1 → 2" | 77 | `runs/f8f55b6/main-phone-30` |
| this branch | 30 s | 251 ms | **243 ms** | 6 (373 ms) | 5 | 49 | `runs/f8f55b6/fix-phone-30` |
| this branch with `?steady=1` | 30 s | 189 ms | **218 ms** | 4 (252 ms) | 0 | 35 | `runs/f8f55b6/fix-phone-30-steady` |

A phone's lights are not changed, yet most of its stall goes. The reason is the stand-in sky. Main builds its shaders behind the
loading screen without a sky, and builds them all again when the sky comes; the branch builds them once.

### A long game on a desktop: what arrives during play

The game begun the moment the menu opens, three seconds of walking, then standing still for 5.5 minutes while the rest of the
scenery comes down the line (`?calm`, so nobody attacks). At 2 Mbps the scenery is still arriving when the watch ends.

| | main | the branch before the stand-in sky (`cadacbd`) | this branch |
|---|---|---|---|
| worst gap | **1,843 ms** | 1,829 ms | **428 ms** |
| gaps over 250 ms, at seconds into the game | 26 s: 1,041 · 68 s: 266 · 187 s: 1,843 · 205 s: 329 | 27 s: 1,829 · 67 s: 351 · 69 s: 459 · 70 s: 333 · 188 s: 253 · 191 s: 525 | 0.2 s: 341 · 68 s: 428 · 70 s: 306 · 210 s: 351 |
| gaps over 100 ms | 14, 4,914 ms in all | 14, 5,177 ms | 12, 2,718 ms |
| shaders built during play | 75 (4,535 ms) | 47 (4,549 ms) | 32 (2,222 ms) |
| built again for a material that had one | 35 | 17, all for the sky | 0 |
| when the sky arrives | 1,041 ms, 19 shaders | 1,829 ms, 17 shaders | 141 ms, 8 shaders |
| when the vehicles arrive | 1,843 ms, 26 shaders, point lights 3 → 4 | 253 and 525 ms, 9 shaders | no gap over 250 ms, 4 shaders |
| shader programs at the end | 123 | | 65 |
| run | `runs/f8f55b6/main-desk-long` | `runs/f8f55b6/fix-cadacbd-before-the-stand-in-sky/fix-desk-long` | `runs/f8f55b6/fix-desk-long` |

The middle column is the branch with the lights fixed and the sky not yet. It separates the two causes: the vehicles' stall goes
with the lights, the sky's stall with the stand-in sky. Its sky stall is longer than main's for the same work (97 ms a shader
against 56 ms). A fourth light accounts for about 7% of that (see "What it costs"); the rest is the spread between runs on this
machine, where the same 13 builds on main took 987 ms in one round and 1,541 ms in another.

### A long game in phone mode

The same watch in phone mode, made twice: four minutes on `f8f55b6`, then 5.5 minutes on `60dd5c6` (the branch at `538aa71`)
with every shader build labelled by the materials that use it.

| | main, 4 min | this branch, 4 min | main, 5.5 min | this branch, 5.5 min |
|---|---|---|---|---|
| when the sky arrives | **1,137 ms**, 14 shaders | **102 ms**, 4 shaders | **1,185 ms**, 14 shaders | **117 ms**, 4 shaders |
| first sight of a group of props, 217 to 220 s in | not drawn in this run | 933 ms, 10 shaders | 1,020 ms, 11 shaders | 749 ms, 9 shaders |
| worst gap | 1,137 ms | 933 ms | 1,185 ms | 749 ms |
| gaps over 100 ms | 9, 2,322 ms in all | 10, 2,362 ms | 11, 3,625 ms | 13, 2,572 ms |
| shaders built during play | 25 (1,783 ms) | 24 (1,686 ms) | 41 (3,164 ms) | 32 (2,057 ms) |
| built again for a material that had one | 17 | 2, for the hand's light | 18 | 3, for the hand's light |
| shader programs at the end | 63 | 62 | 79 | 71 |
| run | `runs/f8f55b6/main-phone-long` | `runs/f8f55b6/fix-phone-long` | `runs/60dd5c6/main-phone-long` | `runs/60dd5c6/fix-phone-long` |

The sky's stall goes in both pairs.

The other long gap is not the branch's. About 218 s into the game a group of props is drawn for the first time: the tablet, a
data hall's sign and its logo, a warning sign and a few plain materials, nine to eleven shaders in one frame. The first pair
raised the question, because only the branch's run drew them within its four minutes. The second pair was made to answer it:
main draws them at 220 s and stalls 1,020 ms, the branch at 218 s and stalls 749 ms, with the same materials in both lists
(`builtFor` in the two records). What brings them into the picture at that moment I did not trace. It is the largest stall
left in phone mode (see "What is left").

## What it costs

| | main | this branch |
|---|---|---|
| code to download | | +2,180 bytes before compression; no new file |
| texture memory | | +0.75 MB until the sky is in, then none |
| shader programs, desktop High, everything loaded, at the menu | 194 | 96 |
| the same on foot | 196 | 96 |
| shader programs, phone mode Low, everything loaded, at the menu · on foot | 80 · 108 | 61 · 79 (50 · 54 with `?steady=1`) |
| all scenery in, local speed, desktop (4 runs each) | 21.8 s | 16.1 s |
| the menu stops building shaders, local speed, desktop | 30.4 s | 19.7 s |

Fewer shaders are built, so loading is shorter as well: on main each material in view is built for two lights, again for three
when the vehicles come, and again for four when the menu's own warm-up draws the hand.

Frame time with the frame rate uncapped, everything loaded, six seconds at each point, two runs each (`tools/lightcost.cjs`;
main `60dd5c6` and the branch at `538aa71`; records in `runs/60dd5c6/`):

| | lights at the menu | menu | in a vehicle | on foot |
|---|---|---|---|---|
| main, 1920 × 1080, High | 3 | 5.85 · 5.73 ms | 5.78 · 5.61 ms | 5.80 · 5.72 ms |
| this branch, 1920 × 1080, High | 4 | 5.86 · 5.95 ms | 5.75 · 5.79 ms | 5.58 · 5.71 ms |
| main, 3840 × 2160, High | 3 | 5.85 · 5.92 ms | 5.87 · 5.62 ms | 5.80 · 5.50 ms |
| this branch, 3840 × 2160, High | 4 | 5.73 · 5.80 ms | 5.74 · 5.63 ms | 5.55 · 5.72 ms |
| main, phone mode, 4800 × 2700, Low | 1 | 3.55 · 3.75 ms | 4.08 · 4.25 ms | 3.95 · 4.10 ms |
| this branch, phone mode, 4800 × 2700, Low | 1 | 3.66 · 3.57 ms | 4.14 · 3.99 ms | 3.95 · 4.08 ms |
| this branch with `?steady=1`, phone mode, 4800 × 2700, Low | 2 | 3.81 · 3.72 ms | 4.20 · 4.13 ms | 3.96 · 4.20 ms |

No difference shows on the desktop, and none in phone mode as the branch ships it. With the stand-in light asked for, phone mode
takes 0.1 to 0.15 ms longer at the menu and in a vehicle, which is inside the spread between runs.

The limit of this measurement: a desktop frame takes as long at 3840 × 2160 as at 1920 × 1080, so on this card the processor
sets the pace, and what one more light costs per pixel on a weaker card is not measured. It is bounded, though: at the menu and
in a vehicle the branch draws with the shaders main already uses on foot, four lights.

Building one shader, by the number of point lights in the picture (`tools/compilecost.cjs`: 40 of the game's own materials, each
built alone and waited for, 160 builds for each number):

| point lights | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| mean time to build one shader | 129 ms | 137 ms | 148 ms | 158 ms | 171 ms | 180 ms |

So a shader for four lights takes about 7% longer to build than one for three and 15% longer than one for two. A first sight on
the branch's desktop costs that much more, once, where main built the same material two or three times.

## What is left

1. **The first sight of something new.** A material seen for the first time still builds its shader in the frame that shows it,
   about 0.1 to 0.15 s each on this machine, and a batch of scenery that arrives during play brings several at once. On the long
   desktop watch that is the branch's 428 ms (68 s, three shaders), 306 ms and 351 ms, and main's 266 ms and 329 ms beside its
   two long ones. In phone mode it is the group of props 218 s in: 1,020 ms on main, 749 and 933 ms on the branch. This branch
   does not change it. The way to end it is to build an arriving batch's shaders before it is shown,
   as Data hall A's room already does; that is a change to how each batch of scenery is added, and is not in this branch.
2. **One early frame of a game is late by 0.2 to 0.35 s on both builds** (main 202 and 341 ms after its long first frame; the
   branch 313 to 326 ms, which is its worst gap in the table above). Traced with `tools/slowprobe.cjs` (`runs/probe/`): in that
   gap the page is idle. No frame's own work takes over 30 ms, no task on the page takes over 50 ms, no call to the card takes
   over 4 ms, no shader is built, no picture is decoded and nothing is read back. Made to wait for the card after every frame,
   the page waits 108 ms at that point, so about 0.1 s is the card working off the first frames of the game. The rest is inside
   the browser, between frames, and I did not trace it further. It is not shader building and this branch does not change it.
3. **On touch the hand's light still changes the count** from one to two at the first frame on foot: five shaders are built
   again there (see "Touch").

## Touch

What changes on touch unless asked for: the stand-in sky only. A phone's lights are as they were.

The stand-in light is off on touch because there it would be in every frame, and I have no phone to measure that on: at the menu
and in a vehicle every lit pixel would count two lights where it counts one. On this card it does not show (3.6 against 3.8 ms
at the menu on a 4800 × 2700 canvas, inside the spread between runs), but this card is not a phone's. What it would buy is small
once the sky is steady: in phone mode the first frame on foot builds 6 shaders (373 ms, worst gap 243 ms) without it and 4
(252 ms, worst gap 218 ms) with it. `?steady=1` turns it on for a measurement on a real phone.

The stand-in sky itself costs a phone nothing it does not already pay: until the sky arrives a frame is drawn with the shader
it is drawn with afterwards.

## Checks

What ran on which tree, with the RTX 4070 for the browser tests. Each tree is a main with this branch's seven files:

| check | on main `60dd5c6` (`538aa71`) | on main `42c2e63` (`6bfe6e9`) | on main `c741f10` (`103bdcb`, the head's tree) |
|---|---|---|---|
| `lights.test.cjs` (new) | 4 passed | 4 passed | 4 passed |
| `kit-rows.test.cjs` (room) | 7 passed | 7 passed | 7 passed |
| `kit.test.cjs` · `surfaces.test.cjs` · `missions.test.cjs` · `arsenal.test.cjs` | 4 · 6 · 16 · 25 passed | 4 · 6 · 16 · 25 passed | not run again: this merge brought Workbench files and the Studio list only |
| `gamepad.test.cjs` | failed twice, by chance: see below | 14 passed | 14 passed |
| `panel.test.cjs` | 15 passed twice, failed once by chance: see below | failed once, by chance | 15 passed |
| Node tests | 104 checks in 14 files pass | 108 in 15 | 112 in 16 |
| `python tools/td_ledger.py check` | the record matches | matches | matches |

What the two tests of this branch show, on the head's tree:

- `lights.test.cjs`: a desktop has 4 point lights when the menu opens, when it has everything, in a vehicle and on foot. 196
  materials are drawn at the menu and none has two shaders for two numbers of lights, the room's three among them. The sky
  arriving late builds no shader again, on a desktop and on a phone. `?steady=0` is as the game was: 3, 3 and 4 lights, and the
  late sky makes 68 materials build again. A phone has 1 and 2 lights as before, and 2 and 2 with `?steady=1`.
- The same test on main fails at its first check: 2 point lights when the menu opens, 3 later.
- The picture: the black stand-in changes 1 of 1,440,000 pixels of the menu's picture by 1 of 255 (2 pixels in an earlier run;
  the same frame drawn twice: none).
- `kit-rows.test.cjs`: 88 racks, the same collision and walking stop (z −68.336 with racks, −68.337 without), the fallback, and
  Low and a phone ask for nothing; the room's shaders are built in 196 ms without stopping the picture and none at the switch.
- The Node tests on the head's tree: gamepad 6, gear 7, kit-rows 7, kit 14, look 18, missions 6, save-checkpoint 5, surfaces 9,
  tech-race-adapter 8, tech-race-cluster 4, tech-race-contracts 4, tech-race-gamepad 5, tech-race-inspect 3,
  tech-race-kit-bridge 6, tech-race-progression 3, textures 7.
- `textures.test.mjs` passes in full here. On main it fails at its last check, which asks for `tools/td_ledger.py`.

### Two tests that fail by chance on main, not from this branch

**`gamepad.test.cjs`** in the browser fails at "analog gas and brake, helicopter, armored vehicle", always with the same result:
the car and the helicopter are not entered with the enter button, the armoured vehicle is. It depends on timing, not on the
build:

| tree | passed | failed |
|---|---|---|
| main `0c0f622` | 1 | 0 |
| main `f8f55b6` | 3 | 0 |
| main `60dd5c6` | 1 | 4 |
| this branch on `f8f55b6` | 1 | 2 |
| this branch on `60dd5c6` | 0 | 2 |
| this branch on `42c2e63` | 1 | 0 |
| this branch on `c741f10` | 1 | 0 |
| with one line added before that check, which reads the game's state and so takes a few milliseconds: main `f8f55b6`, main `60dd5c6` and this branch on `f8f55b6`, three runs each | 0 | 9 |

I did not change the test or the controller code, and I did not look for the cause: it is outside this branch. Three of main
`60dd5c6`'s runs were on a quiet card.

**`panel.test.cjs`** fails at "phone: bodies, limbs and scraps are still there a minute later". Twenty raiders are killed and
the check asks for more than 8 scraps on the ground. A desktop leaves 30 to 49. A phone leaves 3 to 17, about 10 on average,
and how many is chance. The same steps, 80 rounds a tree (`tools/panelcount.cjs`, `runs/panel-count.md`):

| tree | phone: rounds with 8 scraps or fewer, where the test fails | phone: scraps on average | desktop: rounds below the check |
|---|---|---|---|
| main | 25 of 80 | 10.0 | 0 of 80 |
| this branch | 14 of 80 | 10.4 | 0 of 80 |

The test itself: main passed 3 runs of 3, the branch passed 3 and failed 2; and with one line changed so that it prints the
counts and goes on, six runs a tree, main was below the check once and the branch three times. All of it fits a test that
fails about one run in four on either tree. The branch cannot reach it in any case: the test turns the game's frame loop off
and steps the game by hand, so nothing is drawn, and the count is kept in `remains.js`, which the branch does not touch.

I did not change this test either. The first of these failures came while another browser shared the card, and I first took
that for the cause. It was not.

## Not measured, and limits

- **No phone.** The touch figures come from the browser's touch mode on the RTX 4070.
- **One run a side** for each 2 Mbps pair, except the phone watch, which has two pairs. A second pair for the desktop click at
  30 s is in `runs/isolation-0c0f622/` (main 1,593 ms, the first form of the fix 358 ms).
- **What is first seen, and when, varies from run to run.** In the first phone watch main's run did not draw the group of props
  that the other three runs drew at 217 to 220 s.
- **The 2 Mbps line is the browser's own limiter**, with a fresh profile, on one machine. Other work was on this machine
  throughout (other sessions' browser processes kept seven processor cores busy), so the times are on the high side; each pair
  was run back to back.
- **Dot's 3.1 s was not reproduced at that size.** The longest stall I measured on main is 1.84 s.
- **Frame cost on a weaker card** is not measured (see "What it costs").
- **A second visit** is quicker on both builds, because the browser keeps built shaders; every run here is a first visit.

## Rollback

- In the browser: `?steady=0` puts both stand-ins away.
- In the code: take `cms/rampage/rampage.js` and `cms/rampage/vehicles.js` from main `c741f10` (they are the same there as in
  `f8f55b6`). `lights.test.cjs` and the `kit-rows.test.cjs` change go with them, and so does the new entry in the texture record.

## For the release

The branch is main `c741f10` plus this work, so it merges as a fast-forward while main stays there. Taken as files:

- the game: `cms/rampage/rampage.js`, `cms/rampage/vehicles.js`;
- the record and tests, which the game does not load: `cms/rampage/TEXTURES.json`, `cms/rampage/TEXTURES.md`,
  `cms/rampage/tests/lights.test.cjs`, `cms/rampage/tests/kit-rows.test.cjs`, and `tools/td_ledger.py` if the texture test is to
  pass in full.

No new file is shipped to players and the Studio publisher needs no new entry.

`game-materials-002` changes `rampage.js` as well, a few lines from the room's block. When its turn comes I will bring it onto the
main of that day; it is not to be taken as a whole file over this one.

## How the cause was found

The held MAT-002 build stalled for seconds in Dot's test while a delayed picture was still to come. Paired runs of main and the
candidate on `0c0f622`, at 2 Mbps with the click 30 s after the menu opens (`runs/isolation-0c0f622/`):

| build | the held picture | point lights, menu > game | click to first movement | worst gap | shaders built after the click | built again |
|---|---|---|---|---|---|---|
| main `0c0f622` | never arrives | 2 > 3 | 1,721 ms | 1,593 ms | 13 (1,541 ms) | 15 |
| MAT-002 `bfa2c8c` | never arrives | 2 > 3 | 1,704 ms | 1,567 ms | 13 (1,507 ms) | 15 |
| main `0c0f622` | arrives 6.8 s into the game | 2 > 3 | 1,758 ms | 1,637 ms | 13 (1,576 ms) | 15 |
| MAT-002 `bfa2c8c` | arrives 6.6 s into the game | 2 > 3 | 1,628 ms | 1,510 ms | 13 (1,457 ms) | 15 |
| main and the light fix (`2b92ed5`) | never arrives | 4 > 4 | 194 ms | 358 ms | 2 (28 ms) | 0 |
| MAT-002 and the light fix (local, not pushed) | never arrives | 4 > 4 | 185 ms | 354 ms | 2 (31 ms) | 0 |
| MAT-002 and the light fix | arrives 5.2 s into the game | 4 > 4 | 183 ms | 330 ms | 2 (28 ms) | 0 |
| main and the light fix, click 60 s after the menu opens | never arrives | 4 > 4 | 136 ms | 209 ms | 3 (24 ms) | 0 |

The stall is on main, the same size, and all of it in the first two seconds after the click. Nothing happens when the held
picture arrives. Every shader built again differs from the one its material had in one number only: point lights, 2 to 3. So the
stall belongs to the game and not to the candidate. MAT-002's own proof is still owed and is not part of this branch.

The long watch on `f8f55b6` then showed the same thing twice more in the middle of play: when the sky arrives and when the
vehicles arrive.

## Tools

`tools/README.md` says how each run was made. No path of this machine is in them.
