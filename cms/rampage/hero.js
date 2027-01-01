// High-end character locomotion, procedural idle/pose warping, foot-plant/stair IK,
// approved John (hero-john.glb) gear fitting, and collision-aware third-person 3D camera.
// Pure native Three.js + existing licensed GLB clips; zero external dependencies.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const dampK = (rate, dt) => dt > 0 ? 1 - Math.exp(-rate * dt) : 0;

// Exact 2-bone analytical Law-of-Cosines IK in world space (axis-independent for Mixamo & custom rigs).
export function solve2Bone(THREE, upper, mid, end, targetW, poleW, opts = {}) {
  if (!upper || !mid || !end) return false;
  const weight = opts.weight ?? 1;
  if (weight <= 1e-4) return false;
  const maxReach = opts.maxReach ?? 0.99;
  const V = () => new THREE.Vector3();
  const A = V(), B = V(), C = V(), D = V(), dir = V(), pole = V(), bend = V(), Bwant = V(), v1 = V(), v2 = V();
  const qDelta = new THREE.Quaternion(), qWorld = new THREE.Quaternion(), qParent = new THREE.Quaternion();
  const savedU = weight < 0.999 ? upper.quaternion.clone() : null;
  const savedM = weight < 0.999 ? mid.quaternion.clone() : null;

  upper.updateMatrixWorld(true);
  upper.getWorldPosition(A);
  mid.getWorldPosition(B);
  end.getWorldPosition(C);
  const L1 = A.distanceTo(B), L2 = B.distanceTo(C);
  if (L1 < 1e-4 || L2 < 1e-4) return false;

  D.copy(targetW).sub(A);
  const rawLen = D.length();
  if (rawLen < 1e-5) return false;
  dir.copy(D).divideScalar(rawLen);
  const minR = Math.abs(L1 - L2) + 0.025;
  const maxR = (L1 + L2) * maxReach;
  const dist = clamp(rawLen, minR, maxR);

  const x = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const y = Math.sqrt(Math.max(0, L1 * L1 - x * x));

  // Project pole orthogonal to A->Target; fall back to current mid-joint plane if collinear.
  pole.copy(poleW).sub(A);
  bend.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (bend.lengthSq() < 1e-6) {
    bend.copy(B).sub(A);
    bend.addScaledVector(dir, -bend.dot(dir));
  }
  if (bend.lengthSq() < 1e-6) bend.set(0, 0, 1);
  bend.normalize();

  Bwant.copy(A).addScaledVector(dir, x).addScaledVector(bend, y);

  // Rotate upper bone so A->B points along A->Bwant
  v1.copy(B).sub(A).normalize();
  v2.copy(Bwant).sub(A).normalize();
  if (v1.dot(v2) > -0.9999) {
    qDelta.setFromUnitVectors(v1, v2);
    upper.getWorldQuaternion(qWorld).premultiply(qDelta);
    upper.parent.getWorldQuaternion(qParent).invert();
    upper.quaternion.copy(qParent.multiply(qWorld));
    upper.updateMatrixWorld(true);
  }

  // Rotate mid bone so Bnew->Cnew points toward clamped target (A + dir * dist) so maxReach never hyperextends
  D.copy(A).addScaledVector(dir, dist);
  mid.getWorldPosition(B);
  end.getWorldPosition(C);
  v1.copy(C).sub(B).normalize();
  v2.copy(D).sub(B);
  if (v2.lengthSq() > 1e-8) {
    v2.normalize();
    if (v1.dot(v2) > -0.9999) {
      qDelta.setFromUnitVectors(v1, v2);
      mid.getWorldQuaternion(qWorld).premultiply(qDelta);
      mid.parent.getWorldQuaternion(qParent).invert();
      mid.quaternion.copy(qParent.multiply(qWorld));
      mid.updateMatrixWorld(true);
    }
  }

  if (savedU && savedM) {
    upper.quaternion.copy(savedU).slerp(upper.quaternion, weight);
    mid.quaternion.copy(savedM).slerp(mid.quaternion, weight);
    upper.updateMatrixWorld(true);
  }
  return true;
}

// Point a single bone so its child aims toward a world direction (used for wrists/ankles/head).
function aimBoneDir(THREE, bone, child, dirW, weight = 1) {
  if (!bone || !child || weight <= 1e-4) return;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), cur = new THREE.Vector3(), want = dirW.clone().normalize();
  bone.updateMatrixWorld(true);
  bone.getWorldPosition(a);
  child.getWorldPosition(b);
  cur.copy(b).sub(a);
  if (cur.lengthSq() < 1e-8) return;
  cur.normalize();
  if (cur.dot(want) < -0.999) return;
  const prev = weight < 0.999 ? bone.quaternion.clone() : null;
  const qd = new THREE.Quaternion().setFromUnitVectors(cur, want);
  const qw = new THREE.Quaternion(), qp = new THREE.Quaternion();
  bone.getWorldQuaternion(qw).premultiply(qd);
  bone.parent.getWorldQuaternion(qp).invert();
  bone.quaternion.copy(qp.multiply(qw));
  if (prev) bone.quaternion.copy(prev).slerp(bone.quaternion, weight);
  bone.updateMatrixWorld(true);
}

// Rotate a bone in world space by a small world-axis delta quaternion (axis-independent!).
function twistBoneWorld(THREE, bone, axisW, angle) {
  if (!bone || Math.abs(angle) < 1e-5) return;
  const qd = new THREE.Quaternion().setFromAxisAngle(axisW, angle);
  const qw = new THREE.Quaternion(), qp = new THREE.Quaternion();
  bone.updateMatrixWorld(true);
  bone.getWorldQuaternion(qw).premultiply(qd);
  bone.parent.getWorldQuaternion(qp).invert();
  bone.quaternion.copy(qp.multiply(qw));
  bone.updateMatrixWorld(true);
}

// Match animation clips safely by name rather than assuming animations[0]/[1].
export function resolveClips(animations = []) {
  const walk = animations.find(a => /walk/i.test(a.name)) || animations[0] || null;
  const run = animations.find(a => /run|sprint|jog/i.test(a.name)) || animations.find(a => a !== walk) || walk;
  const idle = animations.find(a => /idle|stand|breath/i.test(a.name)) || null;
  return { idle, walk, run };
}

// Synthesize a genuine native THREE.AnimationClip ("Idle", 4s loop) calibrated to the skeleton's
// bind-pose world proportions so stationary rigs NEVER fall back to arms-out T-pose bind pose.
export function buildIdleClip(THREE, root, bones, opts = {}) {
  const calm = !!opts.reduced;
  const trackedNames = [
    "Hips", "Spine", "Spine1", "Spine2", "Neck", "Head",
    "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand",
    "RightShoulder", "RightArm", "RightForeArm", "RightHand",
    "LeftUpLeg", "LeftLeg", "LeftFoot", "RightUpLeg", "RightLeg", "RightFoot",
  ];
  const tracked = trackedNames.map(k => bones[k]).filter(Boolean);
  if (!tracked.length || !bones.Hips) return null;

  // Snapshot original bind pose & root transform
  const savedRootP = root.position.clone(), savedRootQ = root.quaternion.clone(), savedRootS = root.scale.clone();
  const saved = new Map();
  for (const b of tracked) saved.set(b, { q: b.quaternion.clone(), p: b.position.clone() });

  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const wp = k => bones[k] ? bones[k].getWorldPosition(new THREE.Vector3()) : null;
  const hipBindW = wp("Hips");
  const lFootBind = wp("LeftFoot"), rFootBind = wp("RightFoot");
  const lHandBind = wp("LeftHand"), rHandBind = wp("RightHand");
  const scale = hipBindW ? clamp(hipBindW.y / 0.99, 0.5, 2.0) : 1;
  const hipBindLocal = bones.Hips.position.clone();
  const ankleY = lFootBind && rFootBind ? Math.min(lFootBind.y, rFootBind.y) : 0.145 * scale;

  const times = [0, 1, 2, 3, 4];
  const qSamples = new Map(tracked.map(b => [b, []]));
  const hipSamples = [];
  const UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0), FWD = new THREE.Vector3(0, 0, 1);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  for (let fi = 0; fi < times.length; fi++) {
    // Reset to bind pose cleanly before solving each keyframe
    for (const b of tracked) {
      const s = saved.get(b);
      b.quaternion.copy(s.q);
      b.position.copy(s.p);
    }
    root.updateMatrixWorld(true);

    const ph = (fi % 4) / 4 * Math.PI * 2;
    const amp = calm ? 0.12 : 1.0;
    const breath = Math.sin(ph) * amp;
    const sway = Math.sin(ph + 0.65) * amp;

    // Subtle athletic standing pelvis: slightly dropped knees-soft, gentle weight shift
    bones.Hips.position.set(
      hipBindLocal.x + 0.012 * sway * scale,
      hipBindLocal.y - (0.014 - 0.0035 * breath) * scale,
      hipBindLocal.z
    );
    twistBoneWorld(THREE, bones.Hips, UP, -0.065);
    twistBoneWorld(THREE, bones.Hips, FWD, 0.014 * sway);

    // Counter-rotate spine so chest faces straight ahead with gentle breathing expansion
    twistBoneWorld(THREE, bones.Spine, UP, 0.022);
    twistBoneWorld(THREE, bones.Spine1, UP, 0.022);
    twistBoneWorld(THREE, bones.Spine2, UP, 0.021);
    twistBoneWorld(THREE, bones.Spine1, RIGHT, -0.014 * breath);
    twistBoneWorld(THREE, bones.Spine2, RIGHT, -0.012 * breath);

    // Relaxed shoulders (eliminates rigid horizontal T-pose collar line)
    if (bones.LeftShoulder) twistBoneWorld(THREE, bones.LeftShoulder, FWD, -0.08 + 0.014 * breath);
    if (bones.RightShoulder) twistBoneWorld(THREE, bones.RightShoulder, FWD, 0.08 - 0.014 * breath);

    // Natural relaxed arms hanging comfortably by sides with soft elbow bend (handY ~ 0.88m vs T-pose 1.37m)
    if (bones.LeftArm && bones.LeftForeArm && bones.LeftHand) {
      solve2Bone(
        THREE, bones.LeftArm, bones.LeftForeArm, bones.LeftHand,
        V((0.23 + 0.008 * sway) * scale, (0.87 + 0.009 * breath) * scale, 0.065 * scale),
        V(0.42 * scale, 1.04 * scale, -0.22 * scale),
        { maxReach: 0.96 }
      );
      if (bones.LeftHandMiddle4) aimBoneDir(THREE, bones.LeftHand, bones.LeftHandMiddle4, V(-0.12, -0.94, 0.30));
    }
    if (bones.RightArm && bones.RightForeArm && bones.RightHand) {
      solve2Bone(
        THREE, bones.RightArm, bones.RightForeArm, bones.RightHand,
        V((-0.23 + 0.008 * sway) * scale, (0.87 + 0.009 * breath) * scale, 0.075 * scale),
        V(-0.42 * scale, 1.04 * scale, -0.22 * scale),
        { maxReach: 0.96 }
      );
      if (bones.RightHandMiddle4) aimBoneDir(THREE, bones.RightHand, bones.RightHandMiddle4, V(0.12, -0.94, 0.30));
    }

    // Planted athletic staggered stance (left slightly forward, right slightly back, knees softly unlocked)
    if (bones.LeftUpLeg && bones.LeftLeg && bones.LeftFoot) {
      solve2Bone(
        THREE, bones.LeftUpLeg, bones.LeftLeg, bones.LeftFoot,
        V(0.135 * scale, ankleY, 0.045 * scale),
        V(0.16 * scale, 0.52 * scale, 0.58 * scale),
        { maxReach: 0.985 }
      );
      if (bones.LeftToeBase) aimBoneDir(THREE, bones.LeftFoot, bones.LeftToeBase, V(0.08, -0.45, 0.89));
    }
    if (bones.RightUpLeg && bones.RightLeg && bones.RightFoot) {
      solve2Bone(
        THREE, bones.RightUpLeg, bones.RightLeg, bones.RightFoot,
        V(-0.135 * scale, ankleY, -0.055 * scale),
        V(-0.16 * scale, 0.52 * scale, 0.46 * scale),
        { maxReach: 0.985 }
      );
      if (bones.RightToeBase) aimBoneDir(THREE, bones.RightFoot, bones.RightToeBase, V(-0.12, -0.45, 0.88));
    }

    // Calm organic head presence
    if (bones.Head) {
      twistBoneWorld(THREE, bones.Head, UP, 0.032 * Math.sin(ph));
      twistBoneWorld(THREE, bones.Head, RIGHT, 0.012 * breath);
    }

    // Record local quaternions with shortest-path hemisphere continuity
    for (const b of tracked) {
      const q = b.quaternion.clone().normalize();
      const arr = qSamples.get(b);
      if (arr.length) {
        const prev = arr[arr.length - 1];
        if (prev.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      }
      arr.push(q);
    }
    hipSamples.push(bones.Hips.position.x, bones.Hips.position.y, bones.Hips.position.z);
  }

  // Restore original bind pose & root transform
  for (const b of tracked) {
    const s = saved.get(b);
    b.quaternion.copy(s.q);
    b.position.copy(s.p);
  }
  root.position.copy(savedRootP);
  root.quaternion.copy(savedRootQ);
  root.scale.copy(savedRootS);
  root.updateMatrixWorld(true);

  const trackTarget = b => (!b.name || /[:.\[\]\/]/.test(b.name)) ? b.uuid : b.name;
  const tracks = [];
  for (const b of tracked) {
    const vals = [];
    for (const q of qSamples.get(b)) vals.push(q.x, q.y, q.z, q.w);
    tracks.push(new THREE.QuaternionKeyframeTrack(trackTarget(b) + ".quaternion", times, vals));
  }
  tracks.push(new THREE.VectorKeyframeTrack(trackTarget(bones.Hips) + ".position", times, hipSamples));
  return new THREE.AnimationClip("Idle", 4.0, tracks);
}

// Shared gear-mounting helper for approved hero-john.glb in BOTH gameplay (hero.js) and character preview (panel.js).
const PIN = { helmet: "Head", vest: "Spine2", pack: "Spine2", gadget: "Hips" };
const bootHalves = new WeakMap();
function splitBootHalf(THREE, g, sgn) {
  let pair = bootHalves.get(g);
  if (!pair) { pair = {}; bootHalves.set(g, pair); }
  if (pair[sgn]) return pair[sgn];
  const p = g.attributes.position, I = g.index, out = [];
  for (let i = 0; i < I.count; i += 3) {
    const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2);
    if (Math.sign(p.getX(a) + p.getX(b) + p.getX(c)) === sgn) out.push(a, b, c);
  }
  const n = new THREE.BufferGeometry();
  for (const k in g.attributes) n.setAttribute(k, g.attributes[k]);
  n.setIndex(out);
  return pair[sgn] = n;
}

export function fitGearOnRig({ THREE, root, bones, wornMap, gear, rules, loot, bindSnapshot, castShadow = false }) {
  if (!root || !bones || !gear || !rules || !loot) return false;
  for (const k in wornMap) {
    for (const o of wornMap[k]) o.removeFromParent();
    delete wornMap[k];
  }
  const { ARMOR, RARITY } = rules;
  // Temporarily detach from parent and restore bind pose + identity root so sculpted gear attaches in pure local meters
  const par = root.parent;
  if (par) par.remove(root);
  const curRootP = root.position.clone(), curRootQ = root.quaternion.clone(), curRootS = root.scale.clone();
  const curBones = new Map();
  if (bindSnapshot) {
    for (const [b, s] of bindSnapshot) {
      curBones.set(b, { q: b.quaternion.clone(), p: b.position.clone() });
      b.quaternion.copy(s.q);
      b.position.copy(s.p);
    }
  }
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const at = n => bones[n] ? bones[n].getWorldPosition(V()) : V();

  for (const s of ARMOR) {
    const it = gear.state.worn[s], g = loot.kits[s];
    if (!it || !g || s === "gloves") continue;
    const mat = loot.skin(RARITY[it.r].color);
    if (s === "boots") {
      wornMap[s] = ["Left", "Right"].map(q => {
        if (!bones[q + "Foot"] || !bones[q + "Leg"] || !bones[q + "ToeBase"]) return null;
        const o = new THREE.Mesh(splitBootHalf(THREE, g, q === "Left" ? 1 : -1), mat);
        o.castShadow = castShadow;
        const f = at(q + "Foot"), up = at(q + "Leg").sub(f).normalize(), toe = at(q + "ToeBase").sub(f);
        const z = toe.addScaledVector(up, -toe.dot(up)).normalize(), k = 1.17;
        o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(z).normalize(), up, z));
        o.scale.setScalar(k);
        o.position.copy(f).sub(V(0.1 * (q === "Left" ? 1 : -1), 0.085, -0.03).multiplyScalar(k).applyQuaternion(o.quaternion));
        root.add(o);
        bones[q + "Foot"].attach(o);
        return o;
      }).filter(Boolean);
    } else if (bones[PIN[s]]) {
      const o = new THREE.Mesh(g, mat);
      o.castShadow = castShadow;
      if (s === "gadget") {
        o.position.set(0.185, 1.0, 0.01);
        o.rotation.set(0, 1.35, -0.08);
        o.scale.setScalar(0.9);
      } else if (s === "vest") {
        // John's collared jacket torso sits 1.8 cm further back (-Z) than security.glb
        o.position.set(0, 0, -0.014);
      } else if (s === "pack") {
        // Clear John's back silhouette cleanly without floating
        o.position.set(0, 0, -0.016);
      }
      root.add(o);
      bones[PIN[s]].attach(o);
      wornMap[s] = [o];
    }
  }

  // Restore animated pose, root transform, and original parent
  for (const [b, s] of curBones) {
    b.quaternion.copy(s.q);
    b.position.copy(s.p);
  }
  root.position.copy(curRootP);
  root.quaternion.copy(curRootQ);
  root.scale.copy(curRootS);
  if (par) par.add(root);
  root.updateMatrixWorld(true);
  return true;
}

// Foot-contact stance curves measured directly from hero-john.glb Walking & Running clips.
// Returns stance weight in [0, 1] for Left or Right foot given normalized phase in [0, 1).
function footStanceWeight(ph, isLeft, runBlend) {
  const win = (p, a, b, ramp = 0.06) => {
    // Handles wrap-around intervals cleanly (e.g., [0.78, 1.27])
    let x = p;
    if (b > 1 && x < a - ramp) x += 1;
    if (x < a - ramp || x > b + ramp) return 0;
    if (x < a) return smoothstep((x - (a - ramp)) / ramp);
    if (x > b) return smoothstep((b + ramp - x) / ramp);
    return 1;
  };
  // Walking stance windows: Left [0.27, 0.78], Right [0.78, 1.27]
  const wWalk = isLeft ? win(ph, 0.27, 0.78, 0.06) : win(ph, 0.78, 1.27, 0.06);
  // Running (phase-synced by -0.10): Left [0.43, 0.62], Right [0.93, 1.16]
  const wRun = isLeft ? win(ph, 0.43, 0.62, 0.05) : win(ph, 0.93, 1.16, 0.05);
  return lerp(wWalk, wRun, runBlend);
}

export function createHero({
  THREE, scene, cam, hand, man, aim, rayChunks, groundAt, solid, touch,
  gear, rules, loot, camp, opt, reduced = () => false,
}) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const node = new THREE.Group();
  node.name = "HeroJohn";
  node.visible = false;
  scene.add(node);

  // Scratch vectors/quaternions (zero per-frame GC churn)
  const fwd = V(), side = V(), up = V(0, 1, 0), pivot = V(), shOrigin = V();
  const vA = V(), vB = V(), vC = V(), vD = V(), probeO = V(), probeD = V();
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion();

  let on = false, shoulder = 1, sideCur = 1;
  try { on = localStorage.getItem("td-view") === "third"; } catch {}
  try { shoulder = localStorage.getItem("td-shoulder") === "left" ? -1 : 1; sideCur = shoulder; } catch {}

  let body = null, mix = null, ia = null, wa = null, ra = null;
  let clipInfo = { idle: null, walk: null, run: null };
  let bones = {}, bindSnap = null, wornMap = {}, gearKey = "";
  let held = false, isHeroJohn = false;

  // Locomotion state
  let gait = 0, idleClock = 0, speedSmooth = 0, mvWeight = 0, runWeight = 0;
  let bodyYaw = 0, bodyYawInit = false, turnHip = 0, leanFwd = 0, leanSide = 0;
  let prevX = 0, prevZ = 0, posInit = false, wasAir = false, landDip = 0;
  let hipDrop = 0, sprintReady = 0, workBlend = 0, tabLook = 0;
  let backSmooth = 0, dirSign = 1;
  // Turn-in-place state (90/180 pivots)
  let tipActive = false, tipProg = 0, tipDur = 0.34, tipFrom = 0, tipTo = 0, tipDir = 1;

  // Foot-plant lock state per foot
  const ANKLE_H = 0.145;
  const feet = {
    Left: { planted: false, pos: V(), normal: V(0, 1, 0), drift: 0, stance: 1, worldY: 0 },
    Right: { planted: false, pos: V(), normal: V(0, 1, 0), drift: 0, stance: 1, worldY: 0 },
  };

  // Third-person spring-arm camera state
  let far = 3.0, camPivotInit = false, camClamped = false, camCollided = false;
  const camPivot = V(), camPos = V();
  // Smooth camera transition continuity (1P<->3P, vehicle enter/exit)
  let blendT = 1, blendDur = 0.24;
  const blendFromP = V(), blendFromQ = new THREE.Quaternion();

  // Telemetry snapshot for automated QA gates
  const debug = {
    isHeroJohn: false, clips: {}, weights: { idle: 1, walk: 0, run: 0 },
    gait: 0, actualSpeed: 0, intendedSpeed: 0, state: "idle",
    turnInPlace: false, hipDrop: 0, footDriftL: 0, footDriftR: 0,
    handY: { left: 0, right: 0 }, handSpanX: 0,
    camera: { far: 3, wantFar: 3, shoulder: 1, collided: false, floorClamped: false, rollRad: 0 },
  };

  function dress(gltf, clone, sourceName = "hero-john.glb") {
    if (body) {
      node.remove(body);
      if (mix) mix.stopAllAction();
      wornMap = {};
      gearKey = "";
    }
    body = clone(gltf.scene);
    node.add(body);
    bones = {};
    bindSnap = new Map();
    body.traverse(o => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.castShadow = true;
        o.receiveShadow = true;
        o.material.envMapIntensity = 0.6;
        if (o.material.map) o.material.map.anisotropy = touch ? 2 : 8;
      }
      if (o.isBone) {
        const clean = o.name.replace(/^mixamorig[:_]?/, "");
        bones[clean] = o;
        bindSnap.set(o, { q: o.quaternion.clone(), p: o.position.clone() });
      }
    });

    isHeroJohn = /hero-john/i.test(sourceName);
    debug.isHeroJohn = isHeroJohn;

    mix = new THREE.AnimationMixer(body);
    const matched = resolveClips(gltf.animations || []);
    const idleClip = matched.idle || buildIdleClip(THREE, body, bones, { reduced: reduced() });
    clipInfo = {
      idle: idleClip ? idleClip.name : null,
      walk: matched.walk ? matched.walk.name : null,
      run: matched.run ? matched.run.name : null,
    };
    debug.clips = clipInfo;

    ia = idleClip ? mix.clipAction(idleClip) : null;
    wa = matched.walk ? mix.clipAction(matched.walk) : null;
    ra = matched.run ? mix.clipAction(matched.run) : null;
    for (const a of [ia, wa, ra]) {
      if (a) { a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight(0); a.play(); }
    }
    if (ia) ia.setEffectiveWeight(1);
    else if (wa) wa.setEffectiveWeight(1);
    mix.update(0);
    syncGear(true);
  }

  function syncGear(force = false) {
    if (!body || !gear || !rules || !loot) return;
    const key = JSON.stringify([rules.ARMOR.map(s => gear.state.worn[s]?.u + "r" + gear.state.worn[s]?.r), !!loot.kits.vest]);
    if (!force && key === gearKey) return;
    gearKey = key;
    fitGearOnRig({ THREE, root: body, bones, wornMap, gear, rules, loot, bindSnapshot: bindSnap, castShadow: !touch });
  }

  const active = () => on && !!body;

  function beginBlend(fromPos, fromQuat, duration) {
    blendFromP.copy(fromPos || cam.position);
    blendFromQ.copy(fromQuat || cam.quaternion);
    blendDur = duration ?? (reduced() ? 0.1 : 0.24);
    blendT = 0;
  }

  function toggle() {
    beginBlend(cam.position, cam.quaternion, reduced() ? 0.08 : 0.22);
    on = !on;
    try { localStorage.setItem("td-view", on ? "third" : "first"); } catch {}
    return on;
  }

  function swapShoulder() {
    shoulder = -shoulder;
    try { localStorage.setItem("td-shoulder", shoulder < 0 ? "left" : "right"); } catch {}
    debug.camera.shoulder = shoulder;
    return shoulder;
  }

  // Estimate surface normal at (x, z) using finite differences on groundAt
  function estimateNormal(x, z, refY, out) {
    if (!groundAt) return out.set(0, 1, 0);
    const e = 0.14;
    const hL = groundAt(x - e, z, refY), hR = groundAt(x + e, z, refY);
    const hB = groundAt(x, z - e, refY), hF = groundAt(x, z + e, refY);
    out.set(hL - hR, 2 * e, hB - hF).normalize();
    // Clamp max tilt to ~25 deg so step edges never break ankle anatomy
    if (out.y < 0.9) {
      const horiz = Math.hypot(out.x, out.z) || 1;
      const scale = Math.sqrt(1 - 0.9 * 0.9) / horiz;
      out.set(out.x * scale, 0.9, out.z * scale);
    }
    return out;
  }

  // Multi-ray sphere/whisker probe for tight rack aisles, walls, ceilings, and stairs.
  function castProbe(origin, dir, maxDist, radius = 0.19) {
    let best = maxDist, hit = false;
    const offsets = [
      [0, 0],
      [radius, 0], [-radius, 0],
      [0, radius * 0.85], [0, -radius * 0.85],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const [ox, oy] = offsets[i];
      probeO.copy(origin).addScaledVector(side, ox).addScaledVector(up, oy);
      const r = rayChunks(probeO, dir, best + 0.05);
      if (r.i !== -1 && r.t < best) {
        best = r.t;
        hit = true;
      }
    }
    return { t: best, hit };
  }

  // Smooth orbit/follow third-person camera with shoulder swap, 5-ray collision spring arm,
  // terrain/stair floor clearance, zero horizon roll, and transition continuity.
  function camera(dt, shown) {
    node.visible = shown && active();
    if (!node.visible) {
      camPivotInit = false;
      return false;
    }

    const isRed = reduced();
    // Strict zero-roll camera orientation derived from player look yaw/pitch (never steals steering)
    cam.rotation.set(man.pitch, man.yaw, 0, "YXZ");
    fwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
    side.set(1, 0, 0).applyQuaternion(cam.quaternion);

    // Smoothly damped pivot tracking player's shoulders (frame-rate independent exponential damping)
    const targetPivotY = man.y + 1.56 + hipDrop * 0.35 - landDip * 0.35;
    vA.set(man.x, targetPivotY, man.z);
    if (!camPivotInit || camPivot.distanceToSquared(vA) > 16) {
      camPivot.copy(vA);
      camPivotInit = true;
    } else {
      const kH = dampK(isRed ? 30 : 24, dt);
      const kV = dampK(isRed ? 24 : 16, dt);
      camPivot.x += (vA.x - camPivot.x) * kH;
      camPivot.z += (vA.z - camPivot.z) * kH;
      camPivot.y += (vA.y - camPivot.y) * kV;
    }

    // Smooth shoulder swap (left <-> right)
    sideCur += (shoulder - sideCur) * dampK(isRed ? 18 : 10, dt);

    const a = man.aim || 0;
    const portrait = innerHeight > innerWidth ? 1.12 : 1.0;
    const baseDist = (3.05 - 1.35 * a) * portrait;
    const wantSide = (0.58 - 0.14 * a) * sideCur;
    const upOff = 0.10 * (1 - a);

    // Step 1: Check lateral shoulder wall clearance before extending arm back
    const sideDirSign = wantSide >= 0 ? 1 : -1;
    probeD.copy(side).multiplyScalar(sideDirSign);
    const latMargin = 0.24;
    let latDist = Math.abs(wantSide);
    if (latDist > 0.01) {
      const latHit = rayChunks(camPivot, probeD, latDist + latMargin);
      if (latHit.i !== -1) latDist = Math.max(0, latHit.t - latMargin);
      // Also check slightly above pivot to catch low racks/overhangs
      probeO.copy(camPivot).addScaledVector(up, 0.16);
      const latHi = rayChunks(probeO, probeD, latDist + latMargin);
      if (latHi.i !== -1) latDist = Math.min(latDist, Math.max(0, latHi.t - latMargin));
    }
    shOrigin.copy(camPivot).addScaledVector(side, latDist * sideDirSign).addScaledVector(up, upOff);

    // Check ceiling clearance above shoulder origin
    const ceilHit = rayChunks(camPivot, up, upOff + 0.28);
    if (ceilHit.i !== -1 && ceilHit.t < upOff + 0.24) {
      shOrigin.y = camPivot.y + Math.max(0, ceilHit.t - 0.24);
    }

    // Step 2: 5-ray whisker / sphere-envelope cast along spring arm backward from shoulder origin
    probeD.copy(fwd).negate();
    const backMargin = 0.26;
    const backProbe = castProbe(shOrigin, probeD, baseDist + backMargin, 0.20);
    const wantFar = backProbe.hit ? clamp(backProbe.t - backMargin, 0.42, baseDist) : baseDist;
    camCollided = backProbe.hit && wantFar < baseDist - 0.04;

    // Step 3: Asymmetric spring-arm damping (instant-safe pull-in, smooth recovery)
    if (wantFar < far) {
      const kIn = dampK(32, dt);
      far = Math.min(wantFar + 0.02, far + (wantFar - far) * kIn);
      if (far > wantFar) far = wantFar; // Guarantee zero single-frame penetration
    } else {
      far += (wantFar - far) * dampK(isRed ? 3.5 : 5.8, dt);
    }

    camPos.copy(shOrigin).addScaledVector(fwd, -far);

    // Step 4: Terrain / stair / rubble floor clearance guard (keep refY near walkable floor, not tall rack tops!)
    const gAtCam = groundAt ? groundAt(camPos.x, camPos.z, man.y + 0.35) : 0;
    const minY = Math.max(0.28, gAtCam + 0.30);
    camClamped = false;
    if (camPos.y < minY) {
      camPos.y = minY;
      camClamped = true;
    }

    // Extra safety check: if camPos still lands inside a solid unit/wall corner, pull forward cleanly
    if (solid && solid(camPos.x, camPos.z, camPos.y - 0.22, 0.18, 0.44, 0)) {
      for (let s = 0.85; s >= 0.15; s -= 0.15) {
        vB.copy(shOrigin).addScaledVector(fwd, -far * s);
        if (vB.y < minY) vB.y = minY;
        if (!solid(vB.x, vB.z, vB.y - 0.22, 0.18, 0.44, 0)) {
          camPos.copy(vB);
          far *= s;
          camCollided = true;
          break;
        }
      }
    }

    // Step 5: Smooth continuity blend across view switches / vehicle enter-exit
    if (blendT < 1 && dt > 0) {
      blendT = Math.min(1, blendT + dt / Math.max(0.05, blendDur));
      const e = smoothstep(blendT);
      cam.position.lerpVectors(blendFromP, camPos, e);
      // Re-clamp blended position so transitions never clip through floors or walls
      const bg = groundAt ? groundAt(cam.position.x, cam.position.z, man.y + 0.35) : 0;
      if (cam.position.y < bg + 0.26) cam.position.y = bg + 0.26;
      qA.setFromEuler(cam.rotation);
      cam.quaternion.copy(blendFromQ).slerp(qA, e);
      // Enforce zero horizon roll during blend too
      const eu = new THREE.Euler().setFromQuaternion(cam.quaternion, "YXZ");
      cam.rotation.set(eu.x, eu.y, 0, "YXZ");
    } else {
      cam.position.copy(camPos);
      cam.rotation.set(man.pitch, man.yaw, 0, "YXZ");
    }

    cam.updateMatrixWorld();
    // Ultra-tight rack/corner safety: hide hero mesh if spring arm is compressed inside head clearance
    if (body) {
      const headClear = cam.position.distanceTo(camPivot);
      body.visible = headClear >= 0.36;
    }
    debug.camera = {
      far: +far.toFixed(3),
      wantFar: +wantFar.toFixed(3),
      shoulder,
      collided: camCollided,
      floorClamped: camClamped,
      rollRad: +Math.abs(cam.rotation.z).toFixed(5),
    };
    return true;
  }

  // Full locomotion, pose warping, turn-in-place, foot-plant/stair IK, and Engineer/Security hand posing.
  function pose(dt, gun, ctx = {}) {
    if (!node.visible || !body) return;
    syncGear(false);

    const isRed = reduced();
    const engineer = !!ctx.engineer;
    const working = !!ctx.working;
    const sprinting = !!ctx.sprinting;

    // 1. Measure ACTUAL post-collision displacement (eliminates blocked-motion walking!)
    if (!posInit) {
      prevX = man.x; prevZ = man.z; posInit = true;
    }
    let adx = 0, adz = 0;
    if (dt > 1e-5) {
      adx = man.x - prevX;
      adz = man.z - prevZ;
      // Ignore teleports / round resets (> 4 m in a single tick)
      if (Math.hypot(adx, adz) > 4.0) {
        adx = 0; adz = 0;
        feet.Left.planted = feet.Right.planted = false;
        bodyYaw = man.yaw + Math.PI;
        tipActive = false;
      }
      prevX = man.x; prevZ = man.z;
    }
    const actualDist = Math.hypot(adx, adz);
    const actualSp = dt > 1e-5 ? actualDist / dt : Math.hypot(man.mx || 0, man.mz || 0);
    const intendedSp = Math.hypot(man.ix ?? man.mx ?? 0, man.iz ?? man.mz ?? 0);
    speedSmooth += (actualSp - speedSmooth) * dampK(14, dt);

    // Express actual horizontal velocity in camera look frame
    const sY = Math.sin(man.yaw), cY = Math.cos(man.yaw);
    const vx = dt > 1e-5 ? adx / dt : (man.mx || 0);
    const vz = dt > 1e-5 ? adz / dt : (man.mz || 0);
    const ahead = -(sY * vx + cY * vz);
    const right = cY * vx - sY * vz;
    const moving = actualSp > 0.14 && !man.air;

    // Landing crouch absorption
    if (wasAir && !man.air) landDip = 1.0;
    wasAir = !!man.air;
    landDip *= Math.exp(-10 * dt);

    // 2. Body facing, 90°/180° turn-in-place, and Lyra orientation warping
    const targetFaceYaw = man.yaw + Math.PI; // Mixamo +Z faces forward
    if (!bodyYawInit) { bodyYaw = targetFaceYaw; bodyYawInit = true; }

    let wantTurnHip = 0;
    let isBack = false;
    if (moving) {
      tipActive = false;
      const moveAng = Math.atan2(right, ahead); // 0 = forward, +-PI/2 = strafe, +-PI = back
      isBack = Math.abs(moveAng) > 2.08; // > ~119 deg => backward gait
      const backTarget = isBack ? 1 : 0;
      backSmooth += (backTarget - backSmooth) * dampK(12, dt);
      dirSign = backSmooth > 0.5 ? -1 : 1;

      if (isBack) {
        const mirrorAng = wrap(moveAng - Math.sign(moveAng || 1) * Math.PI);
        wantTurnHip = clamp(-mirrorAng * 0.72, -0.72, 0.72);
      } else {
        // Forward/diagonal/strafe orientation warping (clamped to lumbar anatomical limit)
        wantTurnHip = clamp(moveAng * 0.72, -0.88, 0.88);
      }
      // Smoothly bring bodyYaw to follow camera look yaw while moving
      bodyYaw = wrap(bodyYaw + wrap(targetFaceYaw - bodyYaw) * dampK(14, dt));
    } else {
      // Stationary: keep feet planted up to 52 deg, then trigger 90°/180° Turn-In-Place step!
      backSmooth *= Math.exp(-10 * dt);
      dirSign = 1;
      const err = wrap(targetFaceYaw - bodyYaw);
      if (!tipActive && Math.abs(err) > 0.90) { // ~52 deg threshold
        tipActive = true;
        tipProg = 0;
        tipFrom = bodyYaw;
        tipTo = targetFaceYaw;
        tipDir = Math.sign(err) || 1;
        tipDur = Math.abs(err) > 2.15 ? 0.44 : 0.30; // 180 deg vs 90 deg turn timing
      }
      if (tipActive) {
        // Continuously track if player keeps turning during pivot
        tipTo = targetFaceYaw;
        tipProg = Math.min(1, tipProg + dt / tipDur);
        const e = smoothstep(tipProg);
        bodyYaw = wrap(tipFrom + wrap(tipTo - tipFrom) * e);
        if (tipProg >= 1) {
          tipActive = false;
          bodyYaw = tipTo;
        }
      }
    }

    turnHip += (wantTurnHip - turnHip) * dampK(11, dt);
    const yawDiff = wrap(targetFaceYaw - bodyYaw);

    // 3. Smooth Idle / Walk / Jog / Run blend weights (sum ALWAYS === 1.0 -> ZERO T-pose!)
    const targetMv = moving ? smoothstep((actualSp - 0.10) / 0.55) : 0;
    mvWeight += (targetMv - mvWeight) * dampK(moving ? 14 : 11, dt);
    const targetRun = moving ? smoothstep((actualSp - 2.35) / 2.45) : 0;
    runWeight += (targetRun - runWeight) * dampK(8, dt);

    const wIdle = clamp(1 - mvWeight, 0, 1);
    const wWalk = mvWeight * (1 - runWeight);
    const wRun = mvWeight * runWeight;

    // 4. Post-collision distance-matched gait clock with exact mid-stance Walk/Run phase sync (-0.10)
    const naturalStride = lerp(1.40, 3.38, runWeight) * (Math.abs(wantTurnHip) > 0.55 ? 0.80 : 1.0);
    if (actualDist > 1e-4 && !man.air) {
      gait = (gait + dirSign * actualDist / naturalStride + 10) % 1;
    }
    idleClock = (idleClock + dt) % 4.0;

    // Apply weighted clips strictly summing to 1.0
    if (ia) {
      ia.time = isRed ? 0 : idleClock % ia.getClip().duration;
      ia.setEffectiveWeight(wIdle);
    }
    if (wa) {
      wa.time = gait * wa.getClip().duration;
      wa.setEffectiveWeight(ia ? wWalk : Math.max(wWalk, wIdle));
    }
    if (ra) {
      const runPhase = (gait - 0.10 + 1) % 1; // Exact mid-stance phase alignment verified on hero-john.glb
      ra.time = runPhase * ra.getClip().duration;
      ra.setEffectiveWeight(wRun);
    }
    if (mix) mix.update(0);

    // 5. Place character root & apply acceleration/sprint lean + counter-twist spine (distributed cleanly!)
    const legYaw = bodyYaw - turnHip;
    node.position.set(man.x, man.y, man.z);
    node.rotation.set(0, legYaw, 0);
    body.position.set(0, (man.air ? 0.05 : 0) + hipDrop - landDip * 0.08, 0);
    node.updateMatrixWorld(true);

    // Momentum lean (gentle forward sprint lean & lateral into-strafe bank; damped under reduced motion)
    const wantLeanFwd = isRed ? 0 : (moving ? clamp(ahead / 7.4, -0.45, 1) * (0.09 + 0.05 * runWeight) : 0) + (isBack ? 0.06 : 0);
    const wantLeanSide = isRed ? 0 : (moving ? clamp(right / 6.5, -1, 1) * 0.055 : 0);
    leanFwd += (wantLeanFwd - leanFwd) * dampK(8, dt);
    leanSide += (wantLeanSide - leanSide) * dampK(8, dt);

    // Distribute lumbar + thoracic counter-rotation across Spine / Spine1 / Spine2 within joint limits
    const totalCounterYaw = clamp(turnHip + yawDiff, -1.15, 1.15);
    const spineBones = [bones.Spine, bones.Spine1, bones.Spine2].filter(Boolean);
    const yawSplit = [0.28, 0.36, 0.36];
    const pitchBase = clamp(-man.pitch * 0.34, -0.42, 0.42) + leanFwd;
    const pitchSplit = [0.25, 0.35, 0.40];
    const charLeftW = V(Math.cos(bodyYaw), 0, -Math.sin(bodyYaw));
    const charFwdW = V(Math.sin(bodyYaw), 0, Math.cos(bodyYaw));
    const legFwdW = V(Math.sin(legYaw), 0, Math.cos(legYaw));

    for (let i = 0; i < spineBones.length; i++) {
      twistBoneWorld(THREE, spineBones[i], up, clamp(totalCounterYaw * yawSplit[i], -0.42, 0.42));
      twistBoneWorld(THREE, spineBones[i], charLeftW, clamp(pitchBase * pitchSplit[i], -0.22, 0.22));
      if (Math.abs(leanSide) > 1e-4) twistBoneWorld(THREE, spineBones[i], charFwdW, leanSide * pitchSplit[i]);
    }

    // 6. Foot-Contact Phase, World-Space Foot-Plant Lock (<=5cm drift!), and Slope/Stair 2-Bone Leg IK
    let minFootDrop = 0;
    const footTargets = {};
    const stepLift = tipActive ? Math.sin(Math.PI * tipProg) * 0.075 : 0;
    const steppingFoot = tipDir > 0 ? "Right" : "Left";

    for (const sName of ["Left", "Right"]) {
      const fBone = bones[sName + "Foot"], uBone = bones[sName + "UpLeg"], lBone = bones[sName + "Leg"];
      const st = feet[sName];
      if (!fBone || !uBone || !lBone) continue;

      fBone.getWorldPosition(vA);
      const isLeft = sName === "Left";
      let contact = 0;
      if (!man.air) {
        if (tipActive && sName === steppingFoot) {
          contact = clamp(1 - Math.sin(Math.PI * tipProg) * 1.15, 0, 1);
        } else if (mvWeight < 0.08) {
          contact = 1.0;
        } else {
          const animContact = footStanceWeight(gait, isLeft, runWeight);
          contact = lerp(1.0, animContact, smoothstep(mvWeight));
        }
      }
      st.stance = contact;

      // Ground height at animated foot XZ
      const animGroundY = groundAt ? groundAt(vA.x, vA.z, man.y) : 0;
      const animLiftAboveGround = Math.max(0, vA.y - man.y - ANKLE_H);

      // Foot-plant lock in world space during active stance phase
      if (contact > 0.60 && !st.planted) {
        st.planted = true;
        st.pos.set(vA.x, animGroundY + ANKLE_H, vA.z);
        st.drift = 0;
      } else if (contact < 0.50) {
        st.planted = false;
        st.drift = 0;
      }

      const tgt = vB.set(vA.x, animGroundY + ANKLE_H + animLiftAboveGround, vA.z);
      if (tipActive && sName === steppingFoot) tgt.y += stepLift;

      if (st.planted) {
        const plantGroundY = groundAt ? groundAt(st.pos.x, st.pos.z, man.y) : 0;
        st.pos.y = plantGroundY + ANKLE_H;

        // Check leg reach from hip to planted point; release cleanly into toe-off if trailing foot reaches max extension
        uBone.getWorldPosition(vC);
        const legReach = vC.distanceTo(lBone.getWorldPosition(vD)) + vD.distanceTo(vA);
        const distToPlant = vC.distanceTo(st.pos);
        if (distToPlant > legReach * 0.985) {
          st.planted = false;
          st.drift = 0;
        } else {
          // Lock 100% onto planted world anchor across solid stance plateau (contact >= 0.60)
          tgt.lerp(st.pos, smoothstep((contact - 0.48) / 0.12));
        }
      }

      const gY = groundAt ? groundAt(tgt.x, tgt.z, man.y) : 0;
      if (contact > 0.2) minFootDrop = Math.min(minFootDrop, gY - man.y);
      footTargets[sName] = { pos: tgt.clone(), contact, gY };
      estimateNormal(tgt.x, tgt.z, man.y, st.normal);
    }

    // Smooth pelvis height drop so lower foot reaches stair/slope without leg stretch
    const wantHipDrop = man.air ? 0 : clamp(minFootDrop, -0.26, 0.04);
    hipDrop += (wantHipDrop - hipDrop) * dampK(16, dt);
    body.position.y = (man.air ? 0.05 : 0) + hipDrop - landDip * 0.08;
    node.updateMatrixWorld(true);

    // Solve 2-bone Leg IK + slope/stair ankle pitch/roll alignment
    for (const sName of ["Left", "Right"]) {
      const ft = footTargets[sName];
      const uBone = bones[sName + "UpLeg"], lBone = bones[sName + "Leg"], fBone = bones[sName + "Foot"], toeBone = bones[sName + "ToeBase"];
      if (!ft || !uBone || !lBone || !fBone || man.air) continue;

      // Forward knee pole aligned with actual leg/pelvis facing (clean during strafe/diagonal)
      lBone.getWorldPosition(vC);
      const kneePole = vC.clone().addScaledVector(legFwdW, 0.55);
      const ikWeight = clamp(0.55 + 0.45 * smoothstep((ft.contact - 0.35) / 0.25), 0, 1);
      solve2Bone(THREE, uBone, lBone, fBone, ft.pos, kneePole, { maxReach: 0.994, weight: ikWeight });

      // Measure actual post-IK world foot drift vs planted anchor during solid stance
      fBone.getWorldPosition(vA);
      const st = feet[sName];
      st.worldY = vA.y;
      st.drift = st.planted && ft.contact >= 0.62 ? Math.hypot(vA.x - st.pos.x, vA.z - st.pos.z) : 0;

      // Align sole gently to local slope/stair normal when planted
      if (toeBone && ft.contact > 0.3) {
        const nrm = st.normal;
        // Project forward foot direction onto slope plane
        fBone.getWorldPosition(vA);
        toeBone.getWorldPosition(vB);
        const curToe = vB.sub(vA);
        const horizLen = Math.hypot(curToe.x, curToe.z) || 0.12;
        const slopeFwd = V(curToe.x / horizLen, 0, curToe.z / horizLen);
        slopeFwd.addScaledVector(nrm, -slopeFwd.dot(nrm)).normalize();
        // Mixamo foot->toe naturally pitches ~-0.46 rad down from ankle to toe
        const wantToe = slopeFwd.clone().addScaledVector(nrm, -0.48).normalize();
        aimBoneDir(THREE, fBone, toeBone, wantToe, ft.contact * 0.72);
      }
    }

    // 7. Upper-Body Stance: Security Weapon IK vs Engineer Noncombat Technician / Tablet Pose!
    const kick = man.kick || 0, rel = man.rel > 0 ? 1 : 0;
    sprintReady += (((sprinting && moving && !ctx.aiming && !ctx.firing && !engineer) ? 1 : 0) - sprintReady) * dampK(10, dt);
    workBlend += ((working ? 1 : 0) - workBlend) * dampK(12, dt);
    tabLook += (((engineer && !working && !moving) ? 1 : 0) - tabLook) * dampK(6, dt);

    if (engineer) {
      // Natural noncombat technician / tablet posture — ZERO T-pose!
      // Position the live ODC Matrix tablet naturally at chest/waist height in John's frame
      const bobY = isRed ? 0 : Math.sin(gait * Math.PI * 2) * 0.018 * mvWeight + Math.sin(idleClock * Math.PI * 0.5) * 0.004 * wIdle;
      const tabDist = lerp(0.35, 0.44, workBlend);
      const tabH = man.y + 1.17 + hipDrop - landDip * 0.06 + bobY + workBlend * 0.10;
      vA.set(man.x, tabH, man.z)
        .addScaledVector(fwd, tabDist)
        .addScaledVector(side, lerp(-0.04, 0.05, workBlend));
      hand.position.copy(vA);
      // Orient tablet cleanly facing back & tilted up naturally toward John's eyes
      hand.quaternion.copy(cam.quaternion);
      hand.rotateX(lerp(-0.18, 0.14, workBlend));
      hand.rotateY(lerp(0.14, -0.05, workBlend));
      hand.updateMatrixWorld(true);

      // Left hand cradles left grip edge of tablet; Right hand hovers/operates screen or aims repair tool
      const lGrip = vA.clone().addScaledVector(side, -0.155).addScaledVector(up, -0.045).addScaledVector(fwd, -0.02);
      const tapPulse = isRed ? 0 : Math.sin(idleClock * 2.6) * 0.014 * (1 - workBlend);
      const rGrip = vA.clone()
        .addScaledVector(side, lerp(0.145, 0.18, workBlend))
        .addScaledVector(up, lerp(-0.01 + tapPulse, 0.08, workBlend))
        .addScaledVector(fwd, lerp(-0.03, 0.24, workBlend));

      const lElbow = lGrip.clone().addScaledVector(side, -0.22).addScaledVector(up, -0.24).addScaledVector(fwd, -0.14);
      const rElbow = rGrip.clone().addScaledVector(side, 0.22).addScaledVector(up, -0.24).addScaledVector(fwd, -0.14);

      solve2Bone(THREE, bones.LeftArm, bones.LeftForeArm, bones.LeftHand, lGrip, lElbow, { maxReach: 0.96 });
      solve2Bone(THREE, bones.RightArm, bones.RightForeArm, bones.RightHand, rGrip, rElbow, { maxReach: 0.96 });
      if (bones.LeftHandMiddle4) aimBoneDir(THREE, bones.LeftHand, bones.LeftHandMiddle4, vB.copy(fwd).addScaledVector(side, 0.35).normalize(), 0.7);
      if (bones.RightHandMiddle4) aimBoneDir(THREE, bones.RightHand, bones.RightHandMiddle4, vB.copy(fwd).addScaledVector(side, -0.25).normalize(), 0.7);
    } else if (gun) {
      // Security tactical weapon stance with smooth 2-bone Arm IK + low-ready sprint carry
      const heavy = (gun.len || 0.8) > 1.1;
      const aimK = man.aim || 0;
      const hBase = (heavy ? 1.18 : 1.33) - rel * 0.12 - sprintReady * 0.14 + hipDrop - landDip * 0.06;
      const sideGun = lerp(0.16, 0.11, aimK) - sprintReady * 0.05;
      const fwdGun = lerp(0.35, 0.40, aimK) - kick * 0.06 - sprintReady * 0.04;

      vA.set(man.x, man.y + hBase, man.z)
        .addScaledVector(side, sideGun)
        .addScaledVector(fwd, fwdGun);
      hand.position.copy(vA);
      hand.quaternion.copy(cam.quaternion);
      if (rel) hand.rotateX(-0.32);
      if (sprintReady > 0.01) {
        hand.rotateX(-0.38 * sprintReady);
        hand.rotateY(0.42 * sprintReady);
      }
      hand.updateMatrixWorld(true);

      const gunFwd = V(0, 0, -1).applyQuaternion(hand.quaternion);
      const gunSide = V(1, 0, 0).applyQuaternion(hand.quaternion);
      const gripW = vA.clone().addScaledVector(gunFwd, -0.04);
      const foreLen = Math.min(0.40, (gun.len || 0.8) * 0.36);
      const foreW = vA.clone().addScaledVector(gunFwd, foreLen).addScaledVector(gunSide, -0.018).addScaledVector(up, -0.042);

      const rElbow = gripW.clone().addScaledVector(side, 0.24).addScaledVector(up, -0.32).addScaledVector(fwd, -0.16);
      const lElbow = foreW.clone().addScaledVector(side, -0.22).addScaledVector(up, -0.36).addScaledVector(fwd, -0.14);

      solve2Bone(THREE, bones.RightArm, bones.RightForeArm, bones.RightHand, gripW, rElbow, { maxReach: 0.96 });
      solve2Bone(THREE, bones.LeftArm, bones.LeftForeArm, bones.LeftHand, foreW, lElbow, { maxReach: 0.96 });
      if (bones.RightHandMiddle4) aimBoneDir(THREE, bones.RightHand, bones.RightHandMiddle4, gunFwd, 0.65);
      if (bones.LeftHandMiddle4) aimBoneDir(THREE, bones.LeftHand, bones.LeftHandMiddle4, vB.copy(gunFwd).addScaledVector(up, -0.18).normalize(), 0.72);
    }

    // 8. Head & Neck tracking (clamped anatomical pitch/yaw + gentle tablet glance in Engineer idle)
    if (bones.Head) {
      const headPitch = clamp(-man.pitch * 0.42 + tabLook * 0.22, -0.55, 0.55);
      const headYaw = clamp(yawDiff * 0.32, -0.65, 0.65);
      twistBoneWorld(THREE, bones.Head, up, headYaw);
      twistBoneWorld(THREE, bones.Head, charLeftW, headPitch);
    }

    // Update debug telemetry for visual & numerical verification
    if (bones.LeftHand && bones.RightHand) {
      bones.LeftHand.getWorldPosition(vA);
      bones.RightHand.getWorldPosition(vB);
      debug.handY.left = +(vA.y - man.y).toFixed(3);
      debug.handY.right = +(vB.y - man.y).toFixed(3);
      debug.handSpanX = +vA.distanceTo(vB).toFixed(3);
    }
    debug.weights = { idle: +wIdle.toFixed(3), walk: +wWalk.toFixed(3), run: +wRun.toFixed(3) };
    debug.gait = +gait.toFixed(4);
    debug.actualSpeed = +actualSp.toFixed(3);
    debug.intendedSpeed = +intendedSp.toFixed(3);
    debug.turnInPlace = tipActive;
    debug.hipDrop = +hipDrop.toFixed(3);
    debug.footDriftL = +feet.Left.drift.toFixed(4);
    debug.footDriftR = +feet.Right.drift.toFixed(4);
    debug.state = man.air ? "air" : tipActive ? "turn" : !moving ? (engineer ? "engineer_idle" : "idle")
      : isBack ? "backward" : Math.abs(wantTurnHip) > 0.55 ? "strafe"
      : runWeight > 0.65 ? (sprinting ? "sprint" : "run") : runWeight > 0.15 ? "jog" : "walk";
  }

  // Smooth continuity when returning to 1P eye camera from 3P or a vehicle (zero roll).
  function blendFirstPerson(dt) {
    if (blendT >= 1 || !(dt > 0)) return;
    blendT = Math.min(1, blendT + dt / Math.max(0.05, blendDur));
    const e = smoothstep(blendT);
    vA.copy(cam.position);
    qA.setFromEuler(cam.rotation);
    cam.position.lerpVectors(blendFromP, vA, e);
    cam.quaternion.copy(blendFromQ).slerp(qA, e);
    const eu = new THREE.Euler().setFromQuaternion(cam.quaternion, "YXZ");
    cam.rotation.set(eu.x, eu.y, 0, "YXZ");
    cam.updateMatrixWorld();
  }

  // Hand the gun/tablet over to world space in 3P or attach back to camera in 1P.
  function grip(outside) {
    if (outside === held) return;
    held = outside;
    if (outside) {
      scene.add(hand);
    } else {
      cam.add(hand);
      hand.quaternion.identity();
    }
  }

  return {
    dress, toggle, swapShoulder, beginBlend, blendFirstPerson, camera, pose, grip, active, syncGear, node, debug,
    get on() { return on; },
    set on(v) { if (!!v !== on) beginBlend(cam.position, cam.quaternion); on = !!v; },
    get shoulder() { return shoulder; },
    set shoulder(v) { shoulder = v < 0 ? -1 : 1; },
    get bones() { return bones; },
    get isHeroJohn() { return isHeroJohn; },
  };
}
