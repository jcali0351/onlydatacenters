# Total Demolition — Lane 6 HUD and inventory, waves 1 and 2

Base: `github.com/jcali0351/onlydatacenters`, game source `cms/rampage/`, main commit **975581a** (`975581a0bbe0a194697ea94824be14c974aa3249`). Also reviewed `releases/README.md`, `ODC-GAME-022A-controller.zip` and `ODC-GAME-022B-missions.zip`.

Owners: **Claude** integrates into `panel.js` and `rampage.js`; **Fable** owns visual review. This is an additive 2D kit. Nothing in the engine, live files or saves has been changed.

## Files

| File | Owner | Use / integration hook |
|---|---|---|
| `hud.css` | Claude, Fable | Styles. Load after `rampage.css`. Every selector uses a `tdhud-` class; every custom property and keyframe uses `--tdhud-` or `tdhud-`. |
| `hud.js` | Claude | Classic script exposing `window.TDHUD`. Icons are embedded, so the runtime only needs `hud.css` and `hud.js`. |
| `preview.html` | Fable, Claude | Interactive preview of all components and states. Not for production. Query flags: `?large` for 200% text, `?shot` for long-lived demo toasts. |
| `preview.js` | Fable | Preview-only fictional sample data and demo controls. |
| `preview-three.js` | Fable | Optional preview button that dynamically loads `../../live/three.module.min.js` and applies the emblem PNG to a single plate. Needs HTTP. |
| `check.cjs` | Claude | Local headless Chrome check. `node check.cjs` recreates screenshots; add `--png` to export PNGs or `--three` to test the optional 3D preview. Uses a temporary local profile and removes it. |
| `MANIFEST.md` | Claude, Fable | This document. |
| `LICENSES.md` | Fable | Asset and dependency licensing. |

### SVG assets and PNG exports

Each SVG below has a matching transparent PNG at `assets/png/<same-name>.png`. Fable owns the artwork; Claude can use the runtime icon key in item data. The standalone frame files can be used as nine-slice `border-image` sources or as textures; HUD panels themselves draw equivalent frames in CSS.

| SVG | PNG | Runtime use |
|---|---|---|
| `assets/emblem-demolition.svg` | `assets/png/emblem-demolition.png` | Standalone preview / texture |
| `assets/frame-panel.svg` | `assets/png/frame-panel.png` | Optional frame artwork |
| `assets/frame-slot.svg` | `assets/png/frame-slot.png` | Optional frame artwork |
| `assets/icon-battery.svg` | `assets/png/icon-battery.png` | `icon: 'battery'` |
| `assets/icon-check.svg` | `assets/png/icon-check.png` | `icon: 'check'` |
| `assets/icon-close.svg` | `assets/png/icon-close.png` | `icon: 'close'` |
| `assets/icon-coolant.svg` | `assets/png/icon-coolant.png` | `icon: 'coolant'` |
| `assets/icon-core.svg` | `assets/png/icon-core.png` | `icon: 'core'` |
| `assets/icon-crate.svg` | `assets/png/icon-crate.png` | `icon: 'crate'` |
| `assets/icon-dozer.svg` | `assets/png/icon-dozer.png` | `icon: 'dozer'` |
| `assets/icon-drone.svg` | `assets/png/icon-drone.png` | `icon: 'drone'` |
| `assets/icon-hammer.svg` | `assets/png/icon-hammer.png` | `icon: 'hammer'` |
| `assets/icon-health.svg` | `assets/png/icon-health.png` | `icon: 'health'` |
| `assets/icon-heat.svg` | `assets/png/icon-heat.png` | `icon: 'heat'` |
| `assets/icon-mission.svg` | `assets/png/icon-mission.png` | `icon: 'mission'` |
| `assets/icon-move.svg` | `assets/png/icon-move.png` | `icon: 'move'` |
| `assets/icon-power.svg` | `assets/png/icon-power.png` | `icon: 'power'` |
| `assets/icon-pulse.svg` | `assets/png/icon-pulse.png` | `icon: 'pulse'` |
| `assets/icon-uptime.svg` | `assets/png/icon-uptime.png` | `icon: 'uptime'` |
| `assets/icon-warning.svg` | `assets/png/icon-warning.png` | `icon: 'warning'` |
| `assets/icon-wrench.svg` | `assets/png/icon-wrench.png` | `icon: 'wrench'` |
| `assets/rarity-common.svg` | `assets/png/rarity-common.png` | `rarity: 'common'` |
| `assets/rarity-epic.svg` | `assets/png/rarity-epic.png` | `rarity: 'epic'` |
| `assets/rarity-legendary.svg` | `assets/png/rarity-legendary.png` | `rarity: 'legendary'` |
| `assets/rarity-rare.svg` | `assets/png/rarity-rare.png` | `rarity: 'rare'` |
| `assets/rarity-uncommon.svg` | `assets/png/rarity-uncommon.png` | `rarity: 'uncommon'` |
| `assets/scene-campus.svg` | `assets/png/scene-campus.png` | Standalone preview / texture |

### Screenshots

Owner: Claude and Fable, for visual review. `screenshots/desktop-1440.png`, `screenshots/desktop-1440-full.png`, `screenshots/mobile-390.png`, `screenshots/mobile-390-inventory.png`, `screenshots/mobile-390-full.png`, `screenshots/mobile-390-large-text.png` (200%), `screenshots/mobile-390-large-text-inventory.png` (200%), `screenshots/desktop-1440-large-text.png` (200%).

## Budgets and licenses

- HUD runtime: 0 triangles. Fonts are the existing system/local font stack; no font files are bundled.
- `hud.js` and `hud.css`: about 11.3 KB and 5.2 KB gzip respectively.
- PNG icons, rarity marks, frames and emblem: 128×128. The preview-only campus scene is 1024×512. All are within 1024 px. Total PNG size is about 148 KB.
- Optional preview plate: 12 triangles, one 128×128 texture, rendered once. No LODs or instancing are needed for these 2D assets. If many plates are ever placed in the game scene, reuse one material/texture and use InstancedMesh.
- All HUD artwork and code in this folder are original. No third-party game art or runtime libraries. See `LICENSES.md`.

## Quick start

```html
<link rel="stylesheet" href="hud/hud.css">
<script src="hud/hud.js" defer></script>
<div id="new-hud" data-tdhud></div>
```

```js
const hud = TDHUD.init('#new-hud', { weaponSlots: 3, capacity: 12, isolateEvents: true });
hud.setHealth(78, 100).setUptime(92, 100).setHeat(36, 100).setGrowth(180);
const item = {
  id: 'core-1', name: 'Sunwell core', icon: 'core', rarity: 'legendary',
  qty: 1, type: 'Power module', description: 'Powers the next expansion.',
  stats: { Output: '+100 MW' }, ammo: '24 / 48', cooldown: 6, equippable: true
};
hud.setInventory([item, null]).select(0);
hud.setWeapon(0, item).equip(0);
hud.setMission({
  title: 'Cold Start', description: 'Restore the first hall.',
  objectives: [{ text: 'Install power modules', current: 2, target: 4 }],
  reward: '250 XP'
});
hud.toast({ id: 'scrap', name: 'Copper scrap', icon: 'battery', rarity: 'common', qty: 3 });
```

## API

`TDHUD.init(elementOrSelector, options)` creates the default instance and returns it. `TDHUD.create(elementOrSelector, options)` creates an independent instance with the same methods. Calling any instance method directly on `TDHUD`, such as `TDHUD.setHealth()` or `TDHUD.toast()`, uses the default instance; if none exists it mounts into `[data-tdhud]` or a new body element.

Options:
- `components`: any of `vitals`, `growth`, `weapons`, `mission`, `toasts`, `inventory`. Default: all.
- `layout: 'flat'`: stack the selected components vertically. One or two selected components default to flat.
- `weaponSlots` (3), `hotkeys` (array of display labels), `hotkeysEnabled` (false by default): enables document-level equipment hotkeys.
- `capacity` (12).
- `growthMin` (10), `growthMax` (1000), `milestones` ([10, 30, 100, 300, 1000]), all in MW.
- `thresholds`: fractions `{ warning: .5, critical: .25, heatWarning: .7, heatCritical: .9 }`. Health and uptime warn when low; heat warns when high. Values can be overridden individually.
- `toastDuration` (4500 ms, minimum 500), `maxToasts` (4), `floatingToasts` (false): floating notifications appear at the top right of the viewport.
- `isolateEvents` (false): stop HUD pointer, touch, click and keyboard bubbling so game controls do not also react. Capture-phase listeners on the game still run.
- Callbacks: `onSelect`, `onMove`, `onEquip`, `onUse`.

| Method | Behavior |
|---|---|
| `setHealth(value, max = 100)`, `setUptime(value, max = 100)`, `setHeat(value, max = 100)` | Clamp values and set normal, warning or critical state. If max is omitted, the previous max is kept. |
| `setGrowth(mw)` | Logarithmic meter from 10 MW to 1 GW by default; 100 MW is the midpoint. Values above the maximum clamp. Values below 10 MW show their actual number with an empty bar. |
| `setWeapon(slot, itemOrNull)`, `setWeapons(items)` | Set equipment. Replacing a weapon clears that slot's cooldown. Slots are zero-based. |
| `equip(slot)` | Select an occupied equipment slot. |
| `startCooldown(slot, seconds)` | Start an automatic countdown. |
| `setCooldown(slot, remainingSeconds, totalSeconds)` | Set a game-driven cooldown manually. Pass 0 to clear. |
| `use(slot = equipped)` | Returns false if empty or cooling down; otherwise emits `use` and starts `item.cooldown` if present. This API does not itself change game state. |
| `setInventory(items, capacity?)` | Set items; `null` represents an empty slot. |
| `select(index)` | Select an inventory slot; `-1` clears selection. |
| `move(from, to)` | Swap two inventory slots or move into an empty slot. |
| `setMission(missionOrNull)` | Set title, optional description, objectives and reward. Each objective has `text`, `current`, `target`, optional `done` and `optional`. Progress averages objective fractions. |
| `toast(itemOrString)` | Show loot. Matching `id`, or matching name and rarity when no id exists, merges quantities and restarts the timer. Oldest toast is removed above the limit. Returns a numeric toast id. |
| `dismissToast(id)`, `clearToasts()` | Remove one or all notifications. |
| `setLargeText(boolean)` | Toggle 200% text size. |
| `getState()` | Return a JSON snapshot. |
| `destroy()` | Clear timers and listeners and empty the mount element. |
| `TDHUD.renderCard(element, item)` | Static helper that renders a standalone item card into an element. |
| `TDHUD.icon(name)` | Static helper returning embedded SVG markup for a known icon key; unknown keys fall back to the crate. |

Most setters are chainable. Rarity values: `common`, `uncommon`, `rare`, `epic`, `legendary`. User-provided strings are escaped.

Bubbling events on the mount element:
- `tdhud:select`: `{ index, item }`
- `tdhud:move`: `{ from, to, items }`
- `tdhud:equip`: `{ slot, item }`
- `tdhud:use`: `{ slot, item }`

## Engine fit and integration notes

**Loading.** `cms/rampage/rampage.html` loads `rampage.css` and the module `rampage.js`. Copy `hud.css` and `hud.js` into a new `cms/rampage/hud/` folder and add the two tags to `rampage.html`. Deferred scripts and module scripts run in document order, so place the deferred classic script before the game's module script. Alternatively, load it dynamically and wait for its `load` event. Alternatively Claude can convert the last line of `hud.js` into an ES export. Do not ship `preview*` or `check.cjs` with the game.

**Mounting.** Create a dedicated container; do not call `TDHUD.init('#hud')`, because mounting replaces the container's inner HTML and the existing HUD contains nodes that `rampage.js` still updates (`#hp`, `#up`, `#heat`, `#gun`, `#ammo`, `#got`, map and crosshair). Keep those nodes. Instead:
- Append a child container to `#hud` for a compact in-game instance, for example `TDHUD.create(el, { components: ['vitals', 'growth'] })`. `#hud` is `pointer-events: none`; the new root restores `pointer-events: auto`, so keep the container only as large as its content.
- Mirror visibility: if the container is outside `#hud`, hide it whenever the menu, pause or character panel is shown.
- Mount inventory inside the existing character panel through `createPanel()` in `panel.js`, outside the old `#panel`-specific styled subtree where possible. Release pointer lock and freeze gameplay while the inventory is open, as the existing panel's `opened`/`closed` hooks do in `rampage.js`. `resume()` requests pointer lock.
- Hide the old visual sections only after the replacement is working. Keep the crosshair, map, clock and touch controls.
- The full default layout is designed for an inventory/pause screen. During play, mount only the components needed.

**State mapping**, mainly from `function hud()` in `rampage.js`:

| New HUD | Existing engine state |
|---|---|
| Health | `hud.setHealth(who().hp, 100)`. The engine displays health as 0–100; `gear.totals().maxhp` modifies incoming healing/damage. |
| Uptime | `mode === 'camp' ? camp.state.uptime : uptime`, 0–100. `camp.hud()` overwrites the old `#up` in campaign mode, so read campaign state after `camp.hud()`. `camp.site()` also returns `{ served, uptime, units }`. |
| Heat | `heatV`, 0–100, changed by `heat(n)` and decaying over time. |
| Growth | `mode === 'camp'` → `camp.state.served`. Other power fields: `camp.state.load`, `power`, `cooling`, `cash`. The current campaign starts below 10 MW (starting site has one 2 MW server pod and one 4 MW generator), so the meter displays the actual sub-10 value with an empty bar. |
| Equipment | `guns[gi2]` with `name`, `ammo`, `mag`; vehicles use `vehicles.hud()` or the dozer cannon. Engineer tools: `TOOLS[camp.state.tool]` from `campaign.js`, fields `id`, `name`, `note`, `cost`; role is `camp.state.role`, changed with `camp.role()` / `camp.pickTool()`. |
| Cooldown | Dozer/general fire delay `cool`; on-foot reload `man.rel`. Drive these with `setCooldown(slot, remaining, total)`. Update weapon slots only when the equipped item changes, because `setWeapon` resets cooldown. |
| Inventory | `gear.state.bag`, `gear.state.worn`, `gear.state.scrap`; subscribe with `gear.on(...)`. Bag capacity is `CAP = 48` in `gear.js`. |
| Loot | `function toast({ text, note, color, up, big })` in `rampage.js`, which writes to `#got`; loot pickups come from `createLoot()` in `loot.js`. Gear drops are `{ kind: 'gear', item }`; other drops are `cash`, `scrap`, `health`. Forward each pickup once, not every frame. |
| Missions | `camp.state.contract` indexes campaign contracts. For the story, the mission controller from `createMissions()` exposes `ledger`, `cur`, `on`. `ledger.active`, `ledger.steps(k)`, `ledger.step(k)` and `MISSIONS` provide the active mission and objectives; `cur` is `{ o, P, k, n }`. Map mission `title` and objective `label`, then `cur.n` as needed. |

Gear item mapping from `gear.js`:

```js
import { RARITY, KINDS, fmt } from './gear.js';
const toHud = it => ({
  id: String(it.u),
  name: it.n,
  rarity: RARITY[it.r].name.toLowerCase(),
  icon: KINDS[it.k].gun !== undefined ? 'pulse' : 'crate',
  type: 'Level ' + it.l,
  stats: Object.fromEntries(it.a.map(([s, v], i) => ['Stat ' + (i + 1), fmt(s, v)]))
});
hud.setInventory(gear.state.bag.map(toHud), 48);
```

**Write back through the engine.** The new HUD keeps its own presentation state and never writes to local storage. On equip events, resolve `item.id` and call `gear.equip(u)` for gear, `setGun` for guns, or `camp.pickTool()` for tools, then refresh from engine state. `gear.equip` moves an item out of the bag, so discard local ordering differences by refreshing. Use `tdhud:move` only to persist a visual order or to reorder `gear.state.bag` through an engine-owned method.

**Rendering cost.** Do not call DOM-rebuilding methods (`setInventory`, `setWeapon`, `setWeapons`) on every frame. Update inventory on `gear.on`, and call `setMission` only when mission progress changes. `setMission` already ignores identical successive announcements. Throttle vital updates to rounded values if desired.

**GAME-022A controller compatibility.** `gamepad.js` focuses `button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex='0']`, so the HUD controls are discoverable once Claude includes the mounted container in the gamepad's active menu screen. The controller activates items with `click()`, which the HUD supports. Hotkey labels accept controller glyphs through the `hotkeys` option. Keep `hotkeysEnabled` off and let the game's existing input handling choose equipment if there is any conflict.

**GAME-022B mission compatibility.** M opens the contract board. The inventory does not handle M and lets it propagate to the game, including when `isolateEvents` is enabled. Shift + arrows moves the focused inventory item by one slot, swapping with the destination. X picks up the focused item; arrows then choose a destination, and X or Enter drops it. Escape cancels. Mission progress remains saved by the engine as `mission_ext` in `odc.total-demolition.checkpoint.v2`; this kit does not alter saves. Feed `setMission` from `missions.js` `track()`, and hide either the old mission tracker or the new one to avoid duplicates.

The game body uses `touch-action: none` and disabled page scrolling. Give any game overlay containing this HUD its own scrolling (`overflow: auto; touch-action: pan-y`) and reserve space for existing touch controls.

**Rollback.** Purely additive: remove the two tags and the mount container, restore visibility of the old HUD sections, and delete the copied folder. No save migration is involved.

## Accessibility

- Health, uptime and heat use `role="meter"`; growth, mission and objective progress use `role="progressbar"`. All expose min, max, current value and, where useful, readable value text.
- Separate polite live regions announce vital-state changes, mission changes, inventory moves and loot. Toasts pause on hover or focus, can be paused with a button, and have individual dismiss buttons.
- Inventory is a `listbox` of `option` elements with roving tabindex. Arrow keys move in two dimensions; Home and End jump to the ends; Enter or Space selects. Shift + arrows moves the focused item one slot. X picks up an item, then arrows and X or Enter move it; Escape cancels. The **Move selected** button gives touch users an alternative to dragging. Dropping an item onto an equipment slot equips it.
- Touch: tap to select; hold for about 350 ms and then drag to reorder. Normal vertical swiping still scrolls.
- Buttons, inventory options and demo controls are at least 44×44 CSS px.
- Rarity and status are conveyed by text and distinct symbols as well as color. Focus outlines are highly visible; forced-colors styles are included.
- `prefers-reduced-motion: reduce` disables transitions and animations.
- Text uses relative sizes and layouts reflow through container queries. The 200% text mode doubles component text and switches to a single-column arrangement.

## Verification

Run with `node check.cjs --three`. Headless Chrome checks at 1440 px desktop, 390 px mobile, and both widths at 200% text found no horizontal overflow and no controls smaller than 44×44 px. Tap selection, keyboard navigation and moving, mouse dragging, status thresholds, logarithmic midpoint and clamping, toast merging, toast limit, auto-dismiss, cooldown blocking, escaped text and reduced motion all passed. No browser errors were reported. Contrast for the main text and rarity colors against the principal dark backgrounds is at least 4.5:1. The optional three.js preview rendered successfully over HTTP.

Testing used desktop Chrome emulation. Physical touch devices, screen readers and in-game integration have not been tested yet.

## Wave 2

Base: `github.com/jcali0351/onlydatacenters`, main **975581a** (`975581a0bbe0a194697ea94824be14c974aa3249`). Reviewed against `cms/rampage/` and the staged `releases/ODC-GAME-022A-controller.zip` and `releases/ODC-GAME-022B-missions.zip`.

### Wave 2 files

| File | Owner | Integration hook |
|---|---|---|
| `hud-wave2.css` | Claude, Fable | Load after `hud.css` and the game's `rampage.css`. |
| `hud-wave2.js` | Claude | Classic script. Load after `hud.js`; adds wave 2 methods to existing and future HUD instances. |
| `preview-wave2.js` | Fable, Claude | Preview-only demo controls. Do not ship with the game. |
| `check-wave2.cjs` | Claude | Wave 2 checks and screenshots, loaded by `check.cjs`. Do not ship with the game. |
| `assets/wave2-contract.svg`, `assets/wave2-fire.svg`, `assets/wave2-hand.svg`, `assets/wave2-hit-arc.svg`, `assets/wave2-pause.svg`, `assets/wave2-shield.svg`, `assets/wave2-wheel.svg` | Fable | Original SVG artwork. Each has a transparent 128×128 PNG with the same basename in `assets/png/`. |

Updated for wave 2: `hud.js`, `preview.html`, `check.cjs`, `MANIFEST.md`, `LICENSES.md`, and the wave 1 screenshots. `hud.css` itself is unchanged; wave 2 styles are in the additional stylesheet.

Screenshots: `screenshots/desktop-1440-large-text-wave2-character.png`, `screenshots/desktop-1440-large-text-wave2-contract.png`, `screenshots/desktop-1440-large-text-wave2-effects.png`, `screenshots/desktop-1440-large-text-wave2-touch.png`, `screenshots/desktop-1440-wave2-character.png`, `screenshots/desktop-1440-wave2-contract.png`, `screenshots/desktop-1440-wave2-effects.png`, `screenshots/desktop-1440-wave2-fullscreen.png`, `screenshots/desktop-1440-wave2-pause.png`, `screenshots/desktop-1440-wave2-touch.png`, `screenshots/mobile-390-large-text-wave2-character.png`, `screenshots/mobile-390-large-text-wave2-contract.png`, `screenshots/mobile-390-large-text-wave2-effects.png`, `screenshots/mobile-390-large-text-wave2-touch.png`, `screenshots/mobile-390-wave2-character.png`, `screenshots/mobile-390-wave2-contract.png`, `screenshots/mobile-390-wave2-effects.png`, `screenshots/mobile-390-wave2-fullscreen.png`, `screenshots/mobile-390-wave2-touch.png`.

Budgets: 0 triangles for HUD components; the seven new PNGs are 128×128. Wave 2 runtime: `hud-wave2.js` about 10.2 KB gzip and `hud-wave2.css` about 4.3 KB gzip. All artwork is original; fonts and optional three.js licensing are unchanged.

### Wave 2 API

| API | Behavior |
|---|---|
| `TDHUD.create(el, { effects: true })` or `effects: { container }` | Enables screen effects immediately. `enableEffects({ container, hold })` enables or relocates them later. Without a container, effects are fixed to the viewport on `document.body`; a container should be `position: relative`. `hold: true` keeps transient effects until cleared and is used only by the static preview gallery. |
| `damage(intensity = 1)` | Shows the damage vignette. Intensity is 0–1. |
| `hit(angleDeg, intensity = 1)` | Shows a directional arc for 1.4 seconds and the damage vignette for 0.9 seconds. 0° is ahead/up, 90° right, 180° behind/down, 270° or −90° left. Angles wrap. Up to six arcs are shown; intensity 0 shows nothing. |
| `setHealth(value, max)` | When effects are enabled, automatically shows the low-health vignette at 25% or below (configurable through `thresholds.critical`) and removes it after recovery. |
| `setLowHealth(boolean)` | Manually shows or hides the low-health vignette. |
| `clearEffects()` | Removes transient damage and hit effects. Low health remains until health recovers or `setLowHealth(false)`. |
| `openContract(data)`, `openObjective(data)` | Opens a modal dialog. Data: `id`, `title`, `briefing`, optional `speaker`, `kicker`, `objectives` (strings or `{ text, label, done, optional }`), optional `choices` (`{ id, label, selected, disabled, objectives }`), `reward` (string or array), `note`, `disabled`, `acceptLabel`, `declineLabel`, `onAccept`, `onDecline`, `onClose`. Returns false without opening if another HUD dialog, `#msheet`, or `#padset` is already open. |
| `openPause(data)`, `openCharacter(data)` | Opens the pause or character panel as a modal. Same blocking rules. |
| `closeDialog()` | Closes this instance's modal. |
| `TDHUD.renderCharacter(element, data, mode)` | Inline panel; `mode` is `character` or `pause`. Returns `{ element, update(data, mode), destroy }`. |
| `TDHUD.characterFromGear(gear.state, gear.weapon(index), rules)` | Converts engine data into the panel format. Pass `import * as rules from './gear.js'`. Uses 100 as the default percentage-bar scale, 60 for Armor, and at least the displayed requirement for Health and Critical damage; adjust returned `max` values if the game has different caps. |
| `TDHUD.skinContractBoard(target?)` | Adds reversible visual classes to the existing 022B `missions.sheet` / `#msheet`. Returns `{ element, destroy() }`, or null if absent. Adds no event listeners. |
| `TDHUD.createTouch(element, options)`, instance `createTouch(element, options)` | Creates touch controls or skins existing ones. Default `mode: 'auto'`. Other options: `existing` (element or selector), `events` (false by default), `onEvent`, `fixed`, `tools` (up to 8), `selected`, `fireLabel`, `interactLabel`. Returns `{ element, mode, refresh, setMode, setStick, setPressed, setWheel, setTools, releaseAll, setLargeText, destroy }`. |
| `TDHUD.skinTouch(target?)` | Class-only skin for the existing `#touch`, or a supplied element marked `data-tdhud-touch-existing`. Returns a reversible skin object. |

Character data: `{ name, title, location, summary, level, xp, xpNext, maxLevel, maxed, security, engineer, onAction }`. Each of `security` and `engineer` contains `name`, `note`, `points`, `stats`, and optional `branches`. Each row is `{ label, value, max, display }`.

Events bubble from the originating element:
- `tdhud:contract`: `{ id, action, reason, choice }`, where `action` is `accept`, `decline`, or `dismiss`. Escape and the close button dismiss without accepting or declining.
- `tdhud:panel`: `{ action, mode }`, with actions `resume`, `character`, `settings`, or `close`. A modal close emits from the HUD instance; an inline panel emits from its own element.
- `tdhud:touch`: emitted only when `events: true`. `{ action: 'move', phase, x, y }` uses x right and y up, both −1 to 1. Fire and interact use `phase` `start` or `end`. Tools use `{ action: 'tool', phase: 'select', index, id, tool }`.

### Damage and hit integration

The engine currently sets `#hurt` opacity in the damage handler in `rampage.js` and fades it in the frame loop. Call `hud.hit(angle, intensity)` or `hud.damage(intensity)` from that same handler, and hide or stop updating the old `#hurt` visual to avoid doubling the tint. The engine supplies damage amount, not necessarily a screen-relative angle; Claude should compute the angle from the attacker's position relative to the camera. Use `damage()` when no direction is known. Enable effects on only one HUD instance. Call `clearEffects()` and `setLowHealth(false)` when leaving gameplay, or destroy the instance.

The effect layer and all its children ignore pointer events. Low health pulses normally. With reduced motion, both vignettes and the hit arc are static; transient effects are removed by a timer without fading.

### Contract integration with GAME-022B

The 022B board is created in `missions.js` as `section#msheet[role=dialog][aria-modal=true][aria-labelledby=msh]`, appended to `document.body`. Its content is rebuilt inside `.min`: `.mbd`, `.mls` mission buttons, an `article`, `.say`, `.first`, `.ways`, `.way`, and `.mdo`. The same sheet displays puzzle dialogs with `.dial` and range inputs. The public controller exposes `missions.open(pick)`, `missions.close()`, `missions.sheet`, `missions.ledger`, and `missions.repaint()`. M opens the board through `#mBoard` and the game's key handler.

Preferred integration preserves the entire 022B board:

```js
const skin = TDHUD.skinContractBoard(missions.sheet);
// Later, to restore the original appearance:
skin.destroy();
```

The skin styles descendants, so it survives the board replacing its contents. It does not change availability, acceptance, rewards, Escape, or M behavior.

For a separate offer or objective notification, use `openContract()` / `openObjective()`. The game remains responsible for pausing and resuming. Before opening, release controller input with the existing `pad.letGo()` and freeze gameplay or release pointer lock, using the same `hold()` approach as 022B. In `onClose`, resume through the existing `go()` path. On acceptance, Claude can forward the chosen role to the existing campaign flow; the HUD never calls `ledger.accept()` or grants rewards. To let the 022A controller navigate a new modal, include `document.querySelector('dialog.tdhud-dialog[open]')` in the gamepad `screen()` hook in `rampage.js`, which currently returns only the mission sheet, character panel, or menu.

### Pause and character integration

`gear.js` defines the stat names in `STATS`. `panel.js` `stats(p)` displays:
- **Security:** Health, Armor, weapon damage, Critical chance, Critical damage, Fire rate, Reload speed, Magazine, Blast size, Move speed, Recovery.
- **Engineer:** Building cost, Unit strength, Repair speed, Sentry damage, Pod output, Power and cooling, Cash earned, Contract pay, Loot luck, Experience.

`PROFILES` defines Security branches Assault, Bulwark, and Operator, and Engineer branches Infrastructure, Defense grid, and Operations. Level and XP come from `gear.state.level` and `gear.state.xp`; the next-level requirement is `need(level)`, and `MAXLEVEL` is 100. Unspent points are in `gear.state.points.security` and `gear.state.points.engineer`.

The existing pause screen is `#menu`, with a dynamically created `#resume` button labelled **Carry on**. The existing character screen is `#panel`, created by `createPanel()` in `panel.js`. For the simple adoption path, render the new panel into a dedicated child container of the existing screen and forward actions to the existing pause, resume, character, and settings handlers. Remove or hide only the duplicate visual section. If using the modal helpers, handle `onAction` to integrate with the engine's own pause lifecycle; the HUD does not pause the simulation itself.

### Touch controls and GAME-022A

GAME-022A's `gamepad.js` polls the Gamepad API and drives the game's existing actions. When a controller becomes active it adds `body.padded`; trusted keyboard, mouse, or touch input switches it back. It does not create its own touch stick. The touch elements remain those in `rampage.html`: `#touch`, `#stick` with an `<i>` knob, `#tFire`, and in 022B `#tUse`, plus jump, gun, view, and other buttons. `rampage.js` owns their pointer listeners and captures pointers on the stick, fire, and use buttons.

Modes:
- **`auto` (default):** if `#touch` exists, even while hidden, only add skin classes to it and hide the new container. Otherwise create standalone controls. Detects at creation time; call `refresh()` if the engine creates its controls later.
- **`skin`:** same class-only behavior; falls back to standalone if no existing controls are found.
- **`hide`:** hide the additional controls and leave existing controls unchanged.
- **`standalone`:** force creation of new controls. Used for the preview demo; avoid forcing this over the game's existing controls.

Skinning adds no event listeners and preserves existing children, IDs, positions, and pointer capture. Call `destroy()` on the returned object to remove only the added classes.

```js
// Preferred: restyle the controls already owned by the game.
const touchSkin = TDHUD.skinTouch();
```

The existing game has no touch tool wheel; `#tGun` cycles weapons or tools. If the existing controls are kept, keep `#tGun` or have Claude add a separate game-owned wheel control.

Standalone controls capture each pointer on the stick or button that received it. They ignore additional pointers on an already active control, support simultaneous stick and button touches, release only capture they own, and end input on pointer up, cancellation, lost capture, window blur, hiding by mode change, or destruction. They never poll or listen to gamepads. Fixed standalone controls are hidden by CSS while `body.padded`; when the gamepad `changed()` hook reports controller activation, also call `releaseAll()`. If the player then uses touch, hide or show controls through the engine as appropriate.

Do not enable `isolateEvents` as a substitute for this coordination. The preferred skin leaves the original control events untouched.

### Accessibility and verification

Dialogs use native modal `dialog` elements with labels, trap Tab and Shift+Tab, close on Escape, and restore focus to the previously focused element. Tool wheels support arrow keys and Escape. Large text changes the circular tool wheel into a wrapping grid.

X is also used by the game to interact with missions, and the existing character panel uses X to salvage gear. The new inventory handles X only while one of its own slots is focused and stops that keydown from bubbling. The game registers its keyboard handler on `window`, so stopping propagation prevents it from receiving that key. Capture-phase handlers would still receive it. M is never intercepted by the inventory.

`node check.cjs` exits with a nonzero status if a reported layout, interaction, reduced-motion, or browser-error check fails. Desktop 1440, mobile 390, and 200% text at both widths were checked, including open dialogs and the tool wheel. Checks cover the new keyboard controls, vignette timing and non-blocking behavior, reduced-motion static tints, dialog focus and decisions, reversible contract and touch skins, absence of listeners on skinned controls, multi-touch, pointer capture requests, and optional touch events. Physical devices and the integrated game were not tested.
