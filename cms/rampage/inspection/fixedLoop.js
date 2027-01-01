/**
 * GAME-PHYSICS-RAPIER-001
 * Deterministic fixed-timestep accumulator with pose interpolation for smooth rendering.
 */

import { CONFIG } from './config.js';

export function createFixedTimestepAccumulator({
  fixedDt = CONFIG.fixedDt,
  maxFrameDt = CONFIG.maxFrameDt,
  maxSubSteps = CONFIG.maxSubSteps,
} = {}) {
  let accumulator = 0.0;

  function advance(rawDeltaSeconds, stepCallback) {
    const clampedDt = Math.min(Math.max(0.0, rawDeltaSeconds), maxFrameDt);
    accumulator += clampedDt;

    let stepsRun = 0;
    while (accumulator >= fixedDt && stepsRun < maxSubSteps) {
      stepCallback(fixedDt);
      accumulator -= fixedDt;
      stepsRun += 1;
    }

    // Drop excess backlog if maxSubSteps cap was reached
    if (stepsRun === maxSubSteps && accumulator >= fixedDt) {
      accumulator = accumulator % fixedDt;
    }

    const alpha = Math.min(1.0, Math.max(0.0, accumulator / fixedDt));
    return { stepsRun, alpha };
  }

  function reset() {
    accumulator = 0.0;
  }

  return { advance, reset };
}

export function lerpPosition(prev, curr, alpha) {
  return {
    x: prev.x + (curr.x - prev.x) * alpha,
    y: prev.y + (curr.y - prev.y) * alpha,
    z: prev.z + (curr.z - prev.z) * alpha,
  };
}
