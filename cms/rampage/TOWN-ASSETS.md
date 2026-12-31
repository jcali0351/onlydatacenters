# Cedar Valley architecture

The single runtime file is `cms/cast/town-facades.glb`. The existing Studio collector copies it to `cast/town-facades.glb` alongside the game. Its material and geometry are self-contained. The game makes no requests to the artists' sites.

## Poly Haven credits and terms

All three sources are [CC0 1.0 Universal](https://polyhaven.com/license). The asset pages and first-party download lists were checked on 2026-12-31 UTC. Only asset files are incorporated. Preview renders, web content and trademarks are excluded.

- 1 · [Modular Urban Apartments Facade](https://polyhaven.com/a/modular_urban_apartments_facade) by James Ray Cock
- 2 · [Modular Factory Facade](https://polyhaven.com/a/modular_factory_facade) by James Ray Cock
- 3 · [Modular Fire Escape](https://polyhaven.com/a/modular_fire_escape) by Juniix

## Runtime budget

- 1,558,420 bytes, SHA-256 `656f79b8f5df9e3858f1107b39f955ee1147c4f113955ff4e5343252572faf2f`
- 12 reusable meshes, 21,900 vertices and 16,592 indexed triangles before instancing
- One embedded 2,304 × 2,304 JPEG diffuse atlas, 8 tiles of 768 × 768 from 1K source maps. Decoded RGBA including mipmaps is approximately 27 MiB.
- One shared material for architecture. The renderer adds its own 2,048 × 1,024 shop lettering canvas, one 256² foliage mask, one 192 × 384 fir mask and one 96² contact shadow. The terrain, trim, gable and water tower surfaces are constructed locally.
- Distance tiers use detailed window assemblies to 37–45 m, stairs to 44 m, trim and inexpensive fallback panes farther out. Visibility depends on view, owner panels and distance. The detailed GLB has one geometry level per module. No animation, lights, cameras or external images are embedded.

## Geometry manifest

Source IDs correspond to the credits above. Node indices are zero-based in the original 1K glTF scenes.

| Module | Source | Node IDs | Vertices | Triangles |
| --- | --- | --- | ---: | ---: |
| Entry | 1 | 1 | 1,774 | 1,360 |
| Bay | 1 | 128 | 1,891 | 1,264 |
| Sash | 1 | 134 | 1,344 | 730 |
| Belt | 1 | 23 | 30 | 18 |
| Transom | 2 | 19 | 454 | 316 |
| Store | 2 | 20 | 714 | 524 |
| Mill | 2 | 40 | 1,428 | 1,048 |
| Cornice | 2 | 80 | 45 | 48 |
| Crown | 2 | 90 | 62 | 32 |
| Portal | 2 | 174 | 994 | 806 |
| Garage | 2 | 181 | 708 | 468 |
| Escape | 3 | 0, 2, 3, 5, 6 | 12,456 | 9,978 |

## Conversion notes

The conversion extracted indexed positions, normals and UVs from the listed original nodes. It dropped layout transforms for isolated pieces. For the stair assembly the original node translations were retained with vertical offsets of −1, 0, +1, +2 and +3 m in the listed order to bring the separated landings, flight and railings together. Each module was normalized to centered unit width and height, with depth from 0 to 1 facing +Z. Normals were adjusted for the nonuniform transform. UVs were clamped to their tile with a 0.3% inset. The scalar attribute `_GLASS` identifies glass primitives for the game's reflective finish.

Diffuse tiles run left to right, then down. FFmpeg used Lanczos scaling, 4:4:4 JPEG quality 3 and one unused black tile. The original packed ARM maps were inspected as candidate inputs and are excluded from the runtime atlas. The original gameplay data, hit volumes, cast and sound assets are separate.

`modular_urban_apartments_facade_objects_diff_1k.jpg` · `modular_urban_apartments_facade_trim_01_diff_1k.jpg` · `modular_factory_facade_windows_diff_1k.jpg` · `modular_factory_facade_trim_01_diff_1k.jpg` · `modular_factory_facade_garage_diff_1k.jpg` · `modular_factory_facade_doors_diff_1k.jpg` · `modular_fire_escape_01_diff_1k.jpg` · `modular_fire_escape_02_diff_1k.jpg`

## Download manifest

Each file was checked against the first-party download size and MD5. The SHA-256 below is for the original file before conversion. “Reviewed” files were downloaded for evaluation only. None of the raw source packages ship with this change.

| Source | Original download | Use | Bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| 1 | [modular_urban_apartments_facade_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_1k.gltf) | Geometry | 270,799 | `1a5a17dffd27fb9e1236dea7e51c4e0393a9d88ed0885a0621e67a37f80b27eb` |
| 1 | [textures/modular_urban_apartments_facade_plaster_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_plaster_arm_1k.jpg) | Reviewed | 533,411 | `71c2ab6cfe97411f0111e99658b88cd22946abc96a3ed67051e06dab8dde5cb8` |
| 1 | [textures/modular_urban_apartments_facade_objects_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_objects_diff_1k.jpg) | Atlas | 576,336 | `038083f96e63d92e6a30685f1a7f5b5b01a6448118dfecd6ed364d31088db7df` |
| 1 | [textures/modular_urban_apartments_facade_trim_01_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_trim_01_diff_1k.jpg) | Atlas | 553,769 | `62510c9e167363da1ff101b03d0c7705c74cb0e20bb02fc7bc0596f9da26ac8c` |
| 1 | [textures/modular_urban_apartments_facade_trim_01_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_trim_01_arm_1k.jpg) | Reviewed | 651,756 | `b3fe0aa9389d827afa4a29e15842209a6d8dadb86eca9a0b462c2c9fe4f58987` |
| 1 | [textures/modular_urban_apartments_facade_objects_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_objects_arm_1k.jpg) | Reviewed | 790,231 | `16c23388d22461b5fc8f2a879e5549bc1591d99e0da4f0c057fe2a49c458da38` |
| 1 | [textures/modular_urban_apartments_facade_trim_02_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_trim_02_diff_1k.jpg) | Reviewed | 499,399 | `10097392fa107eb3723fff229f1f9522dedd2f91e4bdc3eaac884325d42ddf8e` |
| 1 | [modular_urban_apartments_facade.bin](https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/modular_urban_apartments_facade/modular_urban_apartments_facade.bin) | Geometry | 8,168,772 | `f041e71b6bd31864f20dd64d3a82519454a603c300686161e0349ff44f838bf2` |
| 1 | [textures/modular_urban_apartments_facade_trim_02_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_trim_02_arm_1k.jpg) | Reviewed | 706,292 | `45a49a17b19b7d579237ec343b56ebee79ce1b06cb9d1179af8609d64ee1c27f` |
| 1 | [textures/modular_urban_apartments_facade_plaster_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_plaster_diff_1k.jpg) | Reviewed | 519,200 | `aac6cb79d9a3f73ad360077a439e1b81b1e919d6ace658a27225b20858bcad3c` |
| 2 | [modular_factory_facade_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/modular_factory_facade/modular_factory_facade_1k.gltf) | Geometry | 372,666 | `41ff58b722f9cb3e9db8bcacae3163946603ae99a1d42bb6f9045d7c4ec0f179` |
| 2 | [textures/modular_factory_facade_brick_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_brick_diff_1k.jpg) | Reviewed | 1,115,986 | `852b01c61efc07fd8e60e59767657ef51112bf65f5eaf184f02c27ea5170582d` |
| 2 | [textures/modular_factory_facade_doors_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_doors_diff_1k.jpg) | Atlas | 570,733 | `157b59b9d1c929e51e2747f4f9481389743acba539308cecbb98c17294b6c7e1` |
| 2 | [textures/modular_factory_facade_trim_01_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_trim_01_arm_1k.jpg) | Reviewed | 733,418 | `0ab1657c75a9b5beb3d5552adfafccdd5174c391f20ccd6c0b41939c1a8bfe3f` |
| 2 | [textures/modular_factory_facade_doors_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_doors_arm_1k.jpg) | Reviewed | 723,782 | `794b16de5bd2aae6431fd8aee7b10b3b1095bbe89b233a158a1e031e0a27c4e3` |
| 2 | [textures/modular_factory_facade_trim_01_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_trim_01_diff_1k.jpg) | Atlas | 617,348 | `beff49832938c5493a4b5bbb82eeabd138c29c6523e5228e006f702859bbc87f` |
| 2 | [textures/modular_factory_facade_windows_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_windows_arm_1k.jpg) | Reviewed | 873,236 | `7bfc0d579188dd88bb2d8962ae81402e6ccabff244709e68ba3be4cc5d500d0d` |
| 2 | [textures/modular_factory_facade_garage_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_garage_diff_1k.jpg) | Atlas | 588,149 | `d1cf6239c7364900b02279600937a4c9bf0a21d315efabf18f16d5637020e39f` |
| 2 | [textures/modular_factory_facade_brick_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_brick_arm_1k.jpg) | Reviewed | 726,245 | `322cba4e6b03e39fa2a57335deddfbda6d819f8b29b108b9000790ded99b0d95` |
| 2 | [textures/modular_factory_facade_windows_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_windows_diff_1k.jpg) | Atlas | 619,613 | `d361dacbd23095dacf1d82eb5a509a305c44b007f8adfb221dc2e5efe56180e0` |
| 2 | [modular_factory_facade.bin](https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/modular_factory_facade/modular_factory_facade.bin) | Geometry | 6,269,260 | `12702fb065a838695e0621e1aac3947af92d32c439fb965c8b0563ad691fed70` |
| 2 | [textures/modular_factory_facade_garage_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_factory_facade/modular_factory_facade_garage_arm_1k.jpg) | Reviewed | 682,331 | `a72cfa9020a0a7aad2476b2ceb3c60dc21ac69d4e9026dcddc82710e6784b40f` |
| 3 | [modular_fire_escape_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/modular_fire_escape/modular_fire_escape_1k.gltf) | Geometry | 13,672 | `3a28e24cf2b6fc32c86f4fd378a372f9c3babfb9c2206036c6276d5bb47df2fd` |
| 3 | [textures/modular_fire_escape_01_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_fire_escape/modular_fire_escape_01_arm_1k.jpg) | Reviewed | 711,858 | `ca4ada942209b9b880b180f0646e1bf7c86f46b7599b12ff56b4ef6ad533c44d` |
| 3 | [textures/modular_fire_escape_02_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_fire_escape/modular_fire_escape_02_arm_1k.jpg) | Reviewed | 732,941 | `b4b65ebcd05e6c4502240a46eebd6535e9f83c0c65e0baaebaf25dae207c7c95` |
| 3 | [modular_fire_escape.bin](https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/modular_fire_escape/modular_fire_escape.bin) | Geometry | 515,356 | `5173033f47b33cbfe47fb38fb18ad99e6d78070ab7e1faf6fcc5a002afe98728` |
| 3 | [textures/modular_fire_escape_02_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_fire_escape/modular_fire_escape_02_diff_1k.jpg) | Atlas | 615,280 | `9e969f5912b61aee6a6aa6dac3d98a4be3a4c92bf3b8f71e80fedc068493aa18` |
| 3 | [textures/modular_fire_escape_01_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/modular_fire_escape/modular_fire_escape_01_diff_1k.jpg) | Atlas | 591,379 | `50b15363269bee95c4c4aeb54a4a4df31a3e52680877fe286259c92885c17b74` |
