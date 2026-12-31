// ODC-SS09 "Vigil" Security Sentry — Non-lethal autonomous patrol & optical scanner unit
// Strictly weaponless: panoramic sensor head, deterrent strobe bar, and acoustic warning dish.
// Scale: ~1.22m W x 1.88m H x 1.18m L. +Z forward, +Y up.
import { createMaterials, makePivot, addMesh, resolvePalette } from "../palette.js";

export const META = {
  id: "security-sentry",
  name: "ODC-SS09 Vigil",
  category: "robot",
  role: "Security Sentry (Scanner / Deterrent-Light)",
  dimensions: [1.22, 1.88, 1.18],
  pivots: [
    "root", "body", "track_L", "track_R",
    "torso_yaw", "head", "scanner_lens", "deterrent_light", "antenna"
  ]
};

export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const mats = createMaterials(THREE, opts);
  const seg = lod === 0 ? 12 : 6;
  const cyl = lod === 0 ? 10 : 6;

  const group = new THREE.Group();
  group.name = META.id;
  const pivots = {};

  const root = makePivot(THREE, "root", 0, 0, 0, group, pivots);
  const body = makePivot(THREE, "body", 0, 0.34, 0, root, pivots);

  // Lower armored tracked base hull
  addMesh(THREE, body, new THREE.BoxGeometry(0.76, 0.28, 0.96), mats.secondary, [0, 0.04, 0], [0, 0, 0], "chassis_hull");
  if (lod === 0) {
    addMesh(THREE, body, new THREE.BoxGeometry(0.68, 0.10, 0.82), mats.primary, [0, 0.20, 0], [0, 0, 0], "chassis_deck");
    addMesh(THREE, body, new THREE.BoxGeometry(0.74, 0.12, 0.10), mats.stripe, [0, -0.02, 0.51], [0, 0, 0], "front_bumper");
  }

  // Left & Right Track Pods
  for (const [side, name] of [[1, "track_L"], [-1, "track_R"]]) {
    const tr = makePivot(THREE, name, side * 0.48, -0.14, 0, body, pivots);
    addMesh(THREE, tr, new THREE.BoxGeometry(0.24, 0.34, 1.06), mats.dark, [0, 0, 0], [0, 0, 0], `${name}_belt`);
    if (lod === 0) {
      addMesh(THREE, tr, new THREE.CylinderGeometry(0.17, 0.17, 0.25, cyl), mats.dark, [0, 0, 0.48], [0, 0, Math.PI / 2], `${name}_front_drum`);
      addMesh(THREE, tr, new THREE.CylinderGeometry(0.17, 0.17, 0.25, cyl), mats.dark, [0, 0, -0.48], [0, 0, Math.PI / 2], `${name}_rear_drum`);
      addMesh(THREE, tr, new THREE.BoxGeometry(0.26, 0.08, 0.98), mats.secondary, [0, 0.19, 0], [0, 0, 0], `${name}_fender`);
      for (const wz of [-0.26, 0, 0.26]) {
        addMesh(THREE, tr, new THREE.CylinderGeometry(0.08, 0.08, 0.27, 8), mats.metal, [0, -0.04, wz], [0, 0, Math.PI / 2], `${name}_hub`);
      }
    }
  }

  // Rotating Torso / Mast Column
  const torso = makePivot(THREE, "torso_yaw", 0, 0.26, 0, body, pivots);
  if (lod === 0) addMesh(THREE, torso, new THREE.CylinderGeometry(0.24, 0.28, 0.16, seg), mats.metal, [0, 0.08, 0], [0, 0, 0], "turret_ring");
  addMesh(THREE, torso, new THREE.BoxGeometry(0.42, 0.64, 0.38), mats.secondary, [0, 0.46, -0.02], [0, 0, 0], "mast_core");
  addMesh(THREE, torso, new THREE.BoxGeometry(0.48, 0.36, 0.28), mats.primary, [0, 0.56, 0.04], [0, 0, 0], "chest_plate");

  if (lod === 0) {
    addMesh(THREE, torso, new THREE.BoxGeometry(0.32, 0.05, 0.04), mats.accent, [0, 0.64, 0.19], [0, 0, 0], "status_strip");
    for (const s of [-1, 1]) {
      addMesh(THREE, torso, new THREE.CylinderGeometry(0.11, 0.07, 0.08, 10), mats.metal, [s * 0.28, 0.58, 0.04], [0, 0, -s * Math.PI / 2], `acoustic_dish_${s > 0 ? "L" : "R"}`);
    }
    addMesh(THREE, torso, new THREE.BoxGeometry(0.28, 0.34, 0.10), mats.dark, [0, 0.48, -0.23], [0, 0, 0], "rear_vent");
  }

  // Panoramic Optical Sensor Head
  const head = makePivot(THREE, "head", 0, 0.86, 0.02, torso, pivots);
  addMesh(THREE, head, new THREE.BoxGeometry(0.44, 0.26, 0.34), mats.secondary, [0, 0.13, 0], [0, 0, 0], "head_housing");
  if (lod === 0) addMesh(THREE, head, new THREE.BoxGeometry(0.38, 0.13, 0.12), mats.glass, [0, 0.14, 0.14], [0, 0, 0], "sensor_visor");

  // Articulated main scanner lens inside visor
  const lens = makePivot(THREE, "scanner_lens", 0, 0.14, 0.20, head, pivots);
  if (lod === 0) {
    addMesh(THREE, lens, new THREE.CylinderGeometry(0.065, 0.065, 0.05, cyl), mats.accent, [0, 0, 0], [Math.PI / 2, 0, 0], "main_optic");
    addMesh(THREE, lens, new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10), mats.metal, [0, 0, -0.01], [Math.PI / 2, 0, 0], "optic_bezel");
    addMesh(THREE, head, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), mats.accent, [-0.12, 0.14, 0.19], [Math.PI / 2, 0, 0], "thermal_lens");
    addMesh(THREE, head, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), mats.accent, [0.12, 0.14, 0.19], [Math.PI / 2, 0, 0], "lidar_lens");
  } else {
    addMesh(THREE, lens, new THREE.BoxGeometry(0.28, 0.10, 0.04), mats.accent, [0, 0, 0], [0, 0, 0], "main_optic");
  }

  // Top Deterrent Strobe Light Bar (high-visibility amber-orange)
  const deterrent = makePivot(THREE, "deterrent_light", 0, 0.28, 0, head, pivots);
  if (lod === 0) {
    addMesh(THREE, deterrent, new THREE.BoxGeometry(0.36, 0.06, 0.14), mats.dark, [0, 0.03, 0], [0, 0, 0], "lightbar_base");
    addMesh(THREE, deterrent, new THREE.BoxGeometry(0.14, 0.08, 0.11), mats.alert, [-0.10, 0.08, 0], [0, 0, 0], "strobe_R");
    addMesh(THREE, deterrent, new THREE.BoxGeometry(0.14, 0.08, 0.11), mats.alert, [0.10, 0.08, 0], [0, 0, 0], "strobe_L");
  } else {
    addMesh(THREE, deterrent, new THREE.BoxGeometry(0.34, 0.10, 0.12), mats.alert, [0, 0.06, 0], [0, 0, 0], "lightbar");
  }

  // Comms Antenna
  const antenna = makePivot(THREE, "antenna", -0.18, 0.26, -0.12, head, pivots);
  if (lod === 0) {
    addMesh(THREE, antenna, new THREE.CylinderGeometry(0.015, 0.025, 0.36, 6), mats.metal, [0, 0.18, 0], [0, 0, 0], "antenna_mast");
    addMesh(THREE, antenna, new THREE.SphereGeometry(0.03, 6, 5), mats.accent, [0, 0.37, 0], [0, 0, 0], "antenna_tip");
  } else {
    addMesh(THREE, antenna, new THREE.BoxGeometry(0.03, 0.36, 0.03), mats.metal, [0, 0.18, 0], [0, 0, 0], "antenna_mast");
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
