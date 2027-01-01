# Models the game and the site already have

Inventory piece of wave GAME-ASSET-FIDELITY-003 (KIT-002). Read on 2027-01-01 from branch `game-asset-fidelity-003` at commit `e6530b9`. The raw record of every file is in `models.json` beside this page, with the method written into it. File names are given from the top of the repository; files outside it are written as "reference folder/<name>".

## Short answers

1. **178 model files existed before this wave**: 166 in `cms/cast` (the Studio build publishes every one) and 12 in `static/models/glb` (the website's equipment viewer and the rack builder). Together 148,671,892 bytes, 2,610,046 triangles and 226 pictures, which take 30.8% of the bytes. 3 more were committed by KIT-002 while this was being written (section 8); they are kept out of every count below.
2. **Data-centre equipment comes in four kinds, and none is both accurate and detailed.** Nine generated hardware models (rack, CDU, two servers, switch, power supply, card, memory module, mainboard) are roughly real size, one fused mesh and one 1024 px colour picture each, and soft or melted close up. Fifteen `dc-` site props are cleanly modelled but carry flat vertex colour only: no UVs, no pictures. Five KIT-001 files have exact dimensions and anchors and bare box surfaces. Twelve website models are clean and bevelled, flat-coloured and not to scale.
3. **No existing server, switch, supply, card or board has a single separable part.** Each is one mesh on one node, so no fan, heat sink, tray or cable can be taken out of anything. There is no model at all of a fan, heat sink, network card, tray or cable. Only KIT-001 (and a rack outside the repository, see 6) has rails as separate parts. Section 2.8 sets the kit's parts list against what exists.
4. **Generated or modelled:** 101 files are Meshy output or copies of it according to the repository's notes, 26 more look generated and have nothing written, 7 were supplied without a place of making, 20 are built by a script or in code, 7 were modelled in Blender according to a note, and 17 are Blender exports with nothing written. **43 files have no recorded source at all** (section 3).
5. **There is no better geometry to go back to.** The reference folder holds the originals of the generated campaign models: same triangle counts and sizes, with a 2048 px colour picture instead of 1024 px, and still no normal or roughness picture.
6. **A modelled 42U rack exists outside the repository.** `reference folder/Rack-42U.glb`: 0.60 x 1.99 x 1.07, 70,476 triangles, 129 named parts including four rails labelled with 126 holes each, six named materials, no UVs. It is the most convincing rack found anywhere, and nothing in the repository uses it (section 7).
7. **Vehicles and people:** the only construction machines are one dozer and one dump truck; every vehicle is a single fused mesh with no wheel, track or blade of its own. 27 files are rigged: 21 on one 28-joint skeleton with Walking and Running only, 6 townspeople on a 20-joint skeleton with seven clips.
8. **The ten weakest for a close-up** (section 6): `site-cdu`, `site-rack`, `psu`, `kit-gpu-fhfl`, `gpu`, `switch`, `rack`, `bld-giga`, `ai_server`, `server`.

## How this was measured

**The script.** `glb-inventory.mjs` (plain Node.js, no packages) reads the 12-byte header, the JSON chunk and the BIN chunk of each `.glb` that `git ls-files` lists. It read 181 files and failed on 0. Per file it records bytes and SHA-256; triangles; meshes, primitives, nodes, materials; pictures with type, bytes and pixel size read from each PNG, JPEG or WebP header; extensions; skins, joints and animation clips; which vertex attributes are present; size; generator, copyright and extras.

**What the words mean.**

- *Triangles*: for each primitive, the index count divided by 3, or the vertex count divided by 3 where there are no indices. Mode 4 only; no file uses any other mode. Each mesh is counted once. Two files draw a mesh on more than one node (`cab-heli`: 29,520 once, 29,580 as drawn; `dc-chiller`: 8,431 once, 8,995 as drawn).
- *Size*: width x height x depth in the file's own units, from the stored positions with node transforms applied, at rest pose. glTF says the unit is the metre; that is only true where the author kept to it, and section 2 says where. The box straight from the POSITION minimum and maximum, with node transforms ignored as the task asks, is in the JSON as `size_raw`; for the 39 files that store positions as integers it is in stored units, not metres.
- *Pictures*: the images inside the file. "colour", "metal and roughness", "normal" and "glow" say which material slot uses each one.
- *px per unit*: for triangles drawn with a colour picture, how many picture pixels cover one unit of surface length (median weighted by area). For a model in metres it is pixels per metre.
- *Rigged*: the file has a skin. *Animated*: it has at least one animation clip.

**Checks run, and what they showed.**

- **A second count by Blender.** Blender 5.3.0's own glTF importer (new background process, factory settings, nothing saved) read all 181 files, Draco-compressed ones included. Triangles: identical for 125 files. For the other 56 Blender has fewer, and in every one the gap equals exactly the number of triangles the script flags as naming a vertex twice or repeating an earlier triangle, which Blender drops on import. Unexplained: 0. Size: all 181 agree to within 0.2% (largest difference 0.0014%). **Pass.**
- **Build records.** `tools/td-kit.built.json`: triangles, bytes and SHA-256 equal for all 5 KIT-001 files: **pass**, so they are byte for byte what KIT-001 built. `tools/td-kit2.built.json`: triangles, vertices, bytes and SHA-256 equal for all 3 files: **pass**.
- **The texture ledger** (`cms/rampage/TEXTURES.json`, checked 2026-12-31). It lists 169 models, all in `cms/cast`. File bytes, file SHA-256, number of pictures and each picture's type, pixel size, bytes, SHA-256 and slot agree for 169 of 169; 0 differ. **Pass.** The 12 files in `static/models/glb` are outside the ledger's scope and carry no pictures.
- **Triangle counts quoted in the repository's own notes.** 27 counts in 6 notes were found and compared: 27 equal, 0 different. **Pass.**
- **Baseline.** 178 files were tracked at commit `c741f10`, the head before this wave's first commit. Since then 3 were added, 0 removed and 0 changed.
- **Previews.** Every file that is not a weapon, an armed vehicle, its cockpit, the explosion effect or a remains prop was imported into an empty Blender scene and rendered twice under one neutral light: whole, and a three-times close-up (head and chest at four times for people). These are pictures of each file on its own. They are not captures of the game.

**Published how.** `cms/midnight/studio.py` copies every file directly inside `cms/cast` whose suffix is one of `.glb`, `.js`, `.hdr`, `.jpg`, `.mp3` to `studio/cast/<name>`: all 166 models (146,954,244 bytes), used or not. It does not touch `static/models/glb`; those 12 files are addressed as `/static/models/glb/<name>.glb` by `static/js/odc-model.js`, `static/rack/dot-assets.js` and `cms/rampage/tech-race-adapter.js`. A search of 1,142 tracked text files found the name of every model in some code file except 10: `dc-fence`, `dc-hall-door`, `dc-turret`, `gun-rifle`, `lite-activist`, `lite-chair`, `lite-councilor`, `lite-neighbor`, `lite-organizer`, `lite-planner`. Those are published and, as far as a name search can tell, never asked for.

## 1. Totals and families

| Where | Files | Bytes | Triangles | Vertices | Pictures | Picture bytes | With pictures | Rigged |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `cms/cast` | 166 | 146,954,244 | 2,342,390 | 2,790,226 | 226 | 45,773,677 | 136 | 27 |
| `static/models/glb` | 12 | 1,717,648 | 267,656 | 499,888 | 0 | 0 | 0 | 0 |
| **Total** | 178 | 148,671,892 | 2,610,046 | 3,290,114 | 226 | 45,773,677 | 136 | 27 |

- Triangles as the scenes draw them: 2,610,670.
- Pictures: 219 JPEG, 2 PNG, 5 WEBP. By size: 109 at 1024 x 1024, 74 at 512 x 512, 16 at 2048 x 2048, 12 at 256 x 256, 8 at 1536 x 1536, 3 at 2048 x 1024, 1 at 1760 x 286, 1 at 1632 x 252, 1 at 2304 x 2304, 1 at 512 x 448.
- 40 files carry a normal picture and 41 a metal and roughness picture; 96 of the 136 files with pictures have colour only.
- UVs on every primitive: 131 files; on some (the five trees): 5; none: 42. Vertex colour on every primitive: 31. Tangents: 4 (`leena`, `morgan`, `nightwatch`, `security`).
- Rigged: 27. Animated: 27 (the same files). No file has morph targets, cameras, lights or more than one scene.
- Extensions: `KHR_mesh_quantization` in 72, `KHR_materials_emissive_strength` in 28, `KHR_draco_mesh_compression` in 12, `EXT_texture_webp` in 5. No file holds levels of detail inside itself; where levels exist they are separate files (`lite-`, `near-`, `-mid`, `-mini`, `-lite`).
- `asset.copyright` is set in 1 file (`town-facades`: "CC0 1.0 / Poly Haven / James Ray Cock and Juniix"). No file has extras on `asset`, on a scene or at the root.

### By family (the text before the first dash)

| Family | Files | Bytes | Triangles | With pictures | Rigged and animated | What it is |
|---|---:|---:|---:|---:|---:|---|
| `dc-` | 16 | 4,431,300 | 84,939 | 1 | 0 | Data-centre site props: cooling, power, tank, pipes, mast, gate, fence, door, sign, a fictional core. One file is listed with the weapons |
| `gun-` | 16 | 12,386,084 | 249,913 | 13 | 0 | Weapons. Names only, in section 5 |
| `foe-` | 15 | 8,556,068 | 102,348 | 15 | 15 | Human enemies, all rigged on the same 28-joint skeleton |
| `town-` | 12 | 4,105,088 | 43,982 | 11 | 6 | Six rigged townspeople (20 joints, 7 clips) and six street and house pieces: facade kit, door, window, far window, porch, street light |
| `bld-` | 11 | 18,971,880 | 329,133 | 11 | 0 | Buildings cut into cells that can be knocked out: nine town landmarks, the data hall (bld-giga) and the rival headquarters (bld-hq) |
| `lite-` | 10 | 3,264,056 | 46,852 | 10 | 1 | Reduced copies of campaign models: six townspeople without skeletons, the dozer, the car, the guard (rigged) and the four-legged robot |
| `bot-` | 7 | 15,116,344 | 108,698 | 7 | 0 | Robot enemies stored as loose limb meshes: two designs at two or three levels of detail, plus two more |
| `gore-` | 7 | 3,350,628 | 59,807 | 7 | 0 | Remains props. Counted only, not reviewed |
| `near-` | 6 | 3,604,112 | 107,999 | 6 | 0 | The six townspeople at 18,000 triangles for the closest views; bone indices and weights ride along as custom attributes |
| `kit-` | 5 | 905,664 | 11,408 | 0 | 0 | KIT-001: two rack frames, two 4U chassis and one card, at exact dimensions with anchors |
| `site-` | 5 | 2,135,556 | 26,778 | 5 | 0 | Campaign site props: reduced rack and CDU, generator, barrier. One file is listed with the weapons |
| `sky-` | 5 | 3,146,376 | 37,062 | 5 | 0 | Skyline towers for the far background |
| `train-` | 5 | 4,982,288 | 93,988 | 5 | 0 | Locomotive and four wagons |
| `tree-` | 5 | 8,260,112 | 57,371 | 5 | 0 | Street trees: near trunk, far trunk and leaf cards in one file each |
| `v-` | 3 | 5,794,360 | 64,400 | 3 | 0 | Armed vehicles. Names only, in section 5 |
| `cab-` | 2 | 2,724,292 | 62,741 | 0 | 0 | Cockpits of two armed vehicles. Names only, in section 5 |
| `blast-` | 1 | 760,444 | 10,040 | 1 | 0 | Explosion effect. Name only, in section 5 |
| `car-` | 1 | 606,700 | 8,184 | 1 | 0 | SUV |
| `hero-` | 1 | 3,056,100 | 45,998 | 1 | 1 | The player's character, rigged |
| `raider-` | 1 | 306,416 | 6,016 | 0 | 0 | Flying robot enemy |
| `smaw-` | 1 | 252,272 | 5,000 | 1 | 0 | Projectile. Name only, in section 5 |
| `tool-` | 1 | 1,032,364 | 11,232 | 1 | 0 | Hand tablet |
| `truck-` | 1 | 983,104 | 17,998 | 1 | 0 | Dump truck |
| `van-` | 1 | 1,057,808 | 15,998 | 1 | 0 | Box van |

That is 138 files. The other 40 have no dash in their names, so no prefix. Grouped by what they are (the grouping is the reviewer's):

| Group | Files | Bytes | Triangles | With pictures | Rigged and animated | Names | What it is |
|---|---:|---:|---:|---:|---:|---|---|
| campaign hardware | 9 | 13,461,808 | 266,651 | 9 | 0 | `rack` `cdu` `server` `ai_server` `switch` `psu` `gpu` `dimm` `mainboard` | Generated equipment models at roughly real sizes; one mesh and one colour picture each |
| campaign people, full detail | 6 | 6,928,640 | 179,294 | 6 | 0 | `activist` `chair` `councilor` `neighbor` `organizer` `planner` | The six townspeople as generated: posed figures without skeletons |
| campaign crew, rigged | 4 | 4,837,892 | 59,844 | 4 | 4 | `leena` `morgan` `security` `nightwatch` | Two engineers, a guard and a humanoid robot on the 28-joint skeleton with Walking and Running |
| campaign vehicles | 2 | 2,998,704 | 58,625 | 2 | 0 | `crawler` `crossover` | Dozer and car at real size |
| robots | 4 | 5,602,980 | 101,932 | 3 | 0 | `breaker` `sprinter` `overlord` `stalker` | Robot enemies; three are split into ten limb meshes, one is a single mesh |
| wearables | 2 | 612,996 | 37,978 | 0 | 0 | `gear` `hands` | Helmet, vest, boots, pack and gadget; first-person hands. Made in code |
| armed vehicle | 1 | 2,721,808 | 30,181 | 1 | 0 | `tank` | Name only, in section 5 |
| website equipment (static/models/glb) | 12 | 1,717,648 | 267,656 | 0 | 0 | `compute_rack` `enclosure_floor` `cooling_manifold` `liquid_cooling` `power_800v_ups` `power_distribution` `battery_storage` `transformer_substation` `generation_backup` `network_switch` `network_optics` `metering_acoustics` | Twelve display models built by a Blender script, Draco-compressed, flat colours |

## 2. Data-centre equipment

Each note rests on the numbers in its row and on the two neutral-light previews of that file. Sizes are in the file's own units.

### 2.1 Generated hardware (`cms/cast`)

Nine files. Every one is a single mesh on a single node with one material and one 1024 px colour picture: no normal picture, no roughness picture, no tangents, no parts. They carry the generator string of a Python mesh library and a mesh note naming a file in a machine-learning cache (section 3). Sizes are close to real equipment, so the unit is the metre. The Tech Race part catalogue (`cms/rampage/tech-race-ui.js`, `tech-race-adapter.js`) gives each of the nine as the model of a part; the rack builder (`static/rack/dot-assets.js`) names six: rack, cdu, server, ai_server, switch, psu.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | px per unit | Fidelity, honestly |
|---|---:|---:|---|---|---:|---|
| `rack` | 27,372 | 1,421,096 | 1: colour; largest 1024 x 1024 | 0.77 x 2.00 x 0.81 | 127 | Open-front cabinet filled with equipment fronts. Passes at a few metres. Close up the fronts are a dark painted smear with no readable bays, and the rail ears are uneven pale lumps. The footprint is not a standard cabinet (KIT-001 uses 0.600 x 1.200). One fused mesh: no separate rails, doors or units. |
| `cdu` | 27,657 | 1,499,828 | 1: colour; largest 1024 x 1024 | 0.73 x 2.00 x 0.68 | 208 | The best of the generated hardware: header pipes, two pumps, two plate exchangers, valves and a controller all read. Close up the flanges and valve bodies are soft lumps. One fused mesh, so no pump or valve can be taken out. |
| `server` | 29,154 | 1,435,684 | 1: colour; largest 1024 x 1024 | 0.573 x 0.090 x 0.675 | 767 | A 2U storage server with two rows of drive fronts. The overall form is right and it passes at a metre. The drive fronts are painted with uneven edges; the lid label and slots are smeared picture only. It is wider than the 0.483 (19 in) front it would need to fit a rack. |
| `ai_server` | 29,294 | 1,557,496 | 1: colour; largest 1024 x 1024 | 0.361 x 0.150 x 0.561 | 607 | Open-top liquid-cooled chassis: eight cold plates with hoses and five fans across the front. The shape reads at arm's length. The picture is murky and mottled on the front lip and sides, and the fan blades are soft. Neither width nor height is a rack-unit size. |
| `switch` | 33,154 | 1,518,924 | 1: colour; largest 1024 x 1024 | 0.482 x 0.044 x 0.273 | 1275 | A 1U switch at a believable face size. Passes at a metre. Close up the port openings are uneven holes with melted edges, the lid print is unreadable and the status lights are dabs of paint. |
| `psu` | 37,638 | 1,867,564 | 1: colour; largest 1024 x 1024 | 0.063 x 0.040 x 0.374 | 2143 | Slide-in power supply. The front (fan, handle, latch, inlet) is recognisable. The body is a crumpled pale skin with a torn-looking patch. It has the most triangles of the nine and spends them on surface noise. |
| `gpu` | 19,765 | 851,844 | 1: colour; largest 1024 x 1024 | 0.305 x 0.110 x 0.035 | 1851 | A card-sized slab: plain grey shroud, a strip of fins along one edge, green board edge, gold contacts, bracket. No fans, no power socket, no backplate detail: nothing to look at close up. |
| `dimm` | 27,923 | 1,442,112 | 1: colour; largest 1024 x 1024 | 0.117 x 0.030 x 0.005 | 8449 | Memory module with chips, a centre chip, small parts and gold contacts. Convincing from 30 cm; the chips are rounded blocks and the small parts are soft. Shorter than a real module (0.133). |
| `mainboard` | 34,694 | 1,867,260 | 1: colour; largest 1024 x 1024 | 0.424 x 0.040 x 0.335 | 1169 | Dense two-socket board: memory slots, heat sinks, capacitors, connectors. Good silhouette and the most convincing of the nine at half a metre. Close up the small parts melt into the board. |

### 2.2 Site copies and props with pictures (`cms/cast`)

`site-rack` and `site-cdu` are the two cabinets above cut to about 5,000 triangles with a 512 px picture; the cut is what broke them. The generator and barrier are separate generated props.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | px per unit | Fidelity, honestly |
|---|---:|---:|---|---|---:|---|
| `site-rack` | 4,998 | 370,208 | 1: colour; largest 512 x 512 | 0.76 x 1.99 x 0.81 | 63 | Reduced copy of rack. The equipment fronts have collapsed into warped dark sheets and loose pale shards sit by the right rail. Reads only as a dark cabinet from several metres. |
| `site-cdu` | 4,996 | 365,000 | 1: colour; largest 512 x 512 | 0.73 x 2.00 x 0.67 | 104 | Reduced copy of cdu. The pipework has broken into flat jagged shards and the pump motors into six-sided stubs. Not usable closer than a few metres. |
| `site-generator` | 6,000 | 681,912 | 3: colour, metal and roughness, normal; largest 1024 x 1024 | 1.90 x 1.68 x 0.68 | 287 | Yellow canopy generator with exhaust, louvre and control panel. The only equipment file with colour, metal and roughness, and normal pictures; holds at mid distance. Paint wear is baked into the picture and the panel print does not resolve into lettering. Stored 1.90 units long like other normalised props, not at a real size. |
| `site-barrier` | 1,200 | 174,576 | 3: colour, metal and roughness, normal; largest 512 x 512 | 1.90 x 1.05 x 0.68 | 161 | Striped concrete barrier. Sound shape for its triangle count; the pictures are blurry at arm's length and the lifting eyes are thin slivers. Stored 1.90 units long. |

### 2.3 Site props, `dc-` (`cms/cast`)

Fifteen files (the sixteenth, `dc-turret`, is listed in section 5). All are Blender 5.3 exports with one or two materials named `body` and `glow` (the sign adds `logo`) and colour stored per vertex. Except for `dc-sign` none has UVs or a picture, so none can take a surface texture as it stands. Their sizes are exactly the sizes the game places them at (`cms/rampage/rampage.js`: chiller 5 x 2.6 x 2.4, tower 4 x 6 x 4, mast 18 high), so the unit is the metre. Taken together they are the cleanest models in the game: real modelled detail, sharp and consistent. What a close-up shows is what is missing: edges without bevels, no surface variation, no wear, and round parts with visible sides. The project's own standard (`cms/rampage/VISUAL-STANDARD.md`) asks every hero-distance building and data-centre model to carry base colour, normal and roughness or metal maps at 256 px per metre or more; these have none.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | Fidelity, honestly |
|---|---:|---:|---|---|---|
| `dc-chiller` | 8,431 | 365,820 | none | 5.00 x 2.60 x 2.40 | Air-cooled chiller: four roof fans (one fan mesh on four nodes, so they can turn), slanted coil fins, insulated pipes with a valve, control panel, skid. Clean modelled detail under flat paint. |
| `dc-tower` | 6,616 | 335,428 | none | 4.00 x 6.00 x 4.00 | Cooling tower: louvred casing, fan stack (its fan is a separate node), railing, ladder, slab. |
| `dc-transformer` | 7,979 | 344,312 | none | 3.40 x 4.20 x 2.60 | Transformer: three ribbed bushings, conservator, radiator banks, control cabinet, bollards. |
| `dc-switchgear` | 5,956 | 314,968 | none | 6.00 x 2.60 x 1.56 | Switchgear line-up: cubicles with meters, rotary handles, louvres and warning plates. |
| `dc-ups` | 5,742 | 276,024 | none | 6.00 x 2.80 x 2.44 | Battery container (the game's label for it): louvred doors, cooling units on the end, status panel, light strip. |
| `dc-tank` | 3,652 | 163,064 | none | 3.00 x 4.99 x 3.02 | Water tank: banded shell, ladder, top railing, manhole, level pipe. |
| `dc-pipes` | 4,190 | 200,480 | none | 6.00 x 4.50 x 2.01 | Pipe bridge: steel frame, two insulated lines with flow arrows, hand-wheel valve, cable tray. |
| `dc-vent` | 3,136 | 147,872 | none | 3.02 x 2.20 x 2.20 | Air handler (the game's label): sectioned casing with doors, gauge, duct transition, roof cowl. |
| `dc-mast` | 6,795 | 376,560 | none | 2.5 x 18.0 x 2.7 | Lattice mast with dishes, panel antennas and lights. |
| `dc-drums` | 2,996 | 144,836 | none | 2.40 x 1.69 x 1.80 | Cable drum, crates and a case on a pallet. The drum flanges are visibly many-sided close up. |
| `dc-gate` | 4,104 | 198,460 | none | 5.00 x 3.20 x 3.04 | Gatehouse: glazed cabin, camera, signal, barrier arm on its own node, bollards, road slab. |
| `dc-fence` | 1,110 | 76,480 | none | 4.00 x 2.60 x 0.12 | Welded-mesh fence panel with post and warning plate; the wires are modelled bars. Its name was not found in any game code. |
| `dc-hall-door` | 2,702 | 123,976 | none | 4.40 x 4.40 x 1.20 | Roller door in a frame with bollards, beacon and controls. Its name was not found in any game code. |
| `dc-sign` | 2,883 | 444,360 | 2: colour, glow, metal and roughness; largest 1760 x 286 | 9.00 x 1.75 x 0.35 | Sign board carrying the project's logo (one picture for colour and glow) and a small metal and roughness picture. The only dc- file with UVs and pictures. |
| `dc-core` | 13,679 | 687,040 | none | 5.00 x 7.00 x 5.00 | A fictional glowing core with cable runs and two rings on their own nodes. A game object, not equipment. |

### 2.4 KIT-001 (`cms/cast`)

Five files built by script in Blender 5.3, recorded in `tools/td-kit.built.json` and unchanged since. Two plain materials (`kit_matte`, `kit_metal`), vertex colour, no UVs, no pictures, and every face lies square to an axis. Each carries named parts and anchors (empties named `snap_`) and its dimensions as extras on a node.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | Fidelity, honestly |
|---|---:|---:|---|---|---|
| `kit-rack-eia` | 5,564 | 441,172 | none | 0.60 x 2.00 x 1.20 | 19 in cabinet frame with frame, rails and side panels as separate meshes and 43 anchors (42 unit positions and a rear one). The dimensions are the point. Surfaces are bare: flat panels, square edges, two plain materials, no UVs. |
| `kit-rack-orv3` | 1,132 | 97,052 | none | 0.60 x 2.29 x 1.07 | Open Rack frame with frame, posts, sides and a busbar as separate meshes and 45 anchors. Same bare surfaces, and the lightest rack here. |
| `kit-chassis-4u-eia` | 2,480 | 193,144 | none | 0.483 x 0.177 x 0.847 | 4U chassis: body, cover, mount ears and bolts as separate meshes, front grille, handles, two rows of drive carriers, 10 anchors including eight card seats. Readable, but built only of boxes: no fans, connectors, labels or bevels. |
| `kit-chassis-4u-orv3` | 2,090 | 161,244 | none | 0.579 x 0.176 x 0.814 | The 4U chassis at Open Rack width with a busbar anchor. Same build as the EIA chassis. |
| `kit-gpu-fhfl` | 142 | 13,052 | none | 0.039 x 0.123 x 0.278 | A full-height, full-length card as 142 triangles: a grey block, a dark recess, a green board edge, a bracket. A stand-in for fit checks, not a model of a card. |

### 2.5 Website display models (`static/models/glb`)

Twelve files built by `tools/conduit_media/equipment.py` in Blender 5.3 from bevelled blocks, cylinders, rods and swept wires, one mesh per material, Draco-compressed. No UVs, no vertex colour, no pictures: each material is one flat colour with its own metal and roughness value. The tool's own README says they "carry no dimensions": the six rack-shaped subjects stand 2.06 to 2.65 units tall, and a power strip, a switch and an optical module are each drawn over three units long. They are crisp and consistent and read well in the viewer; they are illustrations of a class of equipment, not models of a product, and nothing in them is separable below one-mesh-per-material.

| File | Triangles | Bytes | Size (w x h x d) | Fidelity, honestly |
|---|---:|---:|---|---|
| `compute_rack` | 47,780 | 291,156 | 0.78 x 2.24 x 1.19 | Rack of about a dozen server fronts. The cleanest rack inside the repository, but a display piece: 2.24 units tall and nothing separable below material level. |
| `enclosure_floor` | 9,000 | 55,092 | 0.84 x 2.28 x 1.66 | Empty frame with shelves. |
| `cooling_manifold` | 17,620 | 90,960 | 0.93 x 2.65 x 0.89 | Two vertical manifolds with couplers. |
| `liquid_cooling` | 15,420 | 115,488 | 1.08 x 2.31 x 1.22 | Open frame of pipework: a CDU in display style. |
| `power_800v_ups` | 53,816 | 356,440 | 1.07 x 2.12 x 1.04 | Frame of five shelves of fan-fronted modules. The heaviest of the twelve. |
| `power_distribution` | 9,024 | 66,748 | 3.33 x 0.56 x 1.40 | Power strip, drawn over three units long. |
| `battery_storage` | 30,076 | 160,200 | 1.09 x 2.06 x 0.88 | Frame with six shelves of battery modules. |
| `transformer_substation` | 27,088 | 178,776 | 2.89 x 2.88 x 2.11 | Transformer with six bushings. |
| `generation_backup` | 22,432 | 181,632 | 3.22 x 1.63 x 1.19 | Engine-generator set. |
| `network_switch` | 16,892 | 96,112 | 3.11 x 0.46 x 1.68 | Switch with two rows of ports, drawn over three units wide. |
| `network_optics` | 7,916 | 59,824 | 3.35 x 0.81 x 0.83 | Optical module, drawn over three units long. |
| `metering_acoustics` | 10,592 | 65,220 | 1.46 x 1.44 x 1.23 | Panel meter, drawn about 1.5 units wide. |

### 2.6 Halls and campus buildings (`cms/cast`)

Two of the eleven `bld-` files are campus buildings. Both are one mesh with one 2048 px colour picture, and both carry cell, door and size tables on the node so the game can knock pieces out. Sizes are metres. The `px per unit` column is the number the project's own standard sets at 256.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | px per unit | Fidelity, honestly |
|---|---:|---:|---|---|---:|---|
| `bld-giga` | 35,481 | 2,118,692 | 1: colour; largest 2048 x 2048 | 36.0 x 11.0 x 13.6 | 37 | The data hall landmark, one mesh cut into knock-out cells. It looks like a small glass office block with roof solar panels and condensers, not like a data hall. Mullions and cornices wobble; the one colour picture is spread very thin; no normal or roughness picture. Where it came from is not recorded. |
| `bld-hq` | 47,861 | 2,163,188 | 1: colour; largest 2048 x 2048 | 24.4 x 17.6 x 14.7 | 32 | The rival headquarters. A dark block with red lines, wobbly mullions and flat dark glass; the one colour picture is spread very thin. Where it came from is not recorded. |

### 2.7 Related

| File | Triangles | Bytes | Pictures | Size (w x h x d) | px per unit | Fidelity, honestly |
|---|---:|---:|---|---|---:|---|
| `tool-tablet` | 11,232 | 1,032,364 | 4: metal and roughness, normal, colour; largest 1632 x 252 | 0.441 x 0.310 x 0.035 | 6689 | Rugged hand tablet built in Blender: bumpers, screen and logo print with four pictures. Clean and crisp. Larger than a hand tablet if the file is in metres. |

### 2.8 The kit's parts list against what exists

The owner's list for the modular kit, and what the 178 files offer for each part. "Generated" means one fused mesh with a colour picture (2.1); "display" means the flat-coloured website models, not to scale (2.5).

| Part wanted | What exists | Usable as it stands |
|---|---|---|
| 42U enclosure, standard dimensions | `kit-rack-eia` (exact, bare), `kit-rack-orv3` (exact, bare), `rack` (generated, footprint 0.77 x 2.00 x 0.81), `compute_rack` (display); outside the repository `reference folder/Rack-42U.glb` | Dimensions yes (KIT-001); surface detail no |
| Separately modelled rails | `kit-rack-eia` has `part_rails` as its own mesh; the reference-folder rack has four named rails | Yes in KIT-001, as plain strips |
| 4U chassis | `kit-chassis-4u-eia`, `kit-chassis-4u-orv3` | Size yes; built of boxes only |
| GPU cards | `gpu` (generated, plain shroud), `kit-gpu-fhfl` (142-triangle block); this wave's `kit2-gpu-fhfl` (section 8) | No, before this wave |
| Trays | none | No |
| Fans | none as a model; fused or painted on `ai_server` and `psu` | No |
| Heat sinks | none as a model; fused on `mainboard` | No |
| DIMMs | `dimm` (generated, 0.117 long) | At 30 cm and beyond; wrong length |
| PSUs | `psu` (generated) | No |
| NICs | none | No |
| Switch | `switch` (generated), `network_switch` (display) | At a metre and beyond |
| Cooling manifolds | `cooling_manifold` (display), pipework fused into `cdu` | As an illustration only |
| Cables | none | No |

## 3. Generated by a tool or modelled, and what has no recorded source

### 3.1 What the files themselves say

| asset.generator | Files | What it tells |
|---|---:|---|
| `https://github.com/mikedh/trimesh` | 18 | A Python mesh library wrote the file. All 18 are campaign originals and all carry the cache-path note below: the export of a generating service, untouched |
| `glTF-Transform v4.5.1` | 85 | A packing and reducing tool wrote the file last. It says how the file was packed, not where the model came from |
| `(none)` | 24 | No generator string. The repository's own cutting and splitting tools (slice_building.py, split_vehicle.py, robot_limbs.py, near_townspeople.py) contain none either, which fits; which tool wrote which file was not traced |
| `Khronos glTF Blender I/O v5.3.43` | 47 | Exported from Blender 5.3: modelled there, built there by a script, or an outside model passed through it |
| `Khronos glTF Blender I/O v4.5.51` | 4 | Exported from Blender 4.5: the four rigged campaign figures |

**A trace of the generating pipeline.** 35 files keep a note on their mesh (`extras.source_glb`) that names a `model.glb` inside a machine-learning framework's cache folder under `/root/.cache/`, together with `parts`, `face_material`, `base_color_size` and `double_sided`. That path is part of the files, not of this machine. The 35 are the 18 `trimesh` files and 17 reduced or rigged copies of them: `activist` `ai_server` `cdu` `chair` `councilor` `crawler` `crossover` `dimm` `gpu` `lite-activist` `lite-chair` `lite-councilor` `lite-crawler` `lite-crossover` `lite-neighbor` `lite-organizer` `lite-planner` `lite-stalker` `mainboard` `neighbor` `organizer` `planner` `psu` `rack` `server` `site-cdu` `site-rack` `stalker` `switch` `town-activist` `town-chair` `town-councilor` `town-neighbor` `town-organizer` `town-planner`.

### 3.2 Sorted by where each file came from

The first column is the reviewer's sorting. The basis column says what it rests on. Weapon files appear here by name only.

| Origin | Files | Basis | Names |
|---|---:|---|---|
| **Generated by Meshy, written down file by file** | 22 | the ledger marks them "noted": a note in cms/rampage (ROBOT-, SCENERY-, TREE-, VEHICLE-ASSETS.md) names the service, the date, the licence setting and the hashes | `bot-rack` `bot-rack-mid` `bot-spider` `bot-spider-mid` `bot-spider-mini` `sky-black` `sky-concrete` `sky-deco` `sky-glass` `sky-round` `train-blue` `train-caboose` `train-loco` `train-tank` `train-wood` `tree-birch` `tree-cherry` `tree-maple` `tree-oak` `tree-pine` `truck-dump` `van-graffiti` |
| **Generated by Meshy according to a note, terms incomplete** | 79 | the ledger marks 78 of them "partial" (town-light has no picture, so the ledger does not sort it; WEAPON-ASSETS.md names it with the door, window and porch): cms/campus3d-assets.md or cms/rampage/WEAPON-ASSETS.md says Meshy, but the plan or licence setting is not written, and for the campaign set no file is named. Includes the reduced, rigged and split copies made from them | `activist` `ai_server` `blast-core` `bot-riot` `bot-scrap` `car-suv` `cdu` `chair` `councilor` `crawler` `crossover` `dimm` `foe-agent-a` `foe-agent-b` `foe-pyro` `foe-wasteland` `gpu` `gun-ak47` `gun-ak47-lite` `gun-deagle` `gun-flame` `gun-flame-lite` `gun-m2` `gun-m240` `gun-m240-lite` `gun-m249` `gun-m4` `gun-m4-lite` `gun-mp5` `gun-smaw` `leena` `lite-activist` `lite-chair` `lite-councilor` `lite-crawler` `lite-crossover` `lite-neighbor` `lite-organizer` `lite-planner` `lite-security` `lite-stalker` `mainboard` `morgan` `near-activist` `near-chair` `near-councilor` `near-neighbor` `near-organizer` `near-planner` `neighbor` `nightwatch` `organizer` `overlord` `planner` `psu` `rack` `security` `server` `site-barrier` `site-cdu` `site-generator` `site-rack` `site-sentry` `smaw-rocket` `sprinter` `stalker` `switch` `tank` `town-activist` `town-chair` `town-councilor` `town-door` `town-light` `town-neighbor` `town-organizer` `town-planner` `town-porch` `town-window` `town-window-far` |
| **Look generated, nothing written** | 26 | the ledger marks them "missing". Single meshes with one baked picture and the same soft, wobbling surfaces as the recorded Meshy files; the rigging and slicing tools speak of "a Meshy person" and "a finished building", which is a hint and not a record | `bld-barn` `bld-church` `bld-civic` `bld-diner` `bld-firehouse` `bld-giga` `bld-hardware` `bld-hq` `bld-office` `bld-station` `bld-theater` `foe-beekeeper` `foe-chef` `foe-fisher` `foe-hazmat` `foe-lumber` `foe-mail` `foe-nurse` `foe-officer` `foe-operator` `foe-ranger` `foe-welder` `hero-john` `v-heli` `v-ifv` `v-jet` |
| **Supplied by the owner, place of making not written** | 7 | the ledger marks them "partial": WEAPON-ASSETS.md calls them supplied props | `gore-bones` `gore-bones-lite` `gore-pile` `gore-pile-lite` `gore-pool` `gore-pool-lite` `gore-scrap` |
| **Built by a script or in code** | 20 | a tool in the repository or a build record produces them: tools/conduit_media/equipment.py (the twelve website models), tools/td-kit.built.json (KIT-001; its builder is in the KIT-001 work tree), tools/make_gear.py, tools/make_hands.py, and cms/rampage/TOWN-ASSETS.md for town-facades, which is put together from three CC0 Poly Haven assets | `battery_storage` `compute_rack` `cooling_manifold` `enclosure_floor` `gear` `generation_backup` `hands` `kit-chassis-4u-eia` `kit-chassis-4u-orv3` `kit-gpu-fhfl` `kit-rack-eia` `kit-rack-orv3` `liquid_cooling` `metering_acoustics` `network_optics` `network_switch` `power_800v_ups` `power_distribution` `town-facades` `transformer_substation` |
| **Modelled in Blender for this game, according to a note** | 7 | cms/campus3d-assets.md (breaker, raider-drone, the first three gun- files) and the ledger's entry for commit b9f5add (dc-sign, tool-tablet). No .blend source is in the repository | `breaker` `dc-sign` `gun-launcher` `gun-rifle` `gun-shotgun` `raider-drone` `tool-tablet` |
| **Exported from Blender 5.3, nothing written** | 17 | the generator string is the only trace. Consistent part and material names (body, glow, fan1, ring1, arm) suggest one careful hand or one script, but no note, build script or source file is in the repository | `cab-heli` `cab-tank` `dc-chiller` `dc-core` `dc-drums` `dc-fence` `dc-gate` `dc-hall-door` `dc-mast` `dc-pipes` `dc-switchgear` `dc-tank` `dc-tower` `dc-transformer` `dc-turret` `dc-ups` `dc-vent` |

### 3.3 The direct answers

- **Look generated rather than modelled:** 127 files (the first three rows). 101 of them are said to be Meshy output, or are copies of such files, by a note in the repository; for 26 the look is the only evidence.
- **No recorded source:** 43 files. 26 have pictures and are marked "missing" by the ledger (11 buildings, 11 townsfolk, 1 hero, 3 aircraft). 17 have no pictures, so the ledger has nothing to say about them, and no note mentions them: the 15 `dc-` files without a picture and the two cockpit files. For the 7 remains props the place of making is not written either.
- **Licence terms incomplete:** the 87 models the ledger marks "partial". The ledger's own words for what is missing are in each record of `models.json`.
- **Built by a script, so rebuildable:** 20 files. Of these only the twelve website models and the two wearables have their builder in this work tree; the KIT-001 builder lives in the KIT-001 work tree and was not read here.
- **No source file for anything hand-modelled:** no `.blend` was tracked at the baseline commit. The `dc-` props, the tablet, the sign, `breaker` and `raider-drone` exist only as exported `.glb`.

## 4. Construction and civil vehicles, and rigged characters

### 4.1 Vehicles (no weapons)

Twelve files, all generated (section 3), all one mesh on one node with one material. None has a wheel, track, blade, tipper or bogie of its own, so nothing can turn, lift or be swapped without cutting the mesh. `car-suv` is the only one with normal and roughness pictures. `crawler`, `crossover` and their `lite-` copies are at real size; the other eight are stored about 1.9 units long whatever they are and the game sets their size. **The only construction machines are the dozer (two files) and the dump truck.** There is no excavator, loader, crane, roller, mixer or lift.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | px per unit | Fidelity, honestly |
|---|---:|---:|---|---|---:|---|
| `crawler` | 30,095 | 1,734,556 | 1: colour; largest 1024 x 1024 | 3.19 x 3.00 x 4.53 | 71 | Tracked dozer with blade, cab, exhaust and lamps. The best vehicle: clear silhouette, believable proportions, real size. One fused mesh, so blade, tracks and cab glass cannot move or be swapped; track links are painted and soft. |
| `lite-crawler` | 15,044 | 947,304 | 1: colour; largest 1024 x 1024 | 3.19 x 3.00 x 4.53 | 71 | The copy the game loads for its dozer (cms/rampage/rampage.js): half the triangles of crawler with the same picture. Hard to tell from the original at the preview distance. |
| `truck-dump` | 17,998 | 983,104 | 1: colour; largest 1024 x 1024 | 1.90 x 0.91 x 0.79 | 269 | Dump truck under heavy mud. Panels and tipper ribs wobble, the underside is mush and the wheels are fused to the body. Stored 1.90 units long. |
| `van-graffiti` | 15,998 | 1,057,808 | 1: colour; largest 1024 x 1024 | 1.90 x 1.05 x 0.93 | 302 | Box van covered in graffiti. The loud picture hides most of the surface wobble. Wheels fused. Stored 1.90 units long. |
| `car-suv` | 8,184 | 606,700 | 3: colour, metal and roughness, normal; largest 1024 x 1024 | 1.90 x 0.73 x 0.84 | 353 | Dark SUV with colour, metal and roughness, and normal pictures. Glass merges into the body, door lines are warped and the wheels are lumpy. Stored 1.90 units long. |
| `crossover` | 28,530 | 1,264,148 | 1: colour; largest 1024 x 1024 | 2.00 x 1.70 x 4.51 | 131 | Crossover car at real size. Clean at a few metres; lamps and grille are painted and the glass is opaque paint. |
| `lite-crossover` | 3,706 | 281,188 | 1: colour; largest 512 x 512 | 1.99 x 1.69 x 4.51 | 66 | The car the game draws as an instanced mesh (cms/rampage/rampage.js): a reduced crossover with a small picture. Fine as distant traffic, soft at arm's length. |
| `train-loco` | 24,000 | 1,220,748 | 1: colour; largest 1024 x 1024 | 1.90 x 0.55 x 0.38 | 311 | Diesel locomotive with handrails. Reads well passing by; handrails and bogies are thin fused shapes. Stored 1.90 units long. |
| `train-blue` | 16,000 | 868,964 | 1: colour; largest 1024 x 1024 | 1.90 x 0.76 x 0.50 | 331 | Weathered steel boxcar. Good rust and panel picture; bogies are fused lumps. Stored 1.90 units long. |
| `train-wood` | 15,989 | 832,796 | 1: colour; largest 1024 x 1024 | 1.90 x 0.79 x 0.56 | 284 | Wooden boxcar. Good plank picture; same fused bogies. Stored 1.90 units long. |
| `train-tank` | 15,999 | 948,668 | 1: colour; largest 1024 x 1024 | 1.90 x 0.83 x 0.50 | 290 | Rail tank wagon with graffiti, ladder and walkway. Thin parts are ragged. Stored 1.90 units long. |
| `train-caboose` | 22,000 | 1,111,112 | 1: colour; largest 1024 x 1024 | 1.90 x 0.78 x 0.45 | 309 | Red caboose with cupola and graffiti. Good at passing distance. Stored 1.90 units long. |

### 4.2 Rigged characters

**21 files share one 28-joint skeleton** with two clips, Walking (1.0333 s) and Running (0.6333 s). The joints are named in the `mixamorig` style: hips, three spine joints, neck, head, and for each side shoulder, arm, forearm, hand, upper leg, leg, foot and toe, plus five end joints and one extra head joint. There is one joint per hand and none for fingers, face or eyes. There is no idle, turn, crouch or hold clip. Rest pose equals bind pose in every file, and it is a T-pose. Sizes below are therefore arm-span wide.

| File | Triangles | Bytes | Pictures | Size at rest (w x h x d) | Joints | Clips | Fidelity, honestly |
|---|---:|---:|---|---|---:|---:|---|
| `hero-john` | 45,998 | 3,056,100 | 3: colour, metal and roughness, normal; largest 2048 x 2048 | 1.68 x 1.75 x 0.33 | 28 | 2 | The player's character in a suit. The face holds at portrait distance in the preview; there is a jagged pale edge along the collar. Three 2048 px pictures. One joint per hand (no fingers), two clips (no idle), and the rest pose is a T-pose. |
| `leena` | 15,445 | 1,111,108 | 1: colour; largest 1024 x 1024 | 1.69 x 1.75 x 0.32 | 28 | 2 | Site engineer in a hard hat and vest. Face and kit hold at portrait distance; clothing folds are painted. One of four files with tangents. |
| `morgan` | 15,639 | 1,179,100 | 1: colour; largest 1024 x 1024 | 1.77 x 1.75 x 0.38 | 28 | 2 | Site engineer in a hard hat and vest. Same standard as leena. |
| `security` | 15,565 | 1,096,668 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.32 | 28 | 2 | Guard in a cap with radio and body camera. Same standard as leena. |
| `lite-security` | 4,979 | 380,840 | 1: colour; largest 512 x 512 | 1.75 x 1.75 x 0.32 | 28 | 2 | Reduced guard with a 512 px picture; the face is a soft smear at portrait distance. The game uses it as the body for human enemies that have no file of their own. |
| `nightwatch` | 13,195 | 1,451,016 | 1: colour; largest 1024 x 1024 | 2.00 x 2.00 x 0.40 | 28 | 2 | Humanoid robot on the human skeleton, two units tall. Not looked at again for this note; no fidelity judgement. |
| `foe-agent-a` | 7,000 | 603,704 | 3: colour, metal and roughness, normal; largest 1024 x 1024 | 1.75 x 1.75 x 0.33 | 28 | 2 | Human enemy with colour, metal and roughness, and normal pictures. Face soft but readable; facets show at the shoulders. |
| `foe-agent-b` | 6,998 | 622,888 | 3: colour, metal and roughness, normal; largest 1024 x 1024 | 1.75 x 1.75 x 0.35 | 28 | 2 | Same standard as foe-agent-a. |
| `foe-wasteland` | 7,000 | 880,904 | 3: colour, metal and roughness, normal; largest 1024 x 1024 | 1.75 x 1.75 x 0.34 | 28 | 2 | Same standard as foe-agent-a. |
| `foe-pyro` | 7,000 | 922,680 | 3: colour, metal and roughness, normal; largest 1024 x 1024 | 1.75 x 1.75 x 0.59 | 28 | 2 | Masked figure in an orange suit with tanks on the back. Same standard as foe-agent-a. |
| `foe-beekeeper` | 6,500 | 458,060 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.38 | 28 | 2 | Beekeeper in a veil. Colour picture only; readable face, faceted hat and shoulders. Source not recorded. |
| `foe-chef` | 6,500 | 511,076 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.37 | 28 | 2 | Chef in whites. Colour picture only; soft face. Source not recorded. |
| `foe-fisher` | 6,500 | 592,908 | 1: colour; largest 1024 x 1024 | 1.74 x 1.75 x 0.40 | 28 | 2 | Figure in a parka and fur hat. Colour picture only. Source not recorded. |
| `foe-hazmat` | 6,500 | 407,992 | 1: colour; largest 1024 x 1024 | 1.74 x 1.75 x 0.32 | 28 | 2 | Figure in a hazard suit and respirator. Colour picture only. Source not recorded. |
| `foe-lumber` | 6,500 | 539,400 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.33 | 28 | 2 | Figure in a plaid shirt and beanie. Colour picture only; the face is smeared. Source not recorded. |
| `foe-mail` | 6,500 | 462,496 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.32 | 28 | 2 | Figure in a sun hat and shorts. Colour picture only. Source not recorded. |
| `foe-nurse` | 6,500 | 471,888 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.31 | 28 | 2 | Figure in scrubs with a stethoscope. Colour picture only. Source not recorded. |
| `foe-officer` | 6,500 | 467,440 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.32 | 28 | 2 | Figure in padded riot gear and helmet. Colour picture only. Source not recorded. |
| `foe-operator` | 9,352 | 693,048 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.44 | 28 | 2 | Figure in dark gear with antennas. The face is flat facets and the feet are ragged. Colour picture only. Source not recorded. |
| `foe-ranger` | 6,500 | 453,488 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.34 | 28 | 2 | Ranger in a brimmed hat. Colour picture only. Source not recorded. |
| `foe-welder` | 6,498 | 468,096 | 1: colour; largest 1024 x 1024 | 1.75 x 1.75 x 0.38 | 28 | 2 | Welder in a mask and apron. Colour picture only. Source not recorded. |

**6 townspeople share a 20-joint skeleton** made by `tools/rig_townspeople.py`, with seven clips: Idle (6 s), Walk (1.0333 s), Run (0.6333 s), Protest (2 s), Air (0.6 s), Flat (0.1 s), GetUp (1.8 s). Each matches the `lite-` figure of the same name (about 2,900 triangles, one 512 px colour picture; the triangle count is equal for four of the six and within 17 for the other two), with a skeleton added. The game draws the nearest seven people within 13 m (three within 7.5 m on touch screens) from the `near-` files instead (`cms/rampage/rampage.js`, `closeUps`), so these are meant for the crowd behind them.

| File | Triangles | Bytes | Pictures | Size at rest (w x h x d) | Joints | Clips | Fidelity, honestly |
|---|---:|---:|---|---|---:|---:|---|
| `town-activist` | 2,965 | 314,568 | 1: colour; largest 512 x 512 | 0.63 x 1.65 x 0.58 | 20 | 7 | Rigged copy of activist for crowds. At portrait distance the face breaks: eyes, mouth and any glasses smear. The game swaps the nearest few for near-activist. |
| `town-chair` | 2,919 | 304,844 | 1: colour; largest 512 x 512 | 0.53 x 1.65 x 0.42 | 20 | 7 | Rigged copy of chair for crowds. At portrait distance the face breaks: eyes, mouth and any glasses smear. The game swaps the nearest few for near-chair. |
| `town-councilor` | 2,894 | 309,044 | 1: colour; largest 512 x 512 | 0.51 x 1.65 x 0.54 | 20 | 7 | Rigged copy of councilor for crowds. At portrait distance the face breaks: eyes, mouth and any glasses smear. The game swaps the nearest few for near-councilor. |
| `town-neighbor` | 2,952 | 310,064 | 1: colour; largest 512 x 512 | 0.69 x 1.75 x 0.51 | 20 | 7 | Rigged copy of neighbor for crowds. At portrait distance the face breaks: eyes, mouth and any glasses smear. The game swaps the nearest few for near-neighbor. |
| `town-organizer` | 2,974 | 321,164 | 1: colour; largest 512 x 512 | 0.94 x 1.75 x 0.55 | 20 | 7 | Rigged copy of organizer for crowds. At portrait distance the face breaks: eyes, mouth and any glasses smear. The game swaps the nearest few for near-organizer. |
| `town-planner` | 2,854 | 310,328 | 1: colour; largest 512 x 512 | 0.59 x 1.75 x 0.50 | 20 | 7 | Rigged copy of planner for crowds. At portrait distance the face breaks: eyes, mouth and any glasses smear. The game swaps the nearest few for near-planner. |

**People without a skeleton in the file** (18 files, for completeness). The six townspeople exist in three more forms:

| Form | Files | Triangles each | Picture | What the previews show |
|---|---:|---|---|---|
| full detail | 6 | 28,597 to 33,085 | 1024 x 1024 colour | Posed figures as generated. Faces, hair and clothing hold at portrait distance; hands and props are soft. |
| near- | 6 | 17,999 to 18,000 | 1024 x 1024 colour | As good as the originals at portrait distance. No glTF skin: bone indices and weights are stored as the custom attributes `_BI` and `_BW`, which the game reads as bone indices and weights. |
| lite- | 6 | 2,854 to 2,974 | 512 x 512 colour | The town- figures without the skeleton; the same broken faces close up. Their names were not found in any game code. |

## 5. Weapons

File names only, as asked. They are counted in sections 1 and 3 and were not rendered, viewed or described. The list is drawn wide on purpose: it also holds the armed vehicles, their cockpit files and the effect file that go with them.

`cms/cast/gun-ak47.glb`, `cms/cast/gun-ak47-lite.glb`, `cms/cast/gun-deagle.glb`, `cms/cast/gun-flame.glb`, `cms/cast/gun-flame-lite.glb`, `cms/cast/gun-launcher.glb`, `cms/cast/gun-m2.glb`, `cms/cast/gun-m240.glb`, `cms/cast/gun-m240-lite.glb`, `cms/cast/gun-m249.glb`, `cms/cast/gun-m4.glb`, `cms/cast/gun-m4-lite.glb`, `cms/cast/gun-mp5.glb`, `cms/cast/gun-rifle.glb`, `cms/cast/gun-shotgun.glb`, `cms/cast/gun-smaw.glb`, `cms/cast/smaw-rocket.glb`, `cms/cast/site-sentry.glb`, `cms/cast/dc-turret.glb`, `cms/cast/tank.glb`, `cms/cast/cab-tank.glb`, `cms/cast/v-ifv.glb`, `cms/cast/v-heli.glb`, `cms/cast/cab-heli.glb`, `cms/cast/v-jet.glb`, `cms/cast/blast-core.glb`.

26 files.

## 6. The ten weakest models a close-up would expose

Weapons, armed vehicles and remains props were not looked at and are not candidates. The order weighs how badly the file breaks against how likely a close view is: the Tech Race part catalogue gives each hardware part its own model file, which is why hardware fills the list. That a part is shown large on screen was not tested in the running game.

| # | File | Measured | Why |
|---:|---|---|---|
| 1 | `cms/cast/site-cdu.glb` | 4,996 triangles; 1 picture, largest 512 x 512; 104 px per unit; 0.73 x 2.00 x 0.67 | The reduction to under 5,000 triangles destroyed it: pipes are flat jagged shards and the pump motors six-sided stubs. A 512 px picture on a two-metre cabinet. It is named as a part by the Tech Race screens. |
| 2 | `cms/cast/site-rack.glb` | 4,998 triangles; 1 picture, largest 512 x 512; 63 px per unit; 0.76 x 1.99 x 0.81 | Same reduction, same result: the equipment fronts are warped dark sheets with loose shards beside them, and it has the thinnest picture of any equipment file. |
| 3 | `cms/cast/psu.glb` | 37,638 triangles; 1 picture, largest 1024 x 1024; 2143 px per unit; 0.063 x 0.040 x 0.374 | The body is a crumpled skin with a torn-looking patch; only the front face is recognisable. It is a 37 cm part with its own entry in the Tech Race part catalogue. |
| 4 | `cms/cast/kit-gpu-fhfl.glb` | 142 triangles; no picture, no UVs; 0.039 x 0.123 x 0.278 | A block, a recess, a board edge and a bracket. Exact in size and nothing else: no UVs, no picture, no detail of any kind. |
| 5 | `cms/cast/gpu.glb` | 19,765 triangles; 1 picture, largest 1024 x 1024; 1851 px per unit; 0.305 x 0.110 x 0.035 | A smooth featureless shroud: no fans, no power socket, no backplate. The card is the part this subject is about, and this one has nothing to show. |
| 6 | `cms/cast/switch.glb` | 33,154 triangles; 1 picture, largest 1024 x 1024; 1275 px per unit; 0.482 x 0.044 x 0.273 | Port openings are uneven holes with melted edges and the printing is unreadable. On a 1U face, ports are all there is to look at. |
| 7 | `cms/cast/rack.glb` | 27,372 triangles; 1 picture, largest 1024 x 1024; 127 px per unit; 0.77 x 2.00 x 0.81 | The equipment fronts are a dark smear, the rail ears are lumps, the footprint is not a standard cabinet and nothing can be taken out. It is the rack the Tech Race catalogue and the rack builder name. |
| 8 | `cms/cast/bld-giga.glb` | 35,481 triangles; 1 picture, largest 2048 x 2048; 37 px per unit; 36.0 x 11.0 x 13.6 | The data hall itself. One 2048 px picture over a 36 m building, mullions that wobble, no normal or roughness picture, and the look of an office block. |
| 9 | `cms/cast/ai_server.glb` | 29,294 triangles; 1 picture, largest 1024 x 1024; 607 px per unit; 0.361 x 0.150 x 0.561 | The shape is good, the surface is not: murky mottled picture, soft fans, hoses that merge into the cold plates, and a size that fits no rack. |
| 10 | `cms/cast/server.glb` | 29,154 triangles; 1 picture, largest 1024 x 1024; 767 px per unit; 0.573 x 0.090 x 0.675 | Passes at a metre. At 30 cm the drive fronts are uneven paint, the lid label is a smear, and it is too wide for a 19 in rack. |

**Next in line**, for the same kinds of reason: `bld-hq` (32 px per unit, wobbling mullions); `kit-rack-eia` and `kit-rack-orv3` (correct and bare); `mainboard` (small parts melt close up); `bld-diner` and `bld-theater` (dented, soft walls); `car-suv` and `truck-dump` (warped panels, fused wheels); `lite-crossover`; the six `town-` figures and `lite-security` (faces break at portrait distance, where the game does not swap in a better copy).

**Not weak, but short of the project's own standard:** all fifteen `dc-` props. They would survive a close-up as clean illustrations; they cannot pass `VISUAL-STANDARD.md` because they have no pictures to carry surface detail.

## 7. Outside the repository: the reference folder

Read with the same script; nothing there was opened for writing, and the `.blend` files were not opened at all. It holds 218 `.glb` files, 64 distinct by SHA-256. 22 of those are byte for byte the 22 campaign files of `cms/cast`, each present eight times, in eight cast folders of previews and builds. The other 42 are not in the repository:

**Two rack models, exported from Blender 5.3, with no picture and no UVs.**

| File | Triangles | Bytes | Nodes | Materials | Size (w x h x d) | What it is |
|---|---:|---:|---:|---:|---|---|
| `reference folder/Rack-42U.glb` | 70,476 | 3,372,124 | 129 | 6 | 0.60 x 1.99 x 1.07 | A closed 42U cabinet full of server fronts. Named parts: four rails each labelled "42U / 126 rail holes", corner posts, feet, bays, cassettes, drive carriers with status lights. Six named materials (powder coat, brushed aluminium, rubber, grille, two indicator lights) with their own metal and roughness values. Crisp in the close-up preview. Its box is 0.600 wide and 1.070 deep, so it is built in metres to a cabinet size. |
| `reference folder/Rack-42U-animated.glb` | 79,152 | 3,753,920 | 173 | 9 | 0.60 x 1.99 x 1.07 | The same cabinet with one 2U server modelled in full (chassis named with its size in millimetres, drive sleds, latches, ears, lid, supply pulls) and one 20.0333 s clip that slides it. |

**34 files in `reference folder/Models` are the originals of the generated campaign models.** Each has the same triangle count and the same size as a tracked file (not compared vertex by vertex), and one 2048 x 2048 colour picture where the tracked file has 1024 x 1024. None has a normal or roughness picture. 12 of them are the rig, walking and running exports of the four rigged figures. So the generated hardware cannot be improved by going back to its source: the source is the same mesh with a larger picture.

**6 more generated models there match nothing in the repository** (each one mesh, one 2048 x 2048 colour picture):

| File | Triangles | Bytes | Size (w x h x d) | What the preview shows |
|---|---:|---:|---|---|
| `reference folder/Models/meshy-0873358f.glb` | 24,279 | 5,672,316 | 11.7 x 9.0 x 13.0 | Two-storey house |
| `reference folder/Models/meshy-0d8e208b.glb` | 30,073 | 5,142,912 | 2.47 x 3.00 x 2.83 | Power transformer with bushings, conservator and radiator banks |
| `reference folder/Models/meshy-15e5d485.glb` | 30,340 | 5,895,712 | 19.3 x 8.0 x 50.2 | Long, low hall with rooftop units and a loading door: the nearest thing to a data hall shell in either place |
| `reference folder/Models/meshy-575dc996.glb` | 27,007 | 5,047,292 | 1.61 x 2.50 x 4.60 | Generator in a canopy with exhaust, on a skid |
| `reference folder/Models/meshy-6ae78e1c.glb` | 26,454 | 6,102,320 | 11.2 x 5.0 x 7.8 | Single-storey house with garage |
| `reference folder/Models/meshy-fd4a5f56.glb` | 24,896 | 4,885,788 | 1.65 x 2.00 x 4.43 | Air-cooled chiller with four fans and coil panels |

Blender's second count was run on these 42 files too: 28 identical, 14 lower by exactly the dropped kinds, 0 unexplained; all sizes agree. Whether any of them is approved for use, and on what terms, is not written in anything read here.

## 8. Added during this wave

Commit `e6530b9` (KIT-002) added 3 model files to `cms/cast` after this inventory had started. They are in `models.json` and in the Blender check, and they are left out of every total above. The Studio build's copy rule will publish them like any other file in that folder. No fidelity note is given here: they are this wave's own work and are reviewed elsewhere.

| File | Triangles | Bytes | Pictures | Size (w x h x d) | UVs | Ledger | Named in |
|---|---:|---:|---|---|---|---|---|
| `cms/cast/kit2-gpu-fhfl-lod1.glb` | 554 | 46,808 | 1: colour; largest 512 x 192 | 0.039 x 0.122 x 0.278 | 1 of 9 primitives | own | `cms/cast/kit2.json` |
| `cms/cast/kit2-gpu-fhfl-lod2.glb` | 168 | 14,460 | none | 0.039 x 0.122 x 0.278 | 0 of 6 primitives | listed, no picture to record | `cms/cast/kit2.json` |
| `cms/cast/kit2-gpu-fhfl.glb` | 10,762 | 592,648 | 1: colour; largest 512 x 192 | 0.039 x 0.122 x 0.278 | 13 of 13 primitives | own | `cms/cast/kit2.json` |

## 9. Not verified

- How any model looks in the running game. The previews are neutral-light Blender renders of each file alone. The game recolours or reskins some files in code (the street light, which carries no colour at all, is painted by position in cms/rampage/rampage.js), so the game can look better or worse than the file.
- Which files the running game really fetches. Only the source text was searched for names; names built in ways the search does not know are missed, and a name in the text does not prove a fetch.
- Weapons, armed vehicles, their cockpits, the explosion effect and the seven remains props: counted, not rendered, not viewed, not described.
- The assembled look of the robots stored as loose limbs (the bot- files, breaker, sprinter, overlord). The previews show the parts as the files hold them, not as the game's rig assembles them, so no fidelity judgement is made on them.
- Topology beyond what is counted. Shells, triangles without area and repeated triangles are in models.json; whether meshes are watertight, whether UV islands overlap and whether normals are sound was not measured.
- Licences and origins. They are reported as the ledger and the notes state them; nothing was checked against an outside source, and no outside request was made.
- Picture content beyond the header. Pixel sizes, types and bytes are measured; pictures were not decoded or compared except as seen in the previews.
- Vertex-by-vertex identity between the reference folder's originals and the tracked campaign files. Equal triangle counts and equal sizes were found; the meshes themselves were not compared.
- The .blend files of the reference folder and of the KIT-001 work tree, and the KIT-001 report and builder. They were not opened in this piece.
- How the web host serves static/models/glb. The URL the code asks for is known; the server configuration was not read.
- Real-world dimensions quoted for comparison (19 in front panel 0.483 m, memory module 0.133 m, cabinet 0.600 x 1.200 m) come from general knowledge and from KIT-001's own numbers, not from a standard read for this piece.

## Files

- `models.json`: one record per tracked file (181), the cross-checks, and the 42 reference-folder files that are not in the repository.
- `models.md`: this page, written from the JSON by a script.
- The inventory script, the Blender check, the render scripts and the previews are scratch files of this piece and are not in the repository.
