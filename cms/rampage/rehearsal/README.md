# The Colossus: boss fight, fourth mode of Total Demolition

Public from GAME-015, released on John's instruction on 31 December 2026. `rampage.html` loads `rehearsal/rehearsal.js`, and `cms/midnight/studio.py` publishes the scripts and stylesheet in this folder. The first three modes do not depend on it: if it fails to load, its card is disabled and they still play. `rehearsal.html` is the old test page and is not published.

## What came from where

| Piece | Status |
| --- | --- |
| `labs/progression-engine.js` | **Imported unchanged.** Progression Lab 001 `engine.js`, SHA-256 `a3c79e774b4dc4dbdf477e0dc0e4ad0ac2b1aad15128f6983f6c83d4cc0cdcb1`. All XP, levels, items, prices, caps and the Sky Surge rule |
| `impact-lab-model.js` | **Ported.** Impact Lab TD-FX-01 `lab.js` (SHA-256 `d2759ccbda9c9a783f567facafc08bb5fa83239b1a781d3a9fd62a6d1db08351`) is one script tied to its own page, so it cannot be imported. Its nine cues, seed 2026, random sequence, recipes, limits and motion are copied number for number and tested against the original |
| `impact-lab-effects.js` | **New.** Draws those numbers in 3D. The lab's flat stage, relic, cart, robot and spider drawings are not used; the game's own robots take their place |
| `progression-lab.js` | **New adapter.** Decides which game event collects how many of the lab's pickups |
| `vault.js`, `finishes.js` | **New.** The pause-menu vault, whose buttons are the lab's own actions, and patterns for the lab's three finishes |
| Giant spider, swarm, rack robots | Real, from GAME-012 |

No stand-ins are left. Source archives: `Total-Demolition-Impact-Lab.zip` SHA-256 `303133155b38d8438662d885d7526518e19262c5f47126b1d61b5e2613d65354`; `Total-Demolition-Progression-001-PRIVATE-REVIEW.zip` SHA-256 `831cdfdd89229d3de382f2a448bb7fe821de1f334a2239c40a8a6dee792c5670`. Impact Lab's README describes its art as original and procedural. Neither archive contains a licence file.

## Cue map

`spider` waking and each new phase; `swarm` small spiders released; `flux` charging and firing; `impact` footsteps, hits, blasts; `thermal` overheating and the final fall; `collapse` robots going down; `facade` buildings breaking; `flyover` then `plasma` Sky Surge. When beaten, the giant uses the lab's fall curve and damped bounce.

## Where this differs from the labs, on purpose

- Full particle limit: the lab drops new particles, this drops the oldest, so big moments are never blank. The limits are the same.
- Broken tiles sink away after about 3 seconds instead of staying until reset.
- The lab's small camera shake is left out, because it would move the player's aim.
- Cues that repeat, such as footsteps, use a smaller share of the lab's particle count.
- Glows start at least 0.34 seconds apart, so never more than three a second.
- The profile lives in memory only. The lab's browser save is not used, and its energy trial has no button.
- The fight opens on a part-played level 4 profile, reached only through the lab's own actions, so Sky Surge (level 5) can be earned mid-fight. `?fresh` starts at level 1.

## Limits

Full: 180 particles, 16 tiles, 8 small spiders. Reduced motion and phone: 54, 6 and 4. GAME-013 guessed 8 groups of 3 spiders; the lab says 8 spiders.

## Mechanics

The Colossus borrows the game's one boss slot and hands it back. Gear ratings are for show and never change damage. Sky Surge (G) is an unaimed power-up that shocks every robot at once. If a model is missing the card is disabled. If anything fails mid-fight the rehearsal stops and the game carries on. `?reduced` turns on reduced motion; `?seed=5` changes the dice.

## Tests

```
node cms/rampage/rehearsal/tests/logic.test.mjs [path/to/original/impact/lab.js]
node cms/rampage/rehearsal/tests/browser.test.cjs http://localhost:PORT/ path/to/playwright-core
```

The browser test needs a folder served with `rampage.html`, `rehearsal.html`, `rehearsal/`, `cast/` and `vendor/` side by side.

Rollback to the stand-ins: revert the GAME-014 commit. Remove the mode: take the `rehearsal/rehearsal.js` line out of `rampage.html`.
