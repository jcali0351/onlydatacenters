/**
 * GAME-PHYSICS-RAPIER-001
 * Small deterministic noncombat physics test fixtures.
 * Runs identically in both browser (HUD Fixture Runner) and headless Node (`npm test`).
 */

import { CONFIG } from './config.js';
import { createPhysicsWorld } from './physicsLoader.js';

function runTicks(backend, count, input, dt = CONFIG.fixedDt) {
  let state = backend.getState();
  for (let i = 0; i < count; i += 1) {
    state = backend.step(dt, input);
  }
  return state;
}

function fmtPos(pos) {
  return `(${pos.x.toFixed(3)}, ${pos.y.toFixed(3)}, ${pos.z.toFixed(3)})`;
}

/**
 * Executes all 6 deterministic traversal & fallback fixtures.
 * @param {{ createWorld?: typeof createPhysicsWorld }} options
 */
export async function runAllFixtures({ createWorld = createPhysicsWorld } = {}) {
  const results = [];
  const dt = CONFIG.fixedDt;

  // Create primary physics backend once for fixtures 01..05
  const primary = await createWorld({ forceFallback: false });
  const backendLabel = primary.mode;

  try {
    // FIXTURE 01: Floor Settle
    {
      primary.teleport({ x: 2.2, y: 1.6, z: 3.0 });
      const end = runTicks(primary, 90, { moveX: 0, moveZ: 0 }, dt);
      const yOk = end.position.y >= 0.84 && end.position.y <= 0.90;
      const driftOk =
        Math.abs(end.position.x - 2.2) < 0.02 && Math.abs(end.position.z - 3.0) < 0.02;
      const passed = Boolean(end.grounded && yOk && driftOk);
      results.push({
        id: 'FIXTURE-01-FLOOR-SETTLE',
        backend: backendLabel,
        passed,
        summary: `Settled at ${fmtPos(end.position)}, grounded=${end.grounded}`,
      });
    }

    // FIXTURE 02: Perimeter Wall Blocking (No Tunneling)
    {
      // North wall inner face is at z = -12.00; capsule radius = 0.32
      primary.teleport({ x: 3.5, y: 0.87, z: -10.2 });
      runTicks(primary, 10, { moveX: 0, moveZ: 0 }, dt);
      const end = runTicks(primary, 90, { moveX: 0, moveZ: -1 }, dt);
      const stoppedAtWall = end.position.z >= -11.72 && end.position.z <= -11.55;
      results.push({
        id: 'FIXTURE-02-WALL-COLLISION',
        backend: backendLabel,
        passed: stoppedAtWall,
        summary: `Stopped at ${fmtPos(end.position)} against z=-12.00 north wall`,
      });
    }

    // FIXTURE 03: Doorway Passage vs Jamb Blocking
    {
      // Partition wall spans z in [5.32, 5.68]; doorway opening spans x in [-0.80, +0.80]
      primary.teleport({ x: 0.0, y: 0.87, z: 3.5 });
      runTicks(primary, 10, { moveX: 0, moveZ: 0 }, dt);
      const passState = runTicks(primary, 90, { moveX: 0, moveZ: 1 }, dt);
      const clearedOpening = passState.position.z > 7.5 && Math.abs(passState.position.x) < 0.15;

      primary.teleport({ x: 1.5, y: 0.87, z: 3.5 });
      runTicks(primary, 10, { moveX: 0, moveZ: 0 }, dt);
      const jambState = runTicks(primary, 90, { moveX: 0, moveZ: 1 }, dt);
      const blockedByJamb = jambState.position.z >= 4.90 && jambState.position.z <= 5.05;

      results.push({
        id: 'FIXTURE-03-DOORWAY-PASS-AND-JAMB',
        backend: backendLabel,
        passed: Boolean(clearedOpening && blockedByJamb),
        summary: `Center pass z=${passState.position.z.toFixed(2)}m; Jamb stop z=${jambState.position.z.toFixed(2)}m`,
      });
    }

    // FIXTURE 04: Staircase Ascend (Autostep) & Descend (Snap-to-Ground)
    {
      // 9 steps (0.16 m rise, 0.44 m run) from z = 1.96 to mezzanine z = -2.00 (top y = 1.44 m)
      primary.teleport({ x: -0.3, y: 0.87, z: 2.7 });
      runTicks(primary, 15, { moveX: 0, moveZ: 0 }, dt);
      const topState = runTicks(primary, 130, { moveX: 0, moveZ: -1 }, dt);
      const reachedMezzanine =
        topState.position.y >= 2.28 && topState.position.z < -2.1 && topState.grounded;

      const bottomState = runTicks(primary, 140, { moveX: 0, moveZ: 1 }, dt);
      const returnedToFloor =
        bottomState.position.y >= 0.84 &&
        bottomState.position.y <= 0.94 &&
        bottomState.position.z > 2.0 &&
        bottomState.grounded;

      results.push({
        id: 'FIXTURE-04-STAIRS-ASCEND-DESCEND',
        backend: backendLabel,
        passed: Boolean(reachedMezzanine && returnedToFloor),
        summary: `Top ${fmtPos(topState.position)} -> Bottom ${fmtPos(bottomState.position)}`,
      });
    }

    // FIXTURE 05: Walkable 21.8 deg Slope vs Steep 55.0 deg Non-Climbable Slope
    {
      // Walkable 21.8 deg ramp at x = -3.7, z: 1.6 -> -2.0 (top y = 1.44 m)
      primary.teleport({ x: -3.7, y: 0.87, z: 2.4 });
      runTicks(primary, 15, { moveX: 0, moveZ: 0 }, dt);
      const walkableEnd = runTicks(primary, 130, { moveX: 0, moveZ: -1 }, dt);
      const climbedWalkable =
        walkableEnd.position.y >= 2.28 && walkableEnd.position.z < -2.1 && walkableEnd.grounded;

      // Steep 55.0 deg slope at x = 5.4, z: 1.6 -> 0.2 (top y = 2.00 m, > 45 deg limit)
      primary.teleport({ x: 5.4, y: 0.87, z: 2.4 });
      runTicks(primary, 15, { moveX: 0, moveZ: 0 }, dt);
      const steepEnd = runTicks(primary, 90, { moveX: 0, moveZ: -1 }, dt);
      const rejectedSteep = steepEnd.position.y < 1.15 && steepEnd.position.z > 1.15;

      results.push({
        id: 'FIXTURE-05-SLOPE-WALKABLE-VS-STEEP',
        backend: backendLabel,
        passed: Boolean(climbedWalkable && rejectedSteep),
        summary: `21.8° top y=${walkableEnd.position.y.toFixed(2)}m; 55.0° blocked y=${steepEnd.position.y.toFixed(2)}m`,
      });
    }
  } finally {
    primary.dispose();
  }

  // FIXTURE 06: Simulated WASM Load Failure -> Explicit Fallback Handoff
  {
    const brokenImporter = () =>
      Promise.reject(new Error('Simulated network/WASM compile failure'));
    const fallbackWorld = await createPhysicsWorld({ importer: brokenImporter });
    try {
      fallbackWorld.teleport({ x: 0.0, y: 1.3, z: 3.5 });
      const settled = runTicks(fallbackWorld, 60, { moveX: 0, moveZ: 0 }, dt);
      const passedDoor = runTicks(fallbackWorld, 80, { moveX: 0, moveZ: 1 }, dt);
      const passed =
        fallbackWorld.mode === 'fallback' &&
        typeof fallbackWorld.fallbackReason === 'string' &&
        fallbackWorld.fallbackReason.includes('Simulated network/WASM compile failure') &&
        settled.grounded &&
        passedDoor.position.z > 7.0;

      results.push({
        id: 'FIXTURE-06-WASM-FAILURE-FALLBACK',
        backend: fallbackWorld.mode,
        passed,
        summary: `Fallback active (${fallbackWorld.fallbackReason}); doorway z=${passedDoor.position.z.toFixed(2)}m`,
      });
    } finally {
      fallbackWorld.dispose();
    }
  }

  const allPassed = results.every((r) => r.passed);
  return {
    ticketId: CONFIG.ticketId,
    primaryBackend: backendLabel,
    allPassed,
    results,
  };
}
