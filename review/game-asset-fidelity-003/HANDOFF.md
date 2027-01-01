# GAME-ASSET-FIDELITY-003 / KIT-002: first four server parts

Branch `game-asset-fidelity-003`. Assets and tests: commit `a307b9e` (kernel milestone `fee6f94`, card `e6530b9`). Cut from main `c741f10`.

| Part | Triangles, close / middle / far | Close file |
|---|---|---|
| `kit2-gpu-fhfl` accelerator card | 10,762 / 554 / 168 | 592,648 B |
| `kit2-dimm-ddr5` memory module | 6,746 / 454 / 136 | 490,060 B |
| `kit2-heatsink-2u` heat sink | 5,798 / 1,146 / 188 | 305,828 B |
| `kit2-fan-8038` hot-swap fan | 8,484 / 1,980 / 244 | 398,180 B |

**Release scope.** `cms/cast/kit2-*.glb`, `cms/cast/kit2.json`, and if wanted the two tests, the ledger and the tools. All new files except `cms/rampage/TEXTURES.json` and `TEXTURES.md`. No game, Workbench or rack runtime file is changed, and nothing in the game loads these parts yet.

**Checked.** `kit2.test.mjs` 7 passed, `kit.test.mjs` 14 passed, `textures.test.mjs` 7 passed. `kit2.test.cjs` 4 passed in the real game on an RTX 4070: 12 files load, no shader error, eight cards seat in the live KIT-001 chassis, and the scene is unchanged once they are removed. Not checked: phones, touch, Low tier, frame time.

**Licence.** Original work, modelled in code. Label pictures are drawn in code with Blender's built-in font. No download, no paid call.

**Known limits.** The card keeps KIT-001's bracket height, 17.4 mm above makers' drawings. The live chassis has solid stand-ins where the memory, heat sinks and fans go, so those three are bench parts until a chassis without stand-ins exists. Fan carrier, heat sink footprint and chip layout are choices; each part's SPEC says which figures are sourced.

**Rollback.** Remove the `kit2` files and restore the two ledger files.

**Not built.** Power supply, network card, drive tray, switch, manifold, cables, rails.

Pictures: `parts/`. Rebuild: `blender --background --factory-startup --python tools/td_kit2_build.py`.
