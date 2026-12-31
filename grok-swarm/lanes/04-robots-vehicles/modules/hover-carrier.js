// ODC-HC60 "Stratos" Hover-Carrier — Sci-fi heavy flatbed cargo hover platform
// Scale: ~3.36m W x 1.72m H x 5.65m L (hover clearance 0.45m). +Z forward, +Y up.
import { createMaterials, makePivot, addMesh, resolvePalette } from "../palette.js";

export const META = {
  id: "hover-carrier",
  name: "ODC-HC60 Stratos",
  category: "vehicle",
  role: "Cargo Hover-Carrier",
  dimensions: [3.36, 1.72, 5.65],
  pivots: [
    "root", "body", "bridge", "deck",
    "thruster_FL", "thruster_FR", "thruster_RL", "thruster_RR",
    "ramp_rear"
  ]
};

export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const mats = createMaterials(THREE, opts);
  const seg = lod === 0 ? 14 : 6;
  const cyl = lod === 0 ? 10 : 6;

  const group = new THREE.Group();
  group.name = META.id;
  const pivots = {};

  const root = makePivot(THREE, "root", 0, 0, 0, group, pivots);
  const body = makePivot(THREE, "body", 0, 0.72, 0, root, pivots);

  // Main low-profile hover hull
  addMesh(THREE, body, new THREE.BoxGeometry(2.38, 0.44, 5.10), mats.secondary, [0, 0, 0], [0, 0, 0], "main_hull");
  addMesh(THREE, body, new THREE.BoxGeometry(2.04, 0.34, 0.62), mats.primary, [0, 0.04, 2.74], [0.14, 0, 0], "nose_prow");
  if (lod === 0) {
    addMesh(THREE, body, new THREE.BoxGeometry(1.94, 0.10, 0.08), mats.stripe, [0, -0.06, 3.06], [0, 0, 0], "nose_bumper");
    addMesh(THREE, body, new THREE.BoxGeometry(1.92, 0.16, 4.30), mats.dark, [0, -0.26, -0.06], [0, 0, 0], "belly_plenum");
  }

  // Cargo Flatbed Deck
  const deck = makePivot(THREE, "deck", 0, 0.24, -0.46, body, pivots);
  addMesh(THREE, deck, new THREE.BoxGeometry(2.16, 0.08, 3.84), mats.dark, [0, 0.04, 0], [0, 0, 0], "cargo_deck_plate");
  if (lod === 0) {
    for (const s of [-1, 1]) {
      addMesh(THREE, deck, new THREE.BoxGeometry(0.14, 0.26, 3.80), mats.primary, [s * 1.12, 0.14, 0], [0, 0, 0], `deck_rail_${s > 0 ? "L" : "R"}`);
    }
    for (const tz of [-1.4, -0.5, 0.4, 1.3]) {
      addMesh(THREE, deck, new THREE.BoxGeometry(1.88, 0.03, 0.10), mats.metal, [0, 0.09, tz], [0, 0, 0], "tie_down_strip");
    }
    for (const s of [-1, 1]) {
      for (const bz of [-1.6, 0, 1.6]) {
        addMesh(THREE, deck, new THREE.BoxGeometry(0.08, 0.12, 0.16), mats.accent, [s * 1.14, 0.28, bz], [0, 0, 0], "deck_marker");
      }
    }
  }

  // Forward Control Bridge / Sensor Pod
  const bridge = makePivot(THREE, "bridge", 0, 0.24, 1.98, body, pivots);
  addMesh(THREE, bridge, new THREE.BoxGeometry(1.88, 0.58, 1.12), mats.primary, [0, 0.29, 0], [0, 0, 0], "bridge_housing");
  if (lod === 0) {
    addMesh(THREE, bridge, new THREE.BoxGeometry(1.66, 0.34, 0.20), mats.glass, [0, 0.36, 0.54], [-0.24, 0, 0], "bridge_canopy");
    addMesh(THREE, bridge, new THREE.BoxGeometry(1.42, 0.10, 0.84), mats.secondary, [0, 0.62, -0.06], [0, 0, 0], "bridge_roof");
    addMesh(THREE, bridge, new THREE.BoxGeometry(0.64, 0.09, 0.16), mats.alert, [0, 0.71, 0.10], [0, 0, 0], "bridge_beacon");
    for (const s of [-1, 1]) {
      addMesh(THREE, bridge, new THREE.BoxGeometry(0.26, 0.10, 0.08), mats.accent, [s * 0.72, 0.10, 0.58], [0, 0, 0], `nav_light_${s > 0 ? "L" : "R"}`);
    }
    addMesh(THREE, bridge, new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), mats.metal, [-0.66, 0.84, -0.24], [0, 0, 0], "comms_mast");
  }

  // Articulated Rear Loading Ramp
  const ramp = makePivot(THREE, "ramp_rear", 0, 0.02, -2.56, body, pivots);
  addMesh(THREE, ramp, new THREE.BoxGeometry(2.04, 0.10, 0.56), mats.metal, [0, 0.14, -0.24], [0.45, 0, 0], "ramp_gate");
  if (lod === 0) addMesh(THREE, ramp, new THREE.BoxGeometry(1.90, 0.06, 0.08), mats.stripe, [0, 0.26, -0.46], [0.45, 0, 0], "ramp_hazard");

  // Four Vectored Outrigger Thruster Pods (FL, FR, RL, RR)
  const thrusterSpecs = [
    ["thruster_FL", 1.48, -0.04, 1.62, 1],
    ["thruster_FR", -1.48, -0.04, 1.62, -1],
    ["thruster_RL", 1.48, -0.04, -1.68, 1],
    ["thruster_RR", -1.48, -0.04, -1.68, -1]
  ];
  for (const [name, tx, ty, tz, side] of thrusterSpecs) {
    const tp = makePivot(THREE, name, tx, ty, tz, body, pivots);
    addMesh(THREE, tp, new THREE.CylinderGeometry(0.42, 0.46, 0.34, seg), mats.dark, [0, 0, 0], [0, 0, 0], `${name}_nacelle`);
    if (lod === 0) {
      addMesh(THREE, tp, new THREE.BoxGeometry(0.42, 0.18, 0.36), mats.metal, [-side * 0.24, 0.04, 0], [0, 0, 0], `${name}_pylon`);
      addMesh(THREE, tp, new THREE.CylinderGeometry(0.44, 0.44, 0.12, seg), mats.primary, [0, 0.10, 0], [0, 0, 0], `${name}_cowling`);
      addMesh(THREE, tp, new THREE.CylinderGeometry(0.30, 0.26, 0.08, cyl), mats.accent, [0, -0.18, 0], [0, 0, 0], `${name}_emitter`);
      addMesh(THREE, tp, new THREE.CylinderGeometry(0.11, 0.14, 0.22, 8), mats.metal, [0, 0.14, 0], [0, 0, 0], `${name}_hub`);
      addMesh(THREE, tp, new THREE.BoxGeometry(0.10, 0.16, 0.62), mats.secondary, [side * 0.46, 0.02, 0], [0, 0, 0], `${name}_guard`);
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
