// ODC-DZ80 "Breacher" Industrial Dozer — Original sci-fi tracked demolition dozer
// Scale: ~2.76m W x 2.65m H x 4.65m L (matches Total Demolition dozer footprint). +Z forward, +Y up.
import { createMaterials, makePivot, addMesh, resolvePalette } from "../palette.js";

export const META = {
  id: "dozer",
  name: "ODC-DZ80 Breacher",
  category: "vehicle",
  role: "Demolition Dozer",
  dimensions: [2.76, 2.65, 4.65],
  pivots: [
    "root", "body", "cab",
    "track_L", "track_R",
    "blade_arm", "blade_pivot",
    "exhaust_L", "exhaust_R", "beacon"
  ]
};

export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const mats = createMaterials(THREE, opts);
  const cyl = lod === 0 ? 12 : 6;

  const group = new THREE.Group();
  group.name = META.id;
  const pivots = {};

  const root = makePivot(THREE, "root", 0, 0, 0, group, pivots);
  const body = makePivot(THREE, "body", 0, 0.82, 0, root, pivots);

  // Main chassis & sloped engine hood
  addMesh(THREE, body, new THREE.BoxGeometry(1.52, 0.52, 3.10), mats.dark, [0, -0.04, -0.08], [0, 0, 0], "lower_hull");
  addMesh(THREE, body, new THREE.BoxGeometry(1.44, 0.82, 1.56), mats.primary, [0, 0.56, 0.64], [0, 0, 0], "engine_hood");
  addMesh(THREE, body, new THREE.BoxGeometry(1.28, 0.16, 1.38), mats.secondary, [0, 1.02, 0.60], [0.08, 0, 0], "hood_top");
  // Heavy rear counterweight bumper
  addMesh(THREE, body, new THREE.BoxGeometry(1.84, 0.62, 0.44), mats.secondary, [0, 0.24, -1.68], [0, 0, 0], "rear_counterweight");
  addMesh(THREE, body, new THREE.BoxGeometry(1.70, 0.16, 0.08), mats.stripe, [0, 0.08, -1.91], [0, 0, 0], "rear_hazard");

  if (lod === 0) {
    // Radiator grille slats & headlights
    for (let i = -2; i <= 2; i++) {
      addMesh(THREE, body, new THREE.BoxGeometry(1.12, 0.06, 0.06), mats.dark, [0, 0.34 + (i + 2) * 0.12, 1.43], [0, 0, 0], `grille_${i + 2}`);
    }
    for (const s of [-1, 1]) {
      addMesh(THREE, body, new THREE.BoxGeometry(0.18, 0.12, 0.08), mats.accent, [s * 0.56, 0.86, 1.44], [0, 0, 0], `headlight_${s > 0 ? "L" : "R"}`);
      addMesh(THREE, body, new THREE.BoxGeometry(0.10, 0.44, 1.24), mats.dark, [s * 0.74, 0.58, 0.62], [0, 0, 0], `side_louver_${s > 0 ? "L" : "R"}`);
    }
    // Rear tow hooks
    for (const s of [-1, 1]) {
      addMesh(THREE, body, new THREE.BoxGeometry(0.14, 0.18, 0.24), mats.metal, [s * 0.52, -0.02, -1.96], [0, 0, 0], `tow_hook_${s > 0 ? "L" : "R"}`);
    }
  }

  // Armored Slanted Cab
  const cab = makePivot(THREE, "cab", 0, 0.96, -0.64, body, pivots);
  addMesh(THREE, cab, new THREE.BoxGeometry(1.48, 0.96, 1.32), mats.primary, [0, 0.48, 0], [0, 0, 0], "cab_frame");
  addMesh(THREE, cab, new THREE.BoxGeometry(1.30, 0.54, 0.16), mats.glass, [0, 0.54, 0.64], [-0.12, 0, 0], "windshield");
  addMesh(THREE, cab, new THREE.BoxGeometry(1.52, 0.48, 0.92), mats.glass, [0, 0.54, -0.04], [0, 0, 0], "side_windows");
  addMesh(THREE, cab, new THREE.BoxGeometry(1.58, 0.12, 1.46), mats.secondary, [0, 1.00, 0.04], [0, 0, 0], "cab_roof");
  if (lod === 0) {
    // ROPS armored roof visor & side mirrors
    addMesh(THREE, cab, new THREE.BoxGeometry(1.56, 0.08, 0.26), mats.dark, [0, 0.94, 0.80], [0.22, 0, 0], "sun_visor");
    for (const s of [-1, 1]) {
      addMesh(THREE, cab, new THREE.CylinderGeometry(0.035, 0.035, 0.96, 6), mats.metal, [s * 0.78, 0.50, 0.58], [0, 0, 0], `rops_post_${s > 0 ? "L" : "R"}`);
    }
  }

  // Roof Warning Beacon
  const beacon = makePivot(THREE, "beacon", 0, 1.08, 0.10, cab, pivots);
  addMesh(THREE, beacon, new THREE.CylinderGeometry(0.08, 0.10, 0.10, cyl), mats.dark, [0, 0.05, 0], [0, 0, 0], "beacon_base");
  addMesh(THREE, beacon, new THREE.CylinderGeometry(0.08, 0.08, 0.12, cyl), mats.alert, [0, 0.16, 0], [0, 0, 0], "beacon_lens");

  // Twin Exhaust / Heat-Sink Stacks
  for (const [side, name] of [[1, "exhaust_L"], [-1, "exhaust_R"]]) {
    const ex = makePivot(THREE, name, side * 0.62, 0.98, 0.16, body, pivots);
    addMesh(THREE, ex, new THREE.CylinderGeometry(0.07, 0.09, 0.82, cyl), mats.metal, [0, 0.41, 0], [0, 0, 0], `${name}_pipe`);
    if (lod === 0) {
      addMesh(THREE, ex, new THREE.CylinderGeometry(0.11, 0.11, 0.48, 10), mats.dark, [0, 0.34, 0], [0, 0, 0], `${name}_shield`);
    }
  }

  // Left & Right Heavy Track Assemblies
  for (const [side, name] of [[1, "track_L"], [-1, "track_R"]]) {
    const tr = makePivot(THREE, name, side * 1.04, -0.34, -0.04, body, pivots);
    addMesh(THREE, tr, new THREE.BoxGeometry(0.54, 0.72, 2.76), mats.dark, [0, 0, 0], [0, 0, 0], `${name}_belt`);
    addMesh(THREE, tr, new THREE.CylinderGeometry(0.36, 0.36, 0.56, cyl), mats.dark, [0, 0, 1.36], [0, 0, Math.PI / 2], `${name}_idler_f`);
    addMesh(THREE, tr, new THREE.CylinderGeometry(0.36, 0.36, 0.56, cyl), mats.dark, [0, 0, -1.36], [0, 0, Math.PI / 2], `${name}_sprocket_r`);
    addMesh(THREE, tr, new THREE.BoxGeometry(0.60, 0.14, 3.04), mats.secondary, [0, 0.44, 0], [0, 0, 0], `${name}_fender`);
    if (lod === 0) {
      // High-drive elevated sprocket & 5 roadwheel hubs + grouser ribs
      addMesh(THREE, tr, new THREE.CylinderGeometry(0.24, 0.24, 0.58, 10), mats.metal, [0, 0.26, -0.92], [0, 0, Math.PI / 2], `${name}_high_drive`);
      for (const wz of [-0.95, -0.48, 0, 0.48, 0.95]) {
        addMesh(THREE, tr, new THREE.CylinderGeometry(0.14, 0.14, 0.58, 8), mats.metal, [0, -0.18, wz], [0, 0, Math.PI / 2], `${name}_roller`);
      }
      for (let g = -5; g <= 5; g++) {
        addMesh(THREE, tr, new THREE.BoxGeometry(0.56, 0.04, 0.06), mats.metal, [0, 0.37, g * 0.24], [0, 0, 0], `${name}_grouser_${g + 5}`);
      }
    }
  }

  // Push Arms & Heavy Curved Demolition Blade
  const bladeArm = makePivot(THREE, "blade_arm", 0, -0.12, 0.60, body, pivots);
  for (const s of [-1, 1]) {
    addMesh(THREE, bladeArm, new THREE.BoxGeometry(0.16, 0.22, 1.56), mats.secondary, [s * 0.96, -0.14, 0.78], [0, 0, 0], `push_arm_${s > 0 ? "L" : "R"}`);
    if (lod === 0) {
      addMesh(THREE, bladeArm, new THREE.CylinderGeometry(0.065, 0.065, 1.10, 8), mats.metal, [s * 0.78, 0.46, 0.96], [0.72, 0, 0], `lift_piston_${s > 0 ? "L" : "R"}`);
    }
  }

  const bladePivot = makePivot(THREE, "blade_pivot", 0, 0.02, 1.56, bladeArm, pivots);
  // Curved multi-facet heavy push blade
  addMesh(THREE, bladePivot, new THREE.BoxGeometry(2.74, 0.86, 0.22), mats.primary, [0, 0.06, 0.06], [-0.14, 0, 0], "blade_main");
  addMesh(THREE, bladePivot, new THREE.BoxGeometry(2.74, 0.22, 0.28), mats.metal, [0, -0.36, 0.14], [0.18, 0, 0], "blade_edge");
  // Angled side wings
  for (const s of [-1, 1]) {
    addMesh(THREE, bladePivot, new THREE.BoxGeometry(0.18, 0.88, 0.46), mats.secondary, [s * 1.34, 0.06, 0.24], [0, s * 0.26, 0], `blade_wing_${s > 0 ? "L" : "R"}`);
  }
  if (lod === 0) {
    // Vertical reinforcement ribs & lower ripper teeth
    for (const rx of [-0.95, -0.35, 0.35, 0.95]) {
      addMesh(THREE, bladePivot, new THREE.BoxGeometry(0.09, 0.82, 0.16), mats.dark, [rx, 0.06, -0.08], [-0.14, 0, 0], "blade_rib");
    }
    for (let t = -3; t <= 3; t++) {
      addMesh(THREE, bladePivot, new THREE.ConeGeometry(0.06, 0.20, 6), mats.metal, [t * 0.38, -0.38, 0.32], [Math.PI / 2, 0, 0], "blade_tooth");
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
