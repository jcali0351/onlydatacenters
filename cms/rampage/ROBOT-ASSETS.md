# Robots (GAME-012, looks only)

Two models made with Meshy on account jcali0351, generated 2026-12-30 with the Private license setting. Source archive `Meshy_AI_assets_20261231_054410.zip`, 165,323,263 bytes, SHA-256 `32e3b3bc752cf19934d296a21fd9e98617ea969a63531133be8d3b16fac80e7d`.

| Model | Meshy task | Source triangles | Source SHA-256 |
| --- | --- | ---: | --- |
| Four-legged spider robot | `01a2ca00-1898-73b4-867b-f60e0505044d` | 3,218,860 | `6c1fbbaed2b5631c8597ed73fa5b15e926eaa234ecb9fcc4dce9ef6051f35a55` |
| Server-rack robot | `01a2c9fc-5eb1-770c-b42f-61daefdd248b` | 3,382,020 | `f958553c0ca6f3c5e857cbb3bbba73a9b6e9cd8fa204dcbeab2ebd28ba1bbc6d` |

Task `01a2ca01-7d76-738d-9486-a6b1ca689b85` (armored humanoid) is a second conversion of the robot already in the game as `overlord.glb`, so it was not downloaded or imported.

| File | Used by | Bytes | Triangles in file | SHA-256 |
| --- | --- | ---: | ---: | --- |
| `cms/cast/bot-spider-mid.glb` | game: drawn in place of the crawler (3) | 936,392 | 4,091 | `df16c0443b7f2ee04e647c163a7ee52f02622acdf6ee5e0ebcf9f4d255a5db8b` |
| `cms/cast/bot-rack-mid.glb` | game: drawn in place of the orange gunner (4) | 1,326,712 | 7,648 | `64de3aa9dcd3fe3011a2f1cd0458ee78bdedacdcbf9bdc1c1babb13ebf2f958c` |
| `cms/cast/bot-spider-mini.glb` | Robot Bay swarm only | 246,456 | 1,039 | `8c718f40e0fa46d6f1de4b22d2a202d35f73790c92b1ada1afd20e71a087865c` |
| `cms/cast/bot-spider.glb` | Robot Bay boss and close-up only | 3,997,672 | 27,592 | `87c43c7eef4c38a9d7ba9d3418f720d9eefd48bcf7da353d071ffbd7e8d14dd1` |
| `cms/cast/bot-rack.glb` | Robot Bay close-up only | 5,071,940 | 35,302 | `8cb25104b85f638ac839bd3a1c33873191c5e9e92eb85c06ebe65d8ec8d79fc1` |
| `cms/cast/robot-rig.js` | walking code, both pages | 8,436 | | `a6b228b1103481d0578f28f7ceb785b083eb50f275e8efe4ad3304c0832ca74c` |

One leg set in each spider file is drawn four times, so a spider on screen is about 59,000 triangles full, 8,300 light and 2,000 mini.

Hit areas, speed, health, attacks and scoring are still the crawler's and the gunner's. The Robot Bay (`cms/rampage/robot-bay.html`) is a viewer, not linked from the game and not copied by the Studio build. `cms/cast/` files are copied by the Studio build, including the three Robot Bay models; leave those three out if the bay is not wanted.

## For other prototypes

```js
const {robotRig}=await import("./cast/robot-rig.js"),rig=robotRig(THREE);
const kit=rig.spiders(gltf,count,{detail:"_mid"});   // detail "" for bot-spider.glb
scene.add(kit.group);
kit.place(i,{x,z,ry,size,aim,fold,roll});            // each frame; aim turns the turret, fold 0..1 collapses it
const steps=kit.step(dt);                            // walks and draws; returns the feet that landed: {x,z,size}
```

`steps` is meant for dust, sparks or shake. `rig.rackParts(gltf,detail)` gives the ten limbs with joints, named like the game's robots, for a ragdoll.

Rollback: restore `cms/rampage/rampage.js` from GAME-011.
