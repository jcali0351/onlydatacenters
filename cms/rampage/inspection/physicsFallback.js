/**
 * GAME-PHYSICS-RAPIER-001
 * Explicit degraded-mode pure-JS collision fallback.
 * Activated ONLY if Rapier 3D WebAssembly fails to download, compile, or initialize
 * (or when explicitly testing fallback behavior via ?fallback=1 / forceFallback).
 *
 * Never silently masquerades as Rapier: reports `mode: 'fallback'` and `fallbackReason`
 * to the HUD and test runner while preserving deterministic floor, wall, doorway,
 * stair, walkable-ramp, and steep-slope collision over the exact same HALL_LAYOUT.
 */

import { CONFIG } from './config.js';
import { HALL_LAYOUT } from './hallLayout.js';

export function createFallbackPhysicsBackend(
  reason = 'Rapier WASM unavailable',
  layout = HALL_LAYOUT,
  config = CONFIG
) {
  const radius = config.player.radius + config.player.controllerOffset;
  const halfSpanY = config.player.halfHeight + config.player.radius; // 0.85 m center-to-sole
  const maxStepUp = config.traversal.autostepMaxHeight;
  const snapDist = config.traversal.snapToGroundDistance;
  const maxClimbDeg = config.traversal.maxSlopeClimbAngleDeg;

  const pos = {
    x: config.player.spawn.x,
    y: config.player.spawn.y,
    z: config.player.spawn.z,
  };
  let verticalVelocity = 0.0;
  let grounded = false;
  let tickCount = 0;
  let lastContacts = [];

  function addContact(id) {
    if (id && !lastContacts.includes(id)) {
      lastContacts.push(id);
    }
  }

  // Evaluate walkable surface height under (x, z) for soles near footY
  function sampleSupportHeight(x, z, footY) {
    let bestY = -Infinity;
    let bestId = null;

    // Check boxes whose horizontal footprint touches the capsule circle (x, z, radius * 0.75)
    const probeR = radius * 0.65;
    for (const box of layout.boxes) {
      const minX = box.center.x - box.halfExtents.x - probeR;
      const maxX = box.center.x + box.halfExtents.x + probeR;
      const minZ = box.center.z - box.halfExtents.z - probeR;
      const maxZ = box.center.z + box.halfExtents.z + probeR;
      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
        const topY = box.center.y + box.halfExtents.y;
        // Only treat as support if topY is reachable (below footY + maxStepUp + 0.04)
        if (topY <= footY + maxStepUp + 0.04 && topY > bestY) {
          bestY = topY;
          bestId = box.id;
        }
      }
    }

    // Check walkable wedges (slopeDeg <= maxClimbDeg)
    for (const wedge of layout.wedges) {
      if (wedge.slopeDeg > maxClimbDeg) continue;
      if (
        x >= wedge.xMin - probeR &&
        x <= wedge.xMax + probeR &&
        z <= wedge.zStart + probeR &&
        z >= wedge.zEnd - probeR
      ) {
        const t = Math.min(1, Math.max(0, (wedge.zStart - z) / (wedge.zStart - wedge.zEnd)));
        const rampY = wedge.baseY + t * (wedge.topY - wedge.baseY);
        if (rampY <= footY + maxStepUp + 0.12 && rampY > bestY) {
          bestY = rampY;
          bestId = wedge.id;
        }
      }
    }

    return { y: bestY, id: bestId };
  }

  // Horizontal circle-vs-AABB push-out against obstacles tall enough not to be stepped over
  function resolveHorizontalObstacles(candidateX, candidateZ, footY, headY) {
    let rx = candidateX;
    let rz = candidateZ;

    // 1. Solid boxes (walls, doorway jambs, overhead lintels, server racks, tall ledges)
    for (const box of layout.boxes) {
      const boxMinY = box.center.y - box.halfExtents.y;
      const boxMaxY = box.center.y + box.halfExtents.y;

      // Ignore boxes completely above head or below step-up threshold
      if (boxMinY >= headY - 0.02) continue;
      if (boxMaxY <= footY + maxStepUp) continue;

      const minX = box.center.x - box.halfExtents.x;
      const maxX = box.center.x + box.halfExtents.x;
      const minZ = box.center.z - box.halfExtents.z;
      const maxZ = box.center.z + box.halfExtents.z;

      const closestX = Math.max(minX, Math.min(rx, maxX));
      const closestZ = Math.max(minZ, Math.min(rz, maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        addContact(box.id);
        const dist = Math.sqrt(distSq);
        if (dist > 1e-6) {
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Inside AABB: push out along shallowest axis
          const penLeft = Math.abs(rx - minX);
          const penRight = Math.abs(maxX - rx);
          const penFront = Math.abs(rz - minZ);
          const penBack = Math.abs(maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) rx = minX - radius;
          else if (minPen === penRight) rx = maxX + radius;
          else if (minPen === penFront) rz = minZ - radius;
          else rz = maxZ + radius;
        }
      }
    }

    // 2. Non-climbable steep wedges (slopeDeg > maxClimbDeg) act as blocking obstacles
    //    Also block side entry into walkable wedges if entering from side higher than maxStepUp
    for (const wedge of layout.wedges) {
      let blockMinZ = wedge.zEnd;
      let blockMaxZ = wedge.zStart;

      if (wedge.slopeDeg <= maxClimbDeg) {
        // Walkable from zStart front, but side walls taller than maxStepUp still block side clipping
        const tAtZ = Math.min(1, Math.max(0, (wedge.zStart - rz) / (wedge.zStart - wedge.zEnd)));
        const heightAtZ = wedge.baseY + tAtZ * (wedge.topY - wedge.baseY);
        if (heightAtZ <= footY + maxStepUp + 0.05) {
          continue;
        }
      } else {
        // Steep non-climbable slope: block anywhere surface rises above 0.04 m above footY
        const fracBlocked = Math.min(1, Math.max(0, (footY + 0.04 - wedge.baseY) / (wedge.topY - wedge.baseY)));
        blockMaxZ = wedge.zStart - fracBlocked * (wedge.zStart - wedge.zEnd);
      }

      const closestX = Math.max(wedge.xMin, Math.min(rx, wedge.xMax));
      const closestZ = Math.max(blockMinZ, Math.min(rz, blockMaxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        addContact(wedge.id);
        const dist = Math.sqrt(distSq);
        if (dist > 1e-6) {
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          rz = blockMaxZ + radius;
        }
      }
    }

    return { x: rx, z: rz };
  }

  function step(dt, input = {}) {
    lastContacts = [];
    let mx = Number(input.moveX || 0);
    let mz = Number(input.moveZ || 0);
    const mag = Math.hypot(mx, mz);
    if (mag > 1.0) {
      mx /= mag;
      mz /= mag;
    }

    const speed = input.sprint ? config.player.briskSpeed : config.player.walkSpeed;
    const footY = pos.y - halfSpanY;
    const headY = pos.y + halfSpanY;

    // Sub-step horizontal motion into 2 micro-steps to avoid corner tunneling
    let nextX = pos.x;
    let nextZ = pos.z;
    for (let s = 0; s < 2; s += 1) {
      const candX = nextX + mx * speed * (dt * 0.5);
      const candZ = nextZ + mz * speed * (dt * 0.5);
      const resolved = resolveHorizontalObstacles(candX, candZ, footY, headY);
      nextX = resolved.x;
      nextZ = resolved.z;
    }

    // Vertical integration + step-up / snap-to-ground
    const wasGrounded = grounded;
    if (wasGrounded) {
      verticalVelocity = config.groundedStickSpeed;
    } else {
      verticalVelocity = Math.max(
        verticalVelocity + config.gravityY * dt,
        config.maxFallSpeed
      );
    }

    let nextY = pos.y + verticalVelocity * dt;
    const support = sampleSupportHeight(nextX, nextZ, footY);
    const targetCenterY = support.y + halfSpanY + config.player.controllerOffset;

    if (support.y > -Infinity) {
      if (nextY <= targetCenterY) {
        nextY = targetCenterY;
        verticalVelocity = 0.0;
        grounded = true;
        addContact(support.id);
      } else if (wasGrounded && nextY - targetCenterY <= snapDist) {
        nextY = targetCenterY;
        verticalVelocity = 0.0;
        grounded = true;
        addContact(support.id);
      } else {
        grounded = false;
      }
    } else {
      grounded = false;
    }

    pos.x = nextX;
    pos.y = nextY;
    pos.z = nextZ;
    tickCount += 1;

    return getState();
  }

  function teleport({ x, y, z }) {
    pos.x = x;
    pos.y = y;
    pos.z = z;
    verticalVelocity = 0.0;
    grounded = false;
    lastContacts = [];
  }

  function getPosition() {
    return { x: pos.x, y: pos.y, z: pos.z };
  }

  function getState() {
    return {
      mode: 'fallback',
      fallbackReason: reason,
      tickCount,
      position: getPosition(),
      grounded,
      verticalVelocity,
      contacts: [...lastContacts],
    };
  }

  function dispose() {
    // Pure JS state; nothing external to free
  }

  return {
    mode: 'fallback',
    fallbackReason: reason,
    step,
    teleport,
    getPosition,
    getState,
    dispose,
  };
}
