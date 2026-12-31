# Lane 8 · Wave 3 · In-game codex · Total Demolition

Base commit: `975581a` (`975581a0bbe0a194697ea94824be14c974aa3249`, main, github.com/jcali0351/onlydatacenters), engine source `cms/rampage/`. Read from a read-only shallow clone in /tmp.
Writes: only this folder, `lanes/08-tutorial/codex/`. No engine, lane, repo or release edits. Rollback: delete this folder.

## Files

| File | Contents | Owner |
|---|---|---|
| `codex.js` | `EQUIPMENT`, `BESTIARY`, `ACHIEVEMENTS`, `LORE` data | Claude (campaign/saves), UX bot for a codex screen |
| `codex-tooltips.js` | `CODEX_TOOLTIPS` keyed by id; every equipment, bestiary and achievement entry has `tooltip` | Claude |
| `preview.html` | Optional standalone browser of the four sections (no network; plain ES modules) | Review |
| `preview-codex.png` | Screenshot of preview.html, equipment tab | Review |
| `MANIFEST.md` | This file | Review |

## Counts
- Equipment: 28 (Lane 1: 9, Lane 2: 13, Lane 3: 6).
- Bestiary: 25 (Lane 4: 6, engine enemies: 19).
- Achievements: 31 (3 hidden, 2 PROPOSED).
- Lore: 13 blurbs, 54 links, all resolved; every equipment and bestiary id is linked from at least one blurb.
- Tooltips: 84.

## Lanes present or missing
| Lane | Status | Used for |
|---|---|---|
| 01-arch-kit | Present, MANIFEST.md present | 9 piece ids from its manifest |
| 02-server-hall | Present, **MANIFEST.md missing** | 13 ids from `server-hall.js` `ASSET_IDS`, flagged placeholder |
| 03-cooling-plant | Present, **MANIFEST.md missing** | 6 ids from `cooling-plant-kit.js` `ASSETS`, flagged placeholder |
| 04-robots-vehicles | Present, MANIFEST.md present | 6 asset ids and names |
| 07-campaign | Present | Tone for lore |

## Equipment ids by lane
- 01-arch-kit (manifest): `wall_solid`, `wall_window`, `wall_door`, `roof_panel`, `column`, `stairs`, `catwalk`, `rail`, `loading_dock`. Stats: footprint/size from the manifest snap table.
- 02-server-hall (module, placeholder): `rack42_open`, `rack42_closed`, `containment_end_door`, `containment_roof_panel`, `containment_blanking_panel`, `cable_tray_straight`, `cable_tray_corner`, `cable_tray_drop`, `pdu_rack`, `pdu_floor`, `crah`, `floor_tile_solid`, `floor_tile_perforated`. No stats listed.
- 03-cooling-plant (module, placeholder): `chiller`, `cooling_tower`, `generator`, `transformer`, `switchgear`, `substation_fence`. Descriptions and dimensions from the module. Lane 3's fictional brand labels are left out.

## Placeholders
- All 19 Lane 2 and Lane 3 equipment entries have `placeholder: true` and a `placeholderReason`, because those lanes have no MANIFEST.md yet. The ids are the lanes' own module ids, so confirming them against the manifests later should only need the flag removed if they match.
- No bestiary placeholders: Lane 4 has landed with names.

## Bestiary
- Lane 4 (manifest ids and names): `maintenance-drone` ODC-MD04 Spark, `security-sentry` ODC-SS09 Vigil, `heavy-loader` ODC-HL22 Atlas, `dozer` ODC-DZ80 Breacher, `utility-truck` ODC-UT45 Rigmaster, `hover-carrier` ODC-HC60 Stratos. Lane 4's robots and vehicles are site machines, not enemies.
- Engine enemies, ids `engine-<type>`, types from `rampage.js` `HPS`/`BOT`/`HUMAN`/`FLY`/`PETS` and `gear.js` `BOUNTY`: raider, rioter, rusher, rocketeer, pyro, agent, drone, bomber, marksman, riot, robot, gunner, sprinter, scrap, stalker, hound, mite, boss, tank. The engine has no display names for most types, so the name is the capitalised type; boss is "Overlord" (`rampage.js` `say("Overlord destroyed")`). The tank's boss-bar label uses a word from an existing film franchise, so the codex calls it "Tank".
- Factions from `rivals.js` crews: Backlot Compute, Bureau Nine Cloud, Overlord Systems.

## Achievements and engine sources
Each achievement trigger cites its source in `trigger.source`. Record counters are `gear.state.record.<key>`, defined in `gear.js` `RECORD` and raised by `note(k)`.

| Achievement ids | Trigger source |
|---|---|
| ach-first-build, ach-builder, ach-master-builder | `campaign.js` `note("built")` |
| ach-first-fix, ach-fixer | `campaign.js` `note("fixed")` |
| ach-panel | `campaign.js` `note("panels")` |
| ach-first-contract, ach-contracts | `campaign.js` `note("jobs")` |
| ach-mw-10, ach-mw-30, ach-mw-100 | `campaign.js` `gear.state.record.peak` (Most MW served) |
| ach-earned | `campaign.js` `note("earned", n)` |
| ach-time | `campaign.js` `note("time")` (minutes on site) |
| ach-takeover | `rivals.js` `note("taken")` |
| ach-rival-down | `rivals.js` `note("rivals")` |
| ach-first-raid, ach-raids | `campaign.js` `note("raids")` |
| ach-first-kill, ach-kills-100, ach-kills-500 | `gear.js` `drops()` `c.record.kills++` |
| ach-crits, ach-hits | `rampage.js` `note("crits")`, `note("hits")` |
| ach-loot | `gear.js` `take()` `c.record.loot++` |
| ach-level-5, ach-level-10, ach-level-30 | `gear.js` `gain()`, `gear.state.level` |
| ach-cold-start, ach-thermal-debt | `missions.js` ledger `completed_ids` (M01, M02) |
| ach-legendary (hidden) | `gear.js` `take()` `c.found[it.r]++`, `RARITY[4]` Legendary |
| ach-overlord, ach-tank (hidden) | PROPOSED: kills by enemy type are not counted anywhere saved; only `say("Overlord destroyed")` / `say("Tank destroyed")` mark them |

## PROPOSED engine needs
- A codex screen and an achievements list in the UI.
- Saved achievement state per character (unlocked ids, progress).
- Per-enemy-type kill counters for ach-overlord and ach-tank.
- Hooks that notice record changes, level ups and mission completion, to show unlock notices.

## Lore tone
Lane 7 is present. The lore uses its Lantern Yard / Puddlewick setting and its characters' voices: Brick's bluntness, Tavi's habit of naming machines, Marn's deadpan and Vesper's theatrical raiders. All text is original.

## Validation
- `node --check` passes for codex.js and codex-tooltips.js.
- 97 ids across the four sections, all unique.
- All 9 Lane 1 piece ids appear in its manifest; all 19 Lane 2/3 entries are flagged placeholder.
- Lane 4 ids and names match its manifest; all 19 engine enemy types are covered.
- All 54 lore links resolve.
- Every achievement trigger cites a real engine symbol, except the 2 flagged PROPOSED.
- All required fields are present; all 84 tooltip references resolve.
- preview.html renders in headless Chrome with no console errors.

## Open questions
- When will Lanes 2 and 3 add MANIFEST.md, and will their ids match the module ids used here?
- Should Lane 4's site machines sit in the bestiary, or in a separate "machines" section?
- Should achievements be per character (as assumed for tutorial progress) or per browser?
- Who builds the codex screen: Claude or UX bot (Lane 6)?
