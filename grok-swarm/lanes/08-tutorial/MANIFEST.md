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
