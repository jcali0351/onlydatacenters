import test from "node:test";
import assert from "node:assert/strict";
import RAPIER from "../vendor/rapier3d-compat-0.21.0.mjs";
import { createHallPhysics, PLAYER_SPEC, RAPIER_VERSION_PIN } from "../hall-physics.mjs";

await RAPIER.init();

function runFor(sim, steps, input, dt = 1 / 60) {
  let snap = sim.getSnapshot();
  for (let i = 0; i < steps; i++) {
    snap = sim.step(dt, input);
  }
  return snap;
}

test("Rapier3D version matches official pinned dependency", () => {
  assert.equal(RAPIER.version(), RAPIER_VERSION_PIN);
});

test("Player spawns grounded outside the hall and walks through open doorway into central aisle", () => {
  const sim = createHallPhysics(RAPIER);
  try {
    const start = runFor(sim, 30, { yaw: 0 });
    assert.equal(start.grounded, true);
    assert.ok(Math.abs(start.footY) < 0.06, `expected footY near 0, got ${start.footY}`);

    // Walk straight north (-Z) through doorway at z = 7.0 into central cold aisle (x = 0)
    const inside = runFor(sim, 140, { forward: 1, yaw: 0 });
    assert.equal(inside.grounded, true);
    assert.ok(inside.z < 3.0, `expected player inside hall (z < 3), got z=${inside.z}`);
    assert.ok(Math.abs(inside.x) < 0.2, `expected player centered in aisle, got x=${inside.x}`);
  } finally {
    sim.dispose();
  }
});

test("Solid perimeter wall blocks player (cannot walk through wall)", () => {
  const sim = createHallPhysics(RAPIER);
  try {
    // Place player outside the solid south-west wall (x = -4.0, z = 9.0) and push north (-Z)
    sim.reset({ x: -4.0, y: 0.92, z: 9.0 });
    runFor(sim, 15, { yaw: 0 });
    const blocked = runFor(sim, 120, { forward: 1, yaw: 0 });
    assert.ok(blocked.z > 7.2, `expected wall at z=7.0 to stop player, got z=${blocked.z}`);
    assert.ok(blocked.contacts.includes("wall_south_left"), `expected contact with wall_south_left, got ${blocked.contacts}`);
  } finally {
    sim.dispose();
  }
});

test("Indoor server rack row blocks lateral walk into rack", () => {
  const sim = createHallPhysics(RAPIER);
  try {
    // Start inside the central cold aisle (x = 0, z = 1.2) and walk west (-X) toward rack_row_west (x = -2.2, half-width 0.5 -> east face at -1.7)
    sim.reset({ x: 0, y: 0.92, z: 1.2 });
    runFor(sim, 15, { yaw: 0 });
    const blocked = runFor(sim, 90, { right: -1, yaw: 0 });
    assert.ok(blocked.x > -1.7, `expected rack_row_west to block player before x=-1.7, got x=${blocked.x}`);
    assert.ok(blocked.contacts.includes("rack_row_west"), `expected contact with rack_row_west, got ${blocked.contacts}`);
  } finally {
    sim.dispose();
  }
});

test("Player climbs 12-step staircase cleanly onto mezzanine (y = 2.4 m) and walks back down", () => {
  const sim = createHallPhysics(RAPIER);
  try {
    // Position at foot of east staircase (x = 5.9, z = 3.2) facing north (-Z)
    sim.reset({ x: 5.9, y: 0.92, z: 3.2 });
    const foot = runFor(sim, 20, { yaw: 0 });
    assert.equal(foot.grounded, true);
    assert.ok(Math.abs(foot.footY) < 0.06);

    // Walk up all 12 steps onto mezzanine deck (z ~ -3.5)
    const top = runFor(sim, 150, { forward: 1, yaw: 0 });
    assert.equal(top.grounded, true);
    assert.ok(top.footY > 2.30 && top.footY < 2.50, `expected footY near 2.40 m on mezzanine, got ${top.footY}`);
    assert.ok(top.z < -2.3, `expected player on mezzanine (z < -2.3), got z=${top.z}`);

    // Walk back south (+Z) down the stairs to the ground floor
    const bottom = runFor(sim, 170, { forward: -1, yaw: 0 });
    assert.equal(bottom.grounded, true);
    assert.ok(Math.abs(bottom.footY) < 0.08, `expected footY back near 0, got ${bottom.footY}`);
    assert.ok(bottom.z > 2.3, `expected player back at stair foot, got z=${bottom.z}`);
  } finally {
    sim.dispose();
  }
});

test("Mezzanine safety railing prevents walking off the catwalk edge", () => {
  const sim = createHallPhysics(RAPIER);
  try {
    // Start on center mezzanine deck (y = 2.4 + 0.92 = 3.32) and walk south (+Z) into railing at z = -2.18
    sim.reset({ x: 0, y: 3.32, z: -4.2 });
    runFor(sim, 20, { yaw: 0 });
    const stopped = runFor(sim, 120, { forward: -1, yaw: 0 });
    assert.equal(stopped.grounded, true);
    assert.ok(stopped.footY > 2.30, `expected player to stay on mezzanine, got footY=${stopped.footY}`);
    assert.ok(stopped.z < -2.2, `expected railing to stop player before z=-2.2, got z=${stopped.z}`);
    assert.ok(stopped.contacts.includes("mezz_rail_center"), `expected contact with mezz_rail_center, got ${stopped.contacts}`);
  } finally {
    sim.dispose();
  }
});
