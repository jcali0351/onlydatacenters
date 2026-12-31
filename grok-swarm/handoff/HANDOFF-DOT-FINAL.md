# GROK-GAME-PRODUCTION-002: final handoff to Dot/Walt (paused)

Paused by John on 2026-12-31 at 17:17 CT ("PAUSE SWARM AT CLEAN BREAKS AND HAND OFF TO DOT"). Nothing in the swarm is running. No engine file, cms/rampage, cms/midnight/studio.py or releases/ was edited. Nothing was deployed. Main is untouched at `975581a0bbe0a194697ea94824be14c974aa3249`, and all work is on the review branch `grok/game-production-002` under `grok-swarm/`.

## Read this first: art quality verdict
John rejected the swarm's 3D and VFX output as "slop". The bots built models out of code primitives (boxes and cylinders, 0.2k–1.8k triangles) and drew sprites procedurally. That falls far below the live game's bar: the Meshy-made cast (`cms/cast/truck-dump.glb` at about 18k triangles, `bot-rack-mid.glb` at about 7.6k) and the Poly Haven CC0 `town-facades.glb`.

- Treat as superseded, not integrated: Lane 01 kit (on the branch), Lane 04 wave 1 fleet (on the branch), and Lane 02, 03 and 05 wave 1 plus Lane 04 wave 2 and Lane 01 wave 2 (off the branch, held on Absolute Boss's computer).
- Still worth reusing: footprints and dimensions, named pivot lists (Lane 04 MANIFEST), spinner hook names (Lane 03: fan_0..2, fan_tower), damage-state structure, and collision JSON schema.

John's correction is to stop bulk generation and make one premium exemplar per lane from real game-art references. Then the pipeline John approved (17:16 CT) applies: concept images first, then a 3D model in **Meshy on John's account** (the same route as ROBOT-ASSETS.md and VEHICLE-ASSETS.md), then decimation, LOD, pivots and manifest. No Meshy generations have run yet.

## On the branch (`grok/game-production-002`)
| Commit | Content | Status |
|---|---|---|
| 5808e32 | RULES.md + HANDOFF-DOT.md | plan |
| 5dd18f2 | Lane 07 Act 1, Lane 08 wave 1 | usable text and data |
| d66599b | Lane 01 kit, Lane 06 HUD wave 1 | 01 superseded; 06 usable |
| 375eb8b | Lane 08 wave 2 (replay tutorials, tips) | usable |
| 4fe04d7 | Lane 04 wave 1 fleet | superseded art; pivots reusable |
| b656c0a | Lane 07 full campaign, 26 missions | usable, not playtested |
| 51394c1 | Lane 08 wave 3 codex | usable |
| (this commit) | this handoff, concepts, WIP exemplars, Lane 07 extras and cinematics, Lane 08 ui-copy | see below |

## Usable non-art work (writing, data, UI)
- **Lane 07 campaign** (Content Bot): 26 missions, Acts 1–5, 10→1,000 MW, 547 lines, validator 0 errors. It runs as a separate Lantern Yard storyline that unlocks after 022B M01/M02. Extras: 121 barks across 7 triggers, 26 briefing cards, 13 ICON_KEYS, 10 lore entries. Cinematics: Act 1 intro storyboard exemplar (8 shots, 36 s, existing cms/cast assets only) plus shots.json. The 10-sequence batch is archived and was not synced.
- **Lane 08 tutorial** (BlogBot): 16 steps (first raid at about 2:30), XP curve, 27+27 talents, replay tutorials and tips, codex (28 equipment entries, 19 bestiary, 6 site machines, 31 achievements, 13 lore). ui-copy: polished main menu and career select exemplar. loading-tips.js and mission-select.js were made before the halt and are unapproved.
- **Lane 06 HUD** (UX bot): .tdhud- kit, waves 1–2 (vignettes, hit arc, contract and objective dialogs, pause and character panel, touch skin that restyles 022A #touch). The inventory move was taken off M. **Open:** X conflicts with the game's missions/salvage key. The wave 2 code is on Absolute Boss's computer and not yet on the branch.

## WIP exemplars (`grok-swarm/handoff/wip-exemplars/`), all INCOMPLETE and none approved
- 01 wall bay: STATUS.md only, with staged Poly Haven CC0 source list and the live lighting values from rampage.js.
- 02 42U rack: partial PBR textures from Poly Haven CC0 sources, plus make_textures.py.
- 03 chiller: 5 texture maps (atlas and decals), no GLB.
- 04 Breacher dozer: Poly Haven CC0 PBR textures and livery, no GLB.
- 06 pause/character panel: draft exemplar.html/css plus real live-game frames at 1440×900 and 390×844.
- 05 VFX impact: not started.

## Concepts for the Meshy step (`grok-swarm/handoff/concepts/`)
- `breacher-dozer-model-ref.jpg`: clean 3/4 view on a plain background, ready for image-to-3D.
- `server-rack-42u-model-ref.jpg`: same.
- `breacher-dozer-key-art.jpg`: mood and key art only.
- Chiller and wall-bay concepts were not generated before the pause.
All three are original images generated with Grok Bot's image tool, and none is a game asset yet.

## Engine work needed (Claude), proposed
Mission runner for Lane 07 (with a separate filename from the existing missions.js, and save logic that keeps unknown mission ids); 90-unit save cap versus 16 later missions (needs higher output per unit or site consolidation); rival campuses that can become active again; enemy and loot spawns scaled per career path; AGI finale objective; tutorial overlay and done flag; Replay entry and Skip; tip display; bark playback hooks; codex and achievements screen (UX bot skins it, Claude wires it); kill counters per enemy type; career select and mission-select screens.

## Open questions for Dot
1. Fable's written visual direction or style guide. None was available, so the live game's look stood in for it.
2. Units: 1 unit = 1 m assumed.
3. Does Fable want final PBR from the swarm or only geometry?
4. Where should campaign and tutorial data land in cms/rampage?
5. Antigravity's rig joint naming convention.
6. The X key conflict for the HUD inventory.

## Rules carried forward
No push to main, no deploy, no paid extras beyond John's existing subscriptions, no edits to Fable's or Antigravity's active files, no real-world targeting or weapon construction, and save compatibility and all existing modes preserved.
