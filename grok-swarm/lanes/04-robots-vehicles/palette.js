// Shared cohesive sci-fi industrial palette and material factory for Lane 4 (Total Demolition)
// 100% original fictional assets. 1 unit = 1 meter, +Y up, +Z forward.

export const DEFAULT_PALETTE = Object.freeze({
  primary: 0xe89c24,   // Industrial Amber armor
  secondary: 0x3a4654, // Slate Steel housing
  dark: 0x1e242c,      // Graphite Chassis / treads / tires
  metal: 0x8a96a3,     // Brushed Titanium joints / pistons / forks
  accent: 0x29d3e8,    // Optic Cyan emissive sensors / thrusters
  alert: 0xff6b1a,     // Beacon Amber-Orange warning / deterrent light
  glass: 0x162b3a,     // Tinted Canopy / visor
  stripe: 0xf4c430     // Hazard stripe yellow
});

export function resolvePalette(opts = {}) {
  return { ...DEFAULT_PALETTE, ...(opts.colors || {}) };
}

export function createMaterials(THREE, opts = {}) {
  const c = resolvePalette(opts);
  return {
    primary: new THREE.MeshStandardMaterial({ color: c.primary, roughness: 0.45, metalness: 0.25 }),
    secondary: new THREE.MeshStandardMaterial({ color: c.secondary, roughness: 0.55, metalness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: c.dark, roughness: 0.78, metalness: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: c.metal, roughness: 0.32, metalness: 0.78 }),
    accent: new THREE.MeshStandardMaterial({
      color: c.accent, emissive: c.accent, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1
    }),
    alert: new THREE.MeshStandardMaterial({
      color: c.alert, emissive: c.alert, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.1
    }),
    glass: new THREE.MeshStandardMaterial({ color: c.glass, roughness: 0.15, metalness: 0.6 }),
    stripe: new THREE.MeshStandardMaterial({ color: c.stripe, roughness: 0.5, metalness: 0.15 })
  };
}

export function makePivot(THREE, name, x = 0, y = 0, z = 0, parent = null, registry = null) {
  const p = new THREE.Object3D();
  p.name = name;
  p.position.set(x, y, z);
  p.userData.isPivot = true;
  if (parent) parent.add(p);
  if (registry) registry[name] = p;
  return p;
}

export function addMesh(THREE, parent, geom, mat, pos = [0, 0, 0], rot = [0, 0, 0], name = "") {
  const m = new THREE.Mesh(geom, mat);
  if (name) m.name = name;
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot[0] || rot[1] || rot[2]) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
