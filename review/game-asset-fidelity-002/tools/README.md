# Tools used for this report

Run from anywhere. `GAME_DIR` is `cms/rampage` of a checkout, `REPO` its root. Two environment variables say where things
are: `PLAYWRIGHT` (the folder of an installed `playwright-core`) and `CHROME` (the browser to run; Edge was used).

| tool | what it does |
|---|---|
| `servegame.cjs GAME_DIR REPO TEST.cjs` | serves the game as the Studio build lays it out and runs one browser test against it, on the real graphics card (through `pw-gpu`) |
| `rackroom.cjs GAME_DIR REPO OUT_DIR LABEL [QUERY]` | walks eight viewpoints in the room; for each, a picture and the frame time with the racks drawn, hidden and drawn again. `UNCAPPED=1` lifts the frame-rate cap, `MENUAT=ms` clicks at a fixed time after load |
| `wavereport.py OUT_DIR REVIEW_DIR` | the report's tables from those runs, and the pictures as JPEG |
| `pairs.py REVIEW_DIR` | the two sheets of before and after pictures |
| `rackprobe.cjs GAME_DIR REPO [QUERY]` | the shader programs the rack materials have, and how two of them differ |
| `rowsbytes.mjs REPO` | bytes of vertex and instance data the room puts on the card |
