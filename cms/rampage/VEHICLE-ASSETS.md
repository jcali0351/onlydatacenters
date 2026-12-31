# Van, dump truck and caboose (GAME-008, looks only)

Three models made with Meshy on account jcali0351, generated 2026-12-30 with the Private license setting. Source archive `Meshy_AI_assets_20261231_040702.zip`, SHA-256 `6102f7575c4ab13d473767558b7b7bb813955f66d150009dc8e71a2101ce1e1c`.

Five of the 23 parked cars are drawn as three vans and two dump trucks (phones: two and one). To the game they are the same cars: position, hit area, score and crushing are unchanged. The hit area is therefore still car-sized, so shots at the top of a van or truck can pass through. The caboose follows the locomotive outside the playable area. Its built-in piece of track was removed.

| File | Model | Bytes | Triangles | Source triangles | SHA-256 | Source SHA-256 |
| --- | --- | ---: | ---: | ---: | --- | --- |
| `cms/cast/van-graffiti.glb` | Graffiti delivery van | 893,584 | 15,998 | 2,148,518 | `1d851c21b3d0dc9cdd2a3f53f6582ef254ec63c032eb8f04e0b6fffed6700eee` | `2ea9b42f2e90e858eb97ad10027dc2066baa8afbcf9106263f164d49fafb85ec` |
| `cms/cast/truck-dump.glb` | Construction dump truck | 792,768 | 17,998 | 2,994,786 | `e01e5ff85b589a15da70865a368bc1be21b62a79a2c62d1ebfa8390b2aafd847` | `804065f6bab5f0f34b6b0887730f36037eaff13e60f9f99d1fbe0ddf6f8347d1` |
| `cms/cast/train-caboose.glb` | Red caboose with graffiti | 885,032 | 22,000 | 2,322,118 | `014a5d35627288268a3535c9c7c60632655d1ba24330e694e3bd551c8e26a7dc` | `cb929184837c2e098085c2a195e37dec97699f6dfad7f8c9d6228b6b34823880` |

If a file fails to load, those cars keep their normal look.

Rollback: restore `cms/rampage/rampage.js` from the GAME-007 commit.
