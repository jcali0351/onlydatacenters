# Lane 7 campaign extras

Supplementary content for the Total Demolition campaign. All files are original ES modules with no third-party assets. Base commit: 975581a (jcali0351/onlydatacenters main). Nothing here changes `../missions.js`.

| File | Contents |
|---|---|
| `barks.js` | Exports `BARKS[character][trigger]`, an array of short lines. Character keys are `brick`, `marn`, `tavi`, `vesper` (matching `CHARACTERS`) and `overlord`. Triggers are listed in `BARK_TRIGGERS`: `raidStart`, `lowPower`, `fault`, `unitDestroyed`, `rivalSpotted`, `levelUp`, `idle`. |
| `briefings.js` | Exports `BRIEFINGS`, keyed by mission ID for all 26 missions. Each card has `hook`, `objectives` and `recommendedCareer` (`engineer` or `security`). `objectives` contains the distinct icon keys of the mission's base objectives, in order. `OBJECTIVE_ICONS` maps each objective type to `icon-<type>`, and `ICON_KEYS` lists those keys for base and branch objectives. `BRIEFING_IDS` lists the authored IDs for validation. |
| `codex-lore.js` | Exports 10 entries as `LORE`, plus `export default { LORE }`. Each entry is `{id, title, text, links, linkSections}`, matching `LORE` in `lanes/08-tutorial/codex/codex.js`. Append to that array. Links refer to Lane 8 equipment and bestiary IDs, and `linkSections` maps each link to its codex section. |
| `validate-extras.mjs` | Checks syntax, bark coverage and length, briefing IDs and icons, and codex format. |
| `README.md` | This file. |

## Using barks

A bark is either a string, usable in every act, or `{ line, acts: [first, last] }`, with an inclusive act range. Vesper speaks as a rival in Acts 1–3. In Act 4 she is sheltering at Lantern Yard and helping the crew, and in Act 5 she is an ally, so her friendlier lines cover Acts 4–5.

```js
import { getBarks } from "./extras/barks.js";

const choices = getBarks("vesper", "raidStart", mission.act);
const line = choices[Math.floor(Math.random() * choices.length)];
```

Use `raidStart` when a raid begins, `lowPower` when the site lacks power, `fault` when equipment develops a fault, `unitDestroyed` when a Lantern Yard unit is destroyed, `rivalSpotted` when the player reaches or spots a rival campus, `levelUp` when the player gains a level, and `idle` for quiet moments. Overlord speaks from its own side. The game still needs to connect these triggers to voice or subtitle playback.

## Using briefings

```js
import { BRIEFINGS, ICON_KEYS, OBJECTIVE_ICONS } from "./extras/briefings.js";
```

The icon keys are logical identifiers only; this folder contains no icon artwork. Lane 6 or the HUD owner can map them to images. If the UI needs to show a chosen branch's objectives, map that branch's resolved objectives through `OBJECTIVE_ICONS[objective.type]`. The recommended career is a suggestion and does not lock the player's choice.

## Validation

Run from any directory:

```sh
node /workspace/odc-matrix-game/lanes/07-campaign/extras/validate-extras.mjs
```

Or, from this folder, `node validate-extras.mjs`. The validator reads Lane 8's codex when it is present to check fields, length, duplicate IDs and links. It never writes to that folder.
