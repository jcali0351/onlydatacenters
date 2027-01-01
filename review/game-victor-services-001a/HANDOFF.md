# GAME-VICTOR-SERVICES-001-A

Victor's three-tab service selector. Review only: no file outside this folder is changed, and the game does not load it yet. Made from main `a495ba8`, branch `game-victor-services-001a`.

| Tab | What it does |
|---|---|
| Technology | the existing Workbench parts shop, same list and same purchase code |
| Narcotics | "Cold Manifest", a fictional contraband investigation |
| Trafficking | "Safe Passage", a fictional rescue investigation |

Victor wants both crimes stopped. Nothing illegal can be bought, sold, made or arranged, and no real drug is named.

## Try it

`node review/game-victor-services-001a/tools/play.cjs` prints a desktop, a touch and a "no quest system" address. Each walks you up to Victor in the real Campaign. It patches a temporary copy, not the repository. The review page's quest system is a stand-in that forgets everything on reload. Pictures: `shots/`.

## Integrate (Astra)

1. Copy `victor-services.js` to `cms/rampage/victor-services.js`.
2. `git apply review/game-victor-services-001a/integration.patch`. It changes:
   - `cms/rampage/rampage.js`: one import; the tabs mounted in Victor's `open()`; `relist` so the tab can ask for the existing shop list again; controller and key presses passed to the tabs.
   - `cms/midnight/studio.py`: the module added to the build's list. Without this the live import fails.
3. Run the tests below again, then your usual release check.

If the gala rig has moved nearby lines, all five places in `rampage.js` are inside the `victor` block, plus the import.

## Quest callback

No Carbon quest schema was found on any pushed branch, so there is no quest engine here. Set this when one exists:

```js
camp.victorQuests = {
  status(id) {},  // a state word from mission-data.js state_enum
  start(id) {},   // true when it started, otherwise false; may be a promise
};
```

Stable ids: `victor_case_cold_manifest`, `victor_case_safe_passage`. Objective ids and wording are in `CASES`, in the `{id, label}` shape of `mission-data.js`.

**Until `camp.victorQuests` is set, both cases say "not open yet" and their button is off.** The ids are not in `mission-data.js`, and the mission ledger drops ids it does not know, so a quest owner must add them there or keep its own state. No reward is defined.

## Controls

| | Change tab | Choose | Close |
|---|---|---|---|
| Keyboard | Left, Right, Home, End on a tab | Tab, then Enter or Space | Escape; P pauses |
| Controller | bumpers, D-pad left or right | D-pad up or down, then A | B; Menu pauses |
| Touch, mouse | tap | tap | Return to street |

## Tested, in the real game with the patch

`PLAYWRIGHT=... CHROME=... node tools/play.cjs tools/services.test.cjs`: 21 checks passed, about 50 s. `ONLY=controller` runs one part.

- Changing tabs, starting cases and closing leave credits and parts exactly as they were.
- A half-finished purchase is dropped when you leave the tab; pressing its old button buys nothing. A confirmed purchase is charged once.
- A double press starts a case once. A refused, failing or slow start is handled, including closing in the middle.
- Three phone sizes: every button at least 44 px and on screen.
- If the shop cannot load, the cases and closing still work.
- The game's own `gamepad.test.cjs` (14) and `missions.test.cjs` (16) pass on the patched copy.

Two tests in `tech-race-adapter.test.mjs` fail on main `a495ba8` without this work: `matchMedia is not defined`.

Not tested: a real phone, a physical controller, a screen reader, the full Studio build.
