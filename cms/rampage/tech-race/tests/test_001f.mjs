import assert from 'node:assert/strict';
import * as A from '../js/checkpoint_v2_adapter_v4.mjs';

// 1. Exact Codex repro: raw "[null,null]" -> load -> write(raw, loaded.tech_race_ext) === raw
const raw = '[null,null]';
const loaded = A.loadTechRaceFromCheckpoint(raw);
const out = A.writeTechRaceToCheckpoint(raw, loaded.tech_race_ext);
assert.equal(out, raw, 'raw [null,null] load-to-write must remain exactly [null,null]');

// 2. Previously held non-default state written onto raw "[null,null]" must still preserve absent site
const heldExt = A.defaultTechRaceExt();
heldExt.credits = 99999;
heldExt.claimed_drops.push('contract_c01_first_light');
assert.equal(A.writeTechRaceToCheckpoint(raw, heldExt), raw);

// 3. Portable load-to-write using actual loader output
const portableIn = {
  kind: A.PORTABLE_KIND,
  v: A.PORTABLE_VERSION,
  when: 1767225600000,
  data: [null, null],
};
const portableLoaded = A.loadFromPortableExport(portableIn);
const portableOut = A.writeToPortableExport(portableIn, portableLoaded.tech_race_ext);
assert.deepEqual(portableOut, portableIn);

// 4. Absent site with valid character bytes preserves [null, charBytes]
const charStr = '{"name":"John H.","role":"engineer"}';
const rawWithCharOnly = JSON.stringify([null, charStr]);
const loadedCharOnly = A.loadTechRaceFromCheckpoint(rawWithCharOnly);
const outCharOnly = A.writeTechRaceToCheckpoint(rawWithCharOnly, loadedCharOnly.tech_race_ext);
assert.equal(outCharOnly, rawWithCharOnly);

// 5. Explicit null tech_race_ext on non-null site is still rejected
const badSite = JSON.stringify([JSON.stringify({ campusMw: 10, tech_race_ext: null }), null]);
assert.throws(() => A.loadTechRaceFromCheckpoint(badSite), /MALFORMED_SAVE/);

// 6. Normal non-null site still writes and preserves tech_race_ext
const normalRaw = JSON.stringify([JSON.stringify({ campusMw: 10 }), charStr]);
const normalLoaded = A.loadTechRaceFromCheckpoint(normalRaw);
normalLoaded.tech_race_ext.credits = 72000;
const normalOut = A.writeTechRaceToCheckpoint(normalRaw, normalLoaded.tech_race_ext);
const [outSiteStr, outCharStr] = JSON.parse(normalOut);
assert.equal(outCharStr, charStr);
assert.equal(JSON.parse(outSiteStr).campusMw, 10);
assert.equal(JSON.parse(outSiteStr).tech_race_ext.credits, 72000);

// 7. Reset hook still returns null
assert.equal(A.preserveTechRaceOnSiteSave(null, JSON.stringify({ tech_race_ext: heldExt })), null);

console.log('PASS: GAME-TECH-RACE-001F raw & portable absent-site load-to-write regressions passed.');
