# Skyline and freight line (GAME-005, looks only)

Six models made with Meshy on account jcali0351, generated 2026-12-30 with the Private license setting. Text prompts and generated pictures only; no uploaded references. Originals are unmodified and are not in this repository.

Nothing in this batch is read by movement, collisions, aiming, damage, enemies or scoring. The files load after the game is playable. A file that fails to load is skipped.

| File | Model | Bytes | Triangles | Source triangles | SHA-256 | Source SHA-256 |
| --- | --- | ---: | ---: | ---: | --- | --- |
| `cms/cast/sky-glass.glb` | Tall modern blue glass skyscraper | 251,436 | 6,994 | 980,722 | `d53c3cf4248bb0daf3d68dff22a8abbd181c2855e67402a6f969289af150a8df` | `0e2decf1f54132f43b3b56cead9083f623f9494e2f7fc1301321cc0ed569ce02` |
| `cms/cast/sky-deco.glb` | 1930s art deco limestone tower | 634,012 | 17,432 | 2,773,442 | `5b093f27e4a08bdb7fba6152096759753e4cd72f111004a34958ee997030497a` | `0e033c268655f99a7a1603e90377d5d7e63ddde0e05c934253f3066d725692f5` |
| `cms/cast/sky-concrete.glb` | 1970s concrete tower | 750,432 | 3,069 | 2,632,272 | `168aa2ae3ee639d899619b6a641a1943695b0ac85a4e9ce1b0641f69db6967e7` | `87c8ec841f4339743c0486c468f5436fcd136b6281a9ccce8bd4330e936430a3` |
| `cms/cast/sky-black.glb` | Black steel and bronze glass tower | 757,448 | 4,261 | 3,772,266 | `02f9d1babe9080b0f01da157ef3edb3a9a3e6d98ae6e31c0c75d96010e315f20` | `256758f51005b53b8f91578081689dcf23c67d044a897a8acc780f2fad337699` |
| `cms/cast/sky-round.glb` | Round silver glass tower | 753,048 | 5,306 | 4,939,816 | `6acc6ba9bdc379b75acaceb854cff541a595ec0d960a000b5e36541626a4ef96` | `dd4376751586c4b3032b4c7ed93c13f0ab167cf574b3ccdbc7f905d4c0fbf548` |
| `cms/cast/train-loco.glb` | Diesel locomotive | 1,220,748 | 24,000 | 3,738,510 | `491aead21f371f2426aacdc6b8aee9b20da2f5caf8d9200486c8397d6ce8cdc7` | `463fec57dc3fa1595fd4aaebfa698fdb8162b046e9467aeadbf05143071c191b` |

Total download 4,367,124 bytes. The glass tower, art deco tower and locomotive are reduced meshes. The concrete, black and round towers have straight walls carrying the original facade at full detail (`tools/tower_walls.py`) and a real roof (GAME-007).
Desktop shows 11 towers and phones show 5. 
Rollback: restore `cms/rampage/rampage.js` from `55c32a5` and remove the six files above.
