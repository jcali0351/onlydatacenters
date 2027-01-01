# Tools used for this report

`GAME_DIR` is `cms/rampage` of a checkout (or of an extracted commit), `REPO` its root. Two environment variables say where
things are: `PLAYWRIGHT` (the folder of an installed `playwright-core`) and `CHROME` (the browser to run; Edge was used).
Every tool serves the game itself, as the Studio build lays it out, and runs it on the real graphics card.

| tool | what it does |
|---|---|
| `slow.cjs GAME_DIR REPO OUT.json SCENARIO [QUERY]` | a first visit on a slow line, from a real click: a fresh browser profile, the connection held to 2 Mbps, the mode button clicked (tapped with `PHONE=1`), W held. Logs every frame gap, every shader build with the materials that use it, the number of point lights over time, and how each shader built after the click differs from the ones its material had at the menu. `DELAY` ms at the menu before the click; `AFTER`, `WALK`, `UNTILDONE` for a long watch |
| `slowprobe.cjs GAME_DIR REPO OUT.json SCENARIO [QUERY]` | `slow.cjs` as it was before the labels, with a probe of what fills a gap: every frame whose own work takes over 30 ms, every task on the page over 50 ms, every call to the card over 4 ms. `WAITCARD=1` makes the page wait for the card after every frame that drew, and times the wait |
| `slowsave.py DST "build:name=run.json" ...` | the compact copies in `runs/`, without this machine's paths, and a table of them |
| `longfacts.py run.json ...` | the facts of a long watch: each gap over 250 ms with the shader builds inside it |
| `lightcost.cjs GAME_DIR REPO OUT.json [QUERY]` | frame time with the frame rate uncapped at the menu, in a vehicle and on foot, with the lights a frame counts and the number of shader programs (`PHONE=1` for the touch mode, `W`, `H`, `DPR` for the size) |
| `compilecost.cjs GAME_DIR REPO OUT.json [QUERY]` | how long one shader takes to build, by the number of point lights in the picture: copies of the game's own materials, each built alone and waited for |
| `panelcount.cjs` (run through `servegame.cjs`, `ROUNDS=40`) | the steps of the character-panel test's remains check, many rounds in one page: the bodies, loose pieces and scraps it finds on a desktop and on a phone |
| `servegame.cjs GAME_DIR REPO TEST.cjs` | runs one of the game's browser tests on the real graphics card (through `pw-gpu`) |

The runs of this report:

```
DELAY=30000 node slow.cjs GAME_DIR REPO out.json plain                 # a desktop, the click 30 s after the menu opens
PHONE=1 DELAY=30000 node slow.cjs GAME_DIR REPO out.json plain          # phone mode
PHONE=1 DELAY=30000 node slow.cjs GAME_DIR REPO out.json plain "?steady=1"
DELAY=0 AFTER=330000 WALK=3000 UNTILDONE=20000 node slow.cjs GAME_DIR REPO out.json plain "?calm"          # a game begun at once, watched for 5.5 minutes
PHONE=1 DELAY=0 AFTER=330000 WALK=3000 UNTILDONE=20000 node slow.cjs GAME_DIR REPO out.json plain "?calm"  # the same in phone mode
SECS=6 node lightcost.cjs GAME_DIR REPO out.json "calm&q=high"                                             # W=3840 H=2160 for the large canvas
PHONE=1 W=3840 H=2160 DPR=1.25 SECS=6 node lightcost.cjs GAME_DIR REPO out.json "calm"                     # phone mode on a large canvas
SAMPLE=40 ROUNDS=2 node compilecost.cjs GAME_DIR REPO out.json
node servegame.cjs GAME_DIR REPO GAME_DIR/tests/lights.test.cjs
```

A run record in `runs/` holds, among others: `gaps` (every frame over 50 ms: when it began, in ms after the click, and how long
it took), `shaderBuildsAfterClick` (when, how long), `lightLog` (every change in the number of point lights a frame counts) and
`variants` (for each shader built after the click on a material that already had one, the positions of three.js's shader key that
differ: position 36, 38 or 34 is the number of point lights, 5 to 8 the sky light, 51 or 53 a set of switches of which the sky
light is one).
