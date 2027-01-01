# GAME-ASSET-FIDELITY-003 (KIT-002) · who owns what

An inventory for the kit-parts wave. It lists the people and agents this repository names, the files each one owns, the rules that are written down and the IDs in use, so that this wave touches nobody else's files and uses the right IDs.

Checked on 1 January 2027 between 04:10 and 08:00 (UTC-6) with read-only git commands, text searches, and test runs, most of them on copies kept outside the repository. This file is the only thing this check wrote in the repository. Several documents quoted here were written as instructions to other agents. They are reported as facts about the project; none was acted on.

## The state this describes

Main moved three times during the check, and this wave made its first two commits.

| Time, 1 Jan (UTC-6) | Event | Commit |
|---|---|---|
| 03:36 | main as it was when this branch was cut from it at 04:14 | `c741f10` |
| 04:25 | main: GAME-STEADY-LIGHTS-001 integrated | `09f3c20` |
| 06:27 | main: GAME-TECH-RACE-011B merged (pull request 18) | `3c2265d` |
| 07:19 | main: 19 recorded voice lines and collision fixes | `9163a9d` |
| 07:44 | this branch: first commit (`tools/td_kit2/`, 8 files), pushed | `fee6f94` |
| 07:57 | this branch: the first part, 21 files, pushed (`cms/cast/kit2-gpu-fhfl.glb` with `-lod1` and `-lod2`, `cms/cast/kit2.json`, `cms/cast/source/kit2-server-parts.blend`, `tests/kit2.test.mjs`, `tools/td-kit2.built.json`, two build tools, five review pictures, its own `tools/td_ledger.py`, and a rewritten `TEXTURES.md` and `TEXTURES.json`) | `e6530b9` |

This branch is 6 commits behind main and 2 ahead. None of the 6 changes a kit model, `kit.js` or `kit-rows.js`. Line numbers below are those of `c741f10`, which is what this branch holds. Where main at `9163a9d` differs, the line on main follows in square brackets.

Three places outside this branch are named as follows: "the main checkout" is the owner's working folder of this repository (on branch `feature/campus3d-engineer-workbench`, with other agents' uncommitted files); "the KIT-001 work copy" is the checkout of branch `game-asset-fidelity-001`; "the reference folder" holds another agent's Blender projects.

## In short

1. **The IDs are this wave's.** Before `fee6f94` no branch, commit or file on this machine named GAME-ASSET-FIDELITY-003 or KIT-002. The next free ones are GAME-ASSET-FIDELITY-004 and KIT-003.
2. **Fable owns** the kit (`cms/cast/kit.js`, `kit-rows.js`, the five `kit-*.glb`), the look and surface modules, the texture record and the `tools/td*` tools. Every other game file has another owner.
3. **KIT-001 is pinned.** Three test files, one of them Antigravity's, hold its five models by SHA-256, and two of them hold `kit.js` and `tools/td-kit.built.json` to the name "KIT-001" and to each other's numbers. KIT-002 has to be new files under new names, with a record of its own.
4. **A file put directly in `cms/cast` is published** by the next Studio build when it ends in `.glb`, `.js`, `.hdr`, `.jpg` or `.mp3`, and every model there must be on the texture record.
5. **Showing a part anywhere is another owner's edit**: the Workbench registry (Antigravity), the Dot Architect catalogue, the scene in `rampage.js`, the publish list in `studio.py` (Dot / Codex). This wave hands over files and IDs; the owners bind them.
6. **Three things to tell Dot before release.** The branch is behind main. Main's texture record is out of date by six line numbers, which the next run of the record tool will change as well. And this branch's copy of the record tool differs from the one main now has.

## 1. Who is named, and what each owns

| Who | Role | Work IDs | Owns |
|---|---|---|---|
| John H. | Owner. Assigns work, directs art, has final approval | assigns them | Decides what is published |
| Dot | Release owner: puts branch work on main and checks it live | ODC-001, ODC-002 (lock) | `main`; `cms/midnight/studio.py` with Codex |
| Fable | Visual and technical art direction; visual and 3D asset lead | GAME-023C, GAME-023C-1, GAME-MATERIALS-001 and -002, GAME-ASSET-FIDELITY-001 (KIT-001), -002 (ROWS-001), -003 (KIT-002), GAME-STEADY-LIGHTS-001 | Look, surfaces, kit, texture record, `tools/td*` |
| Antigravity | Locomotion and camera; the Workbench (Tech Race adapter and screens) | GAME-TECH-RACE-003 to -010; ODC-002 (assigned) | `hero.js`, the camera block of `rampage.js`; `cms/rampage/tech-race-*.js` and `.css` |
| Gemini | Tech Race rules and data; reference and concept | GAME-TECH-RACE-001B, 001C, 001E, 001F, 002, 002C | `cms/rampage/tech-race/**` |
| Claude | Gameplay systems | GAME-003 to GAME-022B (by commit author name) | `panel.js`, `campaign.js`, `missions.js`, `gamepad.js`, `saves.js` |
| Claude Sonnet (server side) | Dot Architect server | DOT-ARCHITECT-001B, 002B, 003, 004 | `intelligence/architect/**`, `review/dot-architect-*/**` |
| Codex | Verification and release | none of its own found | `cms/midnight/studio.py` with Dot; install packages |
| Walt | Named beside Dot as a reader of reports | none found | Not stated |
| Grok swarm | Parallel production lanes, paused on 31 December | GROK-GAME-PRODUCTION-002 | `grok-swarm/**` on its own branch |
| Cursor agent | Draft website pull requests | none found | `sprint/odc-*` and `cursor/*` branches |
| ChatGPT | Website developer | none found | The website, not the game |
| Automation | News, satellite and site-photo jobs | none | Commits to main on its own |
| Hermes | Not named as an owner anywhere | none | Nothing |

### Evidence, name by name

**John H.**
- `cms/rampage/VISUAL-STANDARD.md:3`: "Owner: Fable (visual and technical art direction). Reports to Dot. John H. has final approval."
- `review/game-asset-fidelity-002/REPORT.md:3` on branch `game-asset-fidelity-002-standalone`: "For Dot (release owner) and John (art direction)."
- `tools/td_ledger.py:28-29` (on main since `09f3c20`): the record levels "partial" and "missing" both end "Needs John's confirmation."
- `cms/rampage/WEAPON-ASSETS.md:3`: John made and supplied a set of models himself.
- Untracked notes in the main checkout: `review/fable-art-30/BRIEF-FOR-FABLE.md:32` "Nothing published without John's approval."; `DOT-ODC-002-HANDOFF.md:3` says that task was assigned "by John through Dot".
- The request that started this wave is his. It appoints Fable visual and 3D asset lead across the game modes and Studio assets. It is not a file in the repository.

**Dot**
- `review/game-asset-fidelity-001/REPORT.md:3` on branch `game-asset-fidelity-001`: "Owner: Fable (visual direction). Release owner: Dot."
- `cms/rampage/VISUAL-STANDARD.md:18`: `cms/midnight/studio.py` belongs to "Dot / Codex". Line 93: "023C-1 is a candidate, not a release."
- `review/game-materials-001/REPORT.md:6` on branch `game-materials-001`: "Dot put the game's part of `189c5ab` on main as `8f02cf5…` and checked it live. The tools and this review folder stay on the branch."
- Ten commits on main carry a body that names the branch commit they came from: nine say "Scoped integration of" and a full hash (`09f3c20`, `c741f10`, `42c2e63`, `60dd5c6`, `f8f55b6`, `674329b`, `5e161cb`, `0c0f622`, `8e9d8a8`), and `d4b2045` says "Asset subset of 0ff051f…; no scene placement or runtime changes." They are made with the owner's git identity and name no agent. That they are Dot's follows from the report line above and from the pattern; it is an inference.
- Untracked in the main checkout: `.dot-odc-002.lock` says "owner: Dot"; `DOT-ODC-001-HANDOFF.md:4` says "Owner: Dot".
- The name has a second meaning. "Dot" is also the site's assistant (Ask Dot, `static/dot/odc-dot.js`), and the IDs DOT-004 to DOT-011 are about that feature, not about the release owner.

**Fable**
- `cms/rampage/VISUAL-STANDARD.md:3` and its ownership table, lines 11 to 18: `look.js`, `tests/look.test.mjs` and the standard itself are Fable's; for `cms/cast/*.glb`, "Whoever is assigned the asset; Fable approves the look".
- Header line "Owner: Fable (visual direction). Looks only…" in `cms/cast/kit.js:3`, `cms/cast/kit-rows.js:2`, `cms/rampage/look.js:2`, `cms/rampage/surfaces.js:2`, in `tools/td_kit.py:17` (branch `game-asset-fidelity-001`) and in the files of `tools/td_kit2/` on this branch.
- Version names: `LOOK_VERSION="023C-1"` (`look.js:27`), `SURF_VERSION="MAT-001"` (`surfaces.js:14`), `KIT_VERSION="KIT-001"` (`kit.js:8`), `ROWS_VERSION="ROWS-001"` (`kit-rows.js:21`), `VERSION = "KIT-002"` (`tools/td_kit2/core.py:22`).
- Hooks in `cms/rampage/rampage.js`, each marked with its ID: GAME-023C at lines 48 and 496 [54, 502]; GAME-MATERIALS-001 at 50 and 1200 [56, 1225]; GAME-ASSET-FIDELITY-002 at 1218 to 1228 [1243 to 1253].
- The tips of branches `game-materials-001`, `game-materials-002`, `game-asset-fidelity-001`, `game-asset-fidelity-002-standalone`, `game-steady-lights-001` and this branch all carry the trailer "Co-Authored-By: Claude Fable 5.2".
- Files that came to main from Fable's waves: `look.js`, `tests/look.test.mjs`, `VISUAL-STANDARD.md` (`01b56c2`); `surfaces.js`, 33 `cms/cast/surf-*.jpg`, `tests/surfaces.test.*`, `tests/textures.test.mjs`, `TEXTURES.md`, `TEXTURES.json`, `tools/td-textures.*.json` (`8f02cf5`); the five `kit-*.glb`, `kit.js`, `tests/kit.test.*`, `tools/td-kit.built.json` (`d4b2045`); `kit-rows.js`, `tests/kit-rows.test.*` (`f8f55b6`); `tests/lights.test.cjs`, `tools/td_ledger.py` (`09f3c20`); `tools/td-capture.cjs` (`55d983a`).
- Still only on Fable's branches: `tools/td_kit.py`, `tools/td-kit-shots.cjs`, `cms/cast/source/kit-rack-gpu.blend`, `tools/td_textures.py`, `tools/td_pairs.py`, and every `review/game-*` folder of these waves.

**Antigravity**
- `cms/rampage/VISUAL-STANDARD.md:15`: "`hero.js`, the camera block in `rampage.js` `step()` | Antigravity | Not touched by Fable." Line 85 addresses "Antigravity (locomotion and camera)".
- "Ownership: Antigravity" on line 2 of `cms/rampage/tech-race-adapter.js`, `tech-race-ui.js`, `tech-race-kit-bridge.js`, `tech-race-progression.js` and `tech-race-contracts.js`. Each goes on to list the files it does not edit. The other four (`tech-race-gamepad.js`, `tech-race-inspect.js`, `tech-race-cluster.js`, `tech-race-ui.css`) carry a GAME-TECH-RACE ID on line 1 and no ownership line.
- `tech-race-adapter.js:2`: the adapter owns "campaign.js tech_race_ext hook only". The hook is at `cms/rampage/campaign.js:29, 165, 169, 186, 192`.
- Untracked note `DOT-ODC-002-HANDOFF.md:3` in the main checkout: ODC-002 was assigned to "Antigravity CLI".
- `grok-swarm/RULES.md:7` on branch `grok/game-production-002`: "Antigravity owns animation, rig, camera and engine".
- The owner's request for this wave says "Antigravity Dot Architect". No file or commit names who made the Dot Architect client (see "Not verified").

**Gemini**
- `cms/rampage/tech-race-adapter.js:6-10`: "the verbatim Gemini packages under ./tech-race/", listed as GAME-TECH-RACE-001B (`tech_catalog_v1.json`, `tech_race_engine.mjs`), 002 (`engineering_contracts_v1.json`), 001C (`tech_catalog_v1_001c.patch.json`), 001E and 002C (checkpoint adapter, `contract_rewards_v3.mjs`). The checkpoint adapter now on disk is the 001F one (`tech-race/js/checkpoint_v2_adapter_v4.mjs:1`).
- `cms/rampage/VISUAL-STANDARD.md:89` addresses "Gemini / Google Flow (reference and concept)". `grok-swarm/RULES.md:7`: "Gemini owns cinematics and references".
- These files are no longer untouched. The three GAME-TECH-RACE-011B commits on main (`bfd8985`, `ec2d035`, `274f763`) changed `tech-race/js/tech_race_engine.mjs` (457 lines at `c741f10`, 1,074 on main) and `checkpoint_v2_adapter_v4.mjs`. Who made 011B is not stated.
- "Gemini" also names the chat provider of Ask Dot in four commits (DOT-010, DOT-011 and two more). That is a site feature, not this agent.

**Claude**
- `cms/rampage/VISUAL-STANDARD.md:16`: "`panel.js` (character screen), `campaign.js`, `missions.js`, `gamepad.js`, `saves.js` | Claude | Fable gives feedback only". Line 14 gives Claude "when things emit" in the particle section; line 87 addresses "Claude (gameplay systems)".
- 61 commits on main have the author name "Claude". Their subjects carry GAME-003 to GAME-022B and DECISION-001, and also GAME-023C and GAME-023C-1, which are Fable's. The author name alone does not tell the two apart.

**Claude Sonnet (server side)**
- Untracked lock files in the main checkout, quoted in section 2: owner "Claude Sonnet (server side)", scope `intelligence/architect/**` and `review/dot-architect-001b/**` or `-002b/**`.
- Local branches `review/dot-architect-002b`, `-003` and `-004` (not pushed) hold `intelligence/architect/**` (21 files on `-004`); their commits carry "Co-Authored-By: Claude Sonnet 5.6". Nothing of `intelligence/architect` is on main.

**Codex**
- `cms/rampage/VISUAL-STANDARD.md:91` addresses "Codex (verification and release)"; line 18 gives `studio.py` to "Dot / Codex"; lines 35 and 36 give Codex culling, compression and load priority.
- `review/game-023c-1/REPORT.md:53`: "No install package yet: that needs `studio.py` to hash the modules. Codex, please build it."
- `grok-swarm/HANDOFF-DOT.md:4, 19` on branch `grok/game-production-002`: work is left "for Dot/Codex to review and release".

**Walt.** `review/game-023c-1/REPORT.md:3`: "From Fable to Dot, Walt, Codex, Antigravity and Claude." The two swarm handoffs are titled "to Dot/Walt". No role is stated.

**Grok swarm.** `grok-swarm/RULES.md:3` and `HANDOFF-DOT.md:3` on branch `grok/game-production-002`: the folder `grok-swarm/` only, no edits to `cms/rampage/`, `cms/midnight/studio.py`, `releases/` or main. `HANDOFF-DOT-FINAL.md:1, 6`: paused, and its 3D output, built from code primitives, was rejected by John. Its lane for server hall and rack assets exists only in that folder. Branch `grok/dot-handoffs` holds `handoffs/<date>-<topic>/DOT-HANDOFF.md` files for journal content.

**Cursor agent and ChatGPT.** Untracked `HANDOFF-CHATGPT.md` in the main checkout: line 74 says a Cursor agent made the draft pull requests on the `sprint/odc-*` branches; the whole note hands the website, not the game, to ChatGPT.

**Automation.** `.github/workflows/news.yml`, `satellite.yml` and `site-photos.yml`. Two bot author names have 38 and 3 commits on main. `HANDOFF-CHATGPT.md:310`: these jobs "commit to `main`, so always pull before pushing".

**Hermes.** Searched for in every text file on main and in the messages of every commit on every local ref. The only hits are a reactor name in `intelligence/wave5/data/power.json`, the names of two AI models in the data table `data/site/ai/models.json`, and a "copy config" button for an MCP client in `intelligence/wave5/wave5/static/studies.js:380, 390`. No file, commit, branch or lock gives Hermes a role or a file.

## 2. The rules that are written down

### Locks

A lock is a one-line file at the root of the main checkout, named `.dot-<id>.lock`. Three exist. None is in git, so a separate work copy such as this branch does not see them.

```
DOT-ARCHITECT-001B | owner: Claude Sonnet (server side) | scope: new files intelligence/architect/** (built outside the checkout), review/dot-architect-001b/** | baseline: origin/main 8ccddeb | read-only: everything else, including static/dot, DOT-ARCHITECT-001A client files and game files
DOT-ARCHITECT-002B | owner: Claude Sonnet (server side) | scope: intelligence/architect/** built outside the checkout, review/dot-architect-002b/** | baseline: 7d965bc | read-only: everything else
ODC-002 | owner: Dot | scope: tools/epoch.py, tools/epoch_location_test.py | baseline: 50a74c9 | do not edit these files concurrently
```

- Claim a lock before editing, and never remove another agent's: `DOT-ODC-002-HANDOFF.md:8` (untracked) says "Claim a new lock for ODC-002 before editing; do not remove another agent's lock", and line 5 says "Recheck ownership and claim scope before editing."
- `intelligence/conduit/HANDOFF.md:26` (on main): "Keep an existing editor's lock intact."
- No lock covers `cms/cast`, `cms/rampage` or `tools/td*`. Game work is kept apart by branch, by header line and by report, not by lock files.

### Who may edit which file

- The ownership table, `cms/rampage/VISUAL-STANDARD.md:11-18`, as quoted in section 1.
- `VISUAL-STANDARD.md:17`: "No model replaces another without a before/after capture."
- Generated files are changed through their tool, not by hand. `cms/cast/kit.js:2`: "Written by tools/td_kit.py from the numbers it models with. Do not edit by hand: change the tool and build again." `cms/rampage/surfaces.js:15`: "LAYERS: written by tools/td_textures.py build, do not edit by hand". `cms/rampage/TEXTURES.md:4`: "`tools/td_ledger.py` writes this file and `TEXTURES.json`".
- An isolated module says in its header what it leaves alone. `tech-race-kit-bridge.js:2-3`: "zero edits to rampage.js, campaign.js, saves.js, hero.js, panel.js, cast/kit.js, or any verbatim Gemini engine/contract/reward files". Line 7: it "NEVER rescales kit GLBs".
- `rampage.js` is shared. An edit there is a short hook marked with the work ID, and it is agreed first. `review/game-asset-fidelity-001/REPORT.md:163` (branch `game-asset-fidelity-001`): "Placing racks in the data halls means editing `cms/rampage/rampage.js`, which another agent is working in. That is the next step and needs agreeing first."
- `cms/midnight/studio.py` belongs to Dot / Codex. `grok-swarm/RULES.md:3` calls it "deploy integration … (never touch)". The one recorded change by Fable is one word in the publish list (`VISUAL-STANDARD.md:18`), which reached main in Dot's commit `01b56c2`.

### Handing work to the release owner

- Work goes on a branch named after its ID, never on main. `BRIEF-FOR-FABLE.md:32` (untracked, main checkout): "Work on a branch. Nothing published without John's approval." `grok-swarm/RULES.md:3`: "Never push to main yourself".
- The branch carries `review/<id>/REPORT.md`, addressed to Dot and John. The reports of GAME-ASSET-FIDELITY-001, -002, GAME-MATERIALS-001 and GAME-STEADY-LIGHTS-001 each state the base commit, every file changed, the tests run, and how to take the change out again.
- Dot puts the work on main as a new commit whose body names the branch commit, and takes only the game's part. For KIT-001 (`d4b2045`) that was the five models, `kit.js`, the two record files, the two tests and `tools/td-kit.built.json`. The builder, the source `.blend`, the picture tool and the review folder stayed on the branch.
- A second route exists: three pull requests were merged into main (`3c7982b` number 9, `f0b4835` number 10, `3c2265d` number 18).
- A candidate is not a release until John has seen it (`VISUAL-STANDARD.md:93`).
- Install packages are zips in `releases/` with `INSTALL.md` and `SHA256SUMS.txt` (`releases/README.md:3`); Codex is asked to build them.
- `HANDOFF-CHATGPT.md:15, 19` (untracked): "Changing GitHub does not change the live site"; code is published through the CMS, and "The owner signs in to the CMS and runs publishing steps."

### What must never be pushed or published

- Nothing goes to main, and nothing is deployed or published, without John's approval (the brief and the swarm rules above; `intelligence/conduit/HANDOFF.md:33`: "No further public release without owner approval").
- The repository is public (`HANDOFF-CHATGPT.md:6`, `grok-swarm/RULES.md:3`). A pushed branch can be read by anyone, even though pushing does not change the live site.
- Two review folders in the main checkout are private. Each has its own ignore file that excludes everything in it, and one of those files is headed "Never commit". Nothing from them may be copied, committed or published. Their contents were not read for this inventory.
- No machine paths in shipped files. `cms/midnight/studio.py:271` [273] stops the build when a published `.html`, `.js` or `.css` contains a `file:` address, a `localhost:` address or a Windows user-folder path.
- Tests and harnesses stay out of the site (`studio.py:229` [231]: "Tests and standalone harnesses stay out of the production site.").
- No credentials and no paid calls. Commit `9734357` states "zero live paid API calls and zero committed credentials"; `HANDOFF-CHATGPT.md:19`: "Never ask for passwords, tokens or keys in chat."
- Every texture's source and licence is on record, and downloaded textures come from two sources only. `cms/rampage/tests/textures.test.mjs:52`: "downloaded textures come from Poly Haven or ambientCG only". `BRIEF-FOR-FABLE.md:12, 33`: "Use CC0 sources only: Poly Haven and ambientCG." and "Record source and licence for every texture."
- `grok-swarm/HANDOFF-DOT-FINAL.md:57`, carried forward from the paused swarm: "No push to main, no deploy, no paid extras beyond John's existing subscriptions, no edits to Fable's or Antigravity's active files, no real-world targeting or weapon construction".
- From the owner's request for this wave: no real-world weapon engineering; no new paid calls; no unapproved software installs; no overwriting of open or unsaved Blender files; never overwrite main or other agents' files; incremental branch commits for Dot to release; stop after each substantive wave for review.

## 3. Where Tech Race, Workbench and Dot Architect live

### Tech Race

25 files under `cms/rampage` on main.

| Part | Files | Owner |
|---|---|---|
| Rules and data | `cms/rampage/tech-race/data/` (3 JSON), `tech-race/js/` (3 modules), `tech-race/tests/test_001f.mjs` | Gemini, by the adapter's header; edited on main by GAME-TECH-RACE-011B |
| Adapter and screens | `cms/rampage/tech-race-adapter.js`, `-ui.js`, `-ui.css`, `-kit-bridge.js`, `-progression.js`, `-inspect.js`, `-contracts.js`, `-cluster.js`, `-gamepad.js` | Antigravity, by five header lines |
| Tests | `cms/rampage/tests/tech-race-*.test.mjs` (8 on main, 7 at `c741f10`) and `tests/tech-race-native-harness.html` | Travel with the modules |
| Hook in the campaign | `cms/rampage/campaign.js:29, 165, 169, 186, 192` (`tech_race_ext`, `openWorkbench`) | File is Claude's; the hook is Antigravity's |
| Pause-menu entry | `cms/rampage/rampage.js:1191` [1216], the button `#mBench`, "Hardware Workbench (U)" | Shared file |
| Publish list | `cms/midnight/studio.py:229-245` [231-247], a fixed list of 15 files | Dot / Codex |

### Workbench

"Workbench" in this game means the Hardware Workbench of Tech Race: the files in the table above. It is opened from the pause menu and from the campaign, and it is Antigravity's. Five commit subjects on main use the word for it (`8e9d8a8`, `0c0f622`, `5e161cb`, `674329b`, `60dd5c6`).

An older thing has a similar name and is not the same: the Campus 3D "engineer workbench" (`cms/campus3d.js`, `cms/engineer/`, IDs ENGINEER-001 to -003, branch `feature/campus3d-engineer-workbench`, which the main checkout has out).

The Workbench is where KIT-001 meets another owner's code:

- `tech-race-kit-bridge.js:17`: `KIT_EXPECTED_VERSION = 'KIT-001'`. Its test compares that with `kit.js` (`tests/tech-race-kit-bridge.test.mjs:63`) and compares every kit model with the digests in `tools/td-kit.built.json` (line 101 on).
- `tech-race-adapter.js:104-305` [115-316], `buildVerifiedAssetRegistry()`, maps each catalogue asset to a model file. Rack, chassis and GPU load the KIT-001 models, with the older models as fallback. Ten entries still load stand-ins:

| Registry key | Catalogue `asset_id` | Loads today |
|---|---|---|
| `switch` | `asset_switch_tor_1u_meshy` | `cast/switch.glb` |
| `pdu` | `asset_pdu_2u_20kw` | `cast/psu.glb` |
| `cpu` | `asset_cpu_nexus_x8` | `cast/mainboard.glb` |
| `dimm` | `asset_dimm_ecc_64` | `cast/dimm.glb` |
| `ssd` | `asset_ssd_nvme_4t` | `cast/server.glb` |
| `nic` | `asset_nic_opt_200` | `cast/switch.glb` |
| `psu` | `asset_psu_plat_2400` | `cast/psu.glb` |
| `cooling` | `asset_cool_manifold_1800` | `cast/cdu.glb` |
| `rails` | `asset_rails_4u_slide` | `cast/server.glb` |
| `mainboard` | `asset_chassis_4u_gpu_meshy` | `cast/mainboard.glb` |

- The catalogue is Gemini's: 13 items in `cms/rampage/tech-race/data/tech_catalog_v1.json:31-233`, each with an `id`, an `asset_id` and a `type` (chassis, rack_frame, cpu, gpu, dimm, ssd, nic, psu, cooling, rails, switch, pdu). Its own notice says the figures are "Fictional game simulation stats only".
- Changing what a key loads is Antigravity's edit. `tech-race-ui.js:43` names a way that needs no change to the screens: "Fable or the game host may inject an updated registry via options.assets without changing UI code."
- The bridge test also requires that the bridge and the screens make no texture in code (`tests/tech-race-kit-bridge.test.mjs:326-330`), and that core game modules do not import `kit.js` directly (lines 318 to 323).

### Dot Architect

| Part | Files | Owner |
|---|---|---|
| Client, rack (DOT-ARCHITECT-001A) | `static/rack/dot-assets.js`, `dot-bridge.js`, `dot-bridge.css`, `dot-mock-provider.js`, `dot-protocol.js`, with edits in `static/rack/scene.js`, `studio.js`, `chassis.js` and `intelligence/rack/index.html` (`9734357`, merged by pull request 10); `tools/dot-architect-rack.test.mjs` | Not named in any file. The owner's request says Antigravity |
| Client, campus | `static/rack/dot-campus-bridge.js` and `.css`, edits in `cms/campus3d.js`, `tools/dot-architect-campus.test.mjs` (`5e43258`) | Not named |
| Server (001B, 002B, 003, 004) | `intelligence/architect/**`, on local branches `review/dot-architect-002b`, `-003`, `-004` only | Claude Sonnet (server side), by the locks |

The Dot Architect catalogue uses its own IDs and loads models by address. `static/rack/dot-assets.js` has 13 entries with a `skuId` (`odc-gpu-8u-hgx`, `odc-cab-42u-enclosure` and so on). They load `/studio/cast/ai_server.glb` and `/studio/cast/server.glb` directly, fall back to `/studio/cast/switch.glb`, `cdu.glb`, `psu.glb` and `rack.glb`, and otherwise use ten Draco-compressed models under `/static/models/glb/`. It does not load any `kit-*` file. The file names in `cms/cast` that it and the Workbench use are therefore fixed: renaming or replacing `ai_server.glb`, `server.glb`, `switch.glb`, `cdu.glb`, `psu.glb`, `rack.glb`, `dimm.glb`, `mainboard.glb` or `gpu.glb` would change two other owners' screens.

## 4. The ID scheme, and the next free ID

A work ID is `AREA-NNN`, with optional parts: `AREA[-SUBAREA]-NNN[letter][-pass]`.

| Piece | Meaning | Examples |
|---|---|---|
| `AREA[-SUBAREA]` | What the work is about | `GAME`, `GAME-TECH-RACE`, `GAME-MATERIALS`, `GAME-ASSET-FIDELITY`, `GAME-STEADY-LIGHTS`, `DOT-ARCHITECT`, `ENGINEER`, `ODC` |
| `NNN` | Three digits, counting up inside the family | `GAME-021`, `GAME-TECH-RACE-010` |
| letter | A parallel part or a revision of the same number | `GAME-022A` and `022B`; `DOT-ARCHITECT-001A` (client) and `001B` (server); `GAME-TECH-RACE-001B` to `001F` |
| `-pass` | A numbered pass of a candidate | `GAME-023C-1` |

What follows from an ID:

- The branch is the ID in lower case: `game-asset-fidelity-001`. A variant adds a word: `-standalone`, `-r2`.
- The review folder is `review/<id in lower case>/REPORT.md`.
- A module states a short version name of its own: `KIT-001`, `ROWS-001`, `MAT-001`, `023C-1`. Antigravity's modules use the form `'game-tech-race-010.v1'`.
- A hook in a shared file is a comment that starts with the ID, so it can be found and removed.
- A lock is `.dot-<id in lower case>.lock`. An install package is `releases/ODC-GAME-0NN<letter>-<what>.zip`.
- Not every commit on main carries an ID: `9163a9d` has none, and Dot's integration commits describe the change and leave the ID to the body or the branch.

Families seen in commit subjects on main: GAME (001 to 023C-1), GAME-TECH-RACE (009, 010, 011B), GAME-STEADY-LIGHTS, DOT (004 to 008), DOT-ARCHITECT, ENGINEER, CONTACT, SITEMAP, DECISION, FOOTER, FORUM, GLOSSARY, SEO, and the older "Wave N" names. On other refs: GAME-MATERIALS, GAME-ASSET-FIDELITY, GAME-ANIM-CAMERA, GAME-PERF, GAME-TECH-RACE-003 to -008, DOT-009 to -011, DOT-ARCHITECT-001B to -004, DOT-ARCHITECT-CAMPUS, GROK-GAME-PRODUCTION, CAREERS, QA, ODC-CINE. In untracked notes: ODC-001, ODC-002.

### Asset work

| ID | Version name | What | Where it stands |
|---|---|---|---|
| GAME-ASSET-FIDELITY-001 | KIT-001 | Rack, chassis and GPU kit: five models and `kit.js` | On main as `d4b2045`; builder and source on branch `game-asset-fidelity-001` |
| GAME-ASSET-FIDELITY-002 | ROWS-001 | Rack rows in Data hall A: `kit-rows.js` and a block in `rampage.js` | On main as `f8f55b6` |
| GAME-ASSET-FIDELITY-003 | KIT-002 | Server parts kit, this wave | Branch `game-asset-fidelity-003`, pushed, at `e6530b9` when this was written; nothing on main |
| GAME-ASSET-FIDELITY-004 | KIT-003 | Next free | Named nowhere |

How "free" was checked: a search of every local ref (74 remote-tracking branches and 43 local ones, 117 in all) for `ASSET-FIDELITY-003` to `-009`, `KIT-002` to `-009` and `ROWS-002` to `-009`, in commit messages and in the files under `cms`, `tools`, `review` and `static`. Before 07:44 there was no hit. Now the only hits are this branch and its pushed copy. `ASSET-FIDELITY-004` and `KIT-003` have no hit. The only `kit`-named files in `cms/cast` on any ref are the five models, `kit.js`, `kit-rows.js` and `source/kit-rack-gpu.blend`. There are no tags.

Two cautions:

- The number 002 has two branches: `game-asset-fidelity-002` (local only, an earlier cut on top of GAME-MATERIALS-002) and `game-asset-fidelity-002-standalone` (pushed, the one Dot integrated). The ID exists once.
- KIT-002 cannot be a new value of `KIT_VERSION`. `tests/kit.test.mjs:39` requires `tools/td-kit.built.json` to state the same version as `kit.js` and to list exactly the files of `KIT.parts`; line 41 compares each file's SHA-256; and Antigravity's bridge expects "KIT-001". KIT-002 needs its own module and its own built record. `tools/td_kit2/core.py:22` already names it so.

### IDs of other owners that the parts meet

These are not this wave's to define or change. A part is tied to them by its owner, in that owner's file.

| Whose | ID | Where |
|---|---|---|
| Gemini, Tech Race catalogue | item `id` (`psu_plat_2400`), `asset_id` (`asset_psu_plat_2400`), `type` (`psu`) | `cms/rampage/tech-race/data/tech_catalog_v1.json` |
| Antigravity, Workbench registry | registry key (`psu`), `kitPartKey`, `kitProfile` | `cms/rampage/tech-race-adapter.js` |
| Dot Architect catalogue | `skuId` (`odc-pwr-2u-pdu`) | `static/rack/dot-assets.js` |
| Fable, the kit | part key (`gpu-fhfl`), file (`kit-gpu-fhfl.glb`), root node (`kit_gpu_fhfl`), anchors `snap_*`, meshes `part_*`, root properties `kit_*`, materials `kit_matte` and `kit_metal`, and `k2_*` in KIT-002 | `cms/cast/kit.js`, `tools/td_kit2/` |

## 5. What a kit-parts wave must not touch, and what it may add

### Must not touch

| File or area | Why |
|---|---|
| `cms/cast/kit-rack-eia.glb`, `kit-rack-orv3.glb`, `kit-chassis-4u-eia.glb`, `kit-chassis-4u-orv3.glb`, `kit-gpu-fhfl.glb`, `cms/cast/kit.js`, `tools/td-kit.built.json` | The models are held by SHA-256 in `tests/kit.test.mjs:41`, in Antigravity's `tests/tech-race-kit-bridge.test.mjs:101` on, and in `tests/textures.test.mjs:19`; the version name and the numbers in the first two. They are Fable's, but a change here is a KIT-001 change that the Workbench owner has to follow, not part of this wave |
| `tools/td_kit.py` (branch `game-asset-fidelity-001`): do not run it in this work copy, and do not extend it | It writes those same files, `kit.js` and `cms/cast/source/kit-rack-gpu.blend` (lines 8 to 11 and 394 to 407) |
| `cms/cast/kit-rows.js`, `tests/kit-rows.test.*` | Live in the game as ROWS-001 |
| Every other model, picture, sound and script already in `cms/cast` (161 more models, 43 `.jpg`, 1 `.hdr`, 23 `.mp3`, `actors.js`, `loader.js`, `robot-rig.js`, `LICENSE.txt`, `voice/`) | Loaded by name by the game, the Workbench and Dot Architect. Every model and picture is held by SHA-256 in the texture record (`tests/textures.test.mjs:13, 19`). No rename, no replacement |
| `cms/rampage/rampage.js` and every other game module (`hero.js`, `panel.js`, `campaign.js`, `missions.js`, `gamepad.js`, `saves.js`, `vehicles.js`, the `voice-*` files and the rest) | Other owners; `rampage.js` changed in two of the six commits main gained during this check |
| `cms/rampage/tech-race-*.js`, `tech-race-ui.css`, `cms/rampage/tech-race/**`, `tests/tech-race-*` | Antigravity and Gemini |
| `static/rack/**`, `static/dot/**`, `static/models/glb/**`, `tools/dot-architect-*`, `cms/campus3d.js`, `cms/engineer/**`, `intelligence/**` | Dot Architect, Ask Dot, the campus builder and the site |
| `cms/midnight/studio.py` | Dot / Codex |
| `cms/rampage/TEXTURES.md`, `TEXTURES.json` by hand; `tools/td-textures.built.json`, `tools/td-textures.sources.json` | The record is written by `tools/td_ledger.py` only; the two JSON files belong to the surfaces build |
| `cms/rampage/look.js`, `surfaces.js`, `VISUAL-STANDARD.md` | Fable's, but other waves; GAME-MATERIALS-002 is open on its own branch |
| `releases/**`, `vendor/**`, `.github/workflows/**` | Release packages, bundled libraries, automation |
| `review/<other id>/**`, any other branch, and main | Other waves and the release owner |
| In the main checkout: the lock files, the handoff notes, the uncommitted `tools/projects.py`, the untracked review folders | Other agents' uncommitted work |
| In the reference folder: everything | Another agent's projects. The brief for this inventory says three `.blend` files there were open in Blender, two with unsaved changes; that was not checked here |

### May add

- New models in `cms/cast` under names that do not exist yet. `tools/td_kit2/build.py:16, 82` writes `<file>.glb`, `<file>-lod1.glb` and `<file>-lod2.glb`, and the first part is on this branch as `kit2-gpu-fhfl`. No model on main starts with `kit2-` or ends in `-lod1` or `-lod2` (existing level suffixes are `-mid`, `-mini`, `-lite` and `-far`), and no other branch has a `kit`-named file in `cms/cast` beyond KIT-001's. Each one placed directly in `cms/cast` is published by the next Studio build (`studio.py:48-50`), so three levels of each part means three published files.
- The same part key in two kits, as long as the file, the root node and the version differ. KIT-001 and KIT-002 each have a part keyed `gpu-fhfl`: `kit-gpu-fhfl.glb` (root `kit_gpu_fhfl`, root property `kit_version` "KIT-001") and `kit2-gpu-fhfl.glb` (root `kit2_gpu_fhfl`, `kit_version` "KIT-002", and `kit_lod`). Both roots carry `kit_kind`, which is all that `partOf()` in `kit.js` looks for, so code that must tell the kits apart reads `kit_version`. Anyone who binds a part names the kit version with the key.
- A data file beside the models, knowing that it stays out of the site. `cms/cast/kit2.json` is on this branch; `.json` is not among the suffixes at `studio.py:49`, so the Studio build will not publish it. Today only `tests/kit2.test.mjs` and the builder read it. If a page is ever to read the KIT-002 numbers, they ship as a `.js` module as `kit.js` does, or Dot / Codex add the suffix.
- A new script in `cms/cast` with its own version name and an "Owner: Fable" header, for example the KIT-002 numbers and anchors. It is published like the models. The texture test reads every `.js` in `cms/cast` and `cms/rampage` for textures made in code (`tests/textures.test.mjs:57-61`), so a texture made there needs a line in the record tool.
- Pictures inside a model. The Studio build already serves embedded pictures for 136 models (`studio.py:52-57`). A model that carries pictures must belong to a group in `tools/td_ledger.py` with a record level, a source, a licence and the evidence, and a model without pictures must not be in a group (`tools/td_ledger.py:314-317` on main; `tests/textures.test.mjs:23-24`). Of the three levels of the first part, the closest two carry one label picture each and the farthest carries none, so only the first two belong in the group, and that is how `e6530b9` records them. The level "own" exists for work made in this project with no outside source (line 27); no model group on main uses it yet.
- A picture file of its own only as `.jpg` (or `.hdr`). A `.png`, `.webp` or `.ktx2` placed in `cms/cast` is not published, because `studio.py:49` lists the suffixes.
- The source `.blend` under `cms/cast/source/`. The build reads only the top level of `cms/cast`, so that folder is not published. On main the folder does not exist yet; KIT-001's source stayed on its branch.
- Builder and tools under `tools/` with new names (`tools/td_kit2/` is there), and a built record of its own beside `tools/td-kit.built.json`, not inside it.
- Tests as new files in `cms/rampage/tests/`. None is published (`studio.py:229` [231]).
- Everything under `review/game-asset-fidelity-003/`.
- The texture record, through its tool: after the models are in place, `python tools/td_ledger.py` rewrites `TEXTURES.md` and `TEXTURES.json`. Both are files on main, so the change is named in the report for Dot.

### Needs agreeing first, with the owner named

| Change | Owner | Where |
|---|---|---|
| The Workbench shows a KIT-002 part instead of a stand-in | Antigravity | Registry in `tech-race-adapter.js`, or a registry passed in through `options.assets` |
| The catalogue gains or changes a part | Gemini | `tech-race/data/tech_catalog_v1.json` |
| Dot Architect offers a KIT-002 part | Dot Architect's owner | `static/rack/dot-assets.js` |
| A part is placed in the game scene | Whoever holds `rampage.js` then; released by Dot | A marked hook, as GAME-ASSET-FIDELITY-002 did |
| Another file type or folder is published | Dot / Codex | `cms/midnight/studio.py` |
| Any change to a KIT-001 file | Fable, with Antigravity following | A KIT-001 rebuild with a new version name |

### Three facts for the report to Dot

- The branch was cut from `c741f10` and main is at `9163a9d`. The six commits in between add `tools/td_ledger.py`, `tests/lights.test.cjs`, `tests/tech-race-011b.test.mjs`, `voice-radio.mjs` and 19 voice lines under `cms/cast/voice/`. They change `TEXTURES.md`, `TEXTURES.json`, `rampage.js`, `studio.py`, `campaign.js`, `missions.js`, `vehicles.js`, `voice-bridge.mjs`, `tests/kit-rows.test.cjs` and eight Tech Race files. No kit model, `kit.js`, `kit-rows.js`, `tools/td-kit.built.json` or `tests/kit.test.*` changed, and nothing directly in `cms/cast` changed.
- On main at `9163a9d`, `python tools/td_ledger.py check` exits 1: "out of date: TEXTURES.json, TEXTURES.md". Commit `9163a9d` moved six places in `rampage.js` down by 13 lines (for example the shop lettering from line 1366 to 1379) and the record still has the old numbers. `node cms/rampage/tests/textures.test.mjs` still passes, because it does not compare line numbers. The next run of the tool on main's files will rewrite those six numbers together with the wave's own lines.
- Commit `e6530b9` on this branch adds its own `tools/td_ledger.py` and rewrites `TEXTURES.md` and `TEXTURES.json`. The tool is main's copy with 17 lines added and one changed: a `kit2` group with the record level "own", and an exception for a tree that lacks the GAME-STEADY-LIGHTS-001 change. The record is written on the files of `c741f10` (24 places where code makes a texture; main has 25). Main already has that tool and a newer record, so these three files cannot go onto main as they are: the tool's changes go on top of main's copy, and the record is written again there.

One name to keep apart: `tools/td_kit2/studio.py` is the render studio of this wave. `cms/midnight/studio.py` is the Studio build of the site and is not this wave's.

## How this was checked

All git commands were read-only (`log`, `show`, `ls-tree`, `ls-files`, `diff`, `status`, `branch -r`, `for-each-ref`, `rev-list`, `rev-parse`, `grep`, `reflog`). No fetch was run, so "remote" means the remote-tracking refs as this machine last saw them. Tests ran with Node 26.13.0 and Python 3.12.10.

| Check | Where | Result |
|---|---|---|
| `node cms/rampage/tests/kit.test.mjs` | work copy at `c741f10`; copies of `09f3c20` and `9163a9d` | 14 passed, all three |
| `node --test cms/rampage/tests/tech-race-kit-bridge.test.mjs` | the same three | 6 pass, 0 fail, all three |
| `node cms/rampage/tests/textures.test.mjs` | work copy at `c741f10` | 6 checks pass, the 7th fails: `tools/td_ledger.py` is not there |
| the same | copies of `09f3c20` and `9163a9d` | 7 passed, both |
| `python tools/td_ledger.py check` | copy of `09f3c20` | exit 0, the record matches |
| the same | copy of `9163a9d` | exit 1, both record files out of date (six line numbers) |
| `kit.test.mjs` and the bridge test again | work copy at 07:57, with the `kit2-*` files of `e6530b9` present | 14 passed; 6 pass, 0 fail. New files beside the KIT-001 ones do not disturb its pins |
| `textures.test.mjs` again | the same moment, before the record was rewritten | failed at its 2nd check: the three `kit2-*` models were not yet on the record. Not run again after `e6530b9` |
| SHA-256 of the five kit models | work copy | each equals the value in `tools/td-kit.built.json` |
| The five kit models, `kit.js`, `kit-rows.js`, `tools/td-kit.built.json`, `tests/kit.test.mjs`, `tests/kit.test.cjs`, `tests/textures.test.mjs`, `VISUAL-STANDARD.md`, `cms/cast/loader.js` | `c741f10` against `9163a9d` | same blob in both |
| Search for a later asset ID or kit version | 117 local refs, messages and files | only this branch |
| Search for `CODEOWNERS`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `CONTRIBUTING.md`, `OWNERS` | 116 refs (before this branch was pushed) | none on any |
| Search for calls of `setDRACOLoader`, `setMeshoptDecoder`, `setKTX2Loader` | game code on main | only their definitions inside `cms/cast/loader.js`; no game code calls them |

The copies were made with `git archive` into a scratch folder outside the repository, so that the tests could run on main's files without changing this work copy. The record tool needs `cms/midnight/art/logo-night.png` beside the game files; without it the check reports a false difference.

Two working notes. Git on this machine converts line endings (`core.autocrlf=true`, no `.gitattributes`): in the work copy `kit.js`, `kit-rows.js` and `tools/td-kit.built.json` have CRLF endings and differ from the committed bytes only by that, while the `.glb` files and the source `.blend` are byte-identical to what is committed. The git author name does not identify an agent: the owner's identity is on 252 of main's 382 commits, including Dot's integrations and the Tech Race work. Trailers are more telling where they exist.

## Not verified

- **Who made DOT-ARCHITECT-001A, DOT-ARCHITECT-CAMPUS-001A, GAME-ANIM-CAMERA-001, GAME-PERF-001 and GAME-TECH-RACE-011B.** No file, commit message or trailer names the agent. The owner's request says "Antigravity Dot Architect". Those commits share a time zone (+0000) with the Tech Race branches, while Fable's, Dot's and Claude Sonnet's are at -0600. That is a hint and no more.
- **Whether "Gemini Tech Race" still means only `cms/rampage/tech-race/**`.** The header calls the files verbatim Gemini packages; 011B has since changed two of them on main.
- **Walt's role**, and whether Dot and Codex are one agent or two.
- **Hermes.** Nothing in the repository gives it a role. Whether it has one outside the repository was not checked.
- **The remote beyond what this machine has seen.** No fetch was run. Merge `3c2265d` names a branch `game-tech-race-011b` that has no local ref, so other branches may exist on the remote, and one of them could use an ID that looks free here.
- **Plans and messages that are not in git.** An ID can be reserved in a chat or a task list. Only git, the lock files and the notes named above were read.
- **Files not read:** the two private review folders in the main checkout; the pictures and other files of `review/dot-architect-*` and `review/fable-art-30` beyond the brief; the reference folder beyond its file names and the head of its notes. No file read there says who owns the reference folder.
- **Compressed models.** That the game cannot load Draco, meshopt or KTX2 data rests on the text search above. No compressed file was loaded to prove it.
- **Browser tests** (`kit.test.cjs`, `kit-rows.test.cjs`, `lights.test.cjs` and the like) were not run.
- **The live site** was not looked at. "On main" here never means "published".
- **What Dot takes from `tools/` and `review/`.** For KIT-001 the builder stayed on the branch; for GAME-STEADY-LIGHTS-001 the record tool went to main. No written rule says which applies.
