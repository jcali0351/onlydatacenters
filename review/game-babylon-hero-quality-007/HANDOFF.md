# GAME-BABYLON-HERO-QUALITY-007

Proof only. Nothing in the game uses these files. **Astra: integrate only after John H. approves the look.**

- `hero-john-v007.glb`, 4,564,076 bytes, SHA-256 `c3eb6bf625c7cb01bb7a871bd8e9b4a9ba741cd74833648d19711065b751fa4f`
- `relaxed-v007.json`: tuned idle, same 13 joints and 76 keys each as the live `relaxed.json`
- `renders/`: before and after for front, three-quarter, rear, face, face three-quarter, suit, walk and jog, plus Babylon side by side
- `rig-test.json`, `manifest.json`, `SHA256SUMS.txt`

## What was wrong

Mostly the mesh and its skin weights. The retarget was a smaller part.

1. **Bent arms on straight bones.** The modelled sleeves ran up to about 9 cm behind the arm bones. Every clip that lowered the arms turned that bend outward, giving the bodybuilder elbows.
2. **Jacket web under the arms.** Cloth between sleeve and waist was modelled as part of a T-pose and carried about 35% arm weight, so it crumpled into flaps.
3. **Hand roll and clawed fingers.** The palms faced backward in idle and walk.
4. **Wide stance.** The runtime idle holds the legs at the GLB's rest rotations, which were a wide A-stance.
5. **Retarget.** The idle also holds the upper arms up to 22 degrees from vertical. `relaxed-v007.json` brings that to 14.

## What changed

- Arms laid along their bones, jacket sides and shoulders rebuilt, new weights, arms-down bind.
- Hands rolled toward the thigh, fingers opened, hands 6% smaller, head 5% larger.
- New navy wool, shirt, skin and matte dark brown hair; ragged colour edges cleaned.
- Joint names, parents, UVs and triangles are unchanged. Arm joints keep their T-pose rest.
- `Walking` is unchanged. In `Running`, only the two ForeArm rotation tracks changed, to keep the palm facing inward.

## Integrating after approval

1. Load `hero-john-v007.glb` in place of `hero-john.glb`. No code change was needed in the check page, which copies the loader and idle code from `main.js`.
2. Swap `relaxed.json` for `relaxed-v007.json`. The new GLB also works with the live file; the arms just sit wider.

## Tests

| Creased neighbouring faces, shoulder and jacket side | Live | v007 |
|---|---|---|
| Idle | 8.7% | 3.5% |
| Walking | 8.5% | 3.5% |
| Running | 9.6% | 3.8% |
| Arms raised 90 degrees to the side | 4.1% | 2.3% |
| Arms raised 90 degrees forward | 7.2% | 3.1% |

Lower is better: worst frame sampled, pairs creased by more than 75 degrees. The upper sleeve keeps at least 90% of its bind cross-section in every pose. Idle feet do not move. In Babylon 9.40.0 on Edge: all textures ready, 28 bones, no page errors.

Not tested: inside Hall 04 with its lighting and collision, clip blending, stairs, phones, or the Khronos validator.

## Known limits

- Face detail is limited by the original 2048 px texture. The face shape was kept, only scaled with the head.
- No finger bones, so the fingers hold one pose.
- Close up, the collar edge is still slightly uneven, the breast pocket and belt buckle are faint, and there is a small notch at the inner thigh.

The approved reference photo was used locally for comparison only. It is not in this branch and no pixels were copied from it.
