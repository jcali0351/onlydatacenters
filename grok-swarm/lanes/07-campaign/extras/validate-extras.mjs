import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;

for (const f of ["barks.js", "briefings.js", "codex-lore.js", "validate-extras.mjs"]) {
  const r = spawnSync(process.execPath, ["--check", here("./" + f)], { encoding: "utf8" });
  ok(r.status === 0, f + " does not parse: " + (r.stderr || ""));
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const { MISSIONS, CHARACTERS, resolveMission } = await import("../missions.js");
const { BARKS, BARK_TRIGGERS, getBarks } = await import("./barks.js");
const { BRIEFINGS, BRIEFING_IDS, ICON_KEYS, OBJECTIVE_ICONS } = await import("./briefings.js");
const codex = await import("./codex-lore.js");

const characters = ["brick", "marn", "tavi", "vesper", "overlord"];
const triggers = ["raidStart", "lowPower", "fault", "unitDestroyed", "rivalSpotted", "levelUp", "idle"];
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

for (const c of CHARACTERS) ok(characters.includes(c.id), "unexpected campaign character " + c.id);
ok(same(Object.keys(BARKS), characters), "bark characters differ");
ok(same(BARK_TRIGGERS, triggers), "bark trigger list differs");

const counts = {};
let total = 0, maxWords = 0;
const seen = new Set();
for (const c of characters) {
  counts[c] = {};
  ok(BARKS[c] && same(Object.keys(BARKS[c]), triggers), c + " triggers differ");
  for (const t of triggers) {
    const list = BARKS[c]?.[t];
    counts[c][t] = Array.isArray(list) ? list.length : 0;
    ok(Array.isArray(list) && list.length > 0, c + "/" + t + " missing");
    for (const x of list || []) {
      const tagged = x !== null && typeof x === "object";
      if (tagged) {
        ok(same(Object.keys(x), ["line", "acts"]), c + "/" + t + " bad tagged fields");
        ok(Array.isArray(x.acts) && x.acts.length === 2 &&
          x.acts.every((n) => Number.isInteger(n) && n >= 1 && n <= 5) &&
          x.acts[0] <= x.acts[1], c + "/" + t + " bad act range");
      }
      const line = tagged ? x.line : x;
      ok(typeof line === "string" && line.trim().length > 0, c + "/" + t + " empty line");
      if (typeof line !== "string") continue;
      const n = words(line);
      total++;
      maxWords = Math.max(maxWords, n);
      ok(n <= 9, c + "/" + t + " has " + n + " words: " + line);
      ok(!/[()[\]]/.test(line), c + "/" + t + " stage direction: " + line);
      ok(!seen.has(c + ":" + line), c + " duplicate line: " + line);
      seen.add(c + ":" + line);
    }
    for (let a = 1; a <= 5; a++) ok(getBarks(c, t, a).length > 0, c + "/" + t + " no line in act " + a);
  }
}
ok(total >= 110 && total <= 130, "bark total is not about 120: " + total);

const missionIds = MISSIONS.map((m) => m.id);
ok(Object.keys(BRIEFINGS).length === 26, "expected 26 briefings");
ok(same(Object.keys(BRIEFINGS), missionIds), "briefing ids differ from MISSIONS");
ok(same(BRIEFING_IDS, missionIds), "authored briefing ids differ from MISSIONS");
ok(JSON.stringify(Object.keys(BRIEFINGS)) === JSON.stringify(missionIds), "briefing order differs from MISSIONS");

const types = new Set();
for (const m of MISSIONS) {
  for (const o of m.objectives) types.add(o.type);
  for (const p of ["engineer", "security"]) {
    for (const o of resolveMission(m, p).objectives) types.add(o.type);
  }
}
ok(new Set(ICON_KEYS).size === ICON_KEYS.length, "duplicate icon keys");
ok(same(Object.keys(OBJECTIVE_ICONS), types), "icon mapping does not cover objective types exactly");
ok(same(ICON_KEYS, [...types].map((t) => "icon-" + t)), "icon keys not derived from objective types");

for (const m of MISSIONS) {
  const b = BRIEFINGS[m.id];
  if (!b) continue;
  ok(same(Object.keys(b), ["hook", "objectives", "recommendedCareer"]), m.id + " briefing fields");
  ok(typeof b.hook === "string" && b.hook.trim() && !/[\r\n]/.test(b.hook), m.id + " hook");
  ok(["engineer", "security"].includes(b.recommendedCareer), m.id + " career");
  ok(Array.isArray(b.objectives) && b.objectives.length > 0, m.id + " objectives");
  const expected = [...new Set(m.objectives.map((o) => OBJECTIVE_ICONS[o.type]))];
  ok(JSON.stringify(b.objectives) === JSON.stringify(expected), m.id + " objective icons differ");
  for (const k of b.objectives || []) ok(ICON_KEYS.includes(k), m.id + " unknown icon " + k);
}

const { LORE } = codex;
ok(Array.isArray(LORE) && LORE.length === 10, "expected 10 codex entries");
ok(codex.default && codex.default.LORE === LORE, "codex default export differs");

const lane8 = here("../../08-tutorial/codex/codex.js");
let reference = null;
if (fs.existsSync(lane8)) reference = await import(pathToFileURL(lane8).href);

const ids = new Set();
const existingIds = new Set();
const linkable = new Set();
let minLen = 0, maxLen = Infinity;
if (reference) {
  for (const section of ["EQUIPMENT", "BESTIARY", "ACHIEVEMENTS", "LORE"]) {
    for (const e of reference[section] || []) existingIds.add(e.id);
  }
  for (const section of ["EQUIPMENT", "BESTIARY", "siteMachines"]) {
    for (const e of reference[section] || []) linkable.add(e.id);
  }
  const lens = reference.LORE.map((e) => words(e.text));
  // Allow a small margin around Lane 8's observed length range.
  minLen = Math.min(...lens) - 5;
  maxLen = Math.max(...lens) + 5;
}
for (const e of LORE || []) {
  ok(same(Object.keys(e), ["id", "title", "text", "links", "linkSections"]), (e.id || "?") + " codex fields");
  ok(typeof e.id === "string" && /^lore-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.id), e.id + " codex id");
  ok(!ids.has(e.id), "duplicate codex id " + e.id);
  ok(!existingIds.has(e.id), "codex id collides with Lane 8: " + e.id);
  ids.add(e.id);
  for (const k of ["title", "text"]) ok(typeof e[k] === "string" && e[k].trim(), e.id + " missing " + k);
  if (typeof e.text === "string") {
    const n = words(e.text);
    ok(n >= minLen && n <= maxLen, e.id + " length " + n + " outside " + minLen + "-" + maxLen);
    if (reference) {
      const sample = reference.LORE[0];
      ok(same(Object.keys(e), Object.keys(sample)), e.id + " differs from Lane 8 fields");
    }
  }
  ok(Array.isArray(e.links) && e.links.length > 0 && new Set(e.links).size === e.links.length, e.id + " links");
  if (reference) for (const l of e.links || []) ok(linkable.has(l), e.id + " unresolved link " + l);
  ok(e.linkSections && typeof e.linkSections === "object" && !Array.isArray(e.linkSections) &&
    same(Object.keys(e.linkSections), e.links || []), e.id + " linkSections keys");
  if (reference) for (const l of e.links || []) {
    const section = { equipment: "EQUIPMENT", siteMachines: "siteMachines", bestiary: "BESTIARY" }[e.linkSections?.[l]];
    ok(section && (reference[section] || []).some((x) => x.id === l), e.id + " incorrect linkSections value for " + l);
  }
}

for (const name of ["Brick", "Marn", "Tavi", "Vesper"]) {
  ok(CHARACTERS.some((c) => c.name.includes(name)), "cast name missing: " + name);
}

console.table(Object.fromEntries(Object.entries(counts).map(([c, v]) => [
  c, { ...v, total: Object.values(v).reduce((a, b) => a + b, 0) }
])));
console.log(JSON.stringify({
  barks: total, maxWords, briefings: Object.keys(BRIEFINGS).length,
  iconKeys: ICON_KEYS.length, codex: LORE.length,
  codexReference: reference ? "lanes/08-tutorial/codex/codex.js" : "unavailable; local schema only",
  errors
}, null, 2));
process.exitCode = errors.length ? 1 : 0;
