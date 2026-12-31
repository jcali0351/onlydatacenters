# Exemplar Status — Data-Hall Exterior Wall Bay Module

**State:** WIP (paused by owner before assembly/export)
**Base commit:** `975581a` (`onlydatacenters` `main`, full `975581a0bbe0a194697ea94824be14c974aa3249`)
**Target path:** `/workspace/odc-matrix-game/lanes/01-arch-kit/exemplar/`

## What Exists Right Now
- **In `exemplar/`:** Only this `STATUS.md`. No GLB, atlas textures, `MANIFEST.md`, `preview.html`, or preview renders have been generated yet.
- **Completed prep (in `/tmp/`, read-only/staging):**
  - Inspected `cms/rampage/TOWN-ASSETS.md`, `cms/cast/town-facades.glb` (extracted to `/tmp/town-facades.glb`: 12 meshes, 16,592 tris total, 2304×2304 diffuse atlas, `_GLASS` scalar attribute, normalized `[-0.5,0.5]` X/Y and `[0,1]` Z), and `cms/rampage/rampage.js` (`townSkin`, data-hall bay heights `top = 8.32 m`, ACESFilmicToneMapping exposure `1.01`, sun `0xffdfb4` intensity `3.42` at `(-58, 50, 48)`, hemi `0xbfd9f2` / `0x5d5a48` intensity `1.15`, HDRI `kloofendal_48d_partly_cloudy_puresky_hdri.hdr`).
  - Downloaded and inspected candidate Poly Haven CC0 1K glTF models and PBR textures in `/tmp/ph-assets/`.

## Poly Haven CC0 Sources Staged So Far
All assets below are licensed **CC0 1.0 Universal** (`https://polyhaven.com/license`).

### Models (1K glTF)
- **Modular Factory Facade** — `https://polyhaven.com/a/modular_factory_facade` (CC0 1.0)
  - Download: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/modular_factory_facade/modular_factory_facade_1k.gltf`
- **Modular Airduct Rectangular 01** (HVAC vent/louver assemblies: `vent_01` 390 tris, `vent_02` 538 tris, `vent_closed_01` 234 tris) — `https://polyhaven.com/a/modular_airduct_rectangular_01` (CC0 1.0)
  - Download: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/modular_airduct_rectangular_01/modular_airduct_rectangular_01_1k.gltf`
- **Utility Box 01** (4,404 tris) — `https://polyhaven.com/a/utility_box_01` (CC0 1.0)
  - Download: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/utility_box_01/utility_box_01_1k.gltf`
- **Security Light** (4,540 tris + 128-tri glass) — `https://polyhaven.com/a/security_light` (CC0 1.0)
  - Download: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/security_light/security_light_1k.gltf`

### PBR Textures (1K PNG — Diffuse, Normal GL, ARM/Rough/Metal)
- **Concrete Panels** — `https://polyhaven.com/a/concrete_panels` (CC0 1.0)
- **Corrugated Iron 02** — `https://polyhaven.com/a/corrugated_iron_02` (CC0 1.0)
- **Metal Plate 02** — `https://polyhaven.com/a/metal_plate_02` (CC0 1.0)
- **Blue Metal Plate** — `https://polyhaven.com/a/blue_metal_plate` (CC0 1.0)

## What's Left
1. Select and assemble the data-hall wall bay geometry (4 m × 4 m modular bay, 1 unit = 1 m, Y up) from the staged Poly Haven CC0 door, trim/cornice, louver/vent, and detail meshes plus beveled concrete/corrugated wall panels; preserve `_GLASS` on any glass primitives.
2. Pack real UVs and PBR maps (albedo, normal, ORM/MR) into a ≤2048 px atlas under `exemplar/textures/`.
3. Export LOD0 (≤15,000 tris) and LOD1 (≤40% of LOD0) GLBs to `exemplar/`.
4. Write `exemplar/MANIFEST.md` with final source URLs, licenses, measured triangle counts, texture sizes, base commit `975581a`, and owner integration notes (Fable for materials, Claude for placement).
5. Build `exemplar/preview.html` matching the `rampage.js` lighting setup side-by-side with `town-facades.glb` at matching scale, capture headless Chrome PNG renders, inspect them, and apply the ASSET vs CONCEPT honesty gate.
