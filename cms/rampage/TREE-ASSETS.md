# Street trees (GAME-006, looks only)

Five models made with Meshy on account jcali0351, generated 2026-12-30 with the Private license setting. They replace the drawing of the 57 existing street trees. Position, size, lean, collisions, scoring and falling are unchanged.

Each file holds a near trunk, a far trunk and a crown of 252 leaf cards. The card pictures are rendered from the original model's own geometry and color (`tools/tree_leaf_cards.py`, then `tools/tree_pack.mjs`).

| File | Bytes | Near trunk | Far trunk | Crown | Source triangles | SHA-256 | Source SHA-256 |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `cms/cast/tree-oak.glb` | 1,779,188 | 7,999 | 1,298 | 1,509 | 7,754,886 | `fb4f8d8b05b993857f16708ce02b6b193de12bb18d1feb09ab47e94a825f6d25` | `a42978c1e0f56caf777cf7f112dcecd3467b9da5ccd587a74082eb9747b92f7b` |
| `cms/cast/tree-maple.glb` | 1,650,336 | 8,000 | 1,299 | 1,501 | 7,842,220 | `94073ccd53c6227c819c9d316897dd6e4ba5d1194f98b88f77e13c34c5832928` | `dd54e729f422dfa581e431bf8c154797c925308184681a799e2a24cc54e424d6` |
| `cms/cast/tree-pine.glb` | 1,078,792 | 7,994 | 1,298 | 1,502 | 7,993,710 | `ae0df73d182e1ae9d640c25498eaabb081ac7d2043a3bc25a969d9734d047a7c` | `2286acdb7053e086106d63d6681db933497eb5f29ee059047c60fcf401688469` |
| `cms/cast/tree-birch.glb` | 1,995,012 | 11,388 | 1,291 | 1,500 | 7,636,468 | `75695ab62ce06d3777af5c0e94ff53653c0572b365c430e934f447777e87e876` | `d7464b1085b374710e843afe5b10251df74c58d6c1a119e06cb423c800e1ac7a` |
| `cms/cast/tree-cherry.glb` | 1,756,784 | 7,998 | 1,291 | 1,503 | 7,706,794 | `9794ca4d1067e472c8c57a5ea938076b4a1ff19c3c98e9864391c112cf79e4bd` | `79566881cf9ce53769b108337cf1bd3ab6124d26031f3a2ca075dfc94364ad69` |

Total 8,260,112 bytes. Phones load oak, maple and pine only, with leaf textures reduced to 1,024 px. If a file fails, the other kinds fill in; if all fail, the old trees stay.

Rollback: restore `cms/rampage/rampage.js` from `77abacc` (GAME-005) or `55c32a5` (live).
