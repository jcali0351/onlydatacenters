# What a new model file must be: loader, texture ledger, release

GAME-ASSET-FIDELITY-003 / KIT-002, inventory note. Written 2027-01-01. Nothing in the repository was changed to make it: every probe was a scratch file outside it, and the only file written here is this one.

## State examined

- Branch `game-asset-fidelity-003`. The game files cited below are the same at the branch's base `c741f10` and at its head `e6530b9`, and the line numbers are theirs: `cms/cast/loader.js`, `kit.js`, `kit-rows.js`, `actors.js`; `cms/rampage/rampage.js`, `look.js`, `surfaces.js`; `cms/rampage/tests/kit*.test.*` and `textures.test.mjs`; `cms/midnight/studio.py`.
- The branch moved twice while this note was being made. `fee6f94` added `tools/td_kit2/`. `e6530b9` added the first KIT-002 part (`cms/cast/kit2-gpu-fhfl.glb` and two lower levels), `cms/cast/kit2.json`, `cms/rampage/tests/kit2.test.mjs`, `tools/td_ledger.py` and a regenerated ledger. Those three model files were measured too (sections 1.6 and 7).
- `origin/main` moved in the same hours, from `c741f10` to `9163a9d` and then to `a0ad3c8`. Section 4.5 says what that changes, with the line numbers at `a0ad3c8`.
- The branch's work tree was still changing when this was finished (more KIT-002 parts being built, not yet committed). They were not examined.

Marks: **[M]** measured in this step (section 7 says how), **[R]** read in the code and not run, **[NV]** not verified.

Loader references read `loader.js:2 col N`. `cms/cast/loader.js` is 8 physical lines; line 1 is the licence line, all loader code is on line 2 (47,292 characters), and N is the 1-based column in that line.

## 0. Short answers

1. **Loader.** Stock three.js r160 `GLTFLoader`, bundled with `RGBELoader` and `SkeletonUtils` behind `export function factory(THREE)` (`loader.js:2 col 1`, `GLTFLoader` at col 489). The game has no parser of its own. No Draco, KTX2 or meshopt decoder is ever given to it [M: search of `cms/`].
2. **What loads unchanged.** One self-contained `.glb`, glTF 2.0, with plain or quantised attributes, 16 or 32 bit indices, PNG or JPEG pictures stored in bufferViews, metallic-roughness materials, node extras, empty nodes. A file with Draco is rejected [M]. A file that requires KTX2 or meshopt is rejected [R].
3. **Geometry.** The loader merges nothing, recentres nothing and computes neither normals nor tangents [M: none of those calls is in the file]. What is in the file is what is drawn.
4. **After loading.** There is no general hook. Each family of models is adjusted by the code that loads it; a new part gets nothing unless its loading code does it. The look (`cms/rampage/look.js`) applies to every material because it patches the shader source itself.
5. **Ledger.** Every `.glb` in `cms/cast` must be in `cms/rampage/TEXTURES.json` with its size and SHA-256. A file with pictures must be in exactly one group of `tools/td_ledger.py`; a file with none must be in no group. Pictures must be PNG, JPEG or WebP, in bufferViews.
6. **Release.** `cms/midnight/studio.py:48-50` publishes what lies at the top level of `cms/cast` with the suffix `.glb`, `.js`, `.hdr`, `.jpg` or `.mp3`. **`.json` is not published**, so `cms/cast/kit2.json` as it stands at `e6530b9` would be missing from the live site [M]. Sub-folders are not published, so `cms/cast/source/` stays home [M]. There is no size or count ceiling.

## 1. The loader

### 1.1 What it is and where it is made

- `cms/cast/loader.js:1` names it: three.js r160, GLTFLoader, RGBELoader and SkeletonUtils, MIT. `vendor/three.module.min.js` reports `REVISION` "160" [M].
- Outside the tests, loaders are made in six places [M: search of `cms/`]: `cms/rampage/rampage.js:1235` (the rack room, `new GLTFLoader().parse(...)` on bytes it fetched itself at `:1229`), `cms/rampage/rampage.js:1780` (the shared loader `L`, behind 21 of that file's 22 `loadAsync` calls), `cms/cast/actors.js:7`, `cms/rampage/robot-bay.js:12`, `cms/rampage/tech-race-adapter.js:1849` and `cms/rampage/rehearsal/rehearsal.js:111`. None of them calls `setDRACOLoader` (`loader.js:2 col 4237`), `setKTX2Loader` (col 4417) or `setMeshoptDecoder` (col 4464) [M: the same search].
- **The published loader is not the file in the repository.** `cms/midnight/studio.py:52-57` replaces one expression (at `loader.js:2 col 27168`) so that pictures always go through three's `TextureLoader`, an HTML image, and never through `ImageBitmapLoader`, which fetches the picture's `blob:` address. The page policy allows `blob:` for images and not for fetch (`cms/rampage/tests/visual.py:131` holds a copy of that policy; the live header is [NV]). Measured: under that policy the loader as it lies in the repository loads the model and drops every picture ("Couldn't load texture"); the patched one shows them all [M]. The patched file is 50,177 bytes, SHA-256 `0141ce4a363b5ac2cbc69d22de280703a2fcd27a24b464e02c580c06aef8344a`, the digest `cms/rampage/tests/visual.py:31` pins [M].

### 1.2 What it reads

| Feature | What arrives in three.js | Where | Basis |
|---|---|---|---|
| GLB container, glTF 2.0 | Read. `asset.version` below 2 is rejected: "Unsupported asset" | col 20465-20839, col 5117 | M |
| PNG or JPEG in a bufferView | A `Blob` and an object URL, decoded by the browser | col 33523-33706 | M: in the page every picture is an `HTMLImageElement` and is on the graphics card |
| WebP (`EXT_texture_webp`) | Read if the browser decodes WebP. If the file requires it and the browser cannot: rejected | col 7141, 16640-16987, 16813 | M in the page; 5 shipped models depend on it |
| Samplers | `magFilter`, `minFilter`, `wrapS`, `wrapT` are honoured. Missing values become linear, linear-mipmap-linear and repeat | col 33155-33218 | M: `{9729, 9987}` arrives as 1006 / 1008 with wrap 1000; clamp `33071` arrives as 1001 |
| `KHR_texture_transform` | `offset`, `rotation`, `repeat` and `channel` of the texture | col 6948, 22134-22273 | M: repeat 3,3 offset 0,-2, tiled three times in the picture taken |
| `TEXCOORD_0` to `_3` | `uv`, `uv1`, `uv2`, `uv3`; each picture's `texCoord` is honoured | col 23695, 34379-34427 | M: `TEXCOORD_1` is `uv1`, the occlusion map reads channel 1 |
| `COLOR_0` | `color`; the material gets `vertexColors = true`. Float, 8 bit normalised or 16 bit normalised; three or four numbers | col 23746, 35402 | M: float from Blender's exporter, 8 bit normalised RGBA from the KIT-002 files |
| `TANGENT` | `tangent`. Without it the loader negates `normalScale.y` and the shader derives tangents per pixel | col 35284, 35447-35463 | M: `normalScale` 1,-1 without, 1,1 with |
| Base colour | `color`, `opacity`, `map` | col 35961, 36053 | M |
| Metal and roughness | `metalness`, `roughness`; one picture serves as both `metalnessMap` and `roughnessMap` | col 36252 | M |
| Normal map | `normalMap`, `normalScale` | col 36816 | M |
| Occlusion map | `aoMap`, `aoMapIntensity` from `strength` | col 37018, 37148 | M |
| Emissive | `emissive`, `emissiveMap`; `KHR_materials_emissive_strength` becomes `emissiveIntensity` | col 37195, 37303, 7050, 9603 | M: strengths 4 and 6 |
| Alpha modes | OPAQUE: alpha ignored. MASK: `alphaTest` is `alphaCutoff`, or 0.5. BLEND: `transparent = true`, `depthWrite = false` | col 23948-23983, 36656-36774 | M |
| `doubleSided` | `side = DoubleSide`; without it front faces only | col 36618-36639 | M |
| `KHR_mesh_quantization` | Accepted; normalised integer attributes stay as they are | col 6994 | 72 shipped models require it |
| Interleaved views (`byteStride`) | Read | col 31733-31813 | 102 shipped models use it |
| Sparse accessors | Read | col 31164 | R, no file tried |
| `EXT_mesh_gpu_instancing` | An `InstancedMesh` | col 7270, 19952-20175 | R, no file tried |
| Node `extras` (and, by the same code, mesh, material and scene extras) | Copied key by key into `userData`. Numbers, text, true/false, lists and objects arrive as they are. Extras that are not an object are ignored with a warning | col 24399, 24466 | M for nodes |
| Empty nodes | A plain `Object3D` with the node's position, turn and scale | | M: every `snap_*` |
| Cameras, `KHR_lights_punctual` | Read: they become real cameras and real lights inside the returned scene | col 28107, 6438 | R, no file tried. Never export them: a light in a part would be one more light in the game |
| Skins, animations | `SkinnedMesh`, `gltf.animations` | col 28091 | 27 shipped models |
| More than one scene | All are parsed; `.scene` is the default one (`scene`, or the first). The game uses `.scene` only | col 28068-28079 | M: a file with two scenes |
| `KHR_materials_clearcoat`, `_ior`, `_sheen`, `_specular`, `_transmission`, `_volume`, `_iridescence`, `_anisotropy`, `EXT_materials_bump` | Read. Any of them makes the material a `MeshPhysicalMaterial`, a heavier shader of its own | name table col 6389-7270 | R. No shipped model uses one; not tried in the page |
| `KHR_materials_unlit` | `MeshBasicMaterial` | col 6820 | R |

The only extensions in the 166 models shipped before KIT-002 are `KHR_mesh_quantization` (72, required), `KHR_materials_emissive_strength` (18) and `EXT_texture_webp` (5, required) [M]. Their pictures are 219 JPEG, 5 WebP and 2 PNG; their samplers ask for repeat or leave wrapping out. The KIT-002 card is the first file with a clamp sampler, and it arrived clamped [M].

### 1.3 What it ignores, falls back on, or rejects

| Feature | What happens | Where | Basis |
|---|---|---|---|
| Draco (`KHR_draco_mesh_compression`) | **Rejected**: "THREE.GLTFLoader: No DRACOLoader instance provided." | col 6389, 21323 | M, in Node and in the page |
| KTX2 (`KHR_texture_basisu`) | No KTX2 loader is set. Required: rejected, "setKTX2Loader must be called before loading KTX2 textures". Not required: the texture's plain `source` is used | col 6905, 16179 | R, no file tried |
| meshopt (`EXT_meshopt_compression`) | No decoder is set. Required: rejected, "setMeshoptDecoder must be called before loading compressed files". Not required: the uncompressed fallback buffer is used | col 7220, 18747 | R, no file tried |
| AVIF (`EXT_texture_avif`) | Same pattern as WebP | col 7177, 17657 | R, no file tried. The ledger tool cannot size an AVIF picture (section 3) |
| `MSFT_texture_dds` | Named only so that `setDDSLoader` can throw | col 4337 | R |
| Extensions it has never heard of (`KHR_materials_variants`, `KHR_materials_dispersion`, `KHR_xmp`, the old specular-glossiness) | Ignored. If listed as required: a console warning "Unknown extension" and the file still loads. The data stays in `userData.gltfExtensions` | col 5700-6016, 24246 | M with a made-up required extension |
| No `NORMAL` | The material is cloned with `flatShading = true`. No normals are computed | col 35425 | M |
| No material on a primitive | A white `MeshStandardMaterial`, metalness 1, roughness 1 | | M |
| A material with no `pbrMetallicRoughness` numbers | glTF's defaults: metallic 1, roughness 1. Always write both | | M |
| No `min` / `max` on `POSITION` | Warning "Missing min/max properties for accessor POSITION."; the geometry arrives without a bounding box | col 45026, 45550 | M |
| A picture that cannot be decoded | Logged ("Couldn't load texture"); the model loads with that map missing | col 34199 | M |
| A picture in a file of its own (`uri`) | The loader would fetch it [R]. The ledger tool stops at it and the publisher does not carry `.png`, `.webp` or `.bin`. Do not use | section 3, 4 | M for the ledger and the publisher |
| Mipmaps, anisotropy | The loader sets neither. three's defaults stay: mipmaps on, anisotropy 1 | no occurrence | M: `generateMipmaps` true, `anisotropy` 1 in the page |

### 1.4 Pictures: colour space, mips, orientation

- Colour space: base colour and emissive pictures are marked sRGB; metal-roughness, normal and occlusion pictures are left as data (`loader.js:2 col 34699`) [M: `"srgb"` and `""`].
- `flipY` is false (col 32983) [M]. A writer must therefore store V as glTF means it, downwards from the top of the picture. Blender's exporter does this; a picture with a marked corner came out the right way up in the page [M]. The branch's own writer flips V itself; the orientation of its label was not judged by eye in this step [NV].
- Mipmaps: the loader leaves `generateMipmaps` alone, so three makes them itself [M: `generateMipmaps` true, min filter 1008]. A sampler whose min filter is plain nearest or plain linear gets none [R, three's own rule]. A picture with a side that is not a power of two (the card's label is 512 x 192) is drawn with mips and without a WebGL warning [M].
- Anisotropy is 1 unless the loading code raises it (the game uses 2 to 8 for its own families, for example `cms/cast/actors.js:62`). A label seen at a flat angle will blur sooner than its neighbours until its loading code sets `map.anisotropy`.
- Vertex colours are taken as linear numbers and multiply the base colour.

### 1.5 Geometry, names, anchors

- One `Mesh` per primitive. A mesh with one primitive becomes a `Mesh` named after its node. A mesh with several becomes a `Group` named after the node, with one child `Mesh` per primitive [M].
- Names pass through `createUniqueName` (`loader.js:2 col 37544`) and three's `sanitizeNodeName` (col 37573): spaces become `_`, and `[ ] . : /` are dropped. `part_blade.001` arrives as `part_blade001`, `part spare` as `part_spare` [M]. The name as written stays in `userData.name`.
- A name already taken gets `_1`, `_2`. Three traps, all measured:
  - **A scene named like its root node renames the root.** Scene `kit_fan`, root node `kit_fan`: the root arrives as `kit_fan_1`. The first build of the KIT-002 card did this (root `kit2_gpu_fhfl_1`); the build committed in `e6530b9` names its scene `Scene` and the root arrives as `kit2_gpu_fhfl`.
  - The children of a several-material mesh are named from the **mesh**, not the node: mesh `part_frame` on node `part_frame` gives `part_frame_1`, `part_frame_2`; mesh `Cube.003` gives `Cube003`, `Cube003_1`; no mesh name gives `mesh_0`, `mesh_0_1`. Name each mesh like its node.
  - The suffix is not checked against names that already end in a number: a node `part_frame_1` beside a two-material `part_frame` gives two objects called `part_frame_1`. Do not end a node name in `_<number>`.
- The same glTF material used by a primitive with `COLOR_0` and by one without becomes two three.js materials, and so two shader variants [M].
- A mesh used by two nodes gives two `Mesh` objects [M]; that they share one geometry is [R].
- `cms/cast/kit.js` (frozen) sets what a part must carry to work with the kit: `partOf` (`kit.js:12`) takes the first object whose `userData.kit_kind` is set, and throws "not a kit part" when there is none; `anchors` (`kit.js:14`) takes only the **direct children of the root** whose name starts with `snap_`; `snap` (`kit.js:17-20`) makes the child a child of the parent's anchor; `seat` (`kit.js:32-33`) wants `kit_kind === "gpu"` and an anchor `snap_mount` on the card.

### 1.6 The KIT-002 card as committed in `e6530b9`, through this loader [M]

`kit2-gpu-fhfl.glb` (592,648 bytes, SHA-256 `49d43c4a2bdda3a4...`), `-lod1` (46,808, `c213b24f58f69fd1...`), `-lod2` (14,460, `09dc418b7f7a1fa1...`):

- All three parse in Node and load in the real page. Root `kit2_gpu_fhfl` with its `kit_*` values in `userData`; `snap_mount` and `snap_power` are direct children of the root, plain `Object3D`, no turn; one `Group` `part_body` with 13, 9 and 6 child meshes (`part_body_1` ...), 10,762 / 554 / 168 triangles.
- Attributes, all float32 with 16 bit indices. Level 0: position, normal and uv on all 13 primitives, and an 8 bit normalised RGBA colour on the 12 without a picture. Level 1: uv only on the label's primitive, colour on the other 8. Level 2: position and normal only.
- Materials are front-sided `MeshStandardMaterial`, 13 / 9 / 6 of them, one three.js material for each name.
- The label picture (PNG, 512 x 192, 6,775 bytes) arrives as `map`, sRGB, min filter 1008, wrap 1001 / 1001, mipmaps on, anisotropy 1.
- In the page: every material compiled, no shader error, three new shader programs for the 13 materials, `envMapIntensity` 1 on all. Section 7 has the draw numbers.

## 2. What the game does to loaded materials afterwards

There is **no general step** that walks every loaded model. What happens depends on who loads it.

- **Per family, in the loading code** [R]. `cms/cast/actors.js:61-62` sets `castShadow`, `receiveShadow`, `castAsset` and `map.anisotropy = 4` on actor models. `cms/rampage/rampage.js` sets `envMapIntensity` family by family at lines 926, 1802, 1850, 1867, 1873, 1911, 1984, 1994, 1996, 2009 and 2031 (values from .48 to 1.6), texture anisotropy at 268, 341, 1353, 1355, 1850, 1894, 1984, 1994 and 2031, and at 1996 turns a material named `glow` into one that is not tone-mapped and casts no shadow. A new part gets none of this: its materials keep `envMapIntensity` 1 [M], its meshes cast and receive no shadow, its pictures keep anisotropy 1, until its own loading code says otherwise.
- **The rack room does not draw the loaded models at all.** `cms/rampage/rampage.js:1228-1235` hands the bytes to `cms/cast/kit-rows.js`, whose `soup()` (`kit-rows.js:42-53`) reads only `position`, `normal` (line 50, with no check that it exists), the optional `color` (line 51) and the index, and sorts triangles into two piles by `/metal/.test(o.material.name)` (line 47). It builds one two-group geometry (lines 57-60) drawn with the first material whose name holds `metal` and the first that does not (line 107), as an `InstancedMesh` that receives shadow and does not cast it (line 124). UVs, pictures and every other material are dropped [R]. A KIT-002 part, whose colour is in its materials and whose vertex colour is only shade, would come out of that soup in the wrong colours. The rows module cannot take KIT-002 parts as it stands.
- **The look** (`cms/rampage/look.js`) reaches every material because it patches `THREE.ShaderChunk` (lines 150-154): fog, tone and the glow written to alpha. It then judges each material once (`seen`, line 215) in `tag()` (lines 217-219), run every 90 frames (line 238):
  - `LOOK_GLOW` for an opaque material with `toneMapped === false`.
  - `LOOK_RELIEF`, which reads the colour picture as height, for a `MeshStandardMaterial` with a `map`, without a `normalMap`, not transparent, on a mesh whose bounding radius times its world scale is above 2.2 (line 216). Measured: a probe part enlarged 100 times got it on three map-only materials and compiled without error; at true scale nothing did. The largest KIT-001 mesh has a radius of 1.297 m and the card's largest 0.144 m, so kit parts at true scale never get relief [M]. A label picture is therefore safe from being read as height, as long as nobody scales a part up.
  - Glow is taken from brightness above 2 after exposure (`ART`, lines 35-45; the formula at 108-112). An emissive material at strength 1 stays below that and gets no halo [R]; at strengths 4 and 6 a halo was seen [M, by eye]. The card's `k2_led_green` has strength 1.
- **Night mood.** `cms/rampage/surfaces.js:318-325` scales every numeric `envMapIntensity` and keeps the day value in `userData.surfEnv`. It is off by default; not tried on a textured part [NV].
- **Scene light.** Tone mapping is ACES filmic at exposure 1.01 (`rampage.js:40-41`); the sky environment is set at `rampage.js:1797`. Colours in a file are linear numbers and are tone-mapped with everything else.

## 3. The texture ledger

The ledger is `cms/rampage/TEXTURES.json` and `TEXTURES.md`, written by `tools/td_ledger.py` and checked by `cms/rampage/tests/textures.test.mjs`. Line numbers of the tool are those of the copy at `e6530b9` (526 lines). Main's copy (509 lines) is the same text without three additions. To find a line in main's copy, subtract 11 from lines 85 to 148 here, 16 from lines 154 to 187, and 17 from line 189 on; lines 1 to 73 are the same.

### 3.1 What every model file must satisfy

- **Every `.glb` at the top level of `cms/cast` is recorded** (`td_ledger.py:328`), with `file`, `bytes`, `sha256`, `pictures`, `group`, `record`. The test compares the list with the folder (`textures.test.mjs:17`) and the hash of each file (`:19`). So a new or rebuilt `.glb` fails the test until the tool is run again [M: it failed at line 17 with the new files present and the old record].
- **A file with pictures must be in exactly one group** of `GROUPS` (`td_ledger.py:85`): the tool stops with "carries pictures and has no group in tools/td_ledger.py" (`:332`) [M]; the test says the same (`textures.test.mjs:23`). Two groups: "is in two groups" (`:325`).
- **A file with no pictures must be in no group**: "is in a group but carries no pictures" (`td_ledger.py:334`, `textures.test.mjs:24`) [M]. It is recorded with `"pictures": [], "group": null, "record": null` and listed in `TEXTURES.md` under "Models with no picture" (`td_ledger.py:488`). This is how the five KIT-001 files and `kit2-gpu-fhfl-lod2.glb` stand.
- **A group** is `id`, `title`, `record`, `files` (names without `.glb`), `source`, `licence`, `evidence`, and `missing` only when the record is `partial` or `missing`. `record` is one of `verified`, `noted`, `own`, `partial`, `missing` (`td_ledger.py:24-30`, `textures.test.mjs:7`). `source`, `licence` and `evidence` must each be real text (`textures.test.mjs:30`). A complete record must not carry `missing` (`:32`). A `partial` or `missing` one must say what is missing and be listed under "Needs John's confirmation" (`:31`).
- **Each picture inside a file** is recorded with `index`, `name`, `use`, `type`, `px`, `bytes`, `sha256` (`td_ledger.py:263`). `use` comes from the material slot: colour, metal and roughness, normal, occlusion, glow (`:191-192`), or "not used by a material".
- **Pictures must be bufferViews.** The tool also reads a `data:` picture (`td_ledger.py:259-260`), but the test hashes each picture from its bufferView (`textures.test.mjs:22`) and would fail on one. A picture in a file of its own stops the tool: "points at a picture outside itself" (`td_ledger.py:262`).
- **Picture formats the tool can size**: PNG, JPEG, WebP and Radiance only (`td_ledger.py:199-230`). Anything else, KTX2 and AVIF included, stops it with "cannot read the size of a picture" [R]. PNG, WebP and JPEG from probe files were read correctly, with size, bytes, hash and use [M].
- **A loose picture file in `cms/cast`** must have its own entry ("has no entry in tools/td_ledger.py", `td_ledger.py:315`; `textures.test.mjs:11-13`). Keep KIT-002 pictures inside the `.glb` files.
- **Code that makes a texture.** The tool and the test scan `cms/rampage/*.js`, `*.mjs` and `cms/cast/*.js` for `new ...CanvasTexture(`, `DataTexture(`, render targets and the like (`td_ledger.py:189`, `:267-274`; `textures.test.mjs:57-62`). Each call needs exactly one line in `RUNTIME` (`td_ledger.py:157`), or the tool stops (`:353`, `:359`). A helper `.js` for KIT-002 that draws a canvas texture needs such a line; one that only loads models needs none.
- **Downloaded textures** may come only from Poly Haven or ambientCG (`textures.test.mjs:52`; the rule is written out at `td_ledger.py:506`). KIT-002 downloads nothing, so this does not bind it; it says what would.

### 3.2 A picture made by our own build tool

The wording the ledger already uses for a picture made in code (`td_ledger.py:299-301`, the material layers): record `own`; source "Made in code by ... No photograph or outside file goes into it."; licence "Original work for this project"; evidence names the tool and the file that holds the hashes. The level `own` reads "Made for this project, in code or by the project's owner. No outside source." (`td_ledger.py:27`).

Rehearsed in a scratch copy of main before the branch did it: a textured probe model with no group was refused; with one hand-written group of record `own` the tool wrote the record, `textures.test.mjs` passed all seven checks and `td_ledger.py check` agreed [M].

The branch now does the same for real (`td_ledger.py:149-153`): group `kit2`, record `own`, licence "Original work for this project", source naming `tools/td_kit2_build.py` and `tools/td_kit2/labels.py`, evidence naming `tools/td-kit2.built.json`. With it `textures.test.mjs` passes 7 on the branch [M]; the record shows 169 models, 16 groups, and `own` for two models and two pictures [M].

### 3.3 Three things to watch in that arrangement

1. The group's files are worked out by a rule (`td_ledger.py:75-81`): every level below 2 of a part that has pictures. It is right for the card. A later part whose level 1 has no picture, or whose level 2 has one, will stop the tool. That is a safe failure; counting the pictures of each level in the build record would remove the guess.
2. The same PNG is stored in the level 0 and the level 1 file (same hash, 6,775 bytes each) and is recorded twice. That is correct and cheap; it only means a changed label changes two files and two ledger rows.
3. `NOT_EVERYWHERE` (`td_ledger.py:188`, used at `:358`) lets the tool run on a tree without main's newest sky texture. After the branch meets main it has nothing left to excuse.

## 4. The release

### 4.1 What is published

`cms/midnight/apply_theme.py:367` runs `cms/midnight/studio.py`. The cast loop is three lines (`studio.py:48-50`):

- every file at the **top level** of `cms/cast` whose suffix is `.glb`, `.js`, `.hdr`, `.jpg` or `.mp3`, and `LICENSE.txt`;
- under its own name, which must match `[\w./-]+` (`studio.py:19`): letters, digits, `_`, `.`, `-`. A name with a space stops the build [M];
- the suffix is compared as written: `.GLB` in capitals is skipped [M].

Applied to the folder as it stands at `e6530b9` [M]: 242 files, 167,155,336 bytes, among them 169 `.glb` and 5 `.js`. Published kit files: the five KIT-001 models, `kit.js`, `kit-rows.js`, and the three `kit2-gpu-fhfl*.glb`. **Not published: `kit2.json`, `source/`, `voice/`.**

So:

- **`cms/cast/kit2.json` will not be on the live site.** Nothing in the game reads it today, and `kit2.test.mjs` reads it from disk. But the draft page test `cms/rampage/tests/kit2.test.cjs` (untracked when this was written, not this step's file) fetches `cast/kit2.json` over HTTP at its line 23: it can pass against a local server and still say nothing about the release. Either give the list to the browser as a `.js` module, as KIT-001 does (`cms/cast/kit.js:9`), or ask the release owner to add `.json` to `studio.py:49`. The first needs no change to a file this wave does not own.
- `cms/cast/source/kit2-server-parts.blend` is not published, which is what is wanted.
- A helper `.js` is published as it is. It must not contain `file:///`, `localhost:` or `C:\Users` (`studio.py:270-271`).
- Cast files carry no version in their address. The game's own modules get `?v=<hash>` (`studio.py:214-216`); cast files do not. Changing the bytes of a published file under the same name leaves it to the server's cache rules whether a visitor sees the new one [NV]. Treat a published name as frozen, as KIT-001 is.
- `cms/midnight/README.md` (lines 9 and 11) says the separate publishing folder builds from its own copy of these inputs. `studio.py:10-12` uses that copy when it is there. New cast files must reach that copy too; how it is refreshed is [NV].

### 4.2 Guards in the publisher

- `cast/actors.js`, `cast/loader.js` and the two three.js files must be present (`studio.py:272`); at least 20 `.glb` (`:273`); no published name may already exist under `studio/` in the theme (`:274-276`).
- The loader patch needs its expression to occur exactly once in `cms/cast/loader.js` (`studio.py:55`). A rebuilt or replaced loader that loses it stops the build, and `cms/rampage/tests/visual.py:27-31` would no longer match its digest.
- **No size or count ceiling exists** [M: nothing in `studio.py`, and no test bounds the cast folder]. The only budgets are the kit's own tests.

### 4.3 Tests that watch kit files

- `cms/rampage/tests/kit.test.mjs:38-50` covers KIT-001 only: the build record's file list must equal `KIT.parts` (line 39), each file must match its SHA-256 (41), budgets per part (rack 8,000 triangles and 600,000 bytes, chassis 3,000 and 250,000, card 400 and 24,000; lines 38 and 49) and under 1,000,000 bytes in all (50). New files beside them do not touch it: it passed 14 with the KIT-002 files in the folder [M]. It also means KIT-002 needs its own list, build record and test, which `e6530b9` has.
- **Both page tests watch every request that starts with `kit`.** `kit.test.cjs:8` records any address matching `/cast/kit`, and asserts none while the game loads (line 11) and an exact list afterwards (38). `kit-rows.test.cjs:10` records every file whose name starts with `kit`, and asserts none while loading (27) and exactly five at the main menu (29). `kit2-...` matches both patterns. As long as the game itself fetches no KIT-002 file these pass. The day game code fetches one, at load, at the menu or in a game, those lists must be extended in the same commit.
- `cms/rampage/tests/tech-race-kit-bridge.test.mjs:312-337` (the Workbench's) forbids the game's modules to name `kit-rack-eia` or to import `cast/kit.js` statically, and its bridge keeps its own table of KIT-001 files. New files do not touch it [R].
- `textures.test.mjs:17` fails for any `.glb` in `cms/cast` that the ledger does not list [M].

### 4.4 What has to happen for a new `kit-*.glb` and a helper `.js`

1. The `.glb` lies at the top level of `cms/cast`, lower-case suffix, name of letters, digits, `-`, `_`, `.`.
2. Its build is repeatable and its SHA-256 is in the kit's build record; its test compares the two.
3. `python tools/td_ledger.py` is run and `TEXTURES.json` / `.md` are committed; `python tools/td_ledger.py check` and `node cms/rampage/tests/textures.test.mjs` pass.
4. The helper is a `.js` at the top level of `cms/cast`, free of the three forbidden strings, with a `RUNTIME` line for any texture it makes.
5. Whatever the browser must fetch is a `.glb` or a `.js`; nothing the browser needs is a `.json`, a `.png` or in a sub-folder.
6. If game code starts fetching it: extend `kit.test.cjs:38` and `kit-rows.test.cjs:6`, and keep the fetch out of game start-up, as KIT-001 does (`rampage.js:1228` imports the rows module only when the room is wanted).
7. The release owner merges the branch, brings the publishing folder's copy up to date and builds. This branch only commits. How that is run is [NV].

### 4.5 What main's move changes

- `tools/td_ledger.py` is now on main too (509 lines). The branch's copy is main's text plus three additions [M: compared]: `_kit2()` and `KIT2` (lines 74-84), the `kit2` group (149-153), `NOT_EVERYWHERE` (188 and 358). Both sides add the file, and both regenerated `TEXTURES.json` and `TEXTURES.md`. When the branch meets main, keep the branch's tool, run it, and commit what it writes; do not merge the two records by hand. Not run here: merge commands are outside this step [NV].
- Main's ledger counts 25 textures made in code, the branch's 24. The 25th is the sky texture `NOT_EVERYWHERE` names.
- Main's own record was already behind its code at `9163a9d`: in an untouched copy, `python tools/td_ledger.py check` said "out of date", because six line numbers of `rampage.js` in `TEXTURES.json` were 13 lines behind [M]. `textures.test.mjs` still passed there, since it does not compare line numbers. `a0ad3c8` changed `rampage.js` again and left the record alone, so it is no nearer [R]. Running the tool after the merge cures both.
- `cms/rampage/rampage.js` is 99 lines longer on main at `a0ad3c8` (2,199 lines). Lines cited here move: 1228 to 1308, 1229 to 1309, 1235 to 1325, 1780 to 1879, 1797 to 1896, 1996 to 2095. Lines 6 and 40-41 do not move. The other line numbers of section 2 were not mapped again.
- `cms/midnight/studio.py` is 2 lines longer after line 218: the checks at 270-276 are at 272-278 on main. The cast loop (48-50) and the loader patch (52-57) do not move.
- `cms/cast/kit-rows.js` changed on main at `a0ad3c8` (rooms can share one shade material, a rack can be placed scaled). The lines cited here (42-60, 107, 124) are where they were; what `soup()` reads is unchanged [M: compared].
- `cms/rampage/tests/kit-rows.test.cjs` is one line longer on main from its line 2 on: the file list is at line 7, the watcher at 11, the two assertions at 28 and 30. The list is the same five files. Main's test now covers every rack room in town and also checks the number of shader programs against the number of lights; one more reason a part must never bring a light.
- Main has a new test, `cms/rampage/tests/rack-visual-coverage.test.mjs`; not read [NV].

## 5. Test conventions worth copying

### 5.1 `cms/rampage/tests/kit.test.mjs`: Node, no browser, no graphics card

- **The game's own loader does the reading** (lines 13-14): `new GLTFLoader().parse(bytes, "", resolve, reject)`. What is measured is what the game will get, names and anchors included.
- **A frame in millimetres** (lines 18-20): `at()` turns a point of the part's frame into world space, `mm()` turns an object's place back.
- **Rays as rulers.** `reach()` (lines 25-26) sends a ray from a point along one axis and returns the distance in millimetres to the first thing hit. `edge()` (line 28) halves an interval 30 times to find where an answer changes, which finds an edge to far below a hundredth of a millimetre. `span()` (lines 30-31) is the box around some pieces in the part's frame. `cuts()` (lines 33-35) counts the triangles that cross a plane, to prove a hole is open or a panel closed; it needs indexed geometry.
- **These helpers take groups.** `own()` (line 22) picks the root's direct children named `part_*`; the ray and the box both go down into their children. A several-material part, which arrives as a `Group`, works with them.
- **Files** (lines 38-50): the build record's version equals the kit's; its file list equals the kit's; each file's SHA-256 equals the record's; the GLB header; no pictures, extensions, animations, skins or cameras; the exact attribute set and types; triangle and byte budgets per part and a total.
- **Loader block** (lines 53-66): one scene child; the root at the origin and unturned; every `kit_*` value equal to the kit's table (line 57); every name matching `^(part|snap)_[a-z0-9_]+$` (line 58); anchors bare, direct children of the root, unturned and unscaled (line 60); exactly the expected set of anchors (line 61); metres, +Y up, front +Z (lines 63-65).
- **Then the numbers of the standard, one block each** (lines 81-198): outer sizes, unit pitch, every hole, clear openings, what mounts where, what is refused and why, what is left open in a cutaway, and that anchors hold in a rack that was moved and turned.

Measured caveats for KIT-002:

- **A ray meets a front-sided face only from its front** [M: 0 hits from behind; a double-sided face is hit from both sides]. KIT-001's matte material is double-sided, so its rulers work from inside a part. KIT-002's materials are front-sided: cast from outside, or use `span()`.
- `Box3` ignores empty nodes: anchors do not widen a `span()` [M].
- **Node needs stand-ins before the loader keeps a picture** [M]. With none: every file with a picture is rejected, "self is not defined". With `globalThis.self = globalThis` only: the model parses and every map is dropped. With `self` and a `createImageBitmap` that returns a stand-in: PNG and JPEG maps arrive. WebP also needs an `Image` class that fires `onload`, or the file is rejected ("Image is not defined"). `kit2.test.mjs:12` sets the first two, which is enough for PNG.
- Lists kept as JSON text in KIT-001's extras are parsed by the test (line 57). A hand-written file can store real lists and objects: they arrive as they are [M].

### 5.2 `cms/rampage/tests/kit.test.cjs`: the real page

- Started with a page address and the path of an installed Playwright (line 1); the browser from `CHROME` (line 6).
- It records every request for a kit file and every console line about shaders, WebGL or the kit (line 8).
- It opens `rampage.html?calm&q=high&racks=0`, waits for `document.body.dataset.ready === "1"` and `__demo.scenery.done` (line 10), and first proves the game asked for nothing of the kit (line 11).
- In the page (lines 14-36) it imports three, the loader and `kit.js` as the game does; holds the game's frame loop and camera still; starts a game; loads each file with `new GLTFLoader().loadAsync("cast/" + file)`; mounts racks, chassis and cards with `kit.js`; counts draw calls, triangles and shader programs from `renderer.info`; catches shader errors with `renderer.debug.onShaderError`; checks each material really compiled (`renderer.properties.get(material).currentProgram`); takes the picture with `toDataURL` straight after a drawn frame; then removes everything again.
- It asserts (lines 38-49): the exact list of files asked for, a ceiling on new shader programs (8), the quality tier, the scene as it was before, the game still running.
- Its launch line uses the software renderer. The probes of this step used the same recipe with the machine's own graphics card; both are worth having, the first for anyone's machine, the second for what a player sees.

### 5.3 Build records

`tools/td-kit.built.json` holds `version`, `blender`, and per file `part`, `triangles`, `bytes`, `sha256`, `anchors`. `tools/td-kit2.built.json` follows it with levels. The convention rests on builds that repeat byte for byte: with Blender's own exporter, the same export twice in one process and again in a second process gave identical files, six variants compared [M].

## 6. Export settings

### 6.1 What the file must be, whoever writes it

Loads unchanged in the present loader and passes the ledger and the publisher:

- One `.glb`, glTF 2.0, everything inside it, no `extensionsRequired`.
- One scene whose name is **not** the root node's name. One root node at the origin, unturned, unscaled, carrying the part's numbers as extras, `kit_kind` among them.
- Metres, +Y up, front +Z.
- Mesh nodes named `part_<a-z0-9_>`, anchors named `snap_<a-z0-9_>`, anchors empty and direct children of the root. No name ending in `_<number>`. Each mesh named like its node.
- `POSITION` and `NORMAL` as float32 with `min` and `max` on `POSITION`; `TEXCOORD_0` as float32 where a picture is used, V measured down from the top; indices 16 bit, or 32 bit above 65,535 vertices; triangles only.
- `COLOR_0` only where it is wanted, and the same on every primitive that shares a material, or that material is made twice.
- Materials: `baseColorFactor`, `metallicFactor` and `roughnessFactor` always written; `doubleSided` only where a face is really seen from both sides; alpha mode OPAQUE unless a cut-out is needed (then MASK; BLEND stops writing depth).
- Pictures: PNG or JPEG, 8 bit, in bufferViews, with `mimeType`. One sampler with all four values written; clamp (33071) for a label, repeat (10497) for a tiling surface. Colour and glow pictures in sRGB, the others as data.
- An LED that should have a halo: `KHR_materials_emissive_strength` with a strength that takes it past 2 (4 and 6 were seen to glow), listed in `extensionsUsed` only. At strength 1 it looks lit and has no halo.
- No cameras, lights, skins, animations, second scene, mesh compression, KTX2, or picture outside the file.

The writer on the branch, `tools/td_kit2/glb.py`, meets this list in the three files measured (section 1.6). It was read, not run, in this step.

### 6.2 If Blender's own exporter is used instead (5.3.0, measured)

KIT-001's call (`tools/td_kit.py:192-194` on branch `game-asset-fidelity-001`; that file is not on this branch or on main) with one change, `export_texcoords=True`, produced files the loader read in Node and in the page without a shader error [M]:

```
bpy.ops.export_scene.gltf(filepath=..., export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=True, export_tangents=False, export_materials="EXPORT",
    export_vertex_color="MATERIAL", export_all_vertex_colors=False, export_extras=True,
    export_cameras=False, export_lights=False, export_animations=False, export_skins=False, export_morph=False,
    export_shared_accessors=True)      # image format AUTO; Draco, meshopt and KTX left at their defaults (off)
```

What was measured about it:

- Pictures go in as PNG bufferViews; one sampler `{magFilter 9729, minFilter 9987}` with no wrap values, so every picture repeats. A clamped label needs Extend on its image node; not tried [NV].
- `export_extras=True` is what carries the `kit_*` numbers and it is off by default. Without it `partOf` throws.
- The defaults (`export_all_vertex_colors=True`, `export_active_vertex_color_when_no_material=True`) add `COLOR_0` and `COLOR_1` to meshes that use none. `export_vertex_color="ACTIVE"` puts a 16 bit `COLOR_0` on every mesh.
- With `MATERIAL`, a mesh with two materials gets `COLOR_0` on both primitives as soon as one material uses vertex colour.
- `export_image_format="JPEG"` writes JPEG except for pictures with alpha, which stay PNG; `export_image_quality` sets the size (2,052 bytes at 20, 3,998 at 85 for one picture); `export_jpeg_quality` changed nothing. `"WEBP"` makes `EXT_texture_webp` required with no fallback. `"NONE"` drops the pictures and `COLOR_0`.
- `export_tangents=True` adds `TANGENT` (about 19 % more bytes on the probe) and changes the sign of `normalScale.y` the loader sets; both ways drew correctly.
- A Mapping node becomes `KHR_texture_transform` in `extensionsRequired`. The loader reads it.
- Emission strength above 1 becomes `KHR_materials_emissive_strength`, not required.
- `export_keep_originals=True` wrote six identical 621-byte pictures for packed, generated images: do not use it.
- Names with a dot (`part_blade.001`) lose the dot in the loader. Name objects by hand.
- In Blender 5.3 in the background, changing `colorspace_settings.name` of a generated image **after** writing its pixels throws the pixels away (they read back black). Set the colour space first, or pack first. `tools/td_kit2/labels.py` sets it first.
- The option names `export_image_add_webp` and `export_image_webp_fallback` no longer exist in 5.3 (they are `export_image_add_compressed_images`, `export_compressed_images_fallback`, `export_compressed_images_type`); WebP with a PNG fallback was not tried [NV].

### 6.3 What would need a change outside the model file

- **Draco, meshopt, KTX2**: a decoder given to every loader that is to read such a file (six are made today, section 1.1), decoder files published, which `studio.py:49` would carry only as `.js`, and a page policy that lets them run. The policy copy in `tests/visual.py:131` allows scripts from the site and inline only; whether it lets WebAssembly compile was not tried [NV]. None of this is worth it for files of this size: the whole card is 592,648 bytes at full detail.
- **AVIF or KTX2 pictures**: also `px()` in `tools/td_ledger.py` (`:199-230`).
- **A list the browser fetches as `.json`**: `studio.py:49`.
- **Sharper labels, shadows, a different sky reflection**: not a loader matter. The code that loads the part sets `map.anisotropy`, `castShadow`, `receiveShadow`, `envMapIntensity`.
- **KIT-002 parts in the rack rows**: `cms/cast/kit-rows.js` would have to keep materials and UVs (section 2). It is a KIT-001 file.
- **Any new `loader.js`** must keep the expression `studio.py:55` replaces, and `tests/visual.py:31` needs the new digest.

## 7. What was measured, and how

All on 2027-01-01, with Node 26.13.0, Blender 5.3.0 started fresh in the background with factory settings and no auto-run scripts, and headless Edge driven by an already installed Playwright. Nothing was installed or downloaded.

1. **Survey of the 166 shipped models** (a script reading each GLB's JSON): extensions, samplers, picture types, attribute types as given in sections 1.2 and 1.3. Also: textures with no sampler in 47 files; `doubleSided` in 69; MASK in 5 and BLEND in 1; skins and animations in 27; none with Draco, meshopt, KTX2, texture transform, `TEXCOORD_1`, an occlusion map, sparse accessors, instancing, a camera, a light or a second scene.
2. **The loader in Node**, on: the five KIT-001 files; shipped textured models (`dc-sign`, `tree-oak`, `gun-m4`, `tool-tablet`); 14 exports of a small textured probe part; 15 hand-written files of a few hundred bytes (names, missing normals, missing material, two scenes, bad extras, unknown extension, old version); the three KIT-002 files.
3. **Blender's exporter**: 14 variants of one probe part, and the list of its 115 options with their defaults.
4. **The real page.** A scratch server gave the worktree read-only, with `loader.js` patched exactly as `studio.py:55` does and the policy string of `tests/visual.py:131` on the HTML. The game was opened at `rampage.html?calm&q=high&racks=0`, 1600 x 1000, on the machine's own graphics card (ANGLE, Direct3D 11, an NVIDIA RTX 4070); tier high, post-processing on. One run each; the times include shader compiling and are not benchmarks.
   - Probe part exported from Blender (PNG, with tangents, WebP, JPEG variants): all loaded in 6 to 10 ms, every material compiled, no shader error. First variant: draw calls 108 to 152, shader programs 162 to 171, first frame with it 1,975 ms; second variant one more program; then none. The Draco variant was rejected.
   - KIT-002 card as committed, two copies with shadows on: level 0 loaded in 6 ms, first frame 233 ms, draw calls 108 to 158, triangles 669,303 to 712,027, programs 160 to 163. Level 1: 142 calls, 671,505 triangles, first frame 4 ms. Level 2: 131 calls, 669,963 triangles. After each removal the counts were back at 108 and 669,303, and the game was still running. Each material is a draw call of its own: two copies of the 13-material level cost 50 more draw calls with shadows on, two of the 6-material level 23.
   - The same card enlarged 20 times and left in for 96 frames: no relief on any material, no shader error.
   - One 404 in the console in every run, for a page resource the scratch server did not have; which one was not looked up.
5. **Ledger.** The tool's model reader on probe files and on the KIT-002 files; the refusals of section 3.1 provoked one by one in scratch copies; a full run in a scratch copy of main (`9163a9d`) with two probe models added, ending with 168 models, 232 pictures, test 7 passed and `check` agreeing. In that same untouched copy of main, `python tools/td_ledger.py check` reported the record out of date before anything was added: six line numbers of `rampage.js` in `TEXTURES.json` were 13 behind. Running the tool cures it.
6. **Publisher.** The rule of `studio.py:18-21` and `48-50` applied to made-up names and to the cast folder as it stands.
7. **Existing tests on the branch at `e6530b9`**: `kit.test.mjs` 14 passed, `kit-rows.test.mjs` 7 passed, `textures.test.mjs` 7 passed. At the base `c741f10`, before the tool was on the branch, `textures.test.mjs` failed at its line 72, which only asks that `tools/td_ledger.py` exists.
8. **Rays and boxes**: front-sided, double-sided and back-sided faces against `Raycaster`; `Box3.setFromObject` with empties. Largest mesh radius: 1.297 m (ORv3 rack frame), 1.204 m (EIA rack), 0.486 m (chassis), 0.153 m (KIT-001 card), 0.144 m (KIT-002 card).

## 8. Not verified

- The live site's real policy and cache headers. The policy used is the copy in `cms/rampage/tests/visual.py:131`.
- Other browsers, phones, the Low, Medium and Ultra tiers, and the night mood, with a textured part.
- KTX2, meshopt, AVIF, sparse accessors, instancing, cameras and lights from a file: code reading only.
- WebP with a PNG fallback, gltfpack and the compressed-image options of Blender's exporter.
- A clamped picture from Blender's own exporter. Clamp itself was measured with the KIT-002 files.
- PNG files with colour profiles, gamma chunks or 16 bits a channel.
- Whether the label of the KIT-002 card is the right way up in the game: the camera of the page probe was framed for the probe part and did not show it.
- `tools/td_kit2` was read in part and not run. `cms/rampage/tests/kit2.test.mjs` and the untracked `kit2.test.cjs` were read in part and not run.
- How the publishing folder's copy of `cms/cast` is refreshed and how the release is run.
- What git does when this branch meets main in `tools/td_ledger.py` and the two ledger files: no merge was tried.
- Which resource gave the 404.
- First-frame times are single runs on one machine.
