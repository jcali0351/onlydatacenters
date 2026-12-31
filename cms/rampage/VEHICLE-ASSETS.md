# Vehicles and train cars (GAME-008 and GAME-010, looks only)

Six models made with Meshy on account jcali0351, generated 2026-12-30 with the Private license setting. Source archives: `Meshy_AI_assets_20261231_040702.zip`, SHA-256 `6102f7575c4ab13d473767558b7b7bb813955f66d150009dc8e71a2101ce1e1c`, and `Meshy_AI_assets_20261231_044833.zip`, SHA-256 `1382ab47a9597830e2c0f67d4dcfc0a53001a09254f1068c4d8591aec828e33b`.

Five of the 23 parked cars are drawn as three vans and two dump trucks (phones: two and one). To the game they are the same cars: position, hit area, score and crushing are unchanged. The hit area is therefore still car-sized, so shots at the top of a van or truck can pass through. The tank car, blue boxcar, wooden boxcar and caboose follow the locomotive outside the playable area. The built-in piece of track was removed from the tank car, wooden boxcar and caboose. GAME-010 also re-shaded all vehicles and the locomotive so flat panels look flat (`tools/vehicle_pack.mjs`).

| File | Model | Bytes | Triangles | Source triangles | SHA-256 | Source SHA-256 |
| --- | --- | ---: | ---: | ---: | --- | --- |
| `cms/cast/van-graffiti.glb` | Graffiti delivery van | 1,057,808 | 15,998 | 2,148,518 | `bf9cef7ebe47571fc335b13b5fcd5d62a0bbd790212386c00c661ca5a8e6487a` | `2ea9b42f2e90e858eb97ad10027dc2066baa8afbcf9106263f164d49fafb85ec` |
| `cms/cast/truck-dump.glb` | Construction dump truck | 983,104 | 17,998 | 2,994,786 | `8fac327791fa514f7f9b5595fe44752207b7b03f23e8400623277688eac3bc14` | `804065f6bab5f0f34b6b0887730f36037eaff13e60f9f99d1fbe0ddf6f8347d1` |
| `cms/cast/train-caboose.glb` | Red caboose with graffiti | 1,111,112 | 22,000 | 2,322,118 | `bc8e3b6ac22a55152508bb5d243a359d9775fed488e483b0ca9e67de0162e38e` | `cb929184837c2e098085c2a195e37dec97699f6dfad7f8c9d6228b6b34823880` |
| `cms/cast/train-tank.glb` | Black tank car with graffiti | 948,668 | 15,999 | 2,368,420 | `0fea8de84b8306c46b28c71652f14ba64d9db35dc76dd604b63f569b447c8e5e` | `92adb5de82f4e965879c92264b03b8dcce62221238b79ccd956808e1a9f19a71` |
| `cms/cast/train-wood.glb` | 1920s wooden boxcar | 832,796 | 15,989 | 2,786,330 | `14e439e95487721bfd5989894178a213feee8e1dc5683f72488e1928a112441a` | `30e8a0c08627b83e714811529a676725e79fdca53b96d0d315406da098072516` |
| `cms/cast/train-blue.glb` | Short blue boxcar | 868,964 | 16,000 | 2,374,048 | `bb445e2b1893151816f716c4826e478398ffa0e9fac9d6f9e973e83d05fd7073` | `6848d6d4aba1bd464051411dcfd393c3b41daa83ae0f13af6170586b74a5f0f2` |

If a parked-vehicle file fails to load, those cars keep their normal look. A missing train car is left out.

Rollback: restore `cms/rampage/rampage.js` and `cms/cast/` from the commit before.
