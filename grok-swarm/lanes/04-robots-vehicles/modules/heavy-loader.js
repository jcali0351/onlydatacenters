// ODC-HL22 "Atlas" Heavy Loader — Industrial bipedal cargo exosuit-mech with twin lift forks
// Scale: ~2.10m W x 2.58m H x 2.05m L. +Z forward, +Y up.
import { createMaterials, makePivot, addMesh, resolvePalette } from "../palette.js";

export const META = {
  id: "heavy-loader",
  name: "ODC-HL22 Atlas",
  category: "robot",
  role: "Heavy Loader Exosuit",
  dimensions: [2.10, 2.58, 2.05],
  pivots: [
    "root", "body", "head",
    "leg_L_hip", "leg_L_knee", "leg_L_ankle",
    "leg_R_hip", "leg_R_knee", "leg_R_ankle",
    "arm_L_shoulder", "arm_L_elbow", "fork_L",
    "arm_R_shoulder", "arm_R_elbow", "fork_R"
  ]
};

export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const mats = createMaterials(THREE, opts);
  const cyl = 12;

  const group = new THREE.Group();
  group.name = META.id;
  const pivots = {};

  const root = makePivot(THREE, "root", 0, 0, 0, group, pivots);
  const body = makePivot(THREE, "body", 0, 1.38, 0, root, pivots);

  // Pelvis & main armored core
  addMesh(THREE, body, new THREE.BoxGeometry(0.86, 0.28, 0.72), mats.dark, [0, -0.06, 0], [0, 0, 0], "pelvis");
  addMesh(THREE, body, new THREE.BoxGeometry(1.06, 0.86, 0.82), mats.primary, [0, 0.48, 0.04], [0, 0, 0], "torso_armor");
  addMesh(THREE, body, new THREE.BoxGeometry(0.82, 0.78, 0.46), mats.secondary, [0, 0.50, -0.52], [0, 0, 0], "power_pack");

  if (lod === 0) {
    addMesh(THREE, body, new THREE.BoxGeometry(0.66, 0.48, 0.24), mats.glass, [0, 0.56, 0.42], [-0.14, 0, 0], "cockpit_canopy");
    for (const s of [-1, 1]) {
      addMesh(THREE, body, new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), mats.metal, [s * 0.38, 0.62, 0.48], [-0.15, 0, 0], `cage_post_${s > 0 ? "L" : "R"}`);
    }
    addMesh(THREE, body, new THREE.BoxGeometry(0.84, 0.06, 0.06), mats.stripe, [0, 0.90, 0.44], [0, 0, 0], "cage_top");
    addMesh(THREE, body, new THREE.BoxGeometry(0.60, 0.14, 0.08), mats.dark, [0, 0.74, -0.76], [0, 0, 0], "pack_vent");
    addMesh(THREE, body, new THREE.BoxGeometry(0.46, 0.06, 0.06), mats.alert, [0, 0.93, -0.34], [0, 0, 0], "rear_beacon");
    for (const s of [-1, 1]) {
      addMesh(THREE, body, new THREE.CylinderGeometry(0.07, 0.07, 0.54, 10), mats.metal, [s * 0.34, 0.64, -0.76], [0, 0, 0], `battery_cell_${s > 0 ? "L" : "R"}`);
    }
  }

  // Sensor Head / Top Light Pod
  const head = makePivot(THREE, "head", 0, 0.95, 0.08, body, pivots);
  addMesh(THREE, head, new THREE.BoxGeometry(0.44, 0.22, 0.34), mats.secondary, [0, 0.11, 0], [0, 0, 0], "head_pod");
  if (lod === 0) addMesh(THREE, head, new THREE.BoxGeometry(0.32, 0.08, 0.06), mats.accent, [0, 0.12, 0.18], [0, 0, 0], "head_visor");

  // Legs (L and R)
  for (const [side, pfx] of [[1, "leg_L"], [-1, "leg_R"]]) {
    const hip = makePivot(THREE, `${pfx}_hip`, side * 0.48, -0.10, 0, body, pivots);
    if (lod === 0) addMesh(THREE, hip, new THREE.CylinderGeometry(0.14, 0.14, 0.22, cyl), mats.metal, [0, 0, 0], [0, 0, Math.PI / 2], `${pfx}_hip_drum`);
    addMesh(THREE, hip, new THREE.BoxGeometry(0.28, 0.64, 0.32), mats.secondary, [side * 0.04, -0.34, 0.06], [-0.18, 0, 0], `${pfx}_thigh`);

    const knee = makePivot(THREE, `${pfx}_knee`, side * 0.04, -0.64, 0.12, hip, pivots);
    if (lod === 0) {
      addMesh(THREE, knee, new THREE.CylinderGeometry(0.12, 0.12, 0.26, cyl), mats.metal, [0, 0, 0], [0, 0, Math.PI / 2], `${pfx}_knee_drum`);
      addMesh(THREE, knee, new THREE.CylinderGeometry(0.045, 0.045, 0.46, 8), mats.metal, [0, -0.26, -0.19], [0.16, 0, 0], `${pfx}_piston`);
    }
    addMesh(THREE, knee, new THREE.BoxGeometry(0.24, 0.58, 0.26), mats.primary, [0, -0.29, -0.06], [0.16, 0, 0], `${pfx}_shin`);

    const ankle = makePivot(THREE, `${pfx}_ankle`, 0, -0.56, -0.10, knee, pivots);
    addMesh(THREE, ankle, new THREE.BoxGeometry(0.42, 0.14, 0.66), mats.dark, [0, -0.01, 0.10], [0, 0, 0], `${pfx}_foot`);
    if (lod === 0) {
      addMesh(THREE, ankle, new THREE.BoxGeometry(0.36, 0.08, 0.18), mats.stripe, [0, 0.04, 0.34], [0, 0, 0], `${pfx}_toe`);
    }
  }

  // Heavy Arms & Lift Forks (L and R)
  for (const [side, pfx, fName] of [[1, "arm_L", "fork_L"], [-1, "arm_R", "fork_R"]]) {
    const sh = makePivot(THREE, `${pfx}_shoulder`, side * 0.72, 0.72, 0.06, body, pivots);
    if (lod === 0) {
      addMesh(THREE, sh, new THREE.BoxGeometry(0.36, 0.34, 0.40), mats.primary, [side * 0.04, 0.04, 0], [0, 0, 0], `${pfx}_pauldron`);
      addMesh(THREE, sh, new THREE.CylinderGeometry(0.13, 0.13, 0.24, cyl), mats.metal, [0, 0, 0], [0, 0, Math.PI / 2], `${pfx}_sh_drum`);
    }
    addMesh(THREE, sh, new THREE.BoxGeometry(0.24, 0.58, 0.28), mats.secondary, [side * 0.08, -0.30, 0.04], [-0.14, 0, 0], `${pfx}_upper`);

    const el = makePivot(THREE, `${pfx}_elbow`, side * 0.08, -0.60, 0.08, sh, pivots);
    if (lod === 0) {
      addMesh(THREE, el, new THREE.CylinderGeometry(0.11, 0.11, 0.26, cyl), mats.metal, [0, 0, 0], [0, 0, Math.PI / 2], `${pfx}_elbow_drum`);
      addMesh(THREE, el, new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8), mats.metal, [0, 0.10, 0.24], [Math.PI / 2, 0, 0], `${pfx}_piston`);
    }
    addMesh(THREE, el, new THREE.BoxGeometry(0.22, 0.22, 0.58), mats.secondary, [0, -0.04, 0.30], [0, 0, 0], `${pfx}_fore`);

    // Industrial Lift Fork Assembly
    const fk = makePivot(THREE, fName, 0, -0.04, 0.62, el, pivots);
    if (lod === 0) {
      addMesh(THREE, fk, new THREE.BoxGeometry(0.28, 0.28, 0.10), mats.dark, [0, 0.04, 0.04], [0, 0, 0], `${fName}_carriage`);
      addMesh(THREE, fk, new THREE.BoxGeometry(0.06, 0.05, 0.68), mats.metal, [0.08, -0.06, 0.38], [0, 0, 0], `${fName}_tine_a`);
      addMesh(THREE, fk, new THREE.BoxGeometry(0.06, 0.05, 0.68), mats.metal, [-0.08, -0.06, 0.38], [0, 0, 0], `${fName}_tine_b`);
    } else {
      addMesh(THREE, fk, new THREE.BoxGeometry(0.24, 0.10, 0.72), mats.metal, [0, -0.04, 0.36], [0, 0, 0], `${fName}_proxy`);
    }
  }

  group.userData = {
    assetId: META.id,
    name: META.name,
    lod,
    pivots,
    pivotNames: META.pivots,
    palette: resolvePalette(opts)
  };
  return group;
}
