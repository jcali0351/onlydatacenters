# GAME-BABYLON-ARCH-KIT-006: modular hall kit

**Status: review candidate.** Not live, not wired into any game code. Base: `main` at `188e226`. Everything is inside this folder.
Fictional game architecture, looks only. It is not a construction or engineering specification. John H. has final approval on the look.

Start with `renders/bay-exploded-labelled.jpg`, then `renders/hall-outside.jpg` and `renders/hall-inside.jpg`. The racks in the two hall pictures are your existing `hall-aisle` and `kit-rack-orv3`, there for scale; they are not part of the kit.

## The pieces

| Piece | Goes on | Triangles (near / mid / far) | KB (near / mid / far) |
| --- | --- | --- | --- |
| `arch6-foundation` | 4 m grid, on the ground | 2,524 / none / 12 | 1,021 / none / 4 |
| `arch6-column` | each grid corner | 2,304 / 416 / 144 | 1,091 / 225 / 14 |
| `arch6-wall` | tile edge | 4,692 / 640 / 216 | 717 / 136 / 20 |
| `arch6-window` | tile edge | 4,536 / 1,144 / 480 | 791 / 188 / 39 |
| `arch6-door` | tile edge | 6,628 / 1,500 / 620 | 943 / 232 / 53 |
| `arch6-roof` | tile centre, 5.55 m above ground | 1,876 / 708 / 164 | 615 / 145 / 14 |
| `arch6-overhead` | roof centre, hangs down | 4,950 / 864 / 180 | 838 / 171 / 18 |

Near files use 1024 px maps, mid files 512 px, far files plain colours. All 20 files total 7.4 MB. Exact sizes, hashes, bounds, anchors and collision boxes are in `manifest.json`; hashes are also in `SHA256SUMS.txt`.

## For Gemini: placing pieces

- One bay is 4 m. Floor top is 0.75 m, the same as Hall 04, so its steps and plaza height still fit. The roof line is 4.8 m above the floor.
- Every file is in metres, Y up, with the **outside facing +Z**. Put a piece's origin exactly on the matching `snap_*` anchor and take that anchor's yaw.
- Order: foundation, columns (`snap_corner_*`), wall, window or door (`snap_edge_*`), roof (`snap_roof`), overhead (`snap_overhead` on the roof).
- Neighbouring tiles share corners and edges. Keep one column per grid point and one wall per edge, or they will overlap.
- A wall needs a column at both ends. Its solid body stops at 1.795 m each side of centre and the column fills the gap.
- To run trays front to back, turn the roof **and** its overhead piece by 90 degrees together, as the sample does. Turning only one leaves the hangers off the beams.
- `sample-hall.json` is a working 111-piece hall made only by joining anchors.

Babylon mirrors glTF files on load. This holder lets you use the numbers in the JSON unchanged (tested):

```js
const space = new TransformNode('gltf-space', scene); space.scaling.z = -1; space.rotation.y = Math.PI
const e = container.instantiateModelsToScene(n => n, false), g = e.rootNodes[0]
g.rotationQuaternion = null; g.rotation.setAll(0); g.scaling.setAll(1)
const slot = new TransformNode(piece.module, scene); slot.parent = space; g.parent = slot
slot.position.set(...piece.position); slot.rotation.y = piece.yaw * Math.PI / 180
```

**Door:** turn `door_leaf_l` from 0 to -90 and `door_leaf_r` from 0 to +90 degrees about Y (set `rotationQuaternion = null` first). Each leaf turns on its own hinge, swings outward, and carries its glass with it. The two leaf collision boxes are relative to the leaf, so they move with it.

**Collision:** use the boxes in the manifest, not the meshes. They are generic game blockers only.

## For Astra: runtime notes

- **Lamps do not light the room by themselves.** Put a runtime light at `snap_light`. The Blender pictures have lights there; the Babylon pictures do not.
- **Glass and steel need an environment texture.** Hall 04 sets none today. The kit still works without one (`babylon/noenv.jpg`), but glass shows no reflections.
- **Glass** is plain alpha blend at 0.18, one layer from either side. It does not use the transmission extension, so it adds no extra render pass.
- **Baked shade** is in the occlusion slot on UV set 2. Babylon applies it only to environment light unless you raise `ambientTextureImpactOnAnalyticalLights`; try 0.5.
- **Share the paint maps.** All seven near files carry identical `paint-*` images, and foundation and column also share `concrete-*`. Pointing them at one copy saves video memory. Each `shade-*` map belongs to its own piece.
- Suggested switch distances are 14 m and 35 m. I have not tuned them in play.
- The door has a blank sign field at `snap_sign`, 3.0 x 0.5 m, for your existing label planes.

## What was checked

| Check | Result |
| --- | --- |
| Every solid is closed and faces outward | Pass, all 20 files |
| Babylon.js 9.40.0 in Edge: all maps loaded, no missing materials, no errors | Pass, all three detail levels |
| Blender 5.3.0 re-import: every render here uses the delivered GLBs | Pass |
| Bounds and triangle counts agree between file and Babylon | Triangles agree exactly; bounds agree within 1 mm |
| Anchors are identical at every detail level | Pass |
| Door leaves swing on their hinges, clear of the frame | Pass, measured at 90 degrees |
| 111-piece hall in Babylon, near detail, no racks or characters, 1280 x 720, RTX 4070 | 56 draw calls, 60 fps (screen limit) |

**Not checked:** phones, Havok collision, play inside Hall 04, shadows, and the Khronos glTF validator (not installed here).

## Overlaps and gaps

- **Overlaps with files you already have:** `env-bay.glb` (one baked 8 x 6 m wall bay, no normal maps) and `dc-hall-door.glb` (plain colour, doors not separate). Neither was changed. `env-duct.glb` still works alongside this kit.
- **Stockroom shelf: left out.** There is no shelf model in the project; the game draws its shelves from boxes in code.
- **Not made:** inside partition, entry steps and ramp, outside corner trim, half-width filler, flat ceiling panel. `arch6-wall` has an outside parapet, so do not use it as an inside partition.

## Sources

All meshes are original. Concrete maps come from Poly Haven "Concrete Floor Worn 001" (Dimitrios Savva, Rico Cilliers, CC0), already on this PC. Paint maps and baked shade are made for this kit. No paid generation, downloads or installs.
The Blender files and build scripts are private and stay on John's PC because this repository is public. Their hashes are in the manifest.

**Undo:** delete this folder, or drop the branch. Nothing else was touched.
