# Hero John 007B: arm rebuild

Ticket GAME-BABYLON-HERO-QUALITY-007B. **John H. approved the 007B arms on 2027-01-01. Astra can integrate. This approval does not cover a live release.**

John rejected v007 because its arms looked like noodles. v007 and the live `cms/cast/hero-john.glb` are unchanged. This folder is the only thing this branch adds.

## Look at these first

- `renders/motion-side-by-side.mp4`: 17 seconds in Babylon. Live, 007 and 007B go through idle, walk, jog, turn, slow down and stop. Front view first, then rear.
- `renders/bend.jpg`: elbow bent to 0, 30, 60, 90 and 120 degrees.
- `renders/arm-close-up.jpg`: 007B sleeves, elbows, cuffs and hands.
- `renders/idle.jpg`, `walk.jpg`, `jog.jpg`, `turn-and-stop-front.jpg`, `turn-and-stop-rear.jpg`: still frames, always live, 007, 007B from left to right.

## Why the arms looked like noodles

| Cause | Live and 007 | 007B |
|---|---|---|
| Upper arm too short, so the elbow sat in mid-biceps | 21.9 cm upper, 25.0 cm forearm | 28.5 cm upper, 25.5 cm forearm |
| Jog threw the upper arm far behind the body | 95 degrees back | 46 degrees back |
| Sleeve thickness at a 90 degree elbow bend (straight arm in brackets) | live 8.8 cm (11.6), 007 14.5 cm (12.4) | 15.4 cm (11.0), a real elbow corner |

Upper arm to forearm is now 1.12. The two local human rigs used for reference measure 1.03 (Quaternius, CC0) and 1.10 (Blender human metarig). No mesh or motion was copied from them.

## What changed

- New sleeves from mid upper arm to cuff, with an elbow point, crook folds, a hem and a shirt cuff.
- Arm motion in idle, walk and jog was written again. The elbow is a pure hinge.
- The breast pocket was redrawn.
- Head shape, face, hair, and the normal and roughness maps are the same as 007.

## For Astra

- **Use `relaxed-v007b.json` with this GLB, and only with this GLB.** The live `relaxed.json` will bend these arms wrongly.
- All 28 original joint names and parents are kept. Two joints are added: `mixamorig:LeftElbow` under `mixamorig:LeftArm`, and `mixamorig:RightElbow` under `mixamorig:RightArm`.
- ForeArm and Hand have new rest positions. Arm clips made for the old hero will not fit without retargeting.
- Clip names are still `Walking` and `Running`. Only shoulder, arm, forearm, hand and the new elbow channels differ from live. `manifest.json` lists them.
- The hero now has two mesh parts and two materials, so one more draw call.
- The elbow joints use scale in the two clips. The idle file carries rotation only, which is fine at its small bend.

## Tests run

| Test | Result |
|---|---|
| Load in Babylon 9.40.0, Edge | 30 bones, 2 clips, textures ready, no page errors, no console messages |
| Idle, walk, jog, turn, slow down, stop | 255 frames from each of 2 angles, using a copy of the game's blending rules |
| Forearm or hand sinking into the jacket, idle, walk, jog | 007B 0 cm. Live up to 5.8 cm |
| Elbow bend range | walk 13 to 36 degrees, jog 80 to 104 degrees |

The sinking and elbow numbers are in `rig-test-v007b.json`.

## Limits

- Tested in a separate viewer, not in the game. Check it in the game before any release. Hall 04, stairs, phones and the Khronos validator were not tested.
- The clips stay under 104 degrees of elbow bend. At 120 degrees the elbow gets too thick (20 cm).
- Up close there is a faint line where the new sleeve meets the old one, and a few small light flecks on jacket and trouser seams. The flecks are in the live hero too.
- Fingers keep one fixed curl. The rig has no working finger animation.
- Leg motion is the original.

Hashes are in `SHA256SUMS.txt`.
