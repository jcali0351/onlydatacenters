# Lane 8 · Wave 4 · UI copy · Total Demolition

Base commit: `975581a` (`975581a0bbe0a194697ea94824be14c974aa3249`, main, github.com/jcali0351/onlydatacenters). Engine paths below are relative to `cms/rampage/` at that commit.
The wave 4 codex change is recorded separately in `../codex/MANIFEST.md`. Rollback: delete this folder.
Tone: Lane 7 (Lantern Yard, Puddlewick, Brick, Tavi, Marn, Vesper Crumb). All writing is original.

## Halt notice
John halted bulk generation. `menu-copy.js` is the shipping exemplar. `loading-tips.js` and `mission-select.js` were produced before the halt, are not approved, and are on hold.

## Files

| File | Contents | Owner |
|---|---|---|
| `menu-copy.js` | `MAIN_MENU` (4 modes, 8 other buttons, options, pause) and `CAREER_SELECT` (2 pitch cards) | Claude (wiring), UX bot / Lane 6 (skin) |
| `loading-tips.js` | `LOADING_TIPS`: 45 tips, and optional `createTipPicker()` | Claude |
| `mission-select.js` | `MISSION_SELECT_SCREEN`, 5 act banners, `MISSION_SELECT` keyed by 26 Lane 7 mission ids | Claude, UX bot / Lane 6 |
| `preview.html` | Optional standalone preview; `?view=menu`, `career`, `missions` or `tips` | Review |
| `preview-ui-copy.png` | Screenshot of the career select preview | Review |
| `MANIFEST.md` | This file | Review |

Budgets: text only, no geometry or textures. License: original work.

## Sources
- Main menu: `rampage.html` `#menu`, `#modes` (`camp`, `demo`, `guard`, `free`), `#mChar`, `#mSave`, `#oPad`, `#newSite`, `#back`; `rampage.js` `resume()` (`#resume`).
- Careers: `campaign.js` `TOOLS`, `role()`, `flip()`, `tally()`, `raid()`; `gear.js` `PROFILES`, `TALENTS`, `gain()`. Engineer and Security are two loadouts on one character, not exclusive classes, and the career select copy says so.
- Mission select: `lanes/07-campaign/missions.js` (read only) `ACTS`, `MISSIONS[].id`, `title`, `act`, `scale`, `mode`, `requires`, `briefing`, `rewards`, `branch.<career>.objective`, `branch.<career>.reward`. Titles for the prerequisites M01 and M02 come from `cms/rampage/mission-data.js`. State names follow `cms/rampage/missions.js` `createLedger() status()`.
- Loading tips: each tip's own `source`, listed below.

## Mission-select notes
- All 26 missions in Lane 7 have copy, and there are no extra keys.
- Every reward chip copies a value from Lane 7 `missions.js` and records its source in `chip.source`.
- 20 missions have no unlock; those chips store `value: null` and `label: null`. Use `visibleRewards()`, which hides null chips.
- Branch bonus chips with a stated value of 0 keep that value and are marked `show: false`, because they pay nothing.
- Lane 7 states no replay rewards for its missions, so `replayRewards` is `null` for every mission. The engine's replay credits apply only to the GAME-022B pack missions (M01–M10), which are not part of this list.
- `a1m1` requires GAME-022B `M01` and `M02`. Lane 7 ids (`a1m1` and so on) differ from the engine's own mission ids; this module follows Lane 7.
- The dozer decal unlock on `a1m4` (`dozer-decals-lantern`) belongs to Lane 5. Its chip label, "Lantern Yard dozer decals", is a descriptive rendering of that id.
- Acts 2–5 use Lane 7's proposed `unitOutput` changes. The mission copy adds no capacity numbers of its own.

## Loading tip sources

| Tip | Category | Career | File (cms/rampage/) | Symbol |
|---|---|---|---|---|
| `load-01` | controls | — | `rampage.js` | axis() |
| `load-02` | controls | — | `campaign.js` | flip(), role() |
| `load-03` | controls | — | `hero.js` | createHero() toggle() |
| `load-04` | controls | — | `gamepad.js` | hint(); file header |
| `load-05` | controls | — | `gamepad.js` | ACTIONS, DEFAULTS |
| `load-06` | vehicles | — | `rampage.js` | getOut() |
| `load-07` | world | — | `doors.js` | createDoors() |
| `load-08` | world | — | `rampage.js` | file header |
| `load-09` | world | — | `rubble.js` | createRubble(); file header |
| `load-10` | loot | — | `loot.js` | createLoot(); file header |
| `load-11` | loot | security | `gear.js` | RARITY; loot.js |
| `load-12` | loot | — | `gear.js` | salvage(), upgrade() |
| `load-13` | loot | — | `gear.js` | CAP; lock(); take() |
| `load-14` | talents | — | `gear.js` | gain(); PROFILES |
| `load-15` | talents | — | `gear.js` | TIER; locked() |
| `load-16` | talents | — | `gear.js` | respec(), resetPrice() |
| `load-17` | talents | — | `rampage.js` | levelUp() |
| `load-18` | controls | — | `rampage.js` | keydown handler; panel.js TABS |
| `load-19` | building | engineer | `campaign.js` | startingSite(); createCampaign() begin() |
| `load-20` | building | engineer | `campaign.js` | createCampaign() useTool() |
| `load-21` | building | engineer | `campaign.js` | tally() |
| `load-22` | building | engineer | `campaign.js` | TOOLS |
| `load-23` | economy | engineer | `campaign.js` | RATE; operate() |
| `load-24` | building | engineer | `campaign.js` | TOOLS sell; useTool() |
| `load-25` | building | engineer | `campaign.js` | turn(); rampage.js keydown |
| `load-26` | building | engineer | `campaign.js` | add(); tally() |
| `load-27` | repair | engineer | `campaign.js` | useTool() |
| `load-28` | repair | engineer | `campaign.js` | step() u.sign.visible; useTool() hint |
| `load-29` | repair | engineer | `campaign.js` | useTool() note("panels") |
| `load-30` | repair | engineer | `campaign.js` | tally() |
| `load-31` | repair | engineer | `campaign.js` | harm(); blast() |
| `load-32` | defense | security | `campaign.js` | blast() |
| `load-33` | defense | security | `campaign.js` | raid() |
| `load-34` | defense | engineer | `campaign.js` | sentries(); FAULTS |
| `load-35` | defense | engineer | `campaign.js` | TOOLS wall |
| `load-36` | defense | security | `campaign.js` | targets(); aimFor() |
| `load-37` | defense | security | `campaign.js` | raid() note("raids") |
| `load-38` | defense | — | `campaign.js` | hit(); rampage.js hurtMe() |
| `load-39` | controls | security | `rampage.js` | tips() |
| `load-40` | rivals | — | `rivals.js` | createRivals(); RIVALS |
| `load-41` | missions | — | `missions.js` | open(); createLedger() accept() |
| `load-42` | missions | — | `missions.js` | setPrompt(); rampage.js using() |
| `load-43` | missions | engineer | `campaign.js` | useTool() perk("tool_phase_wrench_or_pulse_baton") |
| `load-44` | economy | — | `campaign.js` | CONTRACTS; hud() |
| `load-45` | saves | — | `saves.js` | SLOTS; CURRENT; campaign.js operate() |

## PROPOSED engine needs
- A career select screen, and applying the chosen career when a Campaign or mission starts.
- Main menu entries for Choose a Career, Missions and Codex (marked `proposed: true`).
- A screen for Lane 7 missions with locked, unlocked, active and completed states, or an extension of the GAME-022B contract board.
- Display of rotating loading tips next to the existing `#load` text.
- Lane 7 branch rewards (engineer and security points, cash, XP) and payout handling, if not already wired.

## Validation
- `node --check` passes on all three JS modules.
- All 178 button labels are 4 words or fewer.
- Mission-select keys match Lane 7 `missions.js` exactly.
- No duplicate ids.
- Every loading tip cites a source file and symbol.
- Every reward value matches Lane 7 `missions.js`.
- `preview.html` renders all four tabs in headless Chrome with no console errors.

## Open questions
- Should choosing a career only set the starting loadout, or also preselect that career's branch in mission select?
- Will Lane 7 missions use the existing contract board or a separate mission-select screen?
- Will Lane 7 missions be replayable, and if so, what do replays pay?
