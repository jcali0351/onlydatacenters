// Run with node tools/campus3d.engineer.test.cjs. No browser or packages needed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const js = fs.readFileSync(path.resolve(__dirname, "../cms/campus3d.js"), "utf8");
const model = js.slice(js.indexOf("  const PRESETS"), js.indexOf("  async function builder"));
const { shiftStats, jobChecks, readShift, placementIssue } = vm.runInNewContext(
  model + "\n({shiftStats,jobChecks,readShift,placementIssue})"
);
const save = (items, passed = 0) => readShift(JSON.stringify({items, passed}));
const rows = (bay, ...ids) => ids.map(id => [bay, id]);
const first = rows(0, "rack42", "busway", "srv1u", "srv2u");
const second = rows(1, "rack42", "busway", "srv1u", "srv4u", "srv4u", "srv2u");
const third = [...rows(2, "rack48liq", "busway", "srv1u", "srv8u", "srv8u"), [3, "cdu"]];
const final = [...first, ...second, ...third];
assert.equal(jobChecks(shiftStats(first), 0).every(x => x.done), true);
assert.equal(jobChecks(shiftStats([...first, ...second.slice(0, 4)]), 1).filter(x => !x.done).length, 2);
assert.equal(save(final, 3).passed, 3);
assert.equal(shiftStats(final).kw, 34);
assert.equal(shiftStats(final).spent, 1045);
assert.equal(shiftStats(final).bays[2].used, 17);
assert.throws(() => save(final.slice(0, -1), 3));
assert.throws(() => save([...first, [0, "rack42"]]));
assert.throws(() => save([...first, [0, "srv8u"]]));
assert.throws(() => save([...first, [0, "busway"]]));
assert.throws(() => save([[6, "rack42"]]));
assert.throws(() => save([[1, "__proto__"]]));
assert.throws(() => save([[0, "srv2u"]]));
assert.match(placementIssue(shiftStats(final), 2, "srv8u"), /40 kW/);
assert.match(placementIssue(shiftStats([...final, [4, "rack48liq"]]), 5, "rack42"), /credits/);
const full = rows(0, "rack42", ...Array(10).fill("srv4u"), "srv2u");
assert.match(placementIssue(shiftStats(full), 0, "srv1u"), /0U free/);
console.log("PASS: engineer work orders, budgets, compatibility, rack space and saved progress");
