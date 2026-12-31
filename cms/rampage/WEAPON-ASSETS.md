# Weapons, ragdolls and campaign (GAME-016)

John made and supplied the ten weapon-related models and the explosion on Meshy on 31 December 2026, and confirmed he is on a paid plan. Originals are not in this repository. `tools/gun_pack.mjs` made the web versions.

| File | From | Triangles | Used for |
| --- | --- | --- | --- |
| `gun-m4`, `gun-ak47`, `gun-mp5`, `gun-deagle`, `gun-m249`, `gun-m240`, `gun-m2`, `gun-smaw` | one model each | 20,000 to 32,000 | held weapons |
| `gun-flame` | flamethrower, tank trimmed off with `CUT=0.05` | 24,000 | held weapon |
| `gun-ak47-lite` | AK-47 | 2,600 | carried and dropped by raiders |
| `smaw-rocket` | rocket projectile | 5,000 | the launcher's round in flight |
| `blast-core` | stylized explosion | 10,000 | large blasts, shaded and animated in `arsenal.js` |
| `gore-pool`, `gore-pile`, `gore-bones` | three gore props John supplied | 5,000, 17,000, 30,000 | what is left of a raider, `remains.js`, Blood on only |
| `site-rack`, `site-cdu` | existing `rack`, `cdu` | 5,000 | campaign server pods and cooling |
| `site-sentry` | M2 | 9,600 | campaign sentry gun |

- `arsenal.js`: weapon settings, shots in flight, muzzle effects, brass, bullet holes, fire, blast. All numbers are arcade settings in game units.
- `ragdoll.js`: falling bodies for raiders and robots. Raiders lose limbs only with Blood on. Townspeople never use it and always get up.
- `campaign.js`: the open campaign, both loadouts, raids and saving (this browser only, key `odc.total-demolition.site.v1`).
- Screen flash on big blasts: at most two a second; a faint tint with reduced motion.
- Tests: `node cms/rampage/tests/arsenal.test.cjs URL path/to/playwright-core`
| `town-door`, `town-window`, `town-porch`, `town-light` | front door, shuttered window, porch steps, street light (John's Meshy models) | 900, 4,032, 3,610, 1,200 | fitted to the houses and streets in `townSkin` and `prop("lamp")`; each belongs to a wall or pole and goes with it |
| `site-generator`, `site-barrier` | diesel generator, concrete barrier (Meshy) | 6,000, 1,200 | campaign power and barrier |
| `gun-m4-lite`, `gun-m240-lite` | M4, M240 | 6,000, 5,000 | held by agents and the marksman robot |
| `town-window-far` | boxes with a picture of the window | 90 | the window beyond 15 m (8 m on a phone) |
| `foe-agent-a`, `foe-agent-b`, `foe-wasteland`, `foe-pyro` | federal agents, wasteland raider, pyro (Meshy) | 7,000 each | enemies, on the soldier's skeleton; `tools/rig_enemy.py` |
| `bot-riot`, `bot-scrap` | riot robot, scrap robot (Meshy) | 12,570, 20,456 | cut into ten limbs by `tools/robot_limbs.py`; the shield stops nine tenths of a hit |
| `car-suv` | black SUV (Meshy) | 8,184 | drawn over three parked cars (one on a phone) |
| `near-*` | the six townspeople's originals | 18,000 each | drawn for the nearest seven people within 13 m (three within 7.5 m on a phone); `tools/near_townspeople.py` |
| `hands` | made in code, `tools/make_hands.py` | 16,000 | gloved hands and sleeves; `hold` in the weapon table says where they go |
| `gun-flame-lite` | flame projector | 3,500 | held by the pyro |

Townspeople and the sign-holding crowd still cannot be hurt. Rioters are a separate enemy: masked, armed with fire bottles, and they attack.

## Sound

`snd-*.mp3` (23 files, about 0.3 MB) are mixed from "25 CC0 bang / firework SFX" by rubberduck, https://opengameart.org/node/92774, CC0. `tools/make_blasts.py` and `tools/make_shots.py` layer those recordings with a low thump, action noise and echo. They are recorded fireworks and cannon bangs shaped into gunshots, not recordings of the named weapons. Everything else (hall hum, beeps, coolers, generators, wind, birds, drones, fire, footsteps) is made live in `soundscape.js`.

## Wearable gear and light remains (GAME-020)

- `cast/gear.glb`: helmet, vest, boots, pack and radio, sculpted for this game by `tools/make_gear.py` (which reads the shared shapes in `tools/make_hands.py`). The alpha channel says what each part is; trim takes the rarity color.
- `cast/gore-bones-lite.glb`, `gore-pile-lite.glb`, `gore-pool-lite.glb`, `gore-scrap.glb`: far versions of the three supplied remains models, made by `tools/gore_lite.mjs`.
