# GAME-VICTOR-ENTOURAGE-ASSET-001B

Review only. Nothing here is loaded by the game and no production file is changed. Branch `game-victor-entourage-001b`.

## Tang suit companion: ready for review

`assets/companion-tang.glb` and two lighter levels. One skinned mesh, 24 bones, height 1.84 m, feet on y=0, faces +Z. Sizes, hashes and clip data: `manifest.json`.

| Level | Triangles | File | Texture memory |
|---|---|---|---|
| close, desktop | 16,000 | 1.97 MB | 28 MB |
| `-lod1`, touch or mid distance | 5,200 | 0.81 MB | 7 MB |
| `-lod2`, far | 1,600 | 0.39 MB | 1.7 MB |

| Clip | Length | Use |
|---|---|---|
| Idle | 6.0 s, loops | breath, shift of weight, a look each way |
| Walk | 1.03 s, loops | in place; move the actor at 1.644 m/s, or scale the clip's speed with the actor's |
| TurnLeft, TurnRight | 1.7 s | 90° on the spot. The `Root` bone carries the turn: when the clip ends, add 90° to the actor and cut straight to Idle, without a fade |
| Greet | 3.47 s | small nod, right hand opens to the guest; starts and ends in Idle's first pose |

Every level holds the same bones and clips.

## Checked in three.js r160 with the game's own loader, real GPU

- All three levels load with no error or warning; weights sum to one on every point.
- Feet stay within 5 mm of the floor at every key frame.
- Tang suit: planted feet slide under 0.4 mm at key frames and drift up to 10 mm between two keys while the toe pushes off.
- Idle and Walk close their loops to 2 mm. No clip passes through a T pose.
- Pictures taken in that page: `renders/`. Numbers: `companion-tang-check.json`, `companion-evening-check.json`.

Not checked: inside the game, a real phone, frame time.

## Evening dress companion: ready for review

`assets/companion-evening.glb` and two lighter levels. One skinned mesh, same clip names and lengths, height 1.74 m, feet on y=0, faces +Z. Walk speed: 1.125 m/s.

| Level | Triangles | File |
|---|---|---|
| close, desktop | 16,639 | 1.73 MB |
| `-lod1`, touch or mid distance | 5,302 | 0.75 MB |
| `-lod2`, far | 1,710 | 0.41 MB |

**What was wrong with the source, and the repair.** The two shoes were fused together, and the dress was one solid block with short leg stubs under it, so no leg could move. The shoes and legs are cut free, the hidden legs continue to just above the knee, and the underside is hollowed. Skin-coloured spots on the soles are recoloured to leather. The rest of her standing look is unchanged. Eight extra bones swing the dress; their motion is baked into the clips, so the game needs no cloth simulation.

Checked as above, and: planted feet slide at most 0.4 mm at key frames and drift under 4 mm between them; on the close level, no hidden leg point comes through the dress in any sampled pose of the five clips. The lighter levels have that checked by picture only (`renders/companion-evening-lod1.jpg`, `-lod2.jpg`).

Limits: the skirt opens wide in the walk to clear the knees and follows the clip, not wind or speed. The neckline edge is slightly ragged in a close-up. Blending Walk into another clip was not tested.

## Limits, both

- One bone per hand, no fingers or face bones: no speech or blinking.
- Tang suit: the supplied model had bare skin painted on the shoes. It is recoloured to leather in the texture.
- Tang suit: in the longest step the jacket's front corner folds rather sharply.

## Provenance

Sources: Meshy image-to-3D, supplied by John H.; originals untouched and not in the repository, hashes in the manifest. Walk: the project's own clip in `cms/cast/security.glb`. Other clips: original. The Meshy plan's licence terms were not checked here. No paid call, download or installation.

## Rebuild

`tools/prep.py` (40 s, from the supplied file), then `tools/go.sh` (15 s, rig, export, check), then `tools/manifest.py`. Editable scenes: `source/*.blend`.
