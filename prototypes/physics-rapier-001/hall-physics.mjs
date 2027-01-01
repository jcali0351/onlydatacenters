// GAME-PHYSICS-RAPIER-001: Isolated noncombat walking, stairs, and indoor hall collision.
// Pure Rapier3D simulation module shared by the browser prototype and Node unit tests.

export const RAPIER_VERSION_PIN = "0.21.0";

export const PLAYER_SPEC = Object.freeze({
  radius: 0.34,
  halfHeight: 0.56, // total capsule height = 2 * (0.56 + 0.34) = 1.80 m
  eyeOffset: 0.72,  // eye height above capsule center (~1.62 m above ground)
  walkSpeed: 4.4,
  sprintSpeed: 6.6,
  jumpSpeed: 5.4,
  gravity: -18.0,
  stepMaxHeight: 0.34,
  stepMinWidth: 0.24,
  snapToGround: 0.34,
  maxSlopeClimbAngle: (50 * Math.PI) / 180,
  minSlopeSlideAngle: (55 * Math.PI) / 180,
  spawn: Object.freeze({ x: 0, y: 0.92, z: 10.5 }),
});

/**
 * Generates the static box colliders for the enclosed data-center hall:
 * - Outer ground apron + hall concrete floor
 * - Perimeter walls with a 2.6 m wide front entrance doorway (at z = 7.0)
 * - Roof slab (walkable interior clearance = 5.4 m)
 * - Two server rack rows forming a walkable central cold aisle
 * - Structural columns
 * - 12-step staircase (0.20 m rise, 0.34 m run per step -> 2.40 m total rise)
 * - Elevated mezzanine catwalk at y = 2.40 m with perimeter safety railings
 * - Equipment ramp on the opposite side of the mezzanine
 *
 * Every box is { id, kind, cx, cy, cz, sx, sy, sz, color, emissive? }.
 */
export function buildHallLayout() {
  const boxes = [];
  const add = (id, kind, cx, cy, cz, sx, sy, sz, color, extra = {}) => {
    boxes.push({ id, kind, cx, cy, cz, sx, sy, sz, color, ...extra });
  };

  // Ground apron & hall slab (top surface at y = 0)
  add("ground_apron", "ground", 0, -0.25, 4, 36, 0.5, 34, 0x1d2630);
  add("hall_floor", "floor", 0, -0.1, 0, 16, 0.2, 14, 0x2a3542);

  // Perimeter walls (hall spans x: [-8, 8], z: [-7, 7], height 5.4 m)
  const wallH = 5.4;
  const wallT = 0.4;
  add("wall_north", "wall", 0, wallH / 2, -7.0, 16.4, wallH, wallT, 0x3b4a59);
  add("wall_west", "wall", -8.0, wallH / 2, 0, wallT, wallH, 14.0, 0x3b4a59);
  add("wall_east", "wall", 8.0, wallH / 2, 0, wallT, wallH, 14.0, 0x3b4a59);

  // Front (south) wall at z = 7.0 with 2.6 m wide x 2.8 m tall open doorway centered at x = 0
  add("wall_south_left", "wall", -4.75, wallH / 2, 7.0, 6.9, wallH, wallT, 0x3b4a59);
  add("wall_south_right", "wall", 4.75, wallH / 2, 7.0, 6.9, wallH, wallT, 0x3b4a59);
  add("wall_south_header", "wall", 0, 2.8 + (wallH - 2.8) / 2, 7.0, 2.6, wallH - 2.8, wallT, 0x45586a);

  // Roof slab (top of walls)
  add("hall_roof", "roof", 0, wallH + 0.15, 0, 16.6, 0.3, 14.6, 0x24303c);

  // Two indoor server rack rows (each 4.8 m long, 1.0 m deep, 2.2 m tall) flanking the central aisle
  // Central walkable cold aisle between x = -1.35 and x = +1.35 (2.7 m clear)
  add("rack_row_west", "rack", -2.2, 1.1, 1.2, 1.0, 2.2, 5.2, 0x182532);
  add("rack_row_east", "rack", 2.2, 1.1, 1.2, 1.0, 2.2, 5.2, 0x182532);

  // Structural interior pillars
  add("pillar_nw", "pillar", -4.8, wallH / 2, -2.5, 0.55, wallH, 0.55, 0x526577);
  add("pillar_ne", "pillar", 4.8, wallH / 2, -2.5, 0.55, wallH, 0.55, 0x526577);

  // 12-step staircase along the east wall leading up to the north mezzanine (y = 2.40 m)
  // Player approaches at x = 5.9, z = 2.4 walking toward -Z; climbs to z = -2.0 at y = 2.40 m.
  const stepCount = 12;
  const stepRise = 0.20;
  const stepRun = 0.36;
  const stairX = 5.9;
  const stairWidth = 2.0;
  const stairStartZ = 2.2;
  for (let i = 0; i < stepCount; i++) {
    const topY = (i + 1) * stepRise;
    const z = stairStartZ - (i + 0.5) * stepRun;
    add(
      `stair_step_${i + 1}`,
      "stair",
      stairX,
      topY / 2,
      z,
      stairWidth,
      topY,
      stepRun + 0.02,
      i % 2 === 0 ? 0x4d6274 : 0x587084
    );
  }
  // Staircase inner stringer / handrail
  add("stair_guard_inner", "railing", stairX - stairWidth / 2 - 0.08, 1.7, stairStartZ - (stepCount * stepRun) / 2, 0.14, 3.4, stepCount * stepRun, 0x38bdf8);

  // Mezzanine deck along the north end (y top = 2.40 m, spans x: [-7.6, 7.6], z: [-6.7, -2.12])
  const mezzTopY = stepCount * stepRise; // 2.40 m
  const mezzThick = 0.24;
  add("mezzanine_deck", "mezzanine", 0, mezzTopY - mezzThick / 2, -4.41, 15.2, mezzThick, 4.58, 0x334657);

  // Mezzanine safety railings along south edge (z = -2.18), leaving open entry at stair top (x: [4.8, 7.0])
  // and open entry at west ramp top (x: [-7.0, -5.0])
  add("mezz_rail_center", "railing", -0.1, mezzTopY + 0.55, -2.18, 9.6, 1.1, 0.14, 0x38bdf8);

  // West mezzanine landing & sloped/stepped ramp back down (16 shallow steps, 0.15 m rise each)
  const rampSteps = 16;
  const rampRise = mezzTopY / rampSteps;
  const rampRun = 0.30;
  const rampX = -5.9;
  const rampStartZ = -2.12;
  for (let i = 0; i < rampSteps; i++) {
    const topY = mezzTopY - (i + 1) * rampRise;
    if (topY <= 0.01) continue;
    const z = rampStartZ + (i + 0.5) * rampRun;
    add(
      `ramp_step_${i + 1}`,
      "ramp",
      rampX,
      topY / 2,
      z,
      1.9,
      topY,
      rampRun + 0.02,
      0x415669
    );
  }

  return boxes;
}

/**
 * Creates a Rapier3D physics world populated with the hall colliders and
 * a kinematic capsule player controlled via Rapier's KinematicCharacterController.
 */
export function createHallPhysics(RAPIER, spec = PLAYER_SPEC) {
  const layout = buildHallLayout();
  const world = new RAPIER.World({ x: 0, y: spec.gravity, z: 0 });
  const colliderToId = new Map();

  for (const b of layout) {
    const desc = RAPIER.ColliderDesc.cuboid(b.sx / 2, b.sy / 2, b.sz / 2)
      .setTranslation(b.cx, b.cy, b.cz)
      .setFriction(0.8);
    const col = world.createCollider(desc);
    colliderToId.set(col.handle, b.id);
  }

  const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
    spec.spawn.x,
    spec.spawn.y,
    spec.spawn.z
  );
  const body = world.createRigidBody(bodyDesc);
  const capsuleDesc = RAPIER.ColliderDesc.capsule(spec.halfHeight, spec.radius);
  const collider = world.createCollider(capsuleDesc, body);

  const controller = world.createCharacterController(0.02);
  controller.setUp({ x: 0, y: 1, z: 0 });
  controller.setMaxSlopeClimbAngle(spec.maxSlopeClimbAngle);
  controller.setMinSlopeSlideAngle(spec.minSlopeSlideAngle);
  controller.enableAutostep(spec.stepMaxHeight, spec.stepMinWidth, true);
  controller.enableSnapToGround(spec.snapToGround);
  controller.setApplyImpulsesToDynamicBodies(false);
  controller.setSlideEnabled(true);

  const state = {
    vy: 0,
    grounded: false,
    yaw: 0,
    pitch: 0,
    speed: 0,
    contacts: [],
    stepCount: 0,
  };

  function reset(pos = spec.spawn) {
    body.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z });
    body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
    world.step();
    state.vy = 0;
    state.grounded = false;
    state.speed = 0;
    state.contacts = [];
  }

  /**
   * Advances physics by `dt` seconds.
   * `input`: { forward (-1..1), right (-1..1), jump (bool), sprint (bool), yaw (rad) }
   */
  function step(dt, input = {}) {
    const clampedDt = Math.min(Math.max(dt, 1 / 240), 1 / 20);
    const yaw = Number.isFinite(input.yaw) ? input.yaw : state.yaw;
    state.yaw = yaw;

    const fwd = Math.max(-1, Math.min(1, input.forward || 0));
    const right = Math.max(-1, Math.min(1, input.right || 0));
    const len = Math.hypot(fwd, right);
    const nx = len > 1 ? right / len : right;
    const nz = len > 1 ? fwd / len : fwd;

    // Facing -Z when yaw === 0
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const moveSpeed = input.sprint ? spec.sprintSpeed : spec.walkSpeed;
    const wishX = (-sinY * nz + cosY * nx) * moveSpeed;
    const wishZ = (-cosY * nz - sinY * nx) * moveSpeed;

    if (state.grounded) {
      if (input.jump) {
        state.vy = spec.jumpSpeed;
        state.grounded = false;
      } else {
        state.vy = -0.25; // light downward bias for ground contact stability
      }
    } else {
      state.vy = Math.max(-24, state.vy + spec.gravity * clampedDt);
    }

    const desired = {
      x: wishX * clampedDt,
      y: state.vy * clampedDt,
      z: wishZ * clampedDt,
    };

    controller.computeColliderMovement(collider, desired);
    const corrected = controller.computedMovement();
    const cur = body.translation();
    const next = {
      x: cur.x + corrected.x,
      y: cur.y + corrected.y,
      z: cur.z + corrected.z,
    };

    body.setNextKinematicTranslation(next);
    world.timestep = clampedDt;
    world.step();

    state.grounded = controller.computedGrounded();
    if (state.grounded && state.vy < 0) state.vy = 0;

    // Record collided static surface IDs for inspection/tests
    const hits = new Set();
    const nCol = controller.numComputedCollisions();
    for (let i = 0; i < nCol; i++) {
      const c = controller.computedCollision(i);
      const id = c?.collider ? colliderToId.get(c.collider.handle) : null;
      if (id) hits.add(id);
    }
    state.contacts = [...hits];
    state.speed = Math.hypot(corrected.x, corrected.z) / clampedDt;
    state.stepCount++;

    return getSnapshot();
  }

  function getSnapshot() {
    const p = body.translation();
    const footY = p.y - (spec.halfHeight + spec.radius);
    return {
      x: p.x,
      y: p.y,
      z: p.z,
      footY,
      eyeY: p.y + spec.eyeOffset,
      vy: state.vy,
      grounded: state.grounded,
      speed: state.speed,
      yaw: state.yaw,
      contacts: state.contacts,
      stepCount: state.stepCount,
    };
  }

  function dispose() {
    world.removeCharacterController(controller);
    world.free();
  }

  return {
    layout,
    spec,
    world,
    body,
    collider,
    controller,
    step,
    reset,
    getSnapshot,
    dispose,
  };
}
