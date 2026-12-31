// ODC-UT45 "Rigmaster" Utility Truck — 6x6 sci-fi industrial utility truck with flatbed & boom crane
// Scale: ~2.42m W x 2.92m H x 5.85m L. +Z forward, +Y up.
import { createMaterials, makePivot, addMesh, resolvePalette } from "../palette.js";

export const META = {
  id: "utility-truck",
  name: "ODC-UT45 Rigmaster",
  category: "vehicle",
  role: "Utility Truck with Boom Crane",
  dimensions: [2.42, 2.92, 5.85],
  pivots: [
    "root", "body", "cab",
    "wheel_FL", "wheel_FR", "wheel_ML", "wheel_MR", "wheel_RL", "wheel_RR",
    "boom_base", "boom_arm", "boom_jib", "hook"
  ]
};

export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const mats = createMaterials(THREE, opts);
  const wSeg = lod === 0 ? 14 : 6;
  const cyl = lod === 0 ? 10 : 6;

  const group = new THREE.Group();
  group.name = META.id;
  const pivots = {};

  const root = makePivot(THREE, "root", 0, 0, 0, group, pivots);
  const body = makePivot(THREE, "body", 0, 0.88, 0, root, pivots);

  // Heavy chassis frame rails & flatbed
  addMesh(THREE, body, new THREE.BoxGeometry(1.76, 0.30, 5.45), mats.dark, [0, -0.06, 0], [0, 0, 0], "chassis_frame");
  addMesh(THREE, body, new THREE.BoxGeometry(2.36, 0.18, 3.60), mats.secondary, [0, 0.16, -0.96], [0, 0, 0], "flatbed_deck");

  if (lod === 0) {
    addMesh(THREE, body, new THREE.BoxGeometry(2.34, 0.36, 0.32), mats.dark, [0, -0.02, 2.74], [0, 0, 0], "front_bumper");
    addMesh(THREE, body, new THREE.BoxGeometry(2.26, 0.10, 0.06), mats.stripe, [0, -0.06, 2.91], [0, 0, 0], "bumper_hazard");
    for (const s of [-1, 1]) {
      addMesh(THREE, body, new THREE.BoxGeometry(0.16, 0.44, 2.40), mats.primary, [s * 1.10, 0.44, -0.40], [0, 0, 0], `bed_rail_${s > 0 ? "L" : "R"}`);
      addMesh(THREE, body, new THREE.BoxGeometry(0.32, 0.34, 0.96), mats.secondary, [s * 0.96, -0.14, 0.30], [0, 0, 0], `tool_locker_${s > 0 ? "L" : "R"}`);
      addMesh(THREE, body, new THREE.BoxGeometry(0.24, 0.12, 0.06), mats.alert, [s * 0.88, 0.16, -2.86], [0, 0, 0], `taillight_${s > 0 ? "L" : "R"}`);
    }
    addMesh(THREE, body, new THREE.BoxGeometry(2.32, 0.32, 0.14), mats.dark, [0, 0.14, -2.78], [0, 0, 0], "rear_bumper");
    addMesh(THREE, body, new THREE.BoxGeometry(1.10, 0.56, 0.96), mats.secondary, [0, 0.53, -0.10], [0, 0, 0], "cargo_module");
    addMesh(THREE, body, new THREE.BoxGeometry(1.14, 0.08, 0.12), mats.stripe, [0, 0.82, -0.10], [0, 0, 0], "cargo_strap");
  }

  // Forward-Control Sci-Fi Cab
  const cab = makePivot(THREE, "cab", 0, 0.16, 1.82, body, pivots);
  addMesh(THREE, cab, new THREE.BoxGeometry(2.26, 1.44, 1.72), mats.primary, [0, 0.74, 0], [0, 0, 0], "cab_shell");
  addMesh(THREE, cab, new THREE.BoxGeometry(2.04, 0.62, 0.16), mats.glass, [0, 0.98, 0.84], [-0.14, 0, 0], "windshield");
  if (lod === 0) {
    addMesh(THREE, cab, new THREE.BoxGeometry(2.30, 0.52, 0.96), mats.glass, [0, 0.98, 0.18], [0, 0, 0], "cab_side_glass");
    addMesh(THREE, cab, new THREE.BoxGeometry(2.14, 0.14, 1.56), mats.secondary, [0, 1.52, -0.04], [0, 0, 0], "cab_roof");
    addMesh(THREE, cab, new THREE.BoxGeometry(1.24, 0.12, 0.22), mats.alert, [0, 1.64, 0.28], [0, 0, 0], "roof_lightbar");
    addMesh(THREE, cab, new THREE.BoxGeometry(1.48, 0.42, 0.08), mats.dark, [0, 0.36, 0.88], [0, 0, 0], "front_grille");
    for (const s of [-1, 1]) {
      addMesh(THREE, cab, new THREE.BoxGeometry(0.28, 0.14, 0.08), mats.accent, [s * 0.88, 0.36, 0.88], [0, 0, 0], `headlight_${s > 0 ? "L" : "R"}`);
      addMesh(THREE, cab, new THREE.BoxGeometry(0.10, 0.28, 0.12), mats.dark, [s * 1.22, 0.98, 0.62], [0, 0, 0], `mirror_${s > 0 ? "L" : "R"}`);
    }
    addMesh(THREE, cab, new THREE.BoxGeometry(2.10, 0.52, 0.08), mats.metal, [0, 1.48, -0.88], [0, 0, 0], "headache_rack");
  }

  // 6 Heavy Off-Road Wheels (FL, FR, ML, MR, RL, RR)
  const wheelSpecs = [
    ["wheel_FL", 1.12, -0.38, 1.72],
    ["wheel_FR", -1.12, -0.38, 1.72],
    ["wheel_ML", 1.12, -0.38, -0.96],
    ["wheel_MR", -1.12, -0.38, -0.96],
    ["wheel_RL", 1.12, -0.38, -2.06],
    ["wheel_RR", -1.12, -0.38, -2.06]
  ];
  for (const [name, wx, wy, wz] of wheelSpecs) {
    const wp = makePivot(THREE, name, wx, wy, wz, body, pivots);
    addMesh(THREE, wp, new THREE.CylinderGeometry(0.50, 0.50, 0.38, wSeg), mats.dark, [0, 0, 0], [0, 0, Math.PI / 2], `${name}_tire`);
    if (lod === 0) {
      addMesh(THREE, wp, new THREE.CylinderGeometry(0.28, 0.28, 0.40, cyl), mats.metal, [0, 0, 0], [0, 0, Math.PI / 2], `${name}_rim`);
      addMesh(THREE, wp, new THREE.CylinderGeometry(0.12, 0.12, 0.44, 8), mats.primary, [0, 0, 0], [0, 0, Math.PI / 2], `${name}_hub`);
    }
  }

  // Rear-Mounted Articulated Hydraulic Boom Crane
  const boomBase = makePivot(THREE, "boom_base", 0, 0.28, -2.08, body, pivots);
  if (lod === 0) addMesh(THREE, boomBase, new THREE.CylinderGeometry(0.32, 0.38, 0.42, cyl), mats.secondary, [0, 0.21, 0], [0, 0, 0], "crane_pedestal");
  addMesh(THREE, boomBase, new THREE.BoxGeometry(0.46, 0.68, 0.46), mats.primary, [0, 0.52, 0], [0, 0, 0], "crane_turret");

  const boomArm = makePivot(THREE, "boom_arm", 0, 0.82, 0.08, boomBase, pivots);
  boomArm.rotation.x = -0.68;
  addMesh(THREE, boomArm, new THREE.BoxGeometry(0.26, 0.30, 1.96), mats.primary, [0, 0, 0.96], [0, 0, 0], "main_boom");
  if (lod === 0) {
    addMesh(THREE, boomArm, new THREE.CylinderGeometry(0.06, 0.06, 1.12, 8), mats.metal, [0, -0.22, 0.58], [Math.PI / 2 - 0.18, 0, 0], "boom_cylinder");
  }

  const boomJib = makePivot(THREE, "boom_jib", 0, 0.04, 1.92, boomArm, pivots);
  boomJib.rotation.x = 0.92;
  addMesh(THREE, boomJib, new THREE.BoxGeometry(0.20, 0.22, 1.48), mats.metal, [0, 0, 0.72], [0, 0, 0], "outer_jib");
  if (lod === 0) addMesh(THREE, boomJib, new THREE.BoxGeometry(0.24, 0.26, 0.24), mats.stripe, [0, 0, 1.46], [0, 0, 0], "jib_tip");

  const hook = makePivot(THREE, "hook", 0, -0.08, 1.48, boomJib, pivots);
  hook.rotation.x = -0.24;
  if (lod === 0) addMesh(THREE, hook, new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), mats.dark, [0, -0.21, 0], [0, 0, 0], "winch_cable");
  addMesh(THREE, hook, new THREE.BoxGeometry(0.16, 0.20, 0.12), mats.alert, [0, -0.44, 0], [0, 0, 0], "hook_block");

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
