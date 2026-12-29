// Run with node tools/campus3d.career.test.cjs. Exercises the shipped game model.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.resolve(__dirname, "../cms/campus3d.js"), "utf8");
const model = source.slice(source.indexOf("  const PRESETS"), source.indexOf("  async function builder"));
const { newCareer, careerStats, train, readCareer, recordWork, readShift, careerBudget, PATCHES, signOff, checkLink } =
  vm.runInNewContext(model + "\n({newCareer,careerStats,train,readCareer,recordWork,readShift,careerBudget,PATCHES,signOff,checkLink})");
const bay = (index, ...ids) => ids.map(id => [index, id]);
const compute = bay(0, "rack42", "busway", "srv1u", "srv2u");
const storage = bay(1, "rack42", "busway", "srv1u", "srv4u", "srv4u", "srv2u");
const gpu = [...bay(2, "rack48liq", "busway", "srv1u", "srv8u", "srv8u"), [3, "cdu"]];
const full = [...compute, ...storage, ...gpu];
const validated = (items, passed = 0, person) =>
  readShift(JSON.stringify({items, passed}), careerBudget(person)).items;

const player = newCareer();
assert.equal(careerStats(player).level, 1);
assert.equal(careerStats(player).points, 1);
assert.equal(train(player, 0), true);
assert.equal(train(player, 2), false);
assert.equal(careerBudget(player), 1250);
assert.equal(recordWork(player, compute, 0).gain, 90);
assert.equal(careerStats(player).level, 2);
assert.equal(recordWork(player, compute.slice(0, -1), 0).gain, 0);
assert.equal(recordWork(player, compute, 0).gain, 0);
assert.equal(recordWork(player, compute, 1).gain, 100);
assert.equal(recordWork(player, compute, 1).gain, 0);
assert.equal(recordWork(player, storage.slice(0, 4), 0).gain, 95);
assert.equal(recordWork(player, storage.slice(0, 5), 0).gain, 30);
assert.equal(recordWork(player, storage, 2).xp, 480);
assert.equal(careerStats(player).level, 4);
assert.equal(train(player, 0), true);
assert.equal(train(player, 0), true);
assert.equal(train(player, 0), false);
assert.equal(train(player, -1), false);
assert.equal(careerStats(player).points, 1);
assert.equal(careerBudget(player), 1350);
const expensive = [...full, [4, "rack48liq"], [5, "rack42"]];
assert.throws(() => validated(expensive, 3));
assert.equal(validated(expensive, 3, player).length, expensive.length);
assert.throws(() => validated([...full, [2, "srv8u"]], 3, player));

recordWork(player, validated(full, 3), 3);
assert.equal(player.peak, 34);
assert.equal(player.medals.length, 4);
assert.equal(recordWork(player, full, 0, true).gain, 260);
assert.equal(recordWork(player, [], 0).gain, 0);
assert.equal(recordWork(player, full, 0, true).gain, 0);
assert.equal(player.medals.length, 6);
player.name = "Casey";
const restored = readCareer(JSON.stringify(player));
assert.equal(restored.name, "Casey");
assert.equal(careerStats(restored).xp, careerStats(player).xp);
assert.equal(recordWork(restored, full, 3).gain, 0);
assert.equal(careerBudget(restored), 1350);
assert.equal(careerStats(readCareer("malformed")).xp, 0);
const invalid = readCareer(JSON.stringify({skills:[1,1,1,1],marks:{"9rack42":1,"0rack42":2},bonus:20,carry:10,peak:41}));
assert.equal(careerStats(invalid).xp, 0);
assert.equal(careerStats(invalid).points, 1);
assert.equal(invalid.peak + invalid.carry, 0);

const learner = newCareer();
assert.equal(train(learner, 3), true);
recordWork(learner, [[0,"rack42"]], 0);
const returning = readCareer(JSON.stringify(learner));
assert.equal(recordWork(returning, [[1,"rack42"]], 0).xp, 55);
assert.equal(recordWork(returning, [[1,"rack42"]], 0).gain, 0);

// Each free-build setup fits the original credit, space and power limits.
const builder = newCareer();
const levels = new Set([1]);
for (let i = 0; i < 6; i++) {
  const items = bay(i, "rack42", "busway", "srv1u", ...Array(10).fill("srv4u"));
  for (let count = 1; count <= items.length; count++) {
    levels.add(recordWork(builder, validated(items.slice(0, count)), 0).level);
  }
}
assert.equal(levels.size, 10);
assert.equal(careerStats(builder).title, "Chief Engineer");
assert.equal(careerStats(builder).points, 10);
assert.equal(careerStats(builder).progress, 1);
assert.equal(careerStats(builder).next, null);
console.log("PASS: all 10 ranks, 6 badges, skill points, save recovery, limits and duplicate XP protection");

// Legacy careers resume without a cabling award. Each board has exactly
// one valid port per device, and retries can never grant a second reward.
const oldPlayer = JSON.parse(JSON.stringify(restored));
delete oldPlayer.links;
const tech = readCareer(JSON.stringify(oldPlayer));
const startXP = careerStats(tech).xp;
assert.equal(tech.links.length, 0);
assert.equal(signOff(newCareer(), 0, [0,1,2]), 0);
assert.match(checkLink(1, 0, 3), /rate mismatch/);
assert.match(checkLink(2, 0, 1), /network/i);
for (const [k, tasks] of PATCHES.entries()) {
  const correct = tasks.map((_, i) => i);
  for (const i of correct) {
    assert.equal(correct.filter(j => !checkLink(k, i, j)).length, 1);
    assert.equal(checkLink(k, i, i), "");
  }
  assert.equal(signOff(tech, k, correct.slice(1)), 0);
  assert.equal(signOff(tech, k, correct.map(() => 0)), 0);
  assert.equal(signOff(tech, k, correct), 75);
  assert.equal(signOff(tech, k, correct), 0);
}
const reloaded = readCareer(JSON.stringify(tech));
assert.equal(careerStats(reloaded).xp, startXP + 225);
assert.equal(signOff(reloaded, 0, [0,1,2]), 0);
assert.equal(readCareer('{"links":[0,1,2]}').links.length, 0);
assert.equal(readCareer('{"medals":[1],"links":[1,1,9]}').links.length, 1);
console.log("PASS: patch board unlocks, speed and network matching, replay and legacy careers");
