# Lane 7 · Campaign missions and dialogue · Total Demolition · waves 1 and 2

Base commit: 975581a (jcali0351/onlydatacenters main)

Twenty-six complete missions across five acts (10–1,000 MW) and four original characters, written as an additional Lantern Yard story for the GAME-022B contract board. Additive only; rollback by deleting this folder.

## Files

| File | Contents | Owner | Integration hook |
|---|---|---|---|
| `missions.js` | ES module exporting `MISSIONS`, `CHARACTERS`, `ACTS`, and `resolveMission()` | Claude (missions), Gemini (cinematic beats) | Add to the GAME-022B contract board under a different filename (suggested `lane07-campaign.js`), because the game already has `missions.js`; pass `mission.beats` to the Gemini cinematics pipeline |
| `script.md` | Readable screenplay generated from `missions.js`: bios, act outline, briefings, beats, dialogue and branches | Gemini, Claude | Reference for recording and cinematics; `missions.js` is the source of truth |
| `preview.html` | Standalone mission, branch and cinematic-beat browser with a simple blockout scene | Review; Antigravity for camera reference | Serve the project root over HTTP and open `/lanes/07-campaign/preview.html`. Optional query: `?mission=a1m3&branch=security&beat=midpoint` |
| `preview.png` | 1280×900 screenshot of the preview | Review | Preview evidence only; not a game texture |
| `validate.mjs` | Node validation of fields, unique IDs, speakers, dialogue length, dependencies and both branches | Claude | Run `node validate.mjs` in this folder |
| `MANIFEST.md` | This file | Claude, Gemini | — |

**Budgets:** Game content is text only: 0 triangles and 0 game textures. `preview.html` is a standalone review page using primitive geometry and one InstancedMesh, well under 3,000 triangles per object, with no texture files. The 1280×900 PNG is a screenshot, not an asset texture.

**Licenses:** All writing, code and preview geometry are original. No third-party assets are included, so no LICENSES.md is needed. The preview loads the project's existing `../../live/three.module.min.js`.

## Import

```js
import { MISSIONS, CHARACTERS, ACTS, resolveMission } from "./lanes/07-campaign/missions.js";

const mission = MISSIONS.find(m => m.id === "a1m1");
const playable = resolveMission(mission, "engineer"); // or "security"
// playable.objectives and playable.dialogue are the chosen path's content.
```

Adjust the relative path to wherever Claude places the file. The proposed location from HANDOFF-DOT.md is a data module imported by `campaign.js`. The data module has no dependencies.

## Mission counts

| Act | Title | Scale | Written missions |
|---|---|---|---|
| 1 | Lights On at Lantern Yard | 10–30 MW | 6 |
| 2 | Forms in Triplicate | 30–100 MW | 5 |
| 3 | Big Bolts, Bigger Problems | 100–250 MW | 5 |
| 4 | Neighborhood Expansion | 250–500 MW | 5 |
| 5 | One Gigawatt, Please | 500–1000 MW | 5 |
| | **Total** | | **26** |

Act 1: `a1m1` Welcome to the Yard (10 MW), `a1m2` Something Smells Toasty (12 MW), `a1m3` Unauthorized Encore (16 MW), `a1m4` Clearance Sale (20 MW), `a1m5` Uninvited Critics (24 MW), `a1m6` The Overlord's Curtain Call (30 MW).

Act 2: `a2m1` Triplicate Trouble (40 MW), `a2m2` Please Take a Number (55 MW), `a2m3` Cooling by Committee (70 MW), `a2m4` Demolition Permit Pending (85 MW), `a2m5` The Hundred-Megawatt Hearing (100 MW).

Act 3: `a3m1` Scrap Happens (130 MW), `a3m2` Who Let the Hounds Out (160 MW), `a3m3` Airbound Audition (190 MW), `a3m4` Hot Under the Bolts (220 MW), `a3m5` The Director Gets Directed (250 MW).

Act 4: `a4m1` A Very Reluctant Guest (300 MW), `a4m2` Back to Backlot (350 MW), `a4m3` Room for an Expansion (400 MW), `a4m4` Blueprints and Blue Tape (450 MW), `a4m5` Half a Gigawatt (500 MW).

Act 5: `a5m1` Sharing the Spotlight (600 MW), `a5m2` The Tempting Offer (700 MW), `a5m3` Clearing the Southern Road (800 MW), `a5m4` Overlord's Closing Night (900 MW), `a5m5` One Gigawatt, Please (1000 MW).

## GAME-022B and existing campaign

Read-only sources: `cms/rampage/` and `releases/ODC-GAME-022B-missions.zip` at the base commit. The pack's `mission-data.js` defines M01–M10 (Cold Start through Stray Signal). Its runtime makes M01 Cold Start and M02 Thermal Debt playable; M03–M10 are listed for later.

- **Mission overlap:** My Act 1 opening missions, `a1m1` and `a1m2`, overlap thematically with M01 Cold Start (bringing the first 10 MW online) and M02 Thermal Debt (cooling trouble). Later pack missions are also expansion milestones toward a larger campus. I kept all existing missions and adapted this campaign as a separate Lantern Yard contract series. `a1m1` now requires M01 and M02, and its briefing says Brick hired the player after those jobs. M02 may be skipped, which the existing ledger already accepts for prerequisites. `a1m2` is framed as a later fault in Lantern Yard's newly installed equipment. Every following mission requires the previous Lane 7 mission. No Lane 7 mission grants the pack's unique unlocks.
- **Character overlap:** No names overlap with Director Mara Vance, Chief Elena Rostova, Kaelen Voss, or Unit 7-K "Bramble". Brick and Marn have leadership roles similar to Mara and Elena, so Brick's bio now establishes Lantern Yard as independent of Mara's site. My four characters remain the only speakers here.
- **Integration hook:** Add these missions to the existing GAME-022B contract board and store progress in `mission_ext` under `checkpoint.v2`, alongside existing progress. The exported `INTEGRATION` object records this. Claude must map this module's schema to the pack's shared/Engineer/Security objective format, or extend the runtime to read this schema.
- **Save warning:** The existing ledger filters saved completed, skipped and claimed IDs to those in its own mission list. Claude must register the new IDs there or store them separately while preserving unknown mission IDs; otherwise new progress would be dropped.
- **Filename:** Do not overwrite the game's existing `missions.js`. Install this module as `lane07-campaign.js` or another distinct name.
- **Dozer decal:** The `a1m4` reward unlock `dozer-decals-lantern` is **owned by Lane 5**. Lane 7 only references the ID, marks `rewards.unlockOwner` as `Lane 5`, and does not define or supply its asset.

## Unit save cap

The existing campaign saves at most 90 built units (`campaign.js` recall and `saves.js`). Current units provide 2 MW per server pod and 4 MW per generator or cooling unit, plus 4 MW from the two halls. Acts 2–5 therefore propose `unitOutput`:

| Act | Server pod | Generator | Cooling unit |
|---|---|---|---|
| 2 | 5 MW | 10 MW | 10 MW |
| 3 | 15 MW | 30 MW | 30 MW |
| 4 | 25 MW | 50 MW | 50 MW |
| 5 | 50 MW | 100 MW | 100 MW |

Each Act 2–5 mission has a `unitBudget`. Before the mission, consolidate the site into its compact `startUnits` layout, which represents the previous mission's capacity at the current tier (rounded up, so it may be slightly higher). Use the mission's `unitOutput` for both existing and newly built units during that mission. Remove leftover defensive units during this between-mission consolidation. Block any additional build that would exceed 90 units. Demolition missions leave the home site unchanged; their higher `scale` is the expansion granted afterward.

The planned maximum below is the larger of the two branches and conservatively adds every requested build to the starting layout. The baseline is the approximate number needed at current engine output, including the larger branch's defensive builds. **16 missions are flagged with `capNote` in `missions.js`**: they would exceed 90 units without the proposed changes. With those changes, all 20 later missions stay within the cap.

| Mission | MW | Current-engine estimate | Planned with proposed output | Flag |
|---|---:|---:|---:|---|
| a2m1 | 40 | 39 | 19 | — |
| a2m2 | 55 | 55 | 26 | — |
| a2m3 | 70 | 67 | 29 | — |
| a2m4 | 85 | 83 | 28 | — |
| a2m5 | 100 | 96 | 40 | **capNote** |
| a3m1 | 130 | 127 | 20 | **capNote** |
| a3m2 | 160 | 161 | 28 | **capNote** |
| a3m3 | 190 | 189 | 29 | **capNote** |
| a3m4 | 220 | 216 | 32 | **capNote** |
| a3m5 | 250 | 251 | 39 | **capNote** |
| a4m1 | 300 | 296 | 25 | **capNote** |
| a4m2 | 350 | 347 | 28 | **capNote** |
| a4m3 | 400 | 396 | 28 | **capNote** |
| a4m4 | 450 | 447 | 36 | **capNote** |
| a4m5 | 500 | 498 | 44 | **capNote** |
| a5m1 | 600 | 599 | 27 | **capNote** |
| a5m2 | 700 | 696 | 28 | **capNote** |
| a5m3 | 800 | 796 | 28 | **capNote** |
| a5m4 | 900 | 898 | 38 | **capNote** |
| a5m5 | 1000 | 1000 | 44 | **capNote** |

## Schema

- **CHARACTERS:** `{id, name, role, voice, bio, color}`. Dialogue `speaker` values match character `id`.
- **ACTS:** `{id, title, scale:{min,max,label}, arc, status, missions}`. `status` is `complete` or `outlined`; `missions` lists mission IDs.
- **MISSIONS:** `{id, act, title, scale, mode, startCash?, requires, unitOutput?, unitBudget?, capNote?, packNote?, briefing, objectives, failStates, rewards, branch, beats, dialogue}`.
  - `act` matches an ACTS id. `scale` is a number in MW. `mode` is the existing `camp` or `demo` mode.
  - `startCash`: proposed minimum campaign cash to give the player at the start of that mission. Top up existing cash to this amount rather than replacing a larger balance.
- **objectives[]:** `{id, type, text, target, count, ...}`. Objectives are concurrent unless `after` lists objective IDs that must finish first. A mission completes when every resolved objective is done.
  - `build`: build `count` new units during this mission. `target` is a TOOLS id: `pod`, `cool`, `power`, `sentry`, `wall`.
  - `capacity`: `camp.state.served` reaches `count` MW.
  - `repair`: fix `count` faults with the repair torch (`target: "fault"`).
  - `uptime`: keep uptime strictly above `threshold` for `count` continuous seconds.
  - `raid`: clear `count` mission raids. `encounter` gives the sending rival id and the enemy types to draw from. `encounterRef` reuses the raid started by another objective instead of starting a new one.
  - `defeat`: defeat `count` enemies of `target` type, or of any type in `targets`. `any` means any enemy. In a raid, only count enemies from mission encounters; `a1m4` counts any enemy in Demolition Day.
  - `collect`: pick up `count` dropped loot items.
  - `drive`: be driving `target`: `dozer`, `heli` (helicopter) or `ifv` (armored vehicle). Demolition Day starts the player in the dozer, so this completes immediately there.
  - `destroy`: flatten `count` buildings (`target: "building"`, `method: "dozer"`) or destroy a rival `core`.
  - `score`: reach `count` dollars of demolition damage.
  - `capture`: take over the rival by clearing its guards and standing in its yard ring.
  - `defeat_rival`: defeat or capture the rival by any existing method.
  - `rival`: existing RIVALS id: 0 Bureau Nine Cloud, 1 Overlord Systems, 2 Backlot Compute.
  - `agi`: complete the existing player AGI race; `count` is 100 percent. Used only in `a5m5`.
- **failStates[]:** `{id, type, text, seconds?, threshold?, count?}`. Types: `time_limit`, `uptime_zero`, `player_downs`, `halls_down`, `dozer_destroyed`, `rival_agi`. Timers should run only during active play.
- **rewards:** `{cash, xp, crates, unlock}`. `crates` uses existing supply crates. `unlock` is null or a proposed unlock id.
- **branch:** `{engineer, security}`, each `{objective, extraObjectives?, dialogue, reward}`. The branch objective replaces the base objective named by `replaces`; if `replaces` is absent, it is an additional objective. `resolveMission()` remaps dependencies and dialogue triggers to the replacement. Branch rewards add to the base reward and contain `{cash, xp, engineerPoints, securityPoints}`.
- **beats[]:** `{id, at, shot, description, lines:[{speaker,line}]}`. `at` is `intro`, `midpoint`, `outro` or `onFail`. HANDOFF-DOT.md does not define a beat format, so this uses the format requested for this lane. `shot` and `description` hold staging; spoken lines contain no stage directions.
- **dialogue[]:** `{speaker, line, trigger}`. Triggers: `start`, `midpoint`, `complete`, `fail`, `raidWarning`, `raidStart`, `objective:<id>`, `branchStart`, `branchComplete`. Cinematic lines live only in `beats`, so they are not repeated as gameplay dialogue.

## Assumptions and integration needs

The objectives use existing game mechanics: Engineer tools (repair torch, server pods, cooling units, generators, sentry guns, barriers), uptime, faults, raids, loot, the dozer, Demolition Day, rival cores and rival takeover, and the Overlord boss. Mechanics were checked against `live/rampage.js` and read-only copies of the public `campaign.js`, `rivals.js` and `loot.js`, because those modules were not included in `live/`. No objective depends on another lane's new assets.

The following mission framework does **not** exist yet in the current game and is assumed:

1. **Mission runner and branches.** Claude needs to track objectives, select a branch before each mission, grant mission rewards and save mission progress. The chosen branch sets the starting loadout; the player can still switch between Engineer and Security with Q, since every path needs both building and fighting.
2. **Mission failure.** The current open campaign mostly patches the player up and continues. Mission timers, knockdown limits and blackout failure in campaign mode need new handling. On failure, restore the site and cash to the mission-start checkpoint so retrying doesn't duplicate purchases or rewards.
3. **Scripted encounters.** The runner must suppress unrelated automatic raids during a mission (or fold them into these encounters), stage the listed enemies, and guarantee enough enemies and loot for each count. In `a1m3`, spawn the raid when its prerequisites are met, after a short raid warning.
4. **Scripted faults.** `a1m2` needs at least three faults (four on the Engineer path). Natural faults occur every 26–48 seconds outside raids; the runner should create faults sooner so the timing works.
5. **Starting sites.** Each mission should begin with the home site near the previous mission's capacity. `a1m1` uses the existing starting site at 8 MW. Completing `a1m4` grants an off-screen expansion to 20 MW. The runner should prepare a balanced site if a player starts a later mission directly.
6. **Demolition Day changes.** `a1m4` ends early when objectives are met, instead of only when the 180-second clock expires. It needs to award campaign cash, which Demolition Day doesn't currently do. For `dozer` destruction credits, count buildings whose final collapse follows dozer damage; Claude may instead count any building the player flattens in the dozer.
7. **Rival resets.** Before `a1m5`, Backlot Compute must be active and uncaptured. Rival progress by other rivals may trigger `rival_agi`; Claude may pause the AGI race during missions.
8. **Cinematics and characters.** Cinematic playback, subtitle queueing, voice output and character models are not included. Midpoint beats trigger at the first completed objective in the second half of a mission, or when the player reaches Backlot Compute in `a1m5`, or when the first robot raid is cleared in `a1m6`; Gemini and Claude should choose exact timing.
9. **Unlocks.** `dozer-decals-lantern` is a proposed cosmetic with no asset attached. `act-2` marks the next act as available.
10. **Setting.** Puddlewick and Lantern Yard are new fictional names for the existing town and player site. The three rival companies are the game's existing fictional rivals.

## Additional assumptions for Acts 2–5

1. **Higher-capacity equipment and consolidation.** The existing engine does not apply the proposed `unitOutput` values or reset a site between missions. Prices remain the existing tool prices in the proposed balance; Claude should tune them.
2. **Rival availability.** Rival campuses must be reset to active before `a2m5` (Bureau Nine), `a4m2` (Backlot Compute), `a4m4` (Bureau Nine), and `a5m4` (Overlord Systems). Backlot may already have been captured in Act 1; the story treats Overlord as having retaken it. Captured rival income should be paused or adjusted during missions if it unbalances progression.
3. **Encounter guarantees.** Each campaign mission must spawn enough of every requested enemy type and enough loot for both branches. This includes early combat objectives that can begin before the main raid (`a2m2`, `a3m4`, `a5m2`); use a small opening encounter or allow those counts to accumulate during the later raid.
4. **Vehicles and demolition.** The helicopter and armored vehicle must be available at the yard. Demolition Day missions end when their objectives are complete and award the stated campaign progression afterward, as assumed for `a1m4`.
5. **Final AGI.** In `a5m5`, the final objective uses the existing AGI progress. Because normal AGI progress grows slowly and the current game can end the campaign as soon as AGI reaches 100%, Claude should scale or set the final progress for this objective and let the mission runner control the ending. Competing rivals' AGI race should be paused or timed so a rival does not win during unrelated missions.
6. **Branch-neutral story.** Outros work whether the player captured a rival or destroyed its core. Vesper appears only as a voice and in cinematics; no new playable companion behavior is required.
7. **Unlocks.** `act-2` through `act-5` and `campaign-complete` are progression identifiers only.
## Open questions for other lanes

- **Claude:** Where should the data module land, and should these missions replace or sit alongside the existing open campaign contracts? How should missions interact with existing saves?
- **Claude:** Will you implement the proposed per-act `unitOutput` and between-mission consolidation to respect the 90-unit save cap?
- **Claude:** Are the reward amounts, starting cash, time limits and the `a1m4` $3,000,000 damage target balanced? They haven't been playtested.
- **Gemini:** Is this beat format acceptable, or should beats add duration, camera coordinates or reference-image fields? Who designs the four characters?
- **Antigravity:** Should cinematic beats map to the same camera-hint structure used by lane 8?
- **Lane 8 (tutorial):** Should the tutorial run before `a1m1` or overlay it? Align XP rewards and Engineer/Security points with lane 8's progression.
- **Lane 4 and Lane 6:** Should later waves use the new robot and vehicle names, and will the HUD show campaign mission objectives?
- **Lane 5:** Lane 5 owns the `dozer-decals-lantern` cosmetic. Please confirm when that asset is available.

## Extras

`extras/` contains additional campaign text and its documentation. See `extras/README.md` for usage. All extras are original text with no geometry or textures.

| File | Description |
|---|---|
| `extras/` | Folder for supplementary barks, briefing cards and codex lore. |
| `extras/barks.js` | 121 short combat and ambient lines for the four main characters and the Overlord, across seven triggers, with act ranges for Vesper. |
| `extras/briefings.js` | Briefing cards for all 26 missions, with objective icon keys and a recommended career, plus the exported `ICON_KEYS`. |
| `extras/codex-lore.js` | 10 lore entries matching the current `LORE` format of Lane 8's codex, including `linkSections`. |
| `extras/validate-extras.mjs` | Validator for the extras; run `node extras/validate-extras.mjs`. |
| `extras/README.md` | Usage notes and data formats for the extras. |

## Cinematics

`cinematics/` contains a single Act 1 intro exemplar for Gemini/Flow: 8 shots, 36 seconds, using only game assets from `cms/cast/` at `975581a`.

| File | Description |
|---|---|
| `cinematics/act1-intro-storyboard.md` | Director's shot list for the Act 1 intro, including the header, camera, timing, lighting, sound and dialogue references. |
| `cinematics/shots.json` | Machine-readable version of that single sequence; each shot's `assets[]` contains exact `cms/cast/` paths. |
| `cinematics/cast-listing.json` | Saved listing of `cms/cast/` in `jcali0351/onlydatacenters` at `975581a`. |
| `cinematics/validate-shots.mjs` | Validator for JSON, timing continuity, dialogue references and cast asset paths; run `node cinematics/validate-shots.mjs`. |
| `cinematics/_archive-batch/` | **SUPERSEDED — do not sync.** Archived 10-sequence batch and its supporting files, retained only for reference. |

The previous 10-sequence storyboard batch is archived and superseded. **No further cinematics batches until John approves.**

## Integration needs (engine / Lane 6)

### Bark-playback hook (engine, Claude)

Add one shared function such as `playBark(trigger)`. It should choose a speaker, call `getBarks(character, trigger, currentAct)` from `extras/barks.js`, avoid repeating the previous line, and send the result to subtitles and voice presentation (`voice-bridge.mjs`). Use a cooldown per trigger and suppress barks while paused or during cinematics. Only play Overlord barks when the Overlord or Overlord Systems is present. The call sites below are from the base commit `975581a`; the same events exist in `live/rampage.js`.

| Trigger | Proposed call site |
|---|---|
| `raidStart` | `cms/rampage/campaign.js`, in `raid(dt)` where `s.raid={...}` is created and the raid alarm sounds; also `stepWaves()` in `rampage.js` when a new wave starts, and the future mission runner when it starts a scripted raid. |
| `lowPower` | `cms/rampage/campaign.js`, after `tally()` in `operate()`, when `s.limit` changes to `"power"` (trigger on the transition only). |
| `fault` | `cms/rampage/campaign.js`, where a natural fault sets `u.fault=pick(FAULTS[u.kind])`, and where `blast()` creates a damage fault; also scripted mission faults. |
| `unitDestroyed` | `cms/rampage/campaign.js`, `drop(u,bang)`, only when `bang` is true; don't play when the player removes a unit with the Remove tool. |
| `rivalSpotted` | `cms/rampage/rivals.js`, `defend(q,dt)`, in the branch `if(!q.seen||clock-q.seen>40)` that announces the rival campus. Use Overlord's line "YOU ARE ENTERING OVERLORD TERRITORY." only at Overlord Systems. |
| `levelUp` | `cms/rampage/rampage.js`, `levelUp(n)`, after the level toast. |
| `idle` | `cms/rampage/rampage.js` frame loop, or alongside `voiceAmbient()` in `voice-bridge.mjs`, when the game is running, no raid is active and the player has been idle; limit to an infrequent interval. |

### ICON_KEYS to HUD art (Lane 6)

`extras/briefings.js` exports 13 logical icon keys. Lane 6 should map each key to existing artwork in `lanes/06-hud/assets/` or create dedicated art. The suggested mappings below reuse existing icons; pairs marked as shared should get distinct art if the HUD wants every objective to look different.

| ICON_KEYS | Objective type | Suggested Lane 6 asset | Status |
|---|---|---|---|
| `icon-build` | `build` | `icon-hammer.svg` | Direct match |
| `icon-capacity` | `capacity` | `icon-power.svg` | Direct match |
| `icon-repair` | `repair` | `icon-wrench.svg` | Direct match |
| `icon-uptime` | `uptime` | `icon-uptime.svg` | Direct match |
| `icon-raid` | `raid` | `wave2-shield.svg` | Direct match |
| `icon-collect` | `collect` | `icon-crate.svg` | Direct match |
| `icon-defeat` | `defeat` | `wave2-hit-arc.svg` | Approximate; dedicated combat icon preferred |
| `icon-drive` | `drive` | `wave2-wheel.svg` | Direct match; `icon-dozer.svg` can be used for dozer-only objectives |
| `icon-destroy` | `destroy` | `icon-dozer.svg` | Approximate; shared with the dozer alternative for driving |
| `icon-score` | `score` | `emblem-demolition.svg` | Approximate |
| `icon-defeat_rival` | `defeat_rival` | `icon-core.svg` | Shared with `icon-capture`; dedicated icon preferred |
| `icon-capture` | `capture` | `icon-core.svg` | Shared with `icon-defeat_rival`; `icon-check.svg` is an alternative |
| `icon-agi` | `agi` | `icon-pulse.svg` | Approximate; dedicated AGI icon preferred |


## Notes on RULES.md

This package includes the preview and PNG required by rule 6. No one was contacted from this lane; this report returns to the parent for Absolute Boss. Wave 2 adds Acts 2–5 to the same files, as requested for this lane. The handoff describes wave 2 as having no file overlap; in this case the campaign, script and manifest are unified files, so they were updated together. The coordinator will sync this lane folder; Lane 7 has not committed or pushed anything.
