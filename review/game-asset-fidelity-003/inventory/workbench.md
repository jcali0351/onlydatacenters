# Hardware Workbench (Tech Race): what it would need from new part models

Inventory for GAME-ASSET-FIDELITY-003 / KIT-002 (real modelled server parts that extend the live rack kit KIT-001).
This file covers one thing: the Hardware Workbench, which another agent owns. It was read and measured. Nothing of it was changed.

## 0. Basis

### 0.1 Commit and files

- Work copy: branch `game-asset-fidelity-003`, read at commit `c741f10` (2027-01-01 03:36 -0600, "GAME-TECH-RACE-010: Cluster Row topology, readiness and confirmed commissioning"). **Every line number in this file is for that commit.** The branch has since gained `fee6f94` (the KIT-002 modelling kernel under `tools/td_kit2/`); no file under `cms` differs between the two, so the numbers hold at the branch tip too.
- Main moved while this inventory ran. The newest main known to this work copy is `9163a9d` (2027-01-01 07:19 -0600), six commits ahead. They include GAME-TECH-RACE-011B (`bfd8985`, `ec2d035`, `274f763`, merged as pull request 18 in `3c2265d`) and GAME-STEADY-LIGHTS-001 (`09f3c20`). Compared with `git diff c741f10 origin/main`:
  - Not changed there: `cms/rampage/tech-race-kit-bridge.js`, `tech-race-inspect.js`, `tech-race-gamepad.js`, the three files under `cms/rampage/tech-race/data/`, `cms/cast/kit.js`, `cms/cast/kit-rows.js`, `cms/cast/loader.js`, `tools/td-kit.built.json`, and every existing `tech-race-*.test.mjs`.
  - `cms/rampage/tech-race-ui.js`: 802 lines added, first change at old line 1469. Lines 1 to 1468 (default registry, registry check, slot poses, the whole 3D view) are the same on main, with the same numbers. Later line numbers move.
  - `cms/rampage/tech-race-adapter.js`: 313 lines added. Line 25 became 12 lines and the next change is at old line 672, so everything cited here up to line 671 is the same text, 11 lines lower on main. Nothing in the diff touches the asset registry, the item-to-model mapping or the slot layout.
  - `cms/rampage/tech-race/js/tech_race_engine.mjs`: 647 lines added (011B rules: starting money, a one-time sign-off, save guards). No new component type. It adds `OPTIONAL_STARTER_ITEM_TYPES = dimm, ssd, nic, rails`.
  - `cms/rampage/rampage.js`: the pause-menu button is at line 1216 on main (1191 here). `cms/midnight/studio.py`: the Workbench file list is the same.
  - A new test, `cms/rampage/tests/tech-race-011b.test.mjs`, exists on main only.
- Files read whole: the kit bridge, the adapter, `tech-race-inspect.js`, `tech-race-cluster.js`, `cms/cast/kit.js`, `cms/cast/kit-rows.js`, the engine, the catalog, the catalog patch, the bridge test. Read in part or searched: `tech-race-ui.js` (lines 1 to 1585 and the parts cited), `tech-race-progression.js` (1 to 330), `tech-race-contracts.js` and `tech-race-gamepad.js` (headers, exports, camera and shell controls), the other tests, `rampage.js`, `campaign.js`, `rampage.html`, `studio.py`, `textures.test.mjs`, `kit.test.mjs`.

### 0.2 Checks run (all read-only)

| Check | How | Result |
|---|---|---|
| Workbench test suites at `c741f10` | `node --test` on each, Node 26.13 | adapter 8 of 8, kit-bridge 6 of 6, progression 3 of 3, gamepad 5 of 5, inspect 3 of 3, contracts 4 of 4, cluster 4 of 4: 33 pass, 0 fail |
| Kit tests at `c741f10` | `node cms/rampage/tests/kit.test.mjs`, `kit-rows.test.mjs` | 14 passed, 7 passed |
| Texture record test at `c741f10` | `node cms/rampage/tests/textures.test.mjs` | six checks print ok, then it **fails** at line 72: `tools/td_ledger.py` is not in this commit (it is on main from `09f3c20`) |
| The five KIT-001 files are unchanged | sha256 of each against `tools/td-kit.built.json`, at the start and again before writing this | all five the same |
| Structure of model files | a script that reads the JSON part of each `.glb` (nodes, properties, triangles, pictures, extensions) | five kit files and ten older files, figures below |
| What the loader makes of a kit file | `cms/cast/loader.js` with `vendor/three.module.min.js` (r160) in Node | node names, types and materials in section 4.2 |
| Which files the loader can parse in Node | same loader, plain Node, then with small stand-ins for browser objects | section 5.1 |
| How the Workbench sizes each stand-in | each file's own bounds put through the arithmetic of `cloneFitted()` | section 3.3 |
| Where the Workbench puts parts against what the chassis already holds | the bridge's own pose function, each zone tested against every triangle of `kit-chassis-4u-eia.glb`; 4000 rays from each zone centre | section 3.4 |

The scripts were temporary and are not in the repository. No browser was run, no Blender was started, no web request was made.

### 0.3 Words used

"Measured" means computed from the files by those scripts. "From code" means read in the source at the line given. "Calculated" means arithmetic on measured or code numbers. What was not checked is listed in section 7.

## 1. Short answer

1. The Workbench knows **13 catalog items of 12 types**: chassis, rack_frame, cpu (two items), gpu, dimm, ssd, nic, psu, cooling, rails, switch, pdu. Fans, heat sinks, drive trays, a main board, cables and rack-level cooling manifolds are **not** kinds. The catalog has no size fields at all.
2. A chassis holds **2 cpu, 4 gpu, 4 dimm, 2 ssd, 1 nic, 2 psu, 2 cooling, 1 rails** (18 bays). A rack offers **3 servers, 2 switches, 2 PDUs** in seven fixed places. A cluster row shows at least four bays of racks.
3. Only three kinds use KIT-001 at true size through the bridge: **rack, chassis, GPU**. The other nine are older generated models used as stand-ins (a whole server for an SSD, a 2 m cooling cabinet for the cooling loop, a rack switch for the NIC) squeezed into boxes by `cloneFitted()`.
4. Those stand-ins are about **99% of what a full chassis draws**: 432,286 of about 435,300 triangles, and 9.6 MB of files against 0.2 MB for the kit chassis and GPU (calculated from file figures).
5. The KIT-001 chassis already has fans, heat sinks, memory, drive carriers and four supplies built into `part_body`. The Workbench's zones were laid out against the chassis walls only, so its stand-ins **sit inside or through that built-in geometry** (measured: the SSD zones are wholly inside the closed drive cage, the PSU zones inside built-in supplies, the DIMM zones cross the fan wall).
6. The bridge enforces **no triangle, byte or texture budget** and has **no versions for distance**. Every mesh node in a file is drawn.
7. Least-work adoption: the owner re-points a registry entry at a new file. The part is then drawn by bounding-box fit, so it is undistorted at true size only if its bounding box equals the slot's fit box. True snapping for kinds other than the GPU needs anchors that no KIT-001 file has, plus new code in the owner's files.
8. New part files cannot be added to `cms/cast/kit.js` or to `tools/td-kit.built.json`: both are pinned by tests to the five KIT-001 files. They need their own module and their own build record, and each needs an entry in the texture record.
9. Ownership stated in the files: Antigravity owns the bridge, adapter, UI and the read-only projections; the engine, catalog and contracts are Gemini's packages kept "verbatim"; `kit.js` and `kit-rows.js` say "Owner: Fable". No lock file covers the Workbench or `cms/cast`.

## 2. Component taxonomy (question 1)

### 2.1 Where it lives

- Kinds and figures: `cms/rampage/tech-race/data/tech_catalog_v1.json` (275 lines, Gemini package GAME-TECH-RACE-001B). Its line 3 says the figures are fictional game values, not engineering specifications.
- One patch: `tech_catalog_v1_001c.patch.json` rebinds the rack's `asset_id` from `asset_rack_42u_meshy` to `asset_rack_42u_existing`.
- Rules: `cms/rampage/tech-race/js/tech_race_engine.mjs`. A part goes in a chassis only if its `type` is a key of the chassis's `slots`, its `socket_compat` includes the chassis socket, and the index is free (lines 150 to 174).
- Type to model: `assetKeyForItem()` in `cms/rampage/tech-race-adapter.js` lines 372 to 389 switches on `type` only. Both CPU items therefore share one model, and rarity (common, rare, epic) is not shown in 3D.
- Type to panel category: `categoryForItem()` lines 391 to 407. Spec lines on cards: `itemSpecs()` lines 409 to 421.

### 2.2 The 13 items

All have `id`, `asset_id`, `type`, `name`, `base_cost`, `base_durability`. Line numbers are in the catalog file.

| id (line) | type | name | asset_id | other fields |
|---|---|---|---|---|
| `chassis_4u_gpu` (31) | chassis | 4U Modular GPU Chassis | asset_chassis_4u_gpu_meshy | u_height 4, cost 4200, socket sim_s4, `slots` (41 to 50), base_power_w 180, base_cooling_w 250, mount_transform all zero |
| `rack_42u_frame` (67) | rack_frame | 42U Enterprise Rack Cabinet | asset_rack_42u_meshy, patched to asset_rack_42u_existing | u_total 42, cost 2200 |
| `cpu_nexus_x8` (88) | cpu | Nexus X8 Host Processor | asset_cpu_nexus_x8 | cost 1600, power_w 280, heat_w 280, compute_pts 120, efficiency 0.88, socket sim_s4 |
| `gpu_tensor_a4` (103) | gpu | Tensor A4 Compute Accelerator | asset_gpu_tensor_a4 | cost 5400, power_w 450, heat_w 450, compute_pts 480, efficiency 0.86 |
| `dimm_ecc_64` (118) | dimm | 64G Sim-ECC Memory Module | asset_dimm_ecc_64 | cost 320, power_w 20, heat_w 20, compute_pts 35, efficiency 0.94 |
| `ssd_nvme_4t` (133) | ssd | 4T Enterprise NVMe Blade | asset_ssd_nvme_4t | cost 480, power_w 18, heat_w 18, storage_tb 4, compute_pts 25, efficiency 0.93 |
| `nic_opt_200` (149) | nic | 200G Optical Spine NIC | asset_nic_opt_200 | cost 650, power_w 35, heat_w 35, bandwidth_gbps 200, efficiency 0.91 |
| `psu_plat_2400` (164) | psu | 2400W Platinum Hot-Swap PSU | asset_psu_plat_2400 | cost 590, power_supply_w 2400, efficiency 0.94 |
| `cool_manifold_1800` (177) | cooling | Direct-Plate Cooling Loop | asset_cool_manifold_1800 | cost 740, cooling_cap_w 1800, power_w 45, efficiency 0.92 |
| `rails_4u_slide` (191) | rails | 4U Tool-Less Rack Rail Kit | asset_rails_4u_slide | cost 180, efficiency 1.0 |
| `cpu_legacy_s1` (203) | cpu | Legacy S1 Processor (Incompatible Test) | asset_cpu_legacy_s1 | cost 400, durability 80, socket legacy_s1 (does not fit), power_w 140, heat_w 140, compute_pts 40, efficiency 0.65 |
| `switch_tor_1u` (218) | switch | 1U Top-of-Rack Optical Switch | asset_switch_tor_1u_meshy | u_height 1, cost 2800, power_w 220, heat_w 220, ports 32, bandwidth_gbps 6400, efficiency 0.9 |
| `pdu_zero_u_20kw` (232) | pdu | 2U Intelligent Metered PDU | asset_pdu_2u_20kw | u_height 2, cost 1400, power_capacity_w 20000, efficiency 0.96 |

Three names can mislead a modeller:

- `cool_manifold_1800` is a **chassis** slot item, two to a chassis, shown above each processor. It is not a rack manifold.
- `pdu_zero_u_20kw` is a **2U horizontal** unit in data and on screen, despite its id.
- `rails_4u_slide` is a **chassis** slot item. The Workbench draws it as a slab on the chassis floor.

### 2.3 How many of each

| Holder | Count in the data model | Source |
|---|---|---|
| Chassis | cpu 2, gpu 4, dimm 4, ssd 2, nic 1, psu 2, cooling 2, rails 1: 18 bays | catalog lines 41 to 50; the adapter makes one slot per count, `${type}-${i}` (adapter 633 to 658) |
| Chassis, needed to commission | at least 1 cpu, 1 gpu, 1 psu, 1 cooling, heat not above cooling, draw not above supply | adapter 675 to 682; progression 11 to 24 lists dimm, ssd, nic, rails and more GPUs as optional |
| Rack, engine | 42 units; any placement that stays in bounds and overlaps nothing; server height from its chassis (4), other gear from `u_height` (default 1) | engine 221 to 233, 235 to 273 |
| Rack, as the Workbench offers it | seven fixed places: switch at U42 and U41, servers at U11, U07, U03 (4U each), PDU at U39 and U01 (2U each). 18 of 42 units | adapter 429 to 437 |
| Rack, needed to commission | at least 1 server, 1 PDU, 1 switch, power and cooling sufficient | engine 345 to 360 |
| Cluster | first cluster: 2 racks, 2 servers a rack, 1 switch and 1 PDU a rack, interconnect on (a yes or no flag) | catalog 243 to 249 |
| Cluster, on screen | `max(4, racks + 1)` bays, 0.72 m apart, the first five in a row at z = -1 and the rest at z = +1 | adapter 842, 848, 849 |
| Contracts C01 to C12 | racks 2 to 10, servers a rack 2 to 3, switches a rack 1 to 2, PDUs a rack 1 to 2 | `engineering_contracts_v1.json`, gates of C01 and C12 |
| Hall tiers | 2, 4, 12, 24 racks | catalog 250 to 275 |

What the KIT-001 models hold is different from the data model. The kit chassis has 8 GPU positions (`kit_gpu_slots` 8); the Workbench uses four of them, `snap_gpu1`, `snap_gpu3`, `snap_gpu5`, `snap_gpu7` (bridge 201 to 211). The kit rack has 42 unit anchors; the Workbench uses seven.

### 2.4 Not kinds

Searched in every Workbench file: there is no fan, heat sink, drive tray or carrier, riser or backplane as a part. `mainboard` exists only as an unused registry key (adapter 278) and an unused pose branch (UI 283). Cables do not exist in the engine: `tech-race-cluster.js` lines 17 to 42 list per-port assignments, physical cable routes, link telemetry and redundant paths as unavailable, and the cluster panel shows "Per-Port Cables: Unavailable" (UI 3233).

### 2.5 Sizes

The catalog has no width, depth, length or weight. The only physical fields are `u_height` and `u_total`. Every size the Workbench uses comes from two places: the numbers the bridge copied by hand from `kit.js` for rack, chassis and GPU (`KIT_PROFILES`, bridge 21 to 165), and the zone boxes the bridge's author chose for the other kinds (bridge 346 to 423 and 259 to 295). The inspector shows no dimensions (no size field in `tech-race-inspect.js`).

## 3. How each kind is drawn today (question 2)

### 3.1 The view

From code, `createAssemblyViewport()` in `tech-race-ui.js` line 348 on:

- Its own `WebGLRenderer` on its own canvas (382, 1926), pixel ratio at most 2 (414), ACES tone mapping at exposure 1.15 (415, 416). It does not share the game's renderer or scene.
- Camera: 40 degree field of view, near 0.04 m, far 60 m (419). Orbit distance 0.45 to 14 m (1297, 1380). Presets: chassis 1.04 to 1.18 m, rack 3.15 to 3.6 m, cluster 5.8 to 6.8 m (470 to 489). Pitch stays between 0.04 and 1.48 rad above level (1277, 1376), so on the chassis stage the eye is always above the part. On the rack stage the eye is near 1 m high, so gear at the top of the rack is seen slightly from below.
- Light: one hemisphere light and four directional lights (422 to 431). **No environment map, no shadows.** The bridge test forbids `PMREMGenerator`, `CanvasTexture`, `DataTexture`, `WebGLRenderTarget`, `CubeTexture` and `CompressedTexture` in the bridge, adapter and UI source (test 326 to 331).
- Models are cached by address while the Workbench is open (441, 528 to 547) and all disposed when it closes (1389 to 1416), so each opening parses every model again.
- Without WebGL it shows text only: "2D Slot Mode (No WebGL)" (2025).

Calculated from the camera numbers, for a canvas 700 pixels high (an assumption; the style sheet only sets a minimum height): one pixel covers about 1.1 to 1.2 mm at the chassis presets, 0.47 mm at the closest zoom, 3.3 to 3.7 mm at the rack presets and 6.0 to 7.1 mm at the cluster presets. Half that on a screen with pixel ratio 2.

### 3.2 Kind by kind

| Kind | Where shown | Drawn as | Code |
|---|---|---|---|
| chassis | chassis stage (the stage itself), in a rack, in a cluster rack | **KIT-001** `kit-chassis-4u-eia.glb` at true size, cloned by `cloneKitPart`, mounted on `snap_u03`, `snap_u07`, `snap_u11` by `kit.mount`. If the kit is missing: `ai_server.glb` fitted to a box | UI 756 to 779, 970 to 1031, 1054 to 1066 |
| rack_frame | rack stage (the stage itself), every cluster bay | **KIT-001** `kit-rack-eia.glb` at true size. If missing: `rack.glb` fitted, or posts and a wire box made in code | UI 780 to 803, 1033 to 1053, 646 to 671, 704 to 724 |
| gpu | chassis stage, and inside every mounted server | **KIT-001** `kit-gpu-fhfl.glb` seated by `kit.seat` on `snap_gpu1`, `3`, `5`, `7`. If missing: `gpu.glb` fitted | UI 924 to 968, 996 to 1003, 1059 to 1063 |
| cpu (both items) | chassis stage only | stand-in `mainboard.glb` fitted into 105 x 28 x 105 mm | UI 1099 to 1119 ("Case D"); adapter 208 |
| dimm | chassis stage only | stand-in `dimm.glb`, turned 90 degrees, fitted into 16 x 40 x 115 mm | same; adapter 218 |
| ssd | chassis stage only | stand-in `server.glb` (a whole server) fitted into 82 x 32 x 110 mm | same; adapter 228 |
| nic | chassis stage only | stand-in `switch.glb` (a rack switch) fitted into 105 x 36 x 115 mm | same; adapter 238 |
| psu | chassis stage only | stand-in `psu.glb` fitted into 72 x 40 x 178 mm | same; adapter 248 |
| cooling | chassis stage only | stand-in `cdu.glb` (a 2 m cabinet) fitted into 95 x 68 x 115 mm | same; adapter 258 |
| rails | chassis stage only | stand-in `server.glb` fitted into a 410 x 16 x 560 mm slab on the chassis floor | same; adapter 268 |
| switch | rack stage, cluster racks | stand-in `switch.glb` fitted into 442 x 40.65 x 360 mm at U41 and U42, front flush with the rail face | UI 1099 to 1119, 1067 to 1075; bridge 259 to 295; adapter 188 |
| pdu | rack stage, cluster racks | stand-in `psu.glb`, turned 90 degrees, fitted into 436 x 85.1 x 320 mm at U01 and U39 | same; adapter 198 |
| every slot | all stages | made in code: a translucent box and its wireframe, coloured by state. The box is what a click picks | UI 872 to 893, 1281 to 1293 |
| every kind, in the panels | inventory, procurement, inspector, compare | text only: name, category, slot kind, figures, and the model's file name. No picture, no preview. The style sheet has no `url(` | UI 2357, 3766, 3836 |

What each stand-in depicts is taken from its file name and bounds; the files were not viewed.

Two more facts about the kit parts as shown:

- The chassis cover and the rack's side panels start **hidden** (`showRackShell = false`, UI 460; buttons "Cover: Off" and "Shell: Off", 1729 to 1748). The toggle matches direct children named exactly `part_cover` and `part_sides` (bridge 51, 77, 589 to 599). On the chassis stage the built-in interior is therefore in view from the start. A chassis mounted in a rack is a fresh clone with its cover on.
- KIT-001's builder marks the ear bolts as a piece of their own, to be left out on the bench (KIT-001 work copy, `tools/td_kit.py` line 320). No Workbench file names `part_bolts`, so the bolts show on the bench.

### 3.3 The stand-ins, measured

All ten older files share one make-up (measured): one node, one mesh, one material without a name, one embedded JPEG, positions, normals and one UV set, no vertex colours, written by the trimesh library (`site-rack.glb` by glTF-Transform with `KHR_mesh_quantization`). The texture record files them under the group `campaign`: generated in Meshy, record level "partial", licence terms not written (`cms/rampage/TEXTURES.json`).

How `cloneFitted()` sizes them (UI 586 to 620): with `s` = fit box divided by the model's bounds on each axis after the turn about Y, and `u` the smallest of the three, each axis is scaled by `0.72 u + 0.28 s`. The model is then centred on the zone centre. "Stretch" below is each axis's scale divided by `u`: 1.00 on all three would be an undistorted model.

| Kind | File | Triangles | Bytes | Own bounds, mm | Fit box, mm | Turn | Drawn at, mm | Stretch X / Y / Z |
|---|---|---|---|---|---|---|---|---|
| cpu | mainboard.glb | 34,694 | 1,867,260 | 424.3 x 40.0 x 334.7 | 105 x 28 x 105 | 0 | 105.0 x 15.0 x 89.0 | 1.00 / 1.51 / 1.07 |
| cooling | cdu.glb | 27,657 | 1,499,828 | 733.8 x 2000.0 x 678.1 | 95 x 68 x 115 | 0 | 44.6 x 68.0 x 48.8 | 1.79 / 1.00 / 2.12 |
| dimm | dimm.glb | 27,923 | 1,442,112 | 116.5 x 30.0 x 5.1 | 16 x 40 x 115 | 90 | 8.1 x 32.5 x 115.0 | 1.61 / 1.10 / 1.00 |
| ssd | server.glb | 29,154 | 1,435,684 | 572.6 x 90.0 x 674.8 | 82 x 32 x 110 | 0 | 82.0 x 18.2 x 100.4 | 1.00 / 1.42 / 1.04 |
| nic | switch.glb | 33,154 | 1,518,924 | 481.6 x 44.0 x 272.7 | 105 x 36 x 115 | 0 | 105.0 x 17.0 x 75.0 | 1.00 / 1.77 / 1.26 |
| psu | psu.glb | 37,638 | 1,867,564 | 63.0 x 40.0 x 373.9 | 72 x 40 x 178 | 0 | 41.8 x 24.9 x 178.0 | 1.39 / 1.31 / 1.00 |
| rails | server.glb | 29,154 | 1,435,684 | 572.6 x 90.0 x 674.8 | 410 x 16 x 560 | 0 | 188.1 x 16.0 x 243.2 | 1.85 / 1.00 / 2.03 |
| switch (rack) | switch.glb | 33,154 | 1,518,924 | 481.6 x 44.0 x 272.7 | 442 x 40.65 x 360 | 0 | 442.0 x 40.5 x 281.0 | 1.00 / 1.00 / 1.12 |
| pdu (rack) | psu.glb | 37,638 | 1,867,564 | 63.0 x 40.0 x 373.9 | 436 x 85.1 x 320 | 90 | 436.0 x 57.4 x 142.5 | 1.00 / 1.23 / 1.94 |

The kit files, for comparison (measured, and equal to `tools/td-kit.built.json`): rack 5,564 triangles and 441,172 bytes; chassis 2,480 and 193,144; GPU 142 and 13,052. Their fallbacks: `rack.glb` 27,372 triangles, `ai_server.glb` 29,294, `gpu.glb` 19,765.

### 3.4 Where the Workbench puts parts, against what the kit chassis already holds

What is fixed inside `kit-chassis-4u-eia.glb`, from the builder's code (KIT-001 work copy, `tools/td_kit.py` lines 262 to 325; counts calculated from its formulas, not counted in the file):

- `part_body` (2,112 triangles): 8 drive carriers on the front with a closed drive cage behind them (420 mm wide, to 168 mm deep, to 70 mm high); 10 fans, 80 x 80 x 38 mm, at depth 180 to 218; a main board; 2 heat sinks at x = -105 and +105, fins up to 74 mm; 20 memory slabs of 3 x 31 x 133 mm; a GPU board with 8 slot connectors; 4 supplies of 73.5 x 38 x 184.5 mm at the rear right.
- `part_mount` (260): ears, handles and a pair of slide rails. `part_bolts` (96). `part_cover` (12).

These are always drawn, whatever the engine says is installed. A new chassis shows 4 supplies and 20 memory slabs while the data model holds 0 to 2 and 0 to 4.

The Workbench's own zones, from `computeEiaChassisBenchSlotPose()` (bridge 302 to 433), in the chassis's frame. Depth is distance behind the front rail plane. The last two columns are measured: how many triangles of the kit chassis pass through the zone, and what 4000 rays from the zone's centre met first with the cover off.

| Slot | Centre x, height, depth (mm) | X range | Height range | Depth range | Chassis triangles through the zone | What surrounds the centre |
|---|---|---|---|---|---|---|
| cpu-0, cpu-1 | -95 and +95, 44, 340 | 42.5 to 147.5 from centre | 30 to 58 | 287.5 to 392.5 | 38 each: 30 heat sink, 8 memory slab | the centre is inside a heat sink fin |
| cooling-0, -1 | -95 and +95, 106, 340 | 47.5 to 142.5 from centre | 72 to 140 | 282.5 to 397.5 | 30 each: heat sink fin tops | open above |
| dimm-0 to -3 | -154, -110, -66, -22; 56; 220 | 16 wide each | 36 to 76 | 162.5 to 277.5 | 11 to 21 each: fan bodies and fan discs, rear of the drive cage | mostly fan discs and bodies; partly open above |
| ssd-0, ssd-1 | -144 and -48, 52, 88 | -185 to -103, -89 to -7 | 36 to 68 | 33 to 143 | 0 | **all 4000 rays hit the drive cage: the zone is wholly inside that closed box** |
| nic-0 | 145, 52, 460 | 92.5 to 197.5 | 34 to 70 | 402.5 to 517.5 | 62: memory slabs, GPU board, heat sink | partly open above |
| psu-0, psu-1 | 165; 48 and 100; 685 | 129 to 201 | 28 to 68, 80 to 120 | 596 to 774 | 12 and 11: built-in supplies | **all 4000 rays hit a built-in supply first** |
| rails-0 | 0, 16, 390 | -205 to 205 | 8 to 24 | 110 to 670 | 430: main board, heat sinks, fans, drive cage, supplies | main board |
| gpu-0 to -3 | `snap_gpu1`, `3`, `5`, `7` | 39 wide each | 44.8 to 167.8 | 529.8 to 808.2 | 49 or 50 each: slot connector, rear panel and lip | as intended: the card sits in its connector and its bracket closes a rear opening |

The Workbench's own check, `validateEiaChassisInterior()`, passes these zones (ok, 18 checked, no collision). It tests each zone against the chassis's inner box and against the other zones, not against the built-in geometry (bridge 519 to 571).

So on the chassis stage today, from geometry: an installed SSD is enclosed by the drive cage; an installed supply is mostly inside the built-in supplies (the drawn stand-in, 41.8 x 24.9 x 178 mm, reaches 15.8 mm past their inner end, calculated); DIMMs stand in the fan wall; the rail kit is a slab through the main board. How this looks on screen was not viewed.

### 3.5 Not drawn at all

- A server's processors, memory, drives, NIC, supplies, cooling and rails once it is **in a rack or a cluster**. The rack view reports only the chassis and `installedGpuAnchors` (adapter 752 to 770), and the cluster view only servers with GPUs plus switches and PDUs (adapter 850 to 881).
- Cables, fans, heat sinks, trays and manifolds as parts. The cluster stage has a floor, a grid and two glowing bars at 2.38 m made in code (UI 673 to 683).
- The ORv3 rack and chassis. They are in the registry (adapter 157, 172) but no item maps to them, and installing ORv3 gear is refused (adapter 1416, 1453). ORv3 is drawn by the game's Data Hall A rows instead (`rampage.js` 1218 to 1246 through `cms/cast/kit-rows.js`).
- Rarity, durability or damage.

### 3.6 Cost today (calculated from the file figures, not measured in a browser)

| Stage, fully populated | Kit triangles | Stand-in triangles | Stand-in share | Files fetched |
|---|---|---|---|---|
| Chassis (2 cpu, 4 dimm, 2 ssd, 1 nic, 2 psu, 2 cooling, 1 rails, 4 gpu, cover off) | 3,036 | 432,286 | 99.3% | six stand-ins 9,631,372 bytes; chassis and GPU 206,196 bytes |
| Rack (3 servers with 4 GPUs each, 2 switches, 2 PDUs, sides off) | 14,684 | 141,584 | 90.6% | adds `switch.glb`, `psu.glb` and the rack file |
| Cluster, per full rack | 14,708 | 141,584 | 90.6% | the same files |

## 4. The bridge (question 3)

### 4.1 What it exports

`cms/rampage/tech-race-kit-bridge.js`, 621 lines, `KIT_BRIDGE_VERSION = 'game-tech-race-005.v1'` (16), `KIT_EXPECTED_VERSION = 'KIT-001'` (17).

| Export | Lines | What it does |
|---|---|---|
| `KIT_PROFILES`, `EIA_PROFILE`, `ORV3_PROFILE`, `getKitProfile` | 21 to 172 | two frozen tables of numbers, `eia-310` and `orv3`, each with `rack`, `chassis`, `gpu` |
| `loadKitModule`, `resetKitModuleCache` | 176 to 196 | imports `./cast/kit.js`, then `../cast/kit.js`; accepts the module only if it has `KIT`, `mount`, `seat`, `partOf`; caches it |
| `gpuSlotIndexToKitAnchorNumber` | 201 to 211 | slot 0 to 3 becomes anchor 1, 3, 5, 7; with more than four slots, 1 to 8 in order |
| `rackUnitAnchorName` | 213 to 218 | `u03` for EIA, `ou03` for ORv3 |
| `checkProfileMountCompatibility` | 221 to 253 | same standard, units in range; codes `STANDARD_MISMATCH`, `UNIT_OUT_OF_RANGE` |
| `computeEiaRackBayPose` | 259 to 295 | place and box for a server, switch or PDU at a unit |
| `computeEiaChassisBenchSlotPose` | 302 to 433 | place, turn and box for each chassis slot (section 3.4) |
| `validateEiaRackPlacements`, `validateEiaChassisInterior` | 438 to 571 | checks on those boxes |
| `cloneKitPart` | 577 to 587 | clones the loaded scene, takes `kit.partOf(clone)`, detaches it, **resets its position, rotation and scale** |
| `setKitCutawayVisible` | 589 to 599 | shows or hides direct children whose name equals a given name |
| `validateKitNodeMount`, `mountKitChassisIntoRack`, `seatKitGpuInChassis` | 601 to 621 | thin calls to `kit.refusal`, `kit.mount`, `kit.seat` |

The bridge keeps no state about what is installed; the engine is the only authority (header, lines 11 to 12).

### 4.2 What it reads from the kit files

Files: `cast/kit-rack-eia.glb`, `cast/kit-chassis-4u-eia.glb`, `cast/kit-gpu-fhfl.glb`, named in the profiles and the adapter's registry (adapter 107 to 155, 288 to 303). The two ORv3 files are named but never drawn by the Workbench.

What the loader makes of a kit file (measured): a scene group with one child, the kit root, an empty node at identity whose `userData` holds the `kit_*` properties. Its children are `part_*` meshes (a group with `_1` and `_2` meshes when a part has both materials) and `snap_*` empty nodes. Two materials: `kit_matte` (metalness 0, roughness 0.62) and `kit_metal` (metalness 1, roughness 0.45), both double-sided with vertex colours. No UVs, no pictures, no extensions. Every anchor has a translation only.

| Read | By | Where |
|---|---|---|
| `kit_kind` on a node | `kit.partOf` (first node that has it), `kit.refusal`, `kit.seat` (must be "gpu") | `kit.js` 12, 24, 32 |
| `kit_standard` | `kit.refusal`; the unit prefix `u` or `ou` | `kit.js` 15, 25 |
| `kit_units` | `kit.refusal` | `kit.js` 26 |
| direct children named `snap_*` | `kit.anchors` | `kit.js` 14 |
| `snap_u01` to `snap_u42` on the rack; `snap_mount` on the chassis and on the GPU; `snap_gpu1` to `snap_gpu8` on the chassis | `kit.mount`, `kit.seat`, and the UI's snap-error measure | `kit.js` 30, 32 to 33; UI 940, 992, 1000, 1337 |
| direct children named `part_sides` (rack) and `part_cover` (chassis) | `setKitCutawayVisible` | bridge 51, 77, 589 to 599 |
| `KIT_VERSION` | reported in the view's figures only | UI 1358 |

Not read by any Workbench file: `kit_version`, `kit_gpu_slots`, the size properties, the root node names stored in the profiles (bridge 30, 57, 83), `part_body`, `part_mount`, `part_bolts`, `snap_rail_rear`, `snap_rear`, `snap_busbar`.

### 4.3 Numbers it holds by hand

The bridge does not read sizes from the models. `KIT_PROFILES` repeats `kit.js`: rack 600 x 1200 x 2000 mm, 42 units of 44.45 mm, first unit at 66.55 mm, front rail face at z = +0.5 m; chassis body 438 x 174 x 800, wall 1.2, inside 435.6 x 171.6 x 797.6, body 1.9 mm above the mount plane, front 2 mm ahead of it; 8 GPU positions 40.64 mm apart from x = -188.68, seat height 53; GPU 267 x 111.15 x 39, with bracket 39 x 123.1 x 278.43. It adds its own: the chassis stands at `[0, 0, 0.398]` on the bench (76), a switch is 442 x 360 and a PDU 436 x 320 (269 to 278). The bridge test checks the copied numbers against `kit.js` and checks every `KIT.parts` file's sha256 against `tools/td-kit.built.json` (test 62 to 107).

### 4.4 How it loads

- **When**: only after the player opens the Workbench. `campaign.js` 165 to 171 imports `tech-race-adapter.js` on demand (HUD button `#trBenchBtn`, key U at 176, pause-menu button `#mBench` in `rampage.js` 1191). `rampage.html` has no Workbench markup. The adapter says "Zero auto-fetching outside Workbench" (1810). A test forbids `rampage.js`, `campaign.js`, `saves.js`, `hero.js` and `panel.js` from naming `kit-rack-eia`, importing the bridge, or statically importing `cast/kit.js` (test 319 to 324).
- **Loader**: `openCampaignWorkbenchOverlay()` imports `./cast/loader.js`, then `../cast/loader.js`, and makes a plain `new GLTFLoader()` (adapter 1839 to 1853). No Draco, KTX2 or meshopt decoder is set. Then `loadKitModule()` (1855).
- **Per model**: `loadAsset(key)` (UI 550 to 582) loads the registry entry's `glbUrl` with `gltfLoader.loadAsync`. Addresses are `cast/<file>` joined to a base that is empty on the published site and `../` in the repository.
- **Fallbacks**: no `kit.js` and the entry has `fallbackGlbUrl`: the fallback, fitted. Main file fails: the fallback, fitted. File loads but `kit.partOf` throws: treated as an ordinary model, fitted. Kit host or kit part missing at snap time: fitted (953, 1016, 1087). No WebGL: text.
- **Registry**: the game path mounts with `three`, `gltfLoader`, `kit`, `assetBaseUrl`, `onClose` and no `assets` (adapter 1947 to 1953), so the adapter's frozen registry is always the one used. The UI comment at line 43, that a registry may be injected through `options.assets`, holds only for code that calls `mountWorkbench` itself.

### 4.5 Limits it enforces

- **None on triangles, bytes, draw calls, textures or file count.** `getMetrics()` (UI 1315 to 1367) reports draw calls, triangles, programs, how many parts are kit or fallback, and the largest snap error, and a badge shows "n/m Real GLBs · EIA Kit" (2023 to 2033). Nothing acts on those numbers.
- Registry check: `glbUrl` must end in `.glb` and not be a `javascript:` or `data:` address; `fitBox` must be three positive numbers (UI 218 to 236).
- Adapter test: every `glbUrl` and `fallbackGlbUrl` must exist under `cms/` and be larger than 1000 bytes (test 217 to 226). Pinned names: `rack` is `cms/cast/kit-rack-eia.glb` with fallback `cms/cast/rack.glb`, `ai_server` is `cms/cast/kit-chassis-4u-eia.glb`, `gpu` is `cms/cast/kit-gpu-fhfl.glb` (232 to 235). **No test pins the stand-ins' file names.**
- Placement checks: rack gear within 2.5 mm of its front plane and inside the cabinet; chassis zones inside the inner box within 1 mm (2 mm in depth, 14 mm for a GPU's tab); no two boxes overlapping (bridge 438 to 571).
- Standards do not mix: ORv3 gear is refused in the EIA assembly (adapter 1416, 1453; `kit.refusal`).

## 5. What a new part file would need (question 4)

### 5.1 To load at all

| Need | Why |
|---|---|
| Binary glTF 2.0, `.glb`, directly in `cms/cast/`, over 1000 bytes | registry check UI 228; adapter test 222; the publisher ships only files at the top of `cms/cast` with `.glb`, `.js`, `.hdr`, `.jpg`, `.mp3` (`cms/midnight/studio.py` 48 to 50) |
| No Draco, no meshopt compression, no KTX2 or Basis textures | the Workbench's loader has no decoders (adapter 1848 to 1849) |
| Safest: no extensions at all, as KIT-001 | measured: the five kit files use none; `site-rack.glb` with `KHR_mesh_quantization` also parses |
| Pictures, if any, embedded as JPEG or PNG | the published loader is patched to load embedded pictures through an image element (`studio.py` 52 to 57). Loose `.png`, `.webp` or `.ktx2` files in `cms/cast` are not shipped |

Measured in Node with the repository's loader: the kit files parse as they are. A file with an embedded picture (`dimm.glb`) fails with "self is not defined". With `globalThis.self` defined it parses but the picture is dropped; with a stand-in `document` as well it parses with its picture. The kit and bridge tests load models in Node this way (`kit.test.mjs` 13, bridge test 49 to 58), so a textured part can be covered by such tests only with a shim that none of them has today.

### 5.2 Path A, the least work: the owner re-points a registry entry

One line per kind in `buildVerifiedAssetRegistry()` (adapter 188 to 277 for switch, pdu, cpu, dimm, ssd, nic, psu, cooling, rails). No test names those files. The part is then drawn by "Case D" (UI 1099 to 1119):

- The whole file is cloned (587). Every mesh node in it is drawn.
- It is turned about Y by the pose's turn, or else the registry's `rotY` (1111). Today only the DIMM (pose, 90 degrees) and the PDU (registry, 90 degrees) are turned.
- Its bounding box is fitted to the **pose's** box (`pose.box` wins over the registry's `fitBox`, UI 868) by the arithmetic in section 3.3, and it is centred on the zone centre on all three axes. **Its own origin is ignored.**
- It is not treated as a kit part even if it is one: no snap, no snap check.

So, for a part to appear undistorted at true size with no other change, its bounding box after the turn must **equal** the zone box. If only the proportions match, it is scaled evenly. Otherwise it is stretched. Calculated examples:

- A memory module of 133 x 31 x 3 mm (the size of the slabs in the kit chassis), long along X in its file, in the 16 x 40 x 115 zone: drawn 6.3 x 30.5 x 115.0 mm. 13.5% short and 2.1 times too thick.
- A supply of 73.5 x 40 x 185 mm (the size `kit.js` states) in the 72 x 40 x 178 zone: drawn 71.1 x 38.9 x 178.0 mm. About 3% small, nearly even.

The zone boxes and centres are in the bridge (346 to 423 for the chassis, 269 to 278 for the rack). A part that should be true to size needs the owner to set the zone box to the part's measured bounds, and a zone that does not collide with the chassis interior (section 3.4).

### 5.3 Path B: snapped like the GPU

What the GPU path relies on (UI 924 to 950, `kit.js` 17 to 33), and what the same would take for another kind:

| On the part | On its host |
|---|---|
| one root node, identity transform, with `kit_kind` (and `kit_standard`, `kit_version` as KIT-001 has) | a direct child `snap_<name><n>` at the seat, identity rotation and scale |
| a direct child `snap_mount` at the pivot, identity rotation and scale | for rack gear: `kit_units`, `kit_standard` and `kit_kind` that `kit.refusal` accepts. It accepts only kind "chassis" in kind "rack" (`kit.js` 24) |
| modelled in metres, +Y up, +X right, front to +Z, in the pose it has when seated | |

- `kit.snap(THREE, parentAnchor, child, childAnchor)` (`kit.js` 17 to 20) is general and exported: it puts any child anchor on any parent anchor, place, turn and scale. `kit.seat` only takes kind "gpu" (32) and `kit.mount` only a chassis in a rack.
- The KIT-001 files have these anchors and no others (measured): chassis `snap_mount`, `snap_gpu1` to `8`, and `snap_rail_rear` (EIA) or `snap_busbar` (ORv3); racks `snap_u01` to `u42` with `snap_rear`, or `snap_ou01` to `ou44` with `snap_busbar`; GPU `snap_mount`. There is no anchor for a processor, memory, drive, NIC, supply, fan or cooling part, nor for a switch, PDU, rail or manifold beyond the unit anchors.
- Those files must stay byte-identical. New anchors therefore mean either a new host file, or anchors added to a loaded clone at run time from numbers in a new module (`kit.anchors` lists any direct child whose name starts with `snap_`).
- The UI has no snap path for kinds other than chassis, rack and GPU. That is new code in the owner's files.

### 5.4 What stands in the way of a truly modular chassis

- The built-in interior of `part_body` (section 3.4). Separately modelled fans, heat sinks, memory, drives and supplies would double up with it. Only a direct child with its own name can be hidden, and `part_body` is one piece.
- A chassis file whose built-in parts are separate direct children (for example one node each for fans, heat sinks, drive carriers, supplies) would be drawn whole by `cloneKitPart` with no Workbench change, and its owner could hide any of them with the existing `setKitCutawayVisible`. To stand in for the current chassis under the key `ai_server` it would need: a root that `kit.partOf` accepts, `kit_kind` "chassis", `kit_standard` "EIA-310", `kit_units` 4, `snap_mount`, `snap_gpu1` to `snap_gpu8`, a direct child named `part_cover`, and the body numbers of section 4.3 (the sockets, checks and camera use them). The adapter test pins the current file name (234), so its owner would have to change that test.
- Counts differ: 4 GPU slots against 8 positions, 2 supplies against 4 built in, 4 DIMMs against 20 slabs, 2 SSDs against 8 carriers.
- Fans, heat sinks, trays, cables and manifolds can only become parts a player installs if the catalog (Gemini's) gains kinds and slots, and the adapter's mapping and the bridge's zones follow.

### 5.5 Names, records and publishing

- KIT-001's pattern: file `kit-<kind>-<variant>.glb`, root `kit_<kind>_<variant>`, key `<kind>-<variant>`. The file name is shown to the player on cards and in the inspector (UI 2357, 3766, 3836).
- Node names should be unique in a file and plain (letters, digits, `_`, `-`). The loader renames duplicates and strips other characters; this is three.js behaviour and was not tested here.
- **Not in `cms/cast/kit.js`**: it says "Do not edit by hand" (2) and must stay byte-identical. **Not in `tools/td-kit.built.json`**: `kit.test.mjs` 39 requires its file list to equal `KIT.parts`, and the bridge test hashes every `KIT.parts` file against it. New parts need a module and a build record of their own. A `.js` module at the top of `cms/cast` is shipped; a `.json` there is not.
- `kit.test.mjs` 44 to 49 allows `KIT.parts` files only two materials named `kit_matte` and `kit_metal`, the attributes `POSITION`, `NORMAL`, `COLOR_0`, and no pictures, animations or extensions. That binds the five listed files, not new ones.
- **Texture record**: every `.glb` in `cms/cast` must be listed in `cms/rampage/TEXTURES.json` under `models` with its sha256, and named in `TEXTURES.md` (`textures.test.mjs` 17, 19, 69). A model with pictures must belong to a `model_groups` entry with a record level, source, licence and evidence (18, 30). The KIT-001 files are listed with no pictures and no group.
- Shipped `.js` must not contain `file:///`, `localhost:` or a Windows user path (`studio.py` 271). A generated module must not carry build-machine paths.
- The Workbench's modules may not create textures in code (bridge test 326 to 331). A picture must come from a file.

### 5.6 Triangle and size budgets

The Workbench has none. Reference points that do exist:

| Where | Budget | Actual |
|---|---|---|
| `kit.test.mjs` 38, 49, 50, for `KIT.parts` files | rack 8,000 triangles and 600,000 bytes; chassis 3,000 and 250,000; GPU 400 and 24,000; all five under 1,000,000 bytes | rack 5,564 and 441,172; chassis 2,480 and 193,144; GPU 142 and 13,052 |
| `kit-rows.js` 4 | a populated rack in real parts is "about 36,600 triangles in 236 meshes", right for one rack seen close | its test prints at most 153,168, 301,584 and 465,024 triangles for the room of 88 racks on Medium, High and Ultra |
| `rampage.js` 1222 | the three ORv3 kit files, 265 KB, fetched once at the main menu | |
| Workbench today | none | about 435,300 triangles and 9.8 MB for one full chassis (section 3.6) |

Any real part under roughly 30,000 triangles is lighter than the stand-in it replaces. What the eye can resolve is in section 3.1.

### 5.7 Simpler versions for distance

- **Workbench**: it has none and expects none. There is no distance switching in its files (no `LOD`, no instancing). A file that held several detail levels as sibling nodes would have all of them drawn at once, on both paths (UI 587; bridge 579 to 581). One detail level per file.
- **Rows of racks** (`cms/cast/kit-rows.js`, Fable's): it makes its own near, mid and far versions from whatever is mounted in the rack it is given, so it needs no extra files, but it reads a part in a fixed way:
  - only meshes under an ancestor with `kit_kind` count (45);
  - it reads `position`, `normal` and `color`. Normals are used unguarded. No vertex colour means white (47 to 51). **UVs and textures are ignored**;
  - a mesh is metal if its material's name contains `metal` (47), and the whole room is drawn with the first metal and first other material found in the rack (107);
  - near keeps faces within 80 mm of the rack's front or rear; mid drops faces under 400 square mm unless they are strongly coloured and face straight out (status lights); far is one flat face per chassis end in its average colour (26, 83 to 103).
  A part that should read correctly in rows therefore needs its look in vertex colours, whatever textures it also has.

### 5.8 Materials under the Workbench's light

With no environment map, a fully metallic surface receives no diffuse light in three.js's standard material; it shows only the highlights of the four directional lights. `kit_metal` is metalness 1. This follows from how that material works and was not viewed here. The main game scene does load a sky as its environment (`rampage.js` 1797); the Workbench's scene is separate. `disposeTree()` frees `map`, `normalMap`, `roughnessMap` and `metalnessMap` (UI 505 to 508); an emissive or separate occlusion picture would not be freed on close.

## 6. Ownership, work IDs, locks and rules stated in these files (question 5)

### 6.1 In the file headers

| File | Work ID | What it states |
|---|---|---|
| `tech-race-kit-bridge.js` 1 to 14 | GAME-TECH-RACE-005 | "Ownership: Antigravity (isolated new module; zero edits to rampage.js, campaign.js, saves.js, hero.js, panel.js, cast/kit.js, or any verbatim Gemini engine/contract/reward files)". Uses "Fable's five live KIT-001 assets" at true size and "NEVER rescales kit GLBs with legacy fitBox". EIA-310 and ORv3 stay separate. Holds no occupancy state. Loads `kit.js` lazily, with fallback to the older models |
| `tech-race-adapter.js` 1 to 10, 65 | GAME-TECH-RACE-004; version string `game-tech-race-005.v1` | "Ownership: Antigravity (isolated new module + campaign.js tech_race_ext hook only; zero edits to hero.js, rampage.js, panel.js, saves.js, or Gemini engine/contract sources)". All rules are delegated to "the verbatim Gemini packages under ./tech-race/": 001B catalog and engine, 002 contracts, 001C rack patch, 001E and 002C save adapter and rewards; 001F at line 68 |
| `tech-race-ui.js` 1 to 6, 40, 43 | GAME-TECH-RACE-005; version `game-tech-race-010.v1` | "Ownership: Antigravity (isolated new module only; zero edits to rampage.js, hero.js, panel.js, saves.js, or rules)". Line 43: "Fable or the game host may inject an updated registry via options.assets without changing UI code." Line 585: the box fit is "NEVER applied to native 1:1 KIT-001 GLBs" |
| `tech-race-progression.js` 1 to 2 | GAME-TECH-RACE-006 | "Ownership: Antigravity", read-only projection |
| `tech-race-gamepad.js` 1 to 5 | GAME-TECH-RACE-007 | works "without modifying rampage.js, gamepad.js, campaign.js, saves.js, kit.js, or the Gemini engine". No ownership line |
| `tech-race-inspect.js` 1 to 4 | GAME-TECH-RACE-008 | read-only; missing catalog values are shown as "Unavailable", never invented. No ownership line |
| `tech-race-contracts.js` 1 to 7 | GAME-TECH-RACE-009 | "Ownership: Antigravity", read-only |
| `tech-race-cluster.js` 1 to 7 | GAME-TECH-RACE-010 | never makes up cables, ports or links. No ownership line |
| `tech-race/js/tech_race_engine.mjs` 1 to 3 | GAME-TECH-RACE-001B | rules engine; no owner named in the file. The adapter calls it a verbatim Gemini package. On main it has since been changed under GAME-TECH-RACE-011B |
| `tech-race/data/tech_catalog_v1_001c.patch.json` | GAME-TECH-RACE-001C | `requires_integrator_validation`: three checks on the rack model |
| `cms/cast/kit.js` 2 to 3 | KIT-001 | "Written by tools/td_kit.py ... Do not edit by hand". "Owner: Fable (visual direction). Looks only." |
| `cms/cast/kit-rows.js` 2, 6, 21 | ROWS-001 | "Owner: Fable"; "No new model file is involved and the kit files are not changed." |

### 6.2 Rules the tests enforce on others

- `tech-race-kit-bridge.test.mjs` 319 to 324: the five core game files must not name `kit-rack-eia`, import the bridge, or statically import `cast/kit.js`. 326 to 331: no textures made in code in bridge, adapter, UI. 335: `studio.py` must list `tech-race-kit-bridge.js`. 312: the save must contain no kit or 3D strings.
- `tech-race-adapter.test.mjs` 232 to 235: the three kit file names and the rack fallback. 244: 13 procurement items. 727 to 762: `studio.py` must list the 15 Workbench files, and `rampage.js` must keep the `#mBench` button and `camp.openWorkbench()`; the same test says Fable's `surfaces.js` must stay in `studio.py` and `rampage.js`.
- `cms/midnight/studio.py` 228 to 247: the comment names GAME-TECH-RACE-004 to 010 and lists exactly 15 Workbench files to ship; tests and harnesses stay out.

### 6.3 History (`git log` on these files)

| Commit | Time (-0600) | Subject | Adds |
|---|---|---|---|
| `d4b2045` | 12-31 22:38 | Studio: add optional rack, chassis and GPU kit with fit checks | the five kit files, `kit.js`, kit tests, `tools/td-kit.built.json`. Body: an asset subset, "no scene placement or runtime changes" |
| `8e9d8a8` | 12-31 22:49 | Campaign: add hardware assembly workbench, rack commissioning and contracts | adapter, UI, style sheet, the `tech-race/` package, harness; `campaign.js`, `rampage.js` hooks |
| `0c0f622` | 12-31 23:41 | Workbench: mount measured EIA rack, server and GPU kit with legacy fallback | the kit bridge and its test |
| `5e161cb` | 01-01 00:19 | Workbench: guide component assembly and compare commissioned racks | progression |
| `674329b` | 01-01 01:03 | Workbench: add standard gamepad support and isolate pause-menu input | gamepad |
| `f8f55b6` | 01-01 01:23 | Data Hall A: render 88 measured ORv3 racks with menu-only loading and fallback | `kit-rows.js`, its tests |
| `60dd5c6` | 01-01 01:51 | Workbench: inspect components, filter inventory and compare catalog parts | inspect |
| `42c2e63` | 01-01 02:49 | GAME-TECH-RACE-009: Challenge Board with explicit review for controller and guided claims | contracts |
| `c741f10` | 01-01 03:36 | GAME-TECH-RACE-010: Cluster Row topology, readiness and confirmed commissioning | cluster |
| on main only | 01-01 | GAME-TECH-RACE-011B, three commits and a merge (section 0.1) | economy and save rules; no model, registry or bridge change |

Each Workbench commit up to `c741f10` says in its body "Scoped integration of" another commit and also edits `cms/midnight/studio.py`: the work reaches main as scoped integrations, not as the agents' own branches.

### 6.4 Locks

- No lock statement and no lock file is in the Workbench files, in `cms/cast`, in this work copy's root or in the KIT-001 work copy's root.
- The main checkout's root holds three untracked lock files for other work (DOT-ARCHITECT-001B, DOT-ARCHITECT-002B, ODC-002). Their form is one line: `<ID> | owner: <agent> | scope: <paths> | baseline: <commit> | read-only: everything else`. None names the Workbench, `cms/rampage` or `cms/cast`. A handoff note beside them tells its reader to claim a lock before editing and not to remove another agent's lock. These belong to other tasks and are reported as found, not as rules for this work.
- While this inventory ran, other work landed in this work copy: commit `fee6f94` and further files under `tools/` (the KIT-002 modelling tools), and two other files in this inventory folder. They are other agents' work and were not touched.

## 7. Not verified

- How the Workbench looks in a browser: no browser was run. Everything about appearance (stand-ins hidden in the drive cage or in the built-in supplies, dark metal without an environment, bolts on the bench) is from code and geometry.
- The triangle, draw-call and file-size totals in section 3.6 are sums of file figures, not a browser's counts. The pixel sizes in section 3.1 assume a canvas 700 pixels high.
- The counts of built-in fans, carriers, memory slabs and supplies come from the builder's formulas in the KIT-001 work copy, not from counting in the model.
- What each stand-in model depicts: from its name and bounds only.
- That the loader renames duplicate node names and strips characters: known three.js behaviour, not tested.
- Whether a part with other material extensions (clearcoat, transmission and so on) loads in the bundled loader: not tested. Only plain files and `KHR_mesh_quantization` were parsed.
- Whether an embedded-picture part draws correctly in the Workbench on the published site: inferred from the stand-ins, which have embedded JPEGs and are used there today.
- The Workbench on main at `9163a9d`: its files were compared by `git diff` only. Its tests, including the new `tech-race-011b.test.mjs`, were not run, and nothing on main was read beyond the diffs and headers cited.
- `textures.test.mjs` on main: not run there. It fails here only on the missing tool file.
- `tech-race-ui.js` after line 1585 was read only where cited; `tech-race-progression.js` after line 330, and the bodies of `tech-race-contracts.js` and `tech-race-gamepad.js`, were searched, not read whole. The five tests other than the adapter and bridge tests were run and searched for model names, not read whole.
- Other agents' branches, and uncommitted work in the main checkout, were not examined. A different "workbench", the Campus 3D engineer workbench, is not part of this file.
- Real-world dimensions of server parts are not in this file. The only part sizes quoted are the ones KIT-001 itself states.
