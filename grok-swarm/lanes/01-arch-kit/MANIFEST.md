# Lane 1: Modular industrial architecture kit (wave 1)

Total Demolition, GROK-GAME-PRODUCTION-002.
Base commit: 975581a (onlydatacenters main). Engine source cms/rampage/ was read only; nothing in the repo, live/ or releases/ was changed.

Units: 1 unit = 1 m, Y up, 4 m snap grid. Every piece is a THREE.Group with one THREE.Mesh per material slot. Geometry and materials are cached and shared between calls, so the pieces work with InstancedMesh (createInstances).
Materials: MeshStandardMaterial, named ak_<slot>. Slots: concrete, concrete_dark, steel_blue, steel_dark, steel_galv, corrugated, corrugated_roof, safety_yellow, hazard, grating, glass, rubber, door_panel. UVs are scaled in metres (concrete and painted steel repeat every 2 m, corrugated, grating and hazard every 1 m), so Fable can swap maps without re-UVing.

## Snap conventions
| Piece | Footprint (m) | Origin | Notes |
|---|---|---|---|
| wall_solid / wall_window / wall_door | 4 x 0.3 | bottom centre of the wall base line | runs along X, faces +Z, 4 m tall, 0.3 m thick. Snap points: left (-2,0,0), right (2,0,0), top (0,4,0) |
| roof_panel | 4 x 4 | centre of the panel underside | place at y = 4 for a one-storey roof. Purlins hang to -0.22 |
| column | 0.7 x 0.7 | base centre | 3.88 m tall H-section on a concrete footing, top at the roof underside |
| stairs | 1.7 x 4 | bottom-front centre | climbs toward -Z, rises 4 m over a 4 m run, handrails to about 5.0 m |
| catwalk | 4 x 1.62 | centre, walking surface at y = 0 | runs along X, bearers down to -0.5 |
| rail | 4 x 0.06 | bottom centre | runs along X, 1.1 m high, safety yellow |
| loading_dock | 8 x 4 | centre of the 8 x 4 footprint on the ground | dock face +Z, platform 1.2 m high, roll-up door bay, side steps, bollards. Wall is 5 m tall |

PIECES in arch-kit.js holds this metadata plus snap points, GLB paths and tris per LOD.

## Measured triangles (from GLB accessors, cross-checked against the module; node tools/check.mjs)
| Piece | LOD0 tris | LOD1 tris | LOD1 / LOD0 | Budget |
|---|---:|---:|---:|---|
| wall_solid | 300 | 60 | 20.0% | OK |
| wall_window | 516 | 204 | 39.5% | OK |
| wall_door | 456 | 156 | 34.2% | OK |
| roof_panel | 192 | 60 | 31.3% | OK |
| column | 240 | 72 | 30.0% | OK |
| stairs | 672 | 192 | 28.6% | OK |
| catwalk | 168 | 36 | 21.4% | OK |
| rail | 108 | 36 | 33.3% | OK |
| loading_dock | 616 | 216 | 35.1% | OK |
| kit total | 3268 | 1032 | | every piece is under 3k, and every LOD1 is at or under 40% |

## Textures (original, generated procedurally, tileable)
| File | Size | Used by |
|---|---|---|
| textures/concrete.png | 512x512 | concrete, concrete_dark |
| textures/painted_steel.png | 512x512 | steel_blue, steel_dark, steel_galv, safety_yellow, door_panel |
| textures/corrugated.png | 512x512 | corrugated, corrugated_roof |
| textures/grating.png | 512x512 | grating (stairs treads, catwalk deck) |
| textures/hazard.png | 256x256 | hazard stripes |

The GLBs embed these same PNGs (checked: 512 or 256 px). In the browser, build() makes the same pixels as CanvasTextures. Pass opts.textures = { kind: THREE.Texture } or opts.materials = { slot: material } to override them.

## Files
| File | Owner | Integration hook |
|---|---|---|
| arch-kit.js | Claude (campus construction), Fable (materials) | import { build, buildPiece, builders, PIECES, createInstances, getMaterial } from './arch-kit.js'. build(THREE, { piece, pieces, lod, layout, spacing, textures, materials }) returns a THREE.Group |
| glb/<piece>_lod0.glb, glb/<piece>_lod1.glb (18 files) | Claude | GLTFLoader. Each file is one piece with named material slots ak_* and node extras { piece, lod, tris, grid } |
| textures/*.png | Fable | swap-in base maps for the ak_* slots |
| preview.html | Claude / Fable review | loads ../../live/three.module.min.js. Query: ?view=all, kit, building or lods; &lod=0 or 1; &yaw=; &dist= |
| renders/preview-all.png | review | all 9 pieces on the 4 m grid plus the sample building, LOD0 |
| renders/preview-all-lod1.png | review | same view, LOD1 |
| renders/preview-kit.png | review | kit row, LOD0 |
| renders/preview-building.png | review | sample 12 x 8 m hall with dock, outside stairs, roof catwalk and rail |
| renders/preview-building-back.png | review | sample building from the back |
| renders/preview-building-390.png | review | sample building at 390 px wide |
| renders/preview-lods.png | review | LOD0 row (back) vs LOD1 row (front) |
| tools/export-glb.mjs | lane tooling | re-exports the GLBs with three 0.160 GLTFExporter |
| tools/check.mjs | lane tooling | checks that GLBs parse, GLB tris match the module, budgets hold, UVs and normals exist, and textures are 1024 px or smaller |
| tools/load-glb.mjs | lane tooling | loads every GLB with three's GLTFLoader |
| tools/tris.mjs | lane tooling | prints module tri counts and bounding boxes |
| LICENSES.md | all | original work; tooling licenses |

## Engine fit (read from onlydatacenters cms/rampage at 975581a)
- rampage.js imports three as an ES module and gets GLTFLoader from cast/loader.js (factory(THREE)). It uses MeshStandardMaterial and InstancedMesh, which matches this kit.
- doors.js treats building doors as wall pieces. wall_door keeps its leaf inside the door_panel slot mesh, and the leaf is not a separate node yet. Splitting it into its own hinged node is a wave 2 item.

## Known limits / wave 2
- No damage states yet. Wave 2: damaged and breached variants per piece (holes, bent panels, collapsed roof), rubble-ready pieces.
- More variants: wall corner and wall half (2 m), wall with a big roller door, roof edge and parapet, roof vent, stairs with a landing, catwalk corner and T-junction, rail corner and gate, dock leveller and dock shelter, interior floor slab.
- Separate door leaf and roll-up door nodes for animation, plus collision boxes per piece (JSON).
- LOD2 impostors for far campuses.
