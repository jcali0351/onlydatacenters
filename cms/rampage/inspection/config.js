/**
 * GAME-PHYSICS-RAPIER-001
 * Centralized deterministic physics & character tuning constants.
 * Scope: Noncombat player walking and architectural collision only.
 */

export const CONFIG = Object.freeze({
  ticketId: 'GAME-PHYSICS-RAPIER-001',
  threeRevisionExpected: '160',
  rapierPinnedVersion: '0.19.3',

  // Fixed timestep simulation parameters
  fixedDt: 1 / 60,          // 60 Hz deterministic physics tick
  maxFrameDt: 0.1,          // Clamp frame delta (100 ms) to avoid spiral-of-death on tab switch
  maxSubSteps: 8,           // Hard cap on physics ticks per animation frame

  // World gravity (m/s^2)
  gravityY: -9.81,
  groundedStickSpeed: -1.5, // Downward bias while grounded so snap-to-ground engages descending stairs/slopes
  maxFallSpeed: -25.0,

  // Player capsule dimensions (total height = 2 * halfHeight + 2 * radius = 1.70 m, diameter = 0.64 m)
  player: Object.freeze({
    radius: 0.32,
    halfHeight: 0.53,
    eyeOffsetFromCenter: 0.66, // Eye height ~1.53 m above floor
    controllerOffset: 0.02,    // Rapier skin width between capsule and obstacles
    walkSpeed: 4.2,            // Standard walking speed (m/s)
    briskSpeed: 6.0,           // Shift brisk walk speed (m/s)
    turnSpeed: 2.2,            // Keyboard Q/E yaw turn speed (rad/s)
    spawn: Object.freeze({ x: -6.12, y: 0.90, z: 4.6, yaw: 0.20 }),
  }),

  // Slope & stair traversal limits
  // Note on autostep geometry: maxHeight / minWidth = 0.22 / 0.26 = 0.846 (~40.2 deg),
  // which guarantees autostep climbs 0.16 m stairs (0.44 m run) cleanly while NEVER
  // micro-stepping up slopes steeper than maxSlopeClimbAngleDeg (45 deg).
  traversal: Object.freeze({
    maxSlopeClimbAngleDeg: 45.0,
    minSlopeSlideAngleDeg: 47.0,
    autostepMaxHeight: 0.22,
    autostepMinWidth: 0.26,
    snapToGroundDistance: 0.32,
  }),

  // WASM module import timeout before engaging explicit fallback mode
  wasmLoadTimeoutMs: 9000,
});

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}
