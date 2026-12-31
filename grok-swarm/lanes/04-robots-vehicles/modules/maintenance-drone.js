// ODC-MD04 "Spark" Maintenance Drone — Original sci-fi utility hover-drone
// Scale: ~1.10m W x 1.05m H x 1.20m L (hover clearance 0.45m). +Z forward, +Y up.
import { createMaterials, makePivot, addMesh, resolvePalette } from "../palette.js";

export const META = {
  id: "maintenance-drone",
  name: "ODC-MD04 Spark",
  category: "robot",
  role: "Maintenance Drone",
  dimensions: [1.10, 1.05, 1.20],
  pivots: [
    "root", "body", "head",
    "arm_L_shoulder", "arm_L_elbow",
    "arm_R_shoulder", "arm_R_elbow",
    "thruster_L", "thruster_R", "beacon"
  ]
};

export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const mats = createMaterials(THREE, opts);
  const seg = lod === 0 ? 14 : 6;
  const cyl = lod === 0 ? 12 : 6;

  const group = new THREE.Group();
  group.name = META.id;
  const pivots = {};

  const root = makePivot(THREE, "root", 0, 0, 0, group, pivots);
  const body = makePivot(THREE, "body", 0, 0.72, 0, root, pivots);

  // Main chassis hull
  addMesh(THREE, body, new THREE.CylinderGeometry(0.36, 0.30, 0.28, lod === 0 ? 10 : 6), mats.primary, [0, 0, 0], [0, Math.PI / 8, 0], "hull_core");
  addMesh(THREE, body, new THREE.BoxGeometry(0.46, 0.08, 0.54), mats.secondary, [0, 0.14, -0.02], [0, 0, 0], "top_deck");
  addMesh(THREE, body, new THREE.BoxGeometry(0.34, 0.20, 0.20), mats.dark, [0, 0.02, -0.34], [0, 0, 0], "battery_pack");

  if (lod === 0) {
    addMesh(THREE, body, new THREE.CylinderGeometry(0.16, 0.12, 0.06, cyl), mats.accent, [0, -0.16, 0], [0, 0, 0], "belly_light");
    for (const s of [-1, 1]) {
      addMesh(THREE, body, new THREE.BoxGeometry(0.06, 0.10, 0.44), mats.metal, [s * 0.35, -0.02, 0.02], [0, 0, 0], `rail_${s > 0 ? "L" : "R"}`);
    }
    addMesh(THREE, body, new THREE.BoxGeometry(0.32, 0.07, 0.12), mats.stripe, [0, -0.06, 0.32], [0, 0, 0], "front_bumper");
    for (let i = -1; i <= 1; i++) {
      addMesh(THREE, body, new THREE.BoxGeometry(0.04, 0.14, 0.08), mats.metal, [i * 0.10, 0.03, -0.45], [0, 0, 0], `fin_${i + 1}`);
    }
  }

  // Head / optical sensor turret
  const head = makePivot(THREE, "head", 0, 0.20, 0.12, body, pivots);
  if (lod === 0) {
    addMesh(THREE, head, new THREE.SphereGeometry(0.16, seg, 8), mats.secondary, [0, 0.08, 0], [0, 0, 0], "head_dome");
    addMesh(THREE, head, new THREE.BoxGeometry(0.22, 0.09, 0.14), mats.glass, [0, 0.08, 0.10], [0, 0, 0], "visor");
    addMesh(THREE, head, new THREE.CylinderGeometry(0.045, 0.045, 0.05, cyl), mats.accent, [0, 0.08, 0.17], [Math.PI / 2, 0, 0], "optic_lens");
    addMesh(THREE, head, new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), mats.alert, [0.07, 0.09, 0.16], [Math.PI / 2, 0, 0], "sub_sensor");
  } else {
    addMesh(THREE, head, new THREE.BoxGeometry(0.26, 0.20, 0.26), mats.secondary, [0, 0.10, 0], [0, 0, 0], "head_dome");
    addMesh(THREE, head, new THREE.BoxGeometry(0.18, 0.08, 0.06), mats.accent, [0, 0.10, 0.14], [0, 0, 0], "visor");
  }

  // Top status beacon
  const beacon = makePivot(THREE, "beacon", 0, 0.26, -0.18, body, pivots);
  if (lod === 0) {
    addMesh(THREE, beacon, new THREE.CylinderGeometry(0.04, 0.05, 0.08, cyl), mats.dark, [0, 0.04, 0], [0, 0, 0], "beacon_base");
    addMesh(THREE, beacon, new THREE.CylinderGeometry(0.045, 0.045, 0.06, cyl), mats.alert, [0, 0.10, 0], [0, 0, 0], "beacon_lamp");
  } else {
    addMesh(THREE, beacon, new THREE.BoxGeometry(0.08, 0.12, 0.08), mats.alert, [0, 0.06, 0], [0, 0, 0], "beacon_lamp");
  }

  // Twin ducted hover thruster pods
  for (const [side, name] of [[1, "thruster_L"], [-1, "thruster_R"]]) {
    const tp = makePivot(THREE, name, side * 0.44, 0.02, -0.04, body, pivots);
    addMesh(THREE, tp, new THREE.BoxGeometry(0.14, 0.07, 0.09), mats.metal, [-side * 0.06, 0, 0], [0, 0, 0], `${name}_strut`);
    addMesh(THREE, tp, new THREE.CylinderGeometry(0.14, 0.16, 0.16, seg), mats.dark, [side * 0.04, 0, 0], [0, 0, 0], `${name}_duct`);
    if (lod === 0) {
      addMesh(THREE, tp, new THREE.CylinderGeometry(0.10, 0.10, 0.04, cyl), mats.accent, [side * 0.04, -0.08, 0], [0, 0, 0], `${name}_glow`);
      addMesh(THREE, tp, new THREE.CylinderGeometry(0.15, 0.15, 0.04, seg), mats.primary, [side * 0.04, 0.08, 0], [0, 0, 0], `${name}_collar`);
    }
  }

  // Left Tool Arm (Precision Diagnostic / Welder Probe)
  const armLS = makePivot(THREE, "arm_L_shoulder", 0.24, -0.08, 0.22, body, pivots);
  if (lod === 0) addMesh(THREE, armLS, new THREE.SphereGeometry(0.055, cyl, 6), mats.metal, [0, 0, 0], [0, 0, 0], "arm_L_joint");
  addMesh(THREE, armLS, new THREE.BoxGeometry(0.06, 0.20, 0.06), mats.secondary, [0, -0.10, 0.06], [0.45, 0, 0], "arm_L_upper");
  const armLE = makePivot(THREE, "arm_L_elbow", 0, -0.18, 0.12, armLS, pivots);
  addMesh(THREE, armLE, new THREE.BoxGeometry(0.05, 0.05, 0.24), mats.metal, [0, 0, 0.12], [0, 0, 0], "arm_L_fore");
  if (lod === 0) addMesh(THREE, armLE, new THREE.ConeGeometry(0.025, 0.09, cyl), mats.accent, [0, 0, 0.26], [Math.PI / 2, 0, 0], "arm_L_probe");

  // Right Tool Arm (Two-Prong Micro-Clamp)
  const armRS = makePivot(THREE, "arm_R_shoulder", -0.24, -0.08, 0.22, body, pivots);
  if (lod === 0) addMesh(THREE, armRS, new THREE.SphereGeometry(0.055, cyl, 6), mats.metal, [0, 0, 0], [0, 0, 0], "arm_R_joint");
  addMesh(THREE, armRS, new THREE.BoxGeometry(0.06, 0.20, 0.06), mats.secondary, [0, -0.10, 0.06], [0.45, 0, 0], "arm_R_upper");
  const armRE = makePivot(THREE, "arm_R_elbow", 0, -0.18, 0.12, armRS, pivots);
  addMesh(THREE, armRE, new THREE.BoxGeometry(0.05, 0.05, 0.22), mats.metal, [0, 0, 0.11], [0, 0, 0], "arm_R_fore");
  if (lod === 0) {
    addMesh(THREE, armRE, new THREE.BoxGeometry(0.025, 0.03, 0.09), mats.primary, [0.035, 0, 0.23], [0, -0.18, 0], "arm_R_claw_a");
    addMesh(THREE, armRE, new THREE.BoxGeometry(0.025, 0.03, 0.09), mats.primary, [-0.035, 0, 0.23], [0, 0.18, 0], "arm_R_claw_b");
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
