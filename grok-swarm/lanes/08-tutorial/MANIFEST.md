# Lane 8 · Interactive tutorial and progression · Total Demolition · wave 1

Owner to pull in: Claude (campaign.js / saves.js integration), Antigravity (camera beats).
Status: wave 1 content only. No engine edits, no repo/CMS changes, no deploys. Rollback: delete this folder (purely additive).

## Files

| File | What it is | Owner |
|---|---|---|
| `tutorial.js` | 16-step first-10-minutes Campaign tutorial (data) plus optional `createTutorialRunner` that only reads a snapshot the host passes in | Claude, Antigravity (camera hints) |
| `progression.js` | XP curve for levels 1–30 (formula + generated table), Engineer and Security skill trees, unlock table for tools, rooms and MW tiers | Claude |
| `tooltips.js` | Tooltip copy keyed by id (tutorial, tools, rooms, MW tiers, all 54 talents, progression) | Claude |
| `preview.html` | Standalone walkthrough: tutorial steps with a Next/Previous and touch toggle, XP curve chart and table, skill trees, unlocks, tooltips. Loads `../../live/three.module.min.js` for an XP bar chart | Review |
| `preview-tutorial.png` | Headless Chrome screenshot of preview.html (tutorial tab) | Review |
| `MANIFEST.md` | This file | Review |

Licenses: all original text and code. No third-party assets. Budgets: no geometry or textures shipped; preview uses one InstancedMesh of 30 boxes.

## Rules check
RULES.md adds requirements beyond the task brief, and RULES.md wins:
- Rule 6 asks for PNG preview renders: `preview-tutorial.png` is included.
- Rule 6 asks preview.html to load `../../live/three.module.min.js`: it does (XP bar chart).
- Rule 8 says report to Absolute Boss only and don't message John. Nothing was sent to anyone from this lane; the report goes back through the parent.
No other conflicts.

## Source of engine facts
`live/` on the box holds only rampage.js/.html/.css, three and rehearsal. The modules rampage.js imports (campaign.js, gear.js, panel.js) are not in the box copy, so they were read (read-only download to /tmp, nothing written outside this folder) from the public build at https://odcmatrix.com/studio/. If the live build differs from that public copy, recheck names.

Existing controls used (rampage.js, campaign.js):
- Desktop: WASD/arrows move, mouse look, click use/shoot, right click aim, 1-7 tools / 1-0 guns, wheel cycles, R turn (engineer) or reload, Q swap Engineer/Security (Campaign, on foot), V or E get in/out of vehicles, T first/third person, C / I / Tab character panel, Space jump on foot (dozer cannon while driving), Shift boost, P/Esc pause.
- Touch: left stick, Fire (drag on it to look), Jump, Gun (next tool/gun), View, Drive/Get out, Engineer/Security loadout buttons.
- Campaign: starts on foot as Engineer with $60K, two halls, two pods, one cooling unit, one generator. Tools: Repair torch, Server pod ($40K, +2 MW load), Cooling unit ($25K, 4 MW), Generator ($30K, 4 MW), Sentry gun ($35K), Barrier ($6K), Remove. First fault timer 28 s. First raid at about 150 s with a warning at 20 s. Contracts start with "Bring 10 MW online", then 16 MW and 30 MW.
- Levels: gear.js `need(l) = Math.round(120 + 40 * l ** 1.25)`, MAXLEVEL 100, each level gives 1 Security point and 1 Engineer point. Talents in gear.js TALENTS, tier opens at 5 points per tier in the branch.

## Integration (hook points, no engine edits made)
1. Claude: import `STEPS` from `lanes/08-tutorial/tutorial.js` (proposed landing place: a data module imported by campaign.js, per the handoff's open ask 3).
2. Build a snapshot each frame from existing state and pass it to `createTutorialRunner({ snapshot, onStep })`:
   `{ mode, run, touch, driving: __demo.state.driving, role: camp.state.role, tool: camp.state.tool, units: camp.state.units.length, served: camp.state.served, contract: camp.state.contract, raids: camp.state.raids, raid: camp.state.raid, nextRaid: camp.state.nextRaid, faults, level: gear.state.level, x, z, yaw, spin: camp.state.spin, view, panelOpen, talentRanks }`.
   `faults`, `view`, `panelOpen` and player `x/z/yaw` are not all exposed on `window.__demo`; reading them needs Claude's integration inside the modules.
3. Show `runner.promptFor(runner.current, touch)` in a tutorial overlay (PROPOSED, see below). The existing `#feed`/`say()` and `#tip` could show it without new UI.
4. Antigravity: each step has `camera: { shot, target, move, seconds, note }`. The handoff defines no camera hint format, so this shape is this lane's proposal.
5. Progression: the XP curve and trees mirror gear.js, so they are reference data unless Claude decides to replace the live values. Tooltip ids are referenced by `step.tooltip`, `node.tooltip` and `unlock.tooltip`.

## Content summary
- Tutorial: 16 steps. Two are interrupts (raid warning, raid defense) and one follow-up (back to tools). The turn step is skipped on touch because touch has no turn control.
- XP: `need(level) = Math.round(120 + 40 * level ** 1.25)`. Total XP to reach level 30: 39,528. Level 30 to 31 needs 2,928.
- Skill trees: Engineer 27 nodes (Infrastructure, Defense grid, Operations), Security 27 nodes (Assault, Bulwark, Operator).
- Unlocks: 7 tools, 3 rooms (Data hall A, Data hall B, Security office), 4 MW tiers (10, 16, 30, +10 per contract).

## PROPOSED (needs engine support)
- A tutorial overlay / prompt UI and a saved "tutorial done" flag.
- Panel open state readable by the tutorial (step t13 falls back to talent ranks or 30 s).
- Room unlocks: the live game has no room-building or room-unlock system. Rooms listed are the existing site buildings, all available from level 1.
- Level gates for tools, rooms or MW: none exist live. All unlocks are listed at level 1 with status "existing". Any gating by level would be new engine work.
- Camera hint format, if Antigravity wants a different one.

## Assumptions
- The tutorial targets Campaign mode, since that is where tools, roles, MW, contracts and raids exist.
- Time windows are approximate. The first raid comes at about 2:30, so the raid steps are interrupts rather than fixed times.
- The skill trees are the live talents, copied as data, so the lane does not introduce a second conflicting tree.

## Validation
- `node --check` passes for tutorial.js, progression.js and tooltips.js.
- XP to next level and total XP strictly increase across levels 1–30.
- Every prerequisite exists in its tree (Engineer and Security).
- Every unlock level is within 1–30.
- Every tooltip id referenced by the tutorial and progression exists in tooltips.js.
- Every step has id, window, trigger, desktop and touch prompts, success and camera.
- Runner smoke test with a simulated Campaign (including a raid interrupt) reaches the end.
- preview.html rendered in headless Chrome with no console errors.

## Open questions
- Should the tutorial gate tools or MW by level, or keep the live "all available" behaviour?
- Where should Claude land the tutorial data (handoff open ask 3)?
- Does Antigravity want a different camera hint format?
- Should the tutorial be saved per character (saves.js) or per browser?

---

# Wave 2

Base commit: `975581a` (`975581a0bbe0a194697ea94824be14c974aa3249`, main, github.com/jcali0351/onlydatacenters).
Source checked: the repo, `cms/rampage/` at 975581a, plus the staged packages in `releases/` (ODC-GAME-022A-controller.zip, ODC-GAME-022B-missions.zip). This replaces the wave 1 check against the public build. Read-only shallow clone in /tmp; nothing in `cms/rampage`, `cms/midnight/studio.py` or `releases/` was modified. The repo's `cms/rampage/rampage.js` matches the GAME-022B package apart from cache-busting query strings on imports.

## Wave 2 files

| File | Change | Owner |
|---|---|---|
| `replay.js` | New. Skippable replay tutorial sets for Engineer (8 steps) and Security (8 steps), each with intro, outro and skip action, plus `createReplayRunner` | Claude |
| `tips.js` | New. 3 contextual tips (first raid, first fault, first contract) plus `dueTips()` helper | Claude |
| `tutorial.js` | Changed. Added `prompt.controller` to all 16 steps; clarified the touch turn step; `promptFor` accepts "desktop", "touch" or "controller" | Claude, Antigravity |
| `tooltips.js` | Changed. 11 new ids: replay intros/outros, board, guns, defence, skip, and the 3 contextual tips | Claude |
| `preview.html` | Changed. New "Replay sets" tab (with a Start / Complete step / Skip simulation) and "Contextual tips" tab; shows controller prompts | Review |
| `preview-tutorial.png` | Refreshed screenshot | Review |
| `MANIFEST.md` | This wave 2 section | Review |

## Wave 1 corrections from the repo check
- Tools, costs, contracts, raid timing, fault timing, XP formula and all talents match the repo. No name changes were needed.
- GAME-022A adds Xbox/PlayStation controllers. Wave 1 prompts only had desktop and touch, so every tutorial step now also has `prompt.controller`. Controller prompts name actions (Fire, Aim, reload/turn, next tool, Engineer or Security, Character, view, get in/out), not buttons, because GAME-022A allows remapping. The game's own `#tip` bar already draws controller glyphs.
- The turn step now says plainly that touch has no turn button, and that controller players turn with the reload/turn action.
- GAME-022B adds M (contract board) and X / touch Use for missions. Wave 1 did not mention them; the Engineer replay covers the contract board instead of changing the first-10-minutes flow.

## What GAME-022A and GAME-022B already cover
- 022A: controller support, and matching button hints in the `#tip` bar (`PADTIPS`) for driving, Engineer and Security. Lane 8 does not draw button hints; controller prompts refer to actions and leave glyphs to that bar.
- 022B: contract board (M, Contracts button, stand at the gate), story contracts Cold Start and Thermal Debt with an Engineer way and a Security way, dialogue captions, and the "X: ..." / "Use: ..." mission prompt. Lane 8 does not repeat mission objectives or captions.
- Existing campaign text: `#tip` control hints, the engineer hint in `#job` ("Hold to fix", "Find the warning sign"), the raid warning "Raid in 20 seconds...", fault names in `#feed`, and the current contract under the clock.
- Gap filling: the replay sets recap site play per path and point to the contract board without explaining mission objectives. Each contextual tip lists in `existingCoverage` what the game already says and adds only what is missing.

## Assumptions (until Dot answers)
- There is no level gating. Unlock tables stay at level 1.
- The camera hint format stays `{ shot, target, move, seconds, note }`.
- Tutorial progress is saved per character, including replay completion/skip and the show-once flags for contextual tips.

## Counts
- Tutorial: 16 steps (unchanged count).
- Replay: Engineer 8 steps (intro, 6 steps, outro), Security 8 steps (intro, 6 steps, outro).
- Contextual tips: 3.

## PROPOSED (needs engine support), wave 2
- A "Replay tutorial" entry point and a Skip control.
- A per-character store for tutorial flags (replay done/skipped, tip seen).
- A tip display that does not cover the existing `#feed`, `#tip` and `#job` hints.
- Readable state for "contract board open", "panel open" and "shot fired"; timeouts are used until then.
- Wave 1 items still stand: tutorial overlay and saved "tutorial done" flag.

## Wave 2 validation
- `node --check` passes for tutorial.js, progression.js, tooltips.js, replay.js and tips.js.
- All 104 tooltip references resolve.
- Every tutorial and replay step has id, window, trigger, desktop/touch/controller prompt, success, camera and tooltip; each replay set has an intro, an outro and a skip action/condition.
- Every contextual tip has id, trigger, desktop/touch/controller prompt, show-once rule (per character), dismiss, camera and tooltip.
- Simulated replays: Engineer and Security each run intro to outro and complete; skipping mid-set ends each as "skipped".
- `dueTips()` returns all 3 tips for a fresh character and none once the flags are set.
- XP monotonic, prerequisites and unlock levels still pass.
- preview.html renders in headless Chrome with no console errors; replay and tip content present in the DOM.
