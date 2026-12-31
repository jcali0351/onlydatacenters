# GAME-013: private rehearsal, "The Colossus"

An optional, fictional boss fight that runs on top of the finished game. It is **not part of the ordinary game**: `rampage.js`, `rampage.html` and `rampage.css` are unchanged, nothing links here, and the Studio build does not copy these files.

Open `rehearsal.html` and choose the fourth card. The three ordinary modes on that page play exactly as they always do.

## What is real and what is a stand-in

| Piece | Status |
| --- | --- |
| Giant spider, spider swarm, rack robots, walking | Real, from GAME-012 |
| `effects-standin.js` | **Stand-in.** Impact Lab was not readable from this session. Written from its summary: nine cues, limits of 180/54 particles, 16/6 chunks, 8/4 swarm groups |
| `progression-standin.js` | **Stand-in.** Progression Lab was not readable either. Deterministic XP, levels, loot, cells, scrap, finishes and Sky Surge |

Assumptions to check against the originals: the nine cue names, one swarm group = three spiders, all XP and loot numbers.

## Plugging in the real ones

`rehearsal.js` imports two functions. Replace each stand-in with an adapter of the same shape:

- `createEffects({THREE,scene,camera,reduced,random})` returns `{cues,caps,cue(name,{x,y,z,size,to}),step(dt),stats(),clear(),dispose()}`. Cues used: `footfall charge bolt impact heat sparks rubble pulse flyover`.
- `createProgression({seed})` returns `{state(),award(event),useSurge(),craftSurge(),equip(id),snapshot(),restore(text)}`. Events used: `raider drone stalker sprinter robot tank phase boss`.

## The fight

The Colossus uses the game's one boss slot, its health, speed and rocket, with a taller hit area, and hands the slot back when it ends. Phases change at 66% and 33% health. Its footsteps break buildings. The swarm is scenery and cannot hurt or block anyone. Sky Surge (G) is an unaimed power-up that shocks every robot at once. Nothing is saved.

If a model is missing the card is disabled. If anything fails mid-fight the rehearsal stops and the game carries on. `?reduced` or the system setting turns on reduced motion; `?seed=5` changes the dice.

## Tests

```
node cms/rampage/rehearsal/tests/logic.test.mjs
node cms/rampage/rehearsal/tests/browser.test.cjs http://localhost:PORT/ path/to/playwright-core
```

The browser test needs a folder served with `rampage.html`, `rehearsal.html`, `rehearsal/`, `cast/` and `vendor/` side by side.

Rollback: delete `rehearsal.html` and `rehearsal/`. Nothing else changes.
