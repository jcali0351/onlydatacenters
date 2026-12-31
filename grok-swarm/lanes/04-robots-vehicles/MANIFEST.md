# Lane 4 Manifest — Fictional Robots & Vehicles (Wave 1)

- **Project:** Total Demolition (`https://odcmatrix.com/studio/rampage.html`)
- **Production Run:** `GROK-GAME-PRODUCTION-002`
- **Base commit:** 975581a (jcali0351/onlydatacenters main)
- **Lane Folder:** `/workspace/odc-matrix-game/lanes/04-robots-vehicles/`
- **Units & Orientation:** `1 unit = 1 meter`, `+Y` up, `+Z` forward, ground contact at `y = 0`.
- **Content Compliance:** 100% original fictional sci-fi designs. Zero real-world brands, logos, or product likenesses. Security Sentry (`ODC-SS09 Vigil`) is strictly weaponless (optical scanner + deterrent strobe light bar + acoustic hailing dishes).
- **License:** 100% original work produced for Total Demolition (CC0 / project-owned). No third-party assets used.
- **Rollback:** Purely additive; delete `lanes/04-robots-vehicles/`.

---

## Mobile Budget Verification (PASS)

Verified via `node scripts/verify-and-export.mjs` importing `../../live/three.module.min.js` (Three.js r160):

| Asset ID | Name | Role | Dimensions (W×H×L m) | LOD0 Tris (≤3k) | LOD1 Tris (≤40%) | LOD1 % | Pivots | Status |
|---|---|---|---|---:|---:|---:|---:|---|
| `maintenance-drone` | ODC-MD04 Spark | Maintenance Drone | 1.27 × 0.72 × 1.14 | 1,260 | 204 | 16.2% | 10 | PASS |
| `security-sentry` | ODC-SS09 Vigil | Security Sentry (Scanner / Deterrent-Light) | 1.23 × 2.09 × 1.30 | 888 | 108 | 12.2% | 9 | PASS |
| `heavy-loader` | ODC-HL22 Atlas | Heavy Loader Exosuit | 1.88 × 2.55 × 2.31 | 1,004 | 192 | 19.1% | 15 | PASS |
| `dozer` | ODC-DZ80 Breacher | Demolition Dozer | 2.97 × 2.96 × 4.72 | 1,786 | 420 | 23.5% | 10 | PASS |
| `utility-truck` | ODC-UT45 Rigmaster | Utility Truck with Boom Crane | 2.68 × 3.32 × 5.83 | 1,212 | 240 | 19.8% | 13 | PASS |
| `hover-carrier` | ODC-HC60 Stratos | Cargo Hover-Carrier | 3.98 × 1.63 × 6.17 | 1,156 | 156 | 13.5% | 9 | PASS |

- **Texture / Image Budgets:** Procedural `MeshStandardMaterial` (0 KB runtime textures; Fable can swap/layer PBR maps). All concept sheet PNGs are `1024×768` (≤1024px); all preview PNGs are `768×576` or `1024×576` (≤1024px).
- **InstancedMesh Readiness:** Repeated parts (wheels, track rollers/grousers, thruster pods, tool arms, deck markers) use uniform primitive geometry and consistent local pivot origins for easy instancing in swarm/fleet scenes.

---

## Named Joint Pivot Hierarchies (for Antigravity)

Every pivot is a named `THREE.Object3D` positioned at the joint's rotation origin and also exposed in `group.userData.pivots`:

- **`maintenance-drone` (10):** `root`, `body`, `head`, `arm_L_shoulder`, `arm_L_elbow`, `arm_R_shoulder`, `arm_R_elbow`, `thruster_L`, `thruster_R`, `beacon`
- **`security-sentry` (9):** `root`, `body`, `track_L`, `track_R`, `torso_yaw`, `head`, `scanner_lens`, `deterrent_light`, `antenna`
- **`heavy-loader` (15):** `root`, `body`, `head`, `leg_L_hip`, `leg_L_knee`, `leg_L_ankle`, `leg_R_hip`, `leg_R_knee`, `leg_R_ankle`, `arm_L_shoulder`, `arm_L_elbow`, `fork_L`, `arm_R_shoulder`, `arm_R_elbow`, `fork_R`
- **`dozer` (10):** `root`, `body`, `cab`, `track_L`, `track_R`, `blade_arm`, `blade_pivot`, `exhaust_L`, `exhaust_R`, `beacon`
- **`utility-truck` (13):** `root`, `body`, `cab`, `wheel_FL`, `wheel_FR`, `wheel_ML`, `wheel_MR`, `wheel_RL`, `wheel_RR`, `boom_base`, `boom_arm`, `boom_jib`, `hook`
- **`hover-carrier` (9):** `root`, `body`, `bridge`, `deck`, `thruster_FL`, `thruster_FR`, `thruster_RL`, `thruster_RR`, `ramp_rear`

---

## Integration Hooks

### Option A — Procedural ES Module (`build(THREE, opts)`)
```js
import * as THREE from "./vendor/three.module.min.js";
import { build as buildDozer } from "./lanes/04-robots-vehicles/modules/dozer.js";
// Or import all 6 from "./lanes/04-robots-vehicles/modules/index.js"

const dozer = buildDozer(THREE, {
  lod: 0, // 0 = full detail, 1 = <=40% mobile LOD
  colors: { primary: 0xe89c24, accent: 0x29d3e8 } // optional overrides
});
scene.add(dozer);

// Animate named joint pivots directly:
dozer.userData.pivots.blade_arm.rotation.x = -0.12;
```

### Option B — Pre-Exported Binary glTF 2.0 (`.glb`) via `GLTFLoader`
Compatible with `cms/cast/` and `rampage.js` / `vehicles.js` / `robot-bay.js`:
```js
const gltf = await gltfLoader.loadAsync("./cast/dozer.glb"); // or dozer-lod1.glb
const model = gltf.scene;
const bladePivot = model.getObjectByName("blade_pivot");
```

---

## File Inventory & Intended Owners

| File | Type | Intended Owner | Notes |
|---|---|---|---|
| `palette.js` | ES Module | Fable (materials), Antigravity | Shared industrial palette & `createMaterials(THREE, opts)` |
| `modules/maintenance-drone.js` | ES Module | Antigravity (rig/anim), Claude (gameplay) | `build(THREE, opts)` + `META` |
| `modules/security-sentry.js` | ES Module | Antigravity (rig/anim), Claude (gameplay) | Weaponless scanner/deterrent-light sentry |
| `modules/heavy-loader.js` | ES Module | Antigravity (rig/anim), Claude (gameplay) | Bipedal exosuit with lift forks |
| `modules/dozer.js` | ES Module | Antigravity (rig/anim), Claude (`vehicles.js`) | Matches live dozer footprint |
| `modules/utility-truck.js` | ES Module | Antigravity (rig/anim), Claude (`vehicles.js`) | 6x6 cab, flatbed, articulated boom crane |
| `modules/hover-carrier.js` | ES Module | Antigravity (rig/anim), Claude (`vehicles.js`) | Flat cargo hover platform + 4 thruster pods |
| `modules/index.js` | ES Module | Claude, Antigravity | Barrel export & `ASSETS` registry |
| `glb/maintenance-drone.glb` & `-lod1.glb` | glTF 2.0 Binary | Antigravity, Fable | 74 KB / 22 KB, preserves named pivots |
| `glb/security-sentry.glb` & `-lod1.glb` | glTF 2.0 Binary | Antigravity, Fable | 68 KB / 14 KB, preserves named pivots |
| `glb/heavy-loader.glb` & `-lod1.glb` | glTF 2.0 Binary | Antigravity, Fable | 83 KB / 24 KB, preserves named pivots |
| `glb/dozer.glb` & `-lod1.glb` | glTF 2.0 Binary | Antigravity, Fable | 153 KB / 42 KB, preserves named pivots |
| `glb/utility-truck.glb` & `-lod1.glb` | glTF 2.0 Binary | Antigravity, Fable | 95 KB / 24 KB, preserves named pivots |
| `glb/hover-carrier.glb` & `-lod1.glb` | glTF 2.0 Binary | Antigravity, Fable | 92 KB / 15 KB, preserves named pivots |
| `concepts/*-sheet.png` (6 files) | PNG (1024×768) | Gemini (refs), Fable (look) | Front, Side, 3/4 views + palette swatches + pivots |
| `previews/*-preview.png` (6 files) | PNG (768×576) | Gemini, Fable, Absolute Boss | 3/4 turntable renders with pivot joint markers |
| `previews/fleet-lineup-preview.png` | PNG (1024×576) | Gemini, Absolute Boss | True 1:1 scale lineup of all 6 assets |
| `preview.html` | Interactive Viewer | Antigravity, Fable, Absolute Boss | Loads `../../live/three.module.min.js`, LOD/pivot/rig-demo toggles |
| `scripts/verify-and-export.mjs` | Node Script | Antigravity, Dot/Codex | Verifies tri budgets & pivots, exports all 12 GLBs |
| `scripts/render_sheets.py` | Python Script | Gemini, Fable | Reproduces all concept sheets & PNG previews from 3D geometry |
| `MANIFEST.md` | Documentation | Absolute Boss, Dot/Codex | This file |
