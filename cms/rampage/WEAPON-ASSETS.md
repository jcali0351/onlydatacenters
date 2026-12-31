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
