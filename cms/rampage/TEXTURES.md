# Textures: source and licence

Every picture Total Demolition ships or makes, with where it came from and the terms it carries. Checked 2026-12-31.
`tools/td_ledger.py` writes this file and `TEXTURES.json` (the same record, with every hash, for programs) from the files themselves.
`node cms/rampage/tests/textures.test.mjs` fails when a texture is added, changed or removed without this record following.

Covered: every picture in `cms/cast` (44 files), every picture inside a model in `cms/cast` (234 pictures in 144 models) and every texture the game's code makes while it runs (24 places).
The Studio build publishes the whole of `cms/cast`, so files that only the campaign uses are here too.
Not covered: the campaign's own code and its two atlases (`cms/campus3d-assets.md`), the website's pictures under `cms/midnight`, sound, and fonts.

## Where the record stands

| Record | Meaning | Picture files | Models | Pictures inside models |
| --- | --- | ---: | ---: | ---: |
| Verified | Source, author and licence are on record, and the file, or the originals it was built from, matched the publisher's own hashes on 2026-12-31. | 38 | 0 | 0 |
| Noted | Source, licence setting and hashes are written in an earlier note in this repository. Not checked again here. | 0 | 23 | 41 |
| Own work | Made for this project, in code or by the project's owner. No outside source. | 4 | 8 | 8 |
| Partial | A note names the source, but the terms are incomplete. Needs John's confirmation. | 0 | 87 | 157 |
| Missing | The repository does not say where it came from. Needs John's confirmation. | 2 | 26 | 28 |
| Total | | 44 | 144 | 234 |

34 more models in `cms/cast` carry no picture at all (plain colours only), so they have nothing to record here.

## Needs John's confirmation

Nothing below was found to be wrongly used. The repository simply does not hold the statement, so it cannot be shown. One line from John per item closes it; add it to the item's group in `tools/td_ledger.py` and run the tool.

1. **Weapons, rocket and explosion (GAME-016)** (16 models, partial). Missing: the licence setting these were generated under (the 30 December notes say Private; this one says only “paid plan”), and hashes of the originals.
2. **Remains (GAME-016, GAME-020)** (7 models, partial). Missing: where the three props were made and under what terms.
3. **House fittings, campaign props, agents, raiders, two robots and the SUV (GAME-016, GAME-017)** (13 models, partial). Missing: the date, plan and licence setting, and hashes of the originals.
4. **Sprinter, overlord and tank** (3 models, partial). Missing: the date, plan and licence setting for sprinter and tank, and whether the 30 December Private setting covers overlord.
5. **The campaign's cast and hardware, and the copies the game makes of them** (46 models, partial). Missing: which model each file is, and the account, date, plan and licence setting.
6. **Tablet and data-center sign** (2 models, partial). Missing: how the four 512 px surface pictures were made (drawn in Blender, or taken from somewhere).
7. **Landmark buildings (GAME-021)** (11 models, missing). Missing: where each building was made, by whom, when, and under what terms.
8. **Armed townsfolk (GAME-021)** (11 models, missing). Missing: where each was made, by whom, when, and under what terms.
9. **The hero (GAME-021)** (1 model, missing). Missing: where it was made, from what reference, and under what terms.
10. **Helicopter, fighting vehicle and jet (GAME-021)** (3 models, missing). Missing: where each was made, by whom, when, and under what terms.
11. **`cms/cast/leena.jpg`** (missing). Missing: who rendered it, from what, and under what terms.
12. **`cms/cast/morgan.jpg`** (missing). Missing: who rendered it, from what, and under what terms.

Meshy's terms depend on the plan and the licence setting a model was generated under, which is why those two facts are asked for. This file does not interpret Meshy's terms.

## Licences named in this record

- **CC0 1.0 Universal**: https://creativecommons.org/publicdomain/zero/1.0/ (Poly Haven's own statement: https://polyhaven.com/license). A public-domain dedication: the authors waive their rights as far as the law allows, so the work may be copied, changed and sold without asking or crediting. Credits are kept here anyway.
- **Meshy output**: models and their pictures generated on Meshy. The notes record the account, the date and the licence setting where they were written down.
- **Own work**: made in this repository's code, or the owner's own artwork.

## Material layers (GAME-MATERIALS-001)

33 files, three per layer (`-c` colour, `-n` normal and roughness, `-h` height), 1024 px, loaded by `cms/rampage/surfaces.js` on the Medium, High and Ultra tiers.
Each original was fetched from the address pinned in `tools/td-textures.sources.json` and used only after its size and MD5 matched the ones Poly Haven publishes. The originals are not in this repository.

| Layer | Files | From | Author | Licence | Repeats every | What was done |
| --- | --- | --- | --- | --- | --- | --- |
| asphalt | `surf-asphalt-c.jpg`, `-n`, `-h` | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | CC0 1.0 Universal | 3 × 3 m | 2K JPEG originals reduced to 1024 px. Colour: 45% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.0 times the photographed size. |
| concrete | `surf-concrete-c.jpg`, `-n`, `-h` | [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001) | Dimitrios Savva, Rico Cilliers | CC0 1.0 Universal | 3 × 3 m | 2K JPEG originals reduced to 1024 px. Colour: 40% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.0 times the photographed size. |
| brick | `surf-brick-c.jpg`, `-n`, `-h` | [Red Brick 03](https://polyhaven.com/a/red_brick_03) | Rob Tuytel | CC0 1.0 Universal | 1.25 × 1.25 m | 2K JPEG originals reduced to 1024 px. Colour: 50% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.25 times the photographed size. |
| slate | `surf-slate-c.jpg`, `-n`, `-h` | [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) | Rob Tuytel | CC0 1.0 Universal | 5.4 × 5.036 m | 2K JPEG originals, rows 136 to 2046 only, reduced to 1024 px. Colour: 50% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.8 times the photographed size. |
| metal | `surf-metal-c.jpg`, `-n`, `-h` | [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02) | Jenelle van Heerden, Sergej Majboroda | CC0 1.0 Universal | 2.7 × 2.7 m | 2K JPEG originals reduced to 1024 px. Colour: 40% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.0 times the photographed size. |
| plaster | `surf-plaster-c.jpg`, `-n`, `-h` | [White Plaster 02](https://polyhaven.com/a/white_plaster_02) | Rob Tuytel | CC0 1.0 Universal | 2 × 2 m | 2K JPEG originals reduced to 1024 px. Colour: 30% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 2.0 times the photographed size. |
| lawn | `surf-lawn-c.jpg`, `-n`, `-h` | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | CC0 1.0 Universal | 2 × 2 m | 2K JPEG originals reduced to 1024 px. Colour: 35% of the ambient occlusion folded in, then pulled 85% toward lawn green at the same brightness and multiplied by 0.7, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.0 times the photographed size. |
| turf | `surf-turf-c.jpg`, `-n`, `-h` | [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | CC0 1.0 Universal | 2.51 × 2.51 m | 2K JPEG originals reduced to 1024 px. Colour: 35% of the ambient occlusion folded in, then pulled 60% toward lawn green at the same brightness and multiplied by 1.0, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.0 times the photographed size. |
| soil | `surf-soil-c.jpg`, `-n`, `-h` | [Brown Mud 03](https://polyhaven.com/a/brown_mud_03) | Rob Tuytel | CC0 1.0 Universal | 1.95 × 1.95 m | 2K JPEG originals reduced to 1024 px. Colour: 40% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.5 times the photographed size. |
| gravel | `surf-gravel-c.jpg`, `-n`, `-h` | [Gravel Floor 02](https://polyhaven.com/a/gravel_floor_02) | Dimitrios Savva, Jenelle van Heerden | CC0 1.0 Universal | 2 × 2 m | 2K JPEG originals reduced to 1024 px. Colour: 45% of the ambient occlusion folded in, JPEG quality 86. Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: 1.0 times the photographed size. |
| siding | `surf-siding-c.jpg`, `-n`, `-h` | Made in code | this project | Own work | 1.44 × 1.44 m | Made in code, 1024 px. |

The originals, as Poly Haven publishes them (2K JPEG). SHA-256 of each is in `TEXTURES.json` and `tools/td-textures.built.json`.

| Asset | File | Bytes | MD5 |
| --- | --- | ---: | --- |
| asphalt_02 | `asphalt_02_diff_2k.jpg` | 3,075,676 | `336af399fd98a39ab986d8b3bf73b4ff` |
| asphalt_02 | `asphalt_02_nor_gl_2k.jpg` | 4,943,950 | `77ebd1cc0b020ccaa1c6b58f103d1f75` |
| asphalt_02 | `asphalt_02_arm_2k.jpg` | 1,299,186 | `152c0fb79ad6f33040b79779fea98664` |
| asphalt_02 | `asphalt_02_disp_2k.jpg` | 1,131,595 | `d5f850f6c2d283be7482db3b0458a2af` |
| concrete_floor_worn_001 | `concrete_floor_worn_001_diff_2k.jpg` | 482,906 | `6a3645f19f2ac4b7f60f43419c5d09ec` |
| concrete_floor_worn_001 | `concrete_floor_worn_001_nor_gl_2k.jpg` | 870,609 | `210fbc9fe40492177e79fdb4afda268e` |
| concrete_floor_worn_001 | `concrete_floor_worn_001_arm_2k.jpg` | 649,883 | `ed519bf68bcf8581447a9d3fbc1e8c45` |
| concrete_floor_worn_001 | `concrete_floor_worn_001_disp_2k.jpg` | 666,150 | `6e46161e741bf9a18e8f96d1def46f03` |
| red_brick_03 | `red_brick_03_diff_2k.jpg` | 2,969,950 | `df521ebe6c4eb72c3329832acfecd95d` |
| red_brick_03 | `red_brick_03_nor_gl_2k.jpg` | 3,684,630 | `fd2d01b5e0f4de51ca4d7c2b4bcbc22c` |
| red_brick_03 | `red_brick_03_arm_2k.jpg` | 697,262 | `9a627cb7b5f7e174f6a687b35ac10f0d` |
| red_brick_03 | `red_brick_03_disp_2k.jpg` | 595,929 | `6a451cd31000fbb8786c4538d562d0bd` |
| roof_slates_03 | `roof_slates_03_diff_2k.jpg` | 2,083,015 | `ac4940aeb369dd8c8919d3233cb42023` |
| roof_slates_03 | `roof_slates_03_nor_gl_2k.jpg` | 2,741,713 | `3d52d34312b0e44096ce0db7ad9ee3d2` |
| roof_slates_03 | `roof_slates_03_arm_2k.jpg` | 3,128,318 | `bd5ccc76e0a5be82e53d7fb371128395` |
| roof_slates_03 | `roof_slates_03_disp_2k.jpg` | 588,742 | `1a2c1383a37d3fb927e9cad925e54224` |
| corrugated_iron_02 | `corrugated_iron_02_diff_2k.jpg` | 2,325,335 | `88f0ec0310e41f408dd0092c8c53db58` |
| corrugated_iron_02 | `corrugated_iron_02_nor_gl_2k.jpg` | 2,178,443 | `7ce1e415161ddffdf06fb1f9a80bae5c` |
| corrugated_iron_02 | `corrugated_iron_02_arm_2k.jpg` | 4,037,544 | `290894c6b9198558707e9ca713010f02` |
| corrugated_iron_02 | `corrugated_iron_02_disp_2k.jpg` | 821,702 | `fa00e4c5677dd541fb614efe07eb6399` |
| white_plaster_02 | `white_plaster_02_diff_2k.jpg` | 2,568,315 | `35f9c96c16aa0d934da7884b232f6d07` |
| white_plaster_02 | `white_plaster_02_nor_gl_2k.jpg` | 3,379,814 | `a9fa643c4a200686ad89598b545b2adc` |
| white_plaster_02 | `white_plaster_02_arm_2k.jpg` | 894,383 | `8037fca09e797a6664834a00adbe05aa` |
| white_plaster_02 | `white_plaster_02_disp_2k.jpg` | 1,007,108 | `4078dba6ea1f4df9602d28e243e5ab21` |
| leafy_grass | `leafy_grass_diff_2k.jpg` | 4,766,204 | `8014f4dace676a62ed71b3dd76119dae` |
| leafy_grass | `leafy_grass_nor_gl_2k.jpg` | 6,047,262 | `ea5e91abe01dc5e5d7028c68c3bc9194` |
| leafy_grass | `leafy_grass_arm_2k.jpg` | 4,116,600 | `64f2eb364e806301df19edc7a67d65bb` |
| leafy_grass | `leafy_grass_disp_2k.jpg` | 2,545,281 | `9c0a5f6c375be590bda0c28e2c1dfa2a` |
| grass_ground | `grass_ground_diff_2k.jpg` | 3,787,330 | `fd97f2402677e6686b2d9159fc3a4256` |
| grass_ground | `grass_ground_nor_gl_2k.jpg` | 5,968,024 | `c8b2dd95f09868c4aacb91f62c673344` |
| grass_ground | `grass_ground_arm_2k.jpg` | 3,850,286 | `75b34cc0f86f6b7ccd7f41898963ad15` |
| grass_ground | `grass_ground_disp_2k.jpg` | 2,667,246 | `4e924088734d7e63ad0badeb821b184d` |
| brown_mud_03 | `brown_mud_03_diff_2k.jpg` | 2,133,326 | `c3eabb7f0e13ef63091d632c03228163` |
| brown_mud_03 | `brown_mud_03_nor_gl_2k.jpg` | 3,728,131 | `dc36255da382749c33eba9288b1cab34` |
| brown_mud_03 | `brown_mud_03_arm_2k.jpg` | 1,074,767 | `4e92d4c6b9766c4692317c8f6afa1a5e` |
| brown_mud_03 | `brown_mud_03_disp_2k.jpg` | 276,662 | `16c32c178e70d043c4524a3383644197` |
| gravel_floor_02 | `gravel_floor_02_diff_2k.jpg` | 4,698,557 | `db7865191e53523b2b9eabc85a7f73c3` |
| gravel_floor_02 | `gravel_floor_02_nor_gl_2k.jpg` | 5,894,173 | `6d1c9823f61e798fe15388e99668be7a` |
| gravel_floor_02 | `gravel_floor_02_arm_2k.jpg` | 4,204,438 | `864559719eba2c5784390aae97f88233` |
| gravel_floor_02 | `gravel_floor_02_disp_2k.jpg` | 2,160,182 | `3b1b0ad87e97f3723c48d1229eb81870` |

## Other pictures in cms/cast

| File | Bytes | Size | What it is | Source | Licence | Record |
| --- | ---: | --- | --- | --- | --- | --- |
| `asphalt_02_Diffuse.jpg` | 731,707 | 1024 px | Road photo, colour, 1K. The game paints it into the roads on the Low tier and until the material layers have loaded. | Poly Haven: Asphalt 02 by Rob Tuytel ([page](https://polyhaven.com/a/asphalt_02)) | CC0 1.0 Universal | Verified: same size and MD5 (`fa19772d4817754c3efab708c651f5a8`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_diff_1k.jpg) |
| `brown_mud_03_Diffuse.jpg` | 526,262 | 1024 px | Soil photo, colour, 1K. Used by the campaign (cms/campus3d.js), not by Total Demolition. | Poly Haven: Brown Mud 03 by Rob Tuytel ([page](https://polyhaven.com/a/brown_mud_03)) | CC0 1.0 Universal | Verified: same size and MD5 (`b99d14c26debf660457b9497f2facec6`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brown_mud_03/brown_mud_03_diff_1k.jpg) |
| `fir_tree_01_twig_alpha.jpg` | 274,407 | 1024 px | Fir twig, cut-out mask, 1K. Used by the campaign, not by Total Demolition. | Poly Haven: Fir Tree 01 by Rob Tuytel (photography), Rico Cilliers (modelling) ([page](https://polyhaven.com/a/fir_tree_01)) | CC0 1.0 Universal | Verified: same size and MD5 (`9a681881886a9889f662bcfc2db42a97`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_twig_alpha_1k.jpg) |
| `fir_tree_01_twig_diff.jpg` | 371,741 | 1024 px | Fir twig, colour, 1K. Used by the campaign, not by Total Demolition. | Poly Haven: Fir Tree 01 by Rob Tuytel (photography), Rico Cilliers (modelling) ([page](https://polyhaven.com/a/fir_tree_01)) | CC0 1.0 Universal | Verified: same size and MD5 (`d267b1117a5d6dbbbd620bd997fb498e`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_twig_diff_1k.jpg) |
| `grass_ground_Diffuse.jpg` | 876,584 | 1024 px | Grass photo, colour, 1K. The game paints it into the lawns on the Low tier and until the material layers have loaded. | Poly Haven: Grass Ground by Charlotte Baglioni ([page](https://polyhaven.com/a/grass_ground)) | CC0 1.0 Universal | Verified: same size and MD5 (`299047258586c762735b7284d3c662c3`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_ground/grass_ground_diff_1k.jpg) |
| `kloofendal_48d_partly_cloudy_puresky_hdri.hdr` | 1,435,119 | 1024 × 512 | The sky, 1K high-range panorama. It is the backdrop and what every surface mirrors. | Poly Haven: Kloofendal 48d Partly Cloudy (Pure Sky) by Greg Zaal (original), Jarod Guest (sky edits) ([page](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)) | CC0 1.0 Universal | Verified: same size and MD5 (`c69498687e876bf68d2a8b8a62234eb9`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_48d_partly_cloudy_puresky_1k.hdr) |
| `leena.jpg` | 69,422 | 600 × 890 | Campaign portrait. Total Demolition does not load it. | Not written. A portrait of the campaign engineer Leena, added in commit c51bbba. It shows the model in cms/cast/leena.glb. | Not recorded | Missing |
| `morgan.jpg` | 67,624 | 600 × 890 | Campaign portrait. Total Demolition does not load it. | Not written. A portrait of the campaign engineer Morgan, added in commit c51bbba. It shows the model in cms/cast/morgan.glb. | Not recorded | Missing |
| `odc-logo.jpg` | 27,947 | 816 × 126 | Shown on the tablet's screen (cms/rampage/campaign.js, missions.js). | The ODC Matrix logo on a dark ground. The logo is the owner's artwork (tools/make_logo.py says so); this JPEG came in with commit b9f5add. | The project's own mark | Own work |
| `tree_small_02_leaves_alpha.jpg` | 245,083 | 1024 px | Leaves, cut-out mask, 1K. Used by the campaign, not by Total Demolition. | Poly Haven: Tree Small 02 by Rico Cilliers ([page](https://polyhaven.com/a/tree_small_02)) | CC0 1.0 Universal | Verified: same size and MD5 (`d36f9fbfa91af8dc1bca0cbafee70070`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/tree_small_02/tree_small_02_leaves_alpha_1k.jpg) |
| `tree_small_02_leaves_diff.jpg` | 340,003 | 1024 px | Leaves, colour, 1K. Used by the campaign, not by Total Demolition. | Poly Haven: Tree Small 02 by Rico Cilliers ([page](https://polyhaven.com/a/tree_small_02)) | CC0 1.0 Universal | Verified: same size and MD5 (`315cbc2cebfb399e649ccd39112c109a`) as [Poly Haven's file](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/tree_small_02/tree_small_02_leaves_diff_1k.jpg) |

## Pictures inside models

A model's pictures came with the model, so they carry the model's source and terms. Sizes are in pixels; the hash is the first 16 digits of the file's SHA-256 (all 64 are in `TEXTURES.json`, with a hash for every picture).

### Town facades

- Record: **Noted**. Poly Haven: Modular Urban Apartments Facade and Modular Factory Facade by James Ray Cock, Modular Fire Escape by Juniix. One atlas of eight 1K colour maps.
- Licence: CC0 1.0 Universal.
- Written in: cms/rampage/TOWN-ASSETS.md: pages, authors, and the size and SHA-256 of every original.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `town-facades.glb` | colour 2304 px | 660,569 | `656f79b8f5df9e38` |

### Spider and rack robots (GAME-012)

- Record: **Noted**. Meshy, John's account, generated 2026-12-30. Two models.
- Licence: Meshy output under the Private licence setting, as the note records.
- Written in: cms/rampage/ROBOT-ASSETS.md: Meshy task ids, and SHA-256 of the source archive, both originals and every file.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `bot-rack.glb` | colour 2048 px, metal/rough 1024 px, normal 1024 px | 2,222,781 | `8cb25104b85f638a` |
| `bot-rack-mid.glb` | normal 1024 px, colour 1024 px, metal/rough 1024 px | 801,510 | `64de3aa9dcd3fe30` |
| `bot-spider.glb` | colour 2048 px, metal/rough 1024 px, normal 1024 px | 2,125,389 | `87c43c7eef4c38a9` |
| `bot-spider-mid.glb` | normal 1024 px, colour 1024 px, metal/rough 1024 px | 681,793 | `df16c0443b7f2ee0` |
| `bot-spider-mini.glb` | normal 512 px, colour 512 px, metal/rough 512 px | 171,956 | `8c718f40e0fa46d6` |

### Skyline towers and locomotive (GAME-005)

- Record: **Noted**. Meshy, John's account, generated 2026-12-30, from text prompts and generated pictures only. Six models.
- Licence: Meshy output under the Private licence setting, as the note records.
- Written in: cms/rampage/SCENERY-ASSETS.md: SHA-256 of every original and every file.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `sky-black.glb` | colour 512 px, colour 2048 × 1024 | 571,372 | `02f9d1babe9080b0` |
| `sky-concrete.glb` | colour 512 px, colour 2048 × 1024 | 587,059 | `168aa2ae3ee639d8` |
| `sky-deco.glb` | colour 512 px | 113,302 | `5b093f27e4a08bdb` |
| `sky-glass.glb` | colour 512 px | 82,164 | `d53c3cf4248bb0da` |
| `sky-round.glb` | colour 512 px, colour 2048 × 1024 | 507,121 | `6acc6ba9bdc379b7` |
| `train-loco.glb` | colour 1024 px | 262,509 | `491aead21f371f24` |

### Street trees (GAME-006)

- Record: **Noted**. Meshy, John's account, generated 2026-12-30. Five models. The leaf pictures are rendered from each model's own geometry and colour (tools/tree_leaf_cards.py).
- Licence: Meshy output under the Private licence setting, as the note records.
- Written in: cms/rampage/TREE-ASSETS.md: SHA-256 of every original and every file.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `tree-birch.glb` | colour 1024 px, colour 2048 px | 1,263,043 | `75695ab62ce06d37` |
| `tree-cherry.glb` | colour 1024 px, colour 2048 px | 1,333,205 | `9794ca4d1067e472` |
| `tree-maple.glb` | colour 1024 px, colour 2048 px | 1,138,644 | `94073ccd53c6227c` |
| `tree-oak.glb` | colour 1024 px, colour 2048 px | 1,253,079 | `fb4f8d8b05b99385` |
| `tree-pine.glb` | colour 1024 px, colour 2048 px | 625,804 | `ae0df73d182e1ae9` |

### Vans, trucks and train cars (GAME-008, GAME-010)

- Record: **Noted**. Meshy, John's account, generated 2026-12-30. Six models.
- Licence: Meshy output under the Private licence setting, as the note records.
- Written in: cms/rampage/VEHICLE-ASSETS.md: SHA-256 of both source archives, every original and every file.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `train-blue.glb` | colour 1024 px | 278,967 | `bb445e2b18931518` |
| `train-caboose.glb` | colour 1024 px | 325,715 | `bc8e3b6ac22a5515` |
| `train-tank.glb` | colour 1024 px | 368,084 | `0fea8de84b8306c4` |
| `train-wood.glb` | colour 1024 px | 264,767 | `14e439e95487721b` |
| `truck-dump.glb` | colour 1024 px | 324,089 | `8fac327791fa514f` |
| `van-graffiti.glb` | colour 1024 px | 503,898 | `bf9cef7ebe47571f` |

### Weapons, rocket and explosion (GAME-016)

- Record: **Partial**. Meshy: “John made and supplied the ten weapon-related models and the explosion on Meshy on 31 December 2026, and confirmed he is on a paid plan.” The -lite files and site-sentry are reduced copies.
- Licence: Meshy output on a paid plan; the licence setting is not written.
- Written in: cms/rampage/WEAPON-ASSETS.md.
- Missing: the licence setting these were generated under (the 30 December notes say Private; this one says only “paid plan”), and hashes of the originals.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `blast-core.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 398,684 | `5eb279c374dbe811` |
| `gun-ak47.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 308,197 | `f6c71dc9b6b1cccb` |
| `gun-ak47-lite.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 82,309 | `d828396f0cd98d53` |
| `gun-deagle.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 379,090 | `0d2adf03506ac0cc` |
| `gun-flame.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 363,675 | `40c5b739942858d3` |
| `gun-flame-lite.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 92,642 | `e5d2474fb20dd129` |
| `gun-m2.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 330,473 | `c7e63cdb4e2f1afc` |
| `gun-m240.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 377,938 | `5e7713b6d45b1dcf` |
| `gun-m240-lite.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 96,971 | `178c921a052d20bb` |
| `gun-m249.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 261,593 | `df4bb1596e0d178c` |
| `gun-m4.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 297,238 | `8cfec50897a2f5c9` |
| `gun-m4-lite.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 72,910 | `2e94c134e06d73ea` |
| `gun-mp5.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 300,777 | `f4a16c8885ee4905` |
| `gun-smaw.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 286,478 | `b432b4eddc22cff1` |
| `site-sentry.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 78,084 | `c3c9edcca13c398c` |
| `smaw-rocket.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 79,468 | `d8768b21986dfb9b` |

### Remains (GAME-016, GAME-020)

- Record: **Partial**. The note calls them “three gore props John supplied” and does not say where they were made. The -lite files and gore-scrap are reduced from them by tools/gore_lite.mjs.
- Licence: Not recorded.
- Written in: cms/rampage/WEAPON-ASSETS.md.
- Missing: where the three props were made and under what terms.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `gore-bones.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 354,265 | `ab8bd2a23e02b752` |
| `gore-bones-lite.glb` | colour 512 px | 65,553 | `0cae6ab110793514` |
| `gore-pile.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 83,510 | `a789d3a4ee2d5de5` |
| `gore-pile-lite.glb` | colour 512 px | 65,210 | `642345a203b10bba` |
| `gore-pool.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 157,534 | `b14d3ad5a4f6862a` |
| `gore-pool-lite.glb` | colour 512 px | 30,691 | `cd48626989e55f3f` |
| `gore-scrap.glb` | colour 256 px | 18,517 | `46612fa8d7e58430` |

### House fittings, campaign props, agents, raiders, two robots and the SUV (GAME-016, GAME-017)

- Record: **Partial**. Meshy, as the note labels each one (“John's Meshy models”, “Meshy”). town-window-far is a set of boxes carrying a picture of town-window.
- Licence: Meshy output; plan and licence setting are not written.
- Written in: cms/rampage/WEAPON-ASSETS.md.
- Missing: the date, plan and licence setting, and hashes of the originals.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `bot-riot.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 587,769 | `64d2d7982e6ca05e` |
| `bot-scrap.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 492,548 | `44ce9d4daa3e1fae` |
| `car-suv.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 239,417 | `284fe3f611a19a0e` |
| `foe-agent-a.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 229,437 | `7e0805c7e6026d2c` |
| `foe-agent-b.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 254,710 | `af6593e167bbbe5b` |
| `foe-pyro.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 415,524 | `e246893374f5da5e` |
| `foe-wasteland.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 417,622 | `65a800b48c6fe481` |
| `site-barrier.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 130,575 | `d8193fe28c04e87e` |
| `site-generator.glb` | colour 1024 px, metal/rough 512 px, normal 1024 px | 427,404 | `8c65e98bfc0f0cb7` |
| `town-door.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 81,979 | `3e6581a92a0c4148` |
| `town-porch.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 68,544 | `5ae69f7f9f68038d` |
| `town-window.glb` | colour 512 px, metal/rough 256 px, normal 512 px | 89,819 | `4449a95b549e1c58` |
| `town-window-far.glb` | colour 512 × 448 | 39,320 | `c04f3fc2b5c7ac2e` |

### Sprinter, overlord and tank

- Record: **Partial**. “sprinter.glb, overlord.glb and tank.glb come from Meshy models, reduced and split into separate limbs (or hull and turret) in Blender.” cms/rampage/ROBOT-ASSETS.md adds that Meshy task 01a2ca01-7d76-738d-9486-a6b1ca689b85 is “a second conversion of the robot already in the game as overlord.glb”.
- Licence: Meshy output; plan and licence setting are not written.
- Written in: cms/campus3d-assets.md, cms/rampage/ROBOT-ASSETS.md.
- Missing: the date, plan and licence setting for sprinter and tank, and whether the 30 December Private setting covers overlord.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `overlord.glb` | normal 1024 px, colour 1024 px, metal/rough 1024 px | 438,281 | `afdb86199305fc71` |
| `sprinter.glb` | colour 1024 px | 188,810 | `b208574f236f4e53` |
| `tank.glb` | normal 1024 px, colour 1024 px, metal/rough 1024 px | 1,135,564 | `6d9653c9eb9d94a1` |

### The campaign's cast and hardware, and the copies the game makes of them

- Record: **Partial**. Meshy, in general terms only: “The people, robot designs, dozer, vehicle and hardware references were generated for this project in Meshy.” No file is named. The lite-, town-, near- and site- files are reduced or rigged copies (same note; cms/rampage/WEAPON-ASSETS.md; tools/rig_townspeople.py, tools/near_townspeople.py).
- Licence: Meshy output; account, plan and licence setting are not written.
- Written in: cms/campus3d-assets.md.
- Missing: which model each file is, and the account, date, plan and licence setting.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `activist.glb` | colour 1024 px | 162,325 | `49e0a3f90da05335` |
| `ai_server.glb` | colour 1024 px | 259,773 | `d112eef149a5323d` |
| `cdu.glb` | colour 1024 px | 196,494 | `1b0d65b42f80d294` |
| `chair.glb` | colour 1024 px | 118,613 | `76e923656332dd72` |
| `councilor.glb` | colour 1024 px | 127,432 | `f50a5c28bb02c3d0` |
| `crawler.glb` | colour 1024 px | 384,938 | `ca9f5731691237d6` |
| `crossover.glb` | colour 1024 px | 189,478 | `64f2a46174057603` |
| `dimm.glb` | colour 1024 px | 308,603 | `a08c8a84839d3df1` |
| `gpu.glb` | colour 1024 px | 98,671 | `7cf1066fa73e2e98` |
| `leena.glb` | colour 1024 px | 155,358 | `cbc70193ac21a659` |
| `lite-activist.glb` | colour 512 px | 43,881 | `da7f59a135c27f4f` |
| `lite-chair.glb` | colour 512 px | 33,349 | `5f14a5f99a0540ac` |
| `lite-councilor.glb` | colour 512 px | 36,045 | `53d1ca1a40b4f7fa` |
| `lite-crawler.glb` | colour 1024 px | 220,958 | `e4f9d2ecc57145d0` |
| `lite-crossover.glb` | colour 512 px | 58,022 | `542dea40cd8e21e5` |
| `lite-neighbor.glb` | colour 512 px | 46,041 | `6dcd93d08686f1a9` |
| `lite-organizer.glb` | colour 512 px | 39,665 | `36f9f9eabb56af7f` |
| `lite-planner.glb` | colour 512 px | 35,105 | `8d094fc434cb9191` |
| `lite-security.glb` | colour 512 px | 39,129 | `156de7758f783920` |
| `lite-stalker.glb` | colour 512 px | 72,156 | `0a6a54ce2fdd88a2` |
| `mainboard.glb` | colour 1024 px | 331,122 | `1b2ba946e297ef0a` |
| `morgan.glb` | colour 1024 px | 213,921 | `848b70d732c170c5` |
| `near-activist.glb` | colour 1024 px | 121,056 | `311ec9039fa21e3a` |
| `near-chair.glb` | colour 1024 px | 82,940 | `ee63a13d8b7c9d6e` |
| `near-councilor.glb` | colour 1024 px | 103,785 | `54ae6edef6cd57e1` |
| `near-neighbor.glb` | colour 1024 px | 136,519 | `ea587aa194bf56ed` |
| `near-organizer.glb` | colour 1024 px | 103,962 | `734f468861605c5c` |
| `near-planner.glb` | colour 1024 px | 83,147 | `572fe7f059d75eb1` |
| `neighbor.glb` | colour 1024 px | 174,596 | `80a237c5fe251ef4` |
| `nightwatch.glb` | colour 1024 px | 247,290 | `bbc730dd4f060568` |
| `organizer.glb` | colour 1024 px | 143,735 | `b8f7464798390e6c` |
| `planner.glb` | colour 1024 px | 106,609 | `83d813659325ed0b` |
| `psu.glb` | colour 1024 px | 173,218 | `be64e457f0475c89` |
| `rack.glb` | colour 1024 px | 161,404 | `2b6b376d3efc1fd1` |
| `security.glb` | colour 1024 px | 123,124 | `c12746f990ba2163` |
| `server.glb` | colour 1024 px | 169,328 | `41d4502bf9aafe6c` |
| `site-cdu.glb` | colour 512 px | 60,095 | `5bdef3adda5e4f98` |
| `site-rack.glb` | colour 512 px | 50,639 | `6e38f41ff65235d1` |
| `stalker.glb` | colour 1024 px | 266,205 | `e9fc91fc7421f4dd` |
| `switch.glb` | colour 1024 px | 171,355 | `32bde7023e51ce49` |
| `town-activist.glb` | colour 512 px | 43,881 | `1c3ccc35a76c38d7` |
| `town-chair.glb` | colour 512 px | 33,349 | `6d53799f0310c7bf` |
| `town-councilor.glb` | colour 512 px | 36,045 | `61160c5cacb6fb90` |
| `town-neighbor.glb` | colour 512 px | 46,041 | `47aa39f56ccf9887` |
| `town-organizer.glb` | colour 512 px | 39,665 | `329fd763d8602f26` |
| `town-planner.glb` | colour 512 px | 35,105 | `20a44100756a5c27` |

### Tablet and data-center sign

- Record: **Partial**. Built in Blender for this game (commit b9f5add, “Branded tablet and lit ODC Matrix signs”). The logo pictures are the project's own mark: the tablet's is byte for byte cms/midnight/art/logo-night.png, and the sign's face is a 1760 × 286 plate of the same logo. How the four 512 px surface pictures (metal, rubber_n, glass, brushed) were made is not written.
- Licence: The project's own mark for the logo pictures; not recorded for the four surface pictures.
- Written in: the files themselves and commit b9f5add.
- Missing: how the four 512 px surface pictures were made (drawn in Blender, or taken from somewhere).

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `dc-sign.glb` | colour/glow 1760 × 286, metal/rough 512 px | 242,827 | `c009cc402596356d` |
| `tool-tablet.glb` | metal/rough 512 px, normal 512 px, metal/rough 512 px, colour 1632 × 252 | 387,266 | `cad3f1318a3e1ef4` |

### Landmark buildings (GAME-021)

- Record: **Missing**. Not written. Added in commits 0229dba and 3007e09 (bld-giga, bld-hq). tools/slice_building.py cuts “a finished building” into pieces and does not say where the building came from.
- Licence: Not recorded.
- Written in: none.
- Missing: where each building was made, by whom, when, and under what terms.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `bld-barn.glb` | colour 1536 px | 728,636 | `042f9cb95aa96cf7` |
| `bld-church.glb` | colour 1536 px | 641,244 | `785c9e95b65a77ec` |
| `bld-civic.glb` | colour 1536 px | 675,427 | `c8f6050a7115fa14` |
| `bld-diner.glb` | colour 1536 px | 447,077 | `92eebe7b288c8071` |
| `bld-firehouse.glb` | colour 1536 px | 540,639 | `118f5b3c241ef7d9` |
| `bld-giga.glb` | colour 2048 px | 880,734 | `c94272136077cf75` |
| `bld-hardware.glb` | colour 1536 px | 625,365 | `21546f9a59ed8b82` |
| `bld-hq.glb` | colour 2048 px | 448,945 | `5ff72b115689b828` |
| `bld-office.glb` | colour 1536 px | 657,789 | `5b6f4e676d1977f3` |
| `bld-station.glb` | colour 2048 px | 1,011,506 | `73a6b911cb5fc89b` |
| `bld-theater.glb` | colour 1536 px | 389,997 | `b7d3b53cea224539` |

### Armed townsfolk (GAME-021)

- Record: **Missing**. Not written. Added in commit 0229dba. They stand on the game's soldier skeleton, which is what tools/rig_enemy.py does to “a T- or A-posed Meshy person”: a hint, not a record.
- Licence: Not recorded.
- Written in: none.
- Missing: where each was made, by whom, when, and under what terms.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `foe-beekeeper.glb` | colour 1024 px | 146,056 | `ab0d6d6e732093dc` |
| `foe-chef.glb` | colour 1024 px | 223,509 | `da6e855a0b5fb1f4` |
| `foe-fisher.glb` | colour 1024 px | 210,284 | `0be68df7bfdb410a` |
| `foe-hazmat.glb` | colour 1024 px | 114,797 | `c1390ac076243b4d` |
| `foe-lumber.glb` | colour 1024 px | 199,305 | `026c83d6b44bf2e7` |
| `foe-mail.glb` | colour 1024 px | 157,292 | `27d330d045388eb6` |
| `foe-nurse.glb` | colour 1024 px | 144,451 | `94dd935904357d25` |
| `foe-officer.glb` | colour 1024 px | 114,019 | `68efbe312aa00147` |
| `foe-operator.glb` | colour 1024 px | 183,854 | `a063d8ac2d1aa6e2` |
| `foe-ranger.glb` | colour 1024 px | 142,234 | `f6d1ba28d52614e7` |
| `foe-welder.glb` | colour 1024 px | 156,380 | `228de3266329f266` |

### The hero (GAME-021)

- Record: **Missing**. Not written. Added in commit 3007e09 (“John as the hero”). tools/rig_hero.py carries the same “Meshy person” header as rig_enemy.py: a hint, not a record.
- Licence: Not recorded.
- Written in: none.
- Missing: where it was made, from what reference, and under what terms.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `hero-john.glb` | colour 2048 px, metal/rough 2048 px, normal 2048 px | 1,655,012 | `03fafabd021ea4ff` |

### Helicopter, fighting vehicle and jet (GAME-021)

- Record: **Missing**. Not written. Added in commit 0229dba. tools/split_vehicle.py cuts “a one-piece vehicle” into moving parts and does not say where it came from.
- Licence: Not recorded.
- Written in: none.
- Missing: where each was made, by whom, when, and under what terms.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `v-heli.glb` | colour 2048 px | 664,847 | `79930f6097529728` |
| `v-ifv.glb` | colour 2048 px | 1,049,142 | `8db28ae4e338d805` |
| `v-jet.glb` | colour 2048 px | 764,921 | `1f670c62d224ae60` |

### Server parts kit, KIT-002 (GAME-ASSET-FIDELITY-003)

- Record: **Own work**. Modelled for this game in Blender by tools/td_kit2_build.py from the numbers in tools/td_kit2/parts. The only pictures are the printed labels, which tools/td_kit2/labels.py draws: flat colours, made-up codes from a fixed seed, and lettering set in Blender's built-in font (Bfont, which Blender ships for use in what is made with it). No photograph, scan, download or generated image goes into them. Every name and number on a label is made up for the game.
- Licence: Original work for this project.
- Written in: tools/td_kit2/labels.py and each part's pictures(); the hash of every label picture is in tools/td-kit2.built.json.

| Model | Pictures | Picture bytes | File SHA-256 |
| --- | --- | ---: | --- |
| `kit2-dimm-ddr5.glb` | colour 512 × 128 | 5,147 | `f5d5af9a05f51b52` |
| `kit2-dimm-ddr5-lod1.glb` | colour 512 × 128 | 5,147 | `52b239ccb857611a` |
| `kit2-fan-8038.glb` | colour 512 × 256 | 6,251 | `583ebfd780f5639b` |
| `kit2-fan-8038-lod1.glb` | colour 512 × 256 | 6,251 | `d07a8975d09f0dcc` |
| `kit2-gpu-fhfl.glb` | colour 512 × 192 | 6,775 | `49d43c4a2bdda3a4` |
| `kit2-gpu-fhfl-lod1.glb` | colour 512 × 192 | 6,775 | `c213b24f58f69fd1` |
| `kit2-heatsink-2u.glb` | colour 512 × 256 | 7,123 | `c0e6819366e04194` |
| `kit2-heatsink-2u-lod1.glb` | colour 512 × 256 | 7,123 | `b0b5c55d352cfa43` |

### Models with no picture

`breaker.glb`, `cab-heli.glb`, `cab-tank.glb`, `dc-chiller.glb`, `dc-core.glb`, `dc-drums.glb`, `dc-fence.glb`, `dc-gate.glb`, `dc-hall-door.glb`, `dc-mast.glb`, `dc-pipes.glb`, `dc-switchgear.glb`, `dc-tank.glb`, `dc-tower.glb`, `dc-transformer.glb`, `dc-turret.glb`, `dc-ups.glb`, `dc-vent.glb`, `gear.glb`, `gun-launcher.glb`, `gun-rifle.glb`, `gun-shotgun.glb`, `hands.glb`, `kit-chassis-4u-eia.glb`, `kit-chassis-4u-orv3.glb`, `kit-gpu-fhfl.glb`, `kit-rack-eia.glb`, `kit-rack-orv3.glb`, `kit2-dimm-ddr5-lod2.glb`, `kit2-fan-8038-lod2.glb`, `kit2-gpu-fhfl-lod2.glb`, `kit2-heatsink-2u-lod2.glb`, `raider-drone.glb`, `town-light.glb`.

## Textures the game makes while it runs

None of these is a file. Each is drawn or computed by the game's own code, so each is the project's own work; the last column says which shipped pictures, if any, go into it.

| Where | Made by | What it is | Made from |
| --- | --- | --- | --- |
| `cms/cast/actors.js:25` | `CanvasTexture(art)` | Lettering on the placard a townsperson carries (code shared with the campaign). | drawn in code |
| `cms/rampage/arsenal.js:25` | `CanvasTexture(c)` | Weapon effects: muzzle-flash petals, flame plume, bullet hole, blast ring (one maker, several pictures). | drawn in code |
| `cms/rampage/campaign.js:96` | `CanvasTexture((()=>` | Warning mark that floats over campaign equipment. | drawn in code |
| `cms/rampage/campaign.js:133` | `CanvasTexture(tab)` | The tablet's live screen, 512 × 336. | drawn in code, with cms/cast/odc-logo.jpg |
| `cms/rampage/look.js:189` | `WebGLRenderTarget(w,h,` | The frame itself, in high range, before glow and grading. | the game's own picture |
| `cms/rampage/look.js:192` | `WebGLRenderTarget(cw,ch,` | The glow chain: the frame again at half size, several times. | the game's own picture |
| `cms/rampage/loot.js:5` | `CanvasTexture(c)` | Loot beam, its ground ring and the banknote face (one maker, three pictures). | drawn in code |
| `cms/rampage/missions.js:37` | `CanvasTexture(c)` | The screen of the mission tablet, 512 × 336. | drawn in code, with cms/cast/odc-logo.jpg |
| `cms/rampage/panel.js:25` | `CanvasTexture(c)` | Soft shadow under the figure in the character panel. | drawn in code |
| `cms/rampage/rampage.js:268` | `CanvasTexture(gc)` | The town's ground, 4096 px (2048 on a phone). With material layers on it is a flat plan the ground shader reads; otherwise the grass and asphalt photos are painted into it. | drawn in code, with cms/cast/grass_ground_Diffuse.jpg and asphalt_02_Diffuse.jpg |
| `cms/rampage/rampage.js:341` | `CanvasTexture(q)` | The street block and the field outside the town, made the same way as the town's ground (one maker, two pictures). | drawn in code, with the same two photos |
| `cms/rampage/rampage.js:407` | `CanvasTexture(paper)` | Fir outlines for the far tree line, 192 × 384. | drawn in code |
| `cms/rampage/rampage.js:467` | `CanvasTexture(sheet)` | Twigs and leaf clusters for the crowns of the code-built trees, 256 px. | drawn in code |
| `cms/rampage/rampage.js:511` | `CanvasTexture(blot)` | Ground stain shape, 128 px. | drawn in code |
| `cms/rampage/rampage.js:514` | `CanvasTexture(tc)` | Tread marks, 64 px. | drawn in code |
| `cms/rampage/rampage.js:609` | `DataTexture(data,nb*3` | Table of bone positions for the crowd, baked from the townspeople's animation clips. Numbers, not a picture. | computed from cms/cast/town-*.glb |
| `cms/rampage/rampage.js:914` | `CanvasTexture(c);t.flipY` | New clothes for an enemy: a copy of the model's own colour picture with the uniform and cap re-dyed. | each enemy model's own picture |
| `cms/rampage/rampage.js:1353` | `CanvasTexture(ink)` | Shop lettering, 2048 × 1024. | drawn in code |
| `cms/rampage/rampage.js:1684` | `CanvasTexture(shade)` | Contact shadow under vehicles and people, 96 px. | drawn in code |
| `cms/rampage/rampage.js:1786` | `CanvasTexture(c);t.colorSpace` | Protest-sign lettering, one sheet for all signs (one maker, two sheets). | drawn in code |
| `cms/rampage/rampage.js:1797` | `PMREMGenerator(renderer)` | Blurred copies of the sky that surfaces mirror. | computed from the sky panorama |
| `cms/rampage/rampage.js:1819` | `WebGLRenderTarget(Math.min(W` | A photograph of each skyline tower, taken in the game and shown in place of the tower. | rendered from cms/cast/sky-*.glb |
| `cms/rampage/robot-bay.js:52` | `PMREMGenerator(renderer)` | The same blurred sky, in the Robot Bay viewer. | computed from the sky panorama |
| `cms/rampage/surfaces.js:275` | `DataArrayTexture(data,size,size,n)` | The material layers packed for the graphics card: colour with height, and normal with roughness (one maker, two stacks). | the 33 cms/cast/surf-*.jpg files |

## Keeping this record true

- New or changed texture: add its fact to `tools/td_ledger.py`, then `python tools/td_ledger.py`. The tool stops if any picture, model or texture-making call has no fact.
- New material layer: pin the originals in `tools/td-textures.sources.json`, then `python tools/td_textures.py fetch CACHE` and `build CACHE`, then the line above.
- `python tools/td_ledger.py check` and `node cms/rampage/tests/textures.test.mjs` both fail when the files and this record disagree.
- Only CC0 sources (Poly Haven, ambientCG) for downloaded textures, as the art brief requires. Nothing downloaded is committed; only what the build tool makes from it.
