/**
 * GAME-PHYSICS-RAPIER-001
 * Official @dimforge/rapier3d-compat physics backend for noncombat player walking
 * and floor/wall/doorway/stairs/slope collision.
 */

import { CONFIG, degToRad } from './config.js';
import { HALL_LAYOUT } from './hallLayout.js';

export function createRapierPhysicsBackend(RAPIER, layout = HALL_LAYOUT, config = CONFIG) {
  const world = new RAPIER.World({ x: 0.0, y: config.gravityY, z: 0.0 });
  world.timestep = config.fixedDt;

  const colliderMeta = new Map();

  // 1. Static axis-aligned box colliders (floors, perimeter walls, doorway jambs/lintel, racks, stairs)
  for (const box of layout.boxes) {
    const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(
      box.center.x,
      box.center.y,
      box.center.z
    );
    const body = world.createRigidBody(bodyDesc);
    const colDesc = RAPIER.ColliderDesc.cuboid(
      box.halfExtents.x,
      box.halfExtents.y,
      box.halfExtents.z
    ).setFriction(0.6);
    const col = world.createCollider(colDesc, body);
    colliderMeta.set(col.handle, { id: box.id, category: box.category });
  }

  // 2. Solid wedge colliders for walkable (21.8 deg) and steep (55.0 deg) slopes
  for (const wedge of layout.wedges) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    let colDesc = RAPIER.ColliderDesc.convexHull(wedge.vertices);
    if (!colDesc) {
      colDesc = RAPIER.ColliderDesc.trimesh(wedge.vertices, wedge.indices);
    }
    colDesc.setFriction(0.6);
    const col = world.createCollider(colDesc, body);
    colliderMeta.set(col.handle, { id: wedge.id, category: wedge.category });
  }

  // 3. Kinematic position-based player capsule + Rapier KinematicCharacterController
  const spawn = config.player.spawn;
  const playerBodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
    spawn.x,
    spawn.y,
    spawn.z
  );
  const playerBody = world.createRigidBody(playerBodyDesc);
  const playerColliderDesc = RAPIER.ColliderDesc.capsule(
    config.player.halfHeight,
    config.player.radius
  );
  const playerCollider = world.createCollider(playerColliderDesc, playerBody);

  const controller = world.createCharacterController(config.player.controllerOffset);
  controller.setUp({ x: 0.0, y: 1.0, z: 0.0 });
  controller.setMaxSlopeClimbAngle(degToRad(config.traversal.maxSlopeClimbAngleDeg));
  controller.setMinSlopeSlideAngle(degToRad(config.traversal.minSlopeSlideAngleDeg));
  controller.enableAutostep(
    config.traversal.autostepMaxHeight,
    config.traversal.autostepMinWidth,
    false
  );
  controller.enableSnapToGround(config.traversal.snapToGroundDistance);
  controller.setSlideEnabled(true);

  // Prime Rapier's broadphase & query pipeline before tick 1
  world.step();

  let verticalVelocity = 0.0;
  let grounded = false;
  let tickCount = 0;
  let lastContacts = [];

  function getPosition() {
    const t = playerBody.translation();
    return { x: t.x, y: t.y, z: t.z };
  }

  function teleport({ x, y, z }) {
    verticalVelocity = 0.0;
    grounded = false;
    lastContacts = [];
    playerBody.setTranslation({ x, y, z }, true);
    playerBody.setNextKinematicTranslation({ x, y, z });
    world.step();
  }

  /**
   * Advances character physics by one fixed timestep `dt`.
   * @param {number} dt Fixed delta time in seconds (e.g. 1/60)
   * @param {{ moveX?: number, moveZ?: number, sprint?: boolean }} input World-space horizontal intent in [-1, 1]
   */
  function step(dt, input = {}) {
    let mx = Number(input.moveX || 0);
    let mz = Number(input.moveZ || 0);
    const mag = Math.hypot(mx, mz);
    if (mag > 1.0) {
      mx /= mag;
      mz /= mag;
    }

    const speed = input.sprint ? config.player.briskSpeed : config.player.walkSpeed;

    if (grounded) {
      verticalVelocity = config.groundedStickSpeed;
    } else {
      verticalVelocity = Math.max(
        verticalVelocity + config.gravityY * dt,
        config.maxFallSpeed
      );
    }

    const desiredTranslation = {
      x: mx * speed * dt,
      y: verticalVelocity * dt,
      z: mz * speed * dt,
    };

    controller.computeColliderMovement(playerCollider, desiredTranslation);
    const corrected = controller.computedMovement();
    grounded = controller.computedGrounded();

    // If blocked overhead while moving upward, zero positive vertical velocity
    if (!grounded && desiredTranslation.y < 0 && Math.abs(corrected.y) < 1e-5) {
      verticalVelocity = 0.0;
    }

    const current = playerBody.translation();
    const nextPos = {
      x: current.x + corrected.x,
      y: current.y + corrected.y,
      z: current.z + corrected.z,
    };

    // Safety floor recovery if ever teleported out-of-bounds
    if (nextPos.y < -10.0) {
      teleport(config.player.spawn);
      return getState();
    }

    lastContacts = [];
    const numCollisions =
      typeof controller.numComputedCollisions === 'function'
        ? controller.numComputedCollisions()
        : 0;
    for (let i = 0; i < numCollisions; i += 1) {
      const col = controller.computedCollision(i);
      if (col && col.collider) {
        const meta = colliderMeta.get(col.collider.handle);
        if (meta && !lastContacts.includes(meta.id)) {
          lastContacts.push(meta.id);
        }
      }
    }

    playerBody.setNextKinematicTranslation(nextPos);
    world.step();
    tickCount += 1;

    return getState();
  }

  function getState() {
    const pos = getPosition();
    return {
      mode: 'rapier-wasm',
      tickCount,
      position: pos,
      grounded,
      verticalVelocity,
      contacts: [...lastContacts],
    };
  }

  function dispose() {
    try {
      world.removeCharacterController(controller);
      world.free();
    } catch (_) {
      // Ignore double-free during teardown
    }
  }

  return {
    mode: 'rapier-wasm',
    fallbackReason: null,
    step,
    teleport,
    getPosition,
    getState,
    dispose,
  };
}
