# Lane 7 · Campaign missions and dialogue · Total Demolition · wave 1

Six complete Act 1 missions (10–30 MW), four original characters, and an outline of Acts 2–5 leading to a 1,000 MW campus. Additive only; rollback by deleting this folder.

## Files

| File | Contents | Owner | Integration hook |
|---|---|---|---|
| `missions.js` | ES module exporting `MISSIONS`, `CHARACTERS`, `ACTS`, and `resolveMission()` | Claude (missions), Gemini (cinematic beats) | Import into `campaign.js`; pass `mission.beats` to the Gemini cinematics pipeline |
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
| 2 | Forms in Triplicate | 30–100 MW | 0 (outlined) |
| 3 | Big Bolts, Bigger Problems | 100–250 MW | 0 (outlined) |
| 4 | Neighborhood Expansion | 250–500 MW | 0 (outlined) |
| 5 | One Gigawatt, Please | 500–1000 MW | 0 (outlined) |

Act 1: `a1m1` Welcome to the Yard (10 MW), `a1m2` Something Smells Toasty (12), `a1m3` Unauthorized Encore (16), `a1m4` Clearance Sale (20), `a1m5` Uninvited Critics (24), `a1m6` The Overlord's Curtain Call (30).

## Schema

- **CHARACTERS:** `{id, name, role, voice, bio, color}`. Dialogue `speaker` values match character `id`.
- **ACTS:** `{id, title, scale:{min,max,label}, arc, status, missions}`. `status` is `complete` or `outlined`; `missions` lists mission IDs.
- **MISSIONS:** `{id, act, title, scale, mode, startCash?, briefing, objectives, failStates, rewards, branch, beats, dialogue}`.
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
  - `drive`: be driving `target` (the dozer). Demolition Day starts the player in the dozer, so this completes immediately there.
  - `destroy`: flatten `count` buildings (`target: "building"`, `method: "dozer"`) or destroy a rival `core`.
  - `score`: reach `count` dollars of demolition damage.
  - `capture`: take over the rival by clearing its guards and standing in its yard ring.
  - `defeat_rival`: defeat or capture the rival by any existing method.
  - `rival`: existing RIVALS id: 0 Bureau Nine Cloud, 1 Overlord Systems, 2 Backlot Compute.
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

## Open questions for other lanes

- **Claude:** Where should the data module land, and should these missions replace or sit alongside the existing open campaign contracts? How should missions interact with existing saves?
- **Claude:** Can the campaign support later acts? Current saves keep at most 90 built units, which isn't enough for hundreds of MW at +2 MW per server pod. Later acts need higher-capacity units or a capacity multiplier.
- **Claude:** Are the reward amounts, starting cash, time limits and the `a1m4` $3,000,000 damage target balanced? They haven't been playtested.
- **Gemini:** Is this beat format acceptable, or should beats add duration, camera coordinates or reference-image fields? Who designs the four characters?
- **Antigravity:** Should cinematic beats map to the same camera-hint structure used by lane 8?
- **Lane 8 (tutorial):** Should the tutorial run before `a1m1` or overlay it? Align XP rewards and Engineer/Security points with lane 8's progression.
- **Lane 4 and Lane 6:** Should later waves use the new robot and vehicle names, and will the HUD show campaign mission objectives?
- **Fable / Lane 1:** Can anyone make the `dozer-decals-lantern` cosmetic, or should that reward be removed?

## Notes on RULES.md

This package includes the preview and PNG required by rule 6. No one was contacted from this lane; this report returns to the parent for Absolute Boss. Following this lane's brief, only Act 1 is fully written, and the work stops here rather than continuing into wave 2.
