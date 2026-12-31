# Street trees (GAME-006, looks only)

Five models made with Meshy on account jcali0351, generated 2026-12-30 with the Private license setting. They replace the drawing of the 57 existing street trees. Position, size, lean, collisions, scoring and falling are unchanged.

Each file holds a near trunk, a far trunk and a crown of 252 leaf cards. The card pictures are rendered from the original model's own geometry and color (`tools/tree_leaf_cards.py`, then `tools/tree_pack.mjs`).

| File | Bytes | Near trunk | Far trunk | Crown | Source triangles | SHA-256 | Source SHA-256 |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `cms/cast/tree-oak.glb` | 1,728,916 | 7,999 | 1,298 | 504 | 7,754,886 | `feaf34ce14fab198404e1cae19f3d28b71df07a11c0cc2c718df71751ee1e9e5` | `a42978c1e0f56caf777cf7f112dcecd3467b9da5ccd587a74082eb9747b92f7b` |
| `cms/cast/tree-maple.glb` | 1,600,456 | 8,000 | 1,299 | 504 | 7,842,220 | `9a75513143336612c8557bacd4ebac2de6f1fbc13ffc33ce1e62c7d14e740efc` | `dd54e729f422dfa581e431bf8c154797c925308184681a799e2a24cc54e424d6` |
| `cms/cast/tree-pine.glb` | 1,028,868 | 7,994 | 1,298 | 504 | 7,993,710 | `37e7f98356acbd8cb81f5740c85f72c61a224167be9ce8fe230d14f6c06bd047` | `2286acdb7053e086106d63d6681db933497eb5f29ee059047c60fcf401688469` |
| `cms/cast/tree-birch.glb` | 1,945,184 | 11,388 | 1,291 | 504 | 7,636,468 | `9c858ab8be36349a4282137e5f651e25a20b7593b488458a69359c3c9722618b` | `d7464b1085b374710e843afe5b10251df74c58d6c1a119e06cb423c800e1ac7a` |
| `cms/cast/tree-cherry.glb` | 1,706,808 | 7,998 | 1,291 | 504 | 7,706,794 | `c1c2e87600a4b09cf46d198b521a0178d860df116b30ce3a947e43d7122e556e` | `79566881cf9ce53769b108337cf1bd3ab6124d26031f3a2ca075dfc94364ad69` |

Total 8,010,232 bytes. Phones load oak, maple and pine only, with leaf textures reduced to 1,024 px. If a file fails, the other kinds fill in; if all fail, the old trees stay.

Rollback: restore `cms/rampage/rampage.js` from `77abacc` (GAME-005) or `55c32a5` (live).
