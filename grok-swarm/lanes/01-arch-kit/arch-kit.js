// arch-kit.js — Modular industrial architecture kit for Total Demolition (Lane 1, wave 1)
// Original work. 1 unit = 1 m, Y up, 4 m snap grid.
// Usage (browser or node):
//   import * as THREE from './vendor/three.module.min.js';
//   import { build, PIECES } from './arch-kit.js';
//   const kit = build(THREE, { lod: 0 });                 // all pieces in a row
//   const wall = build(THREE, { piece: 'wall_door', lod: 1 });
//   const inst = createInstances(THREE, 'column', 0, matrices); // InstancedMesh per material

export const GRID = 4;
export const UNITS = 'meters';

// ---------------------------------------------------------------- palette
export const PALETTE = {
  concrete:      { color: 0x9a9892, roughness: 0.92, metalness: 0.0,  texture: 'concrete' },
  concrete_dark: { color: 0x6e6c67, roughness: 0.95, metalness: 0.0,  texture: 'concrete' },
  steel_blue:    { color: 0x4f6d7a, roughness: 0.55, metalness: 0.35, texture: 'painted_steel' },
  steel_dark:    { color: 0x3a3f44, roughness: 0.5,  metalness: 0.6,  texture: 'painted_steel' },
  steel_galv:    { color: 0xa7adb1, roughness: 0.45, metalness: 0.7,  texture: 'painted_steel' },
  corrugated:    { color: 0x8c9aa3, roughness: 0.5,  metalness: 0.55, texture: 'corrugated' },
  corrugated_roof:{color: 0x7d8a92, roughness: 0.55, metalness: 0.5,  texture: 'corrugated' },
  safety_yellow: { color: 0xf2c21a, roughness: 0.6,  metalness: 0.1,  texture: 'painted_steel' },
  hazard:        { color: 0xffffff, roughness: 0.65, metalness: 0.05, texture: 'hazard' },
  grating:       { color: 0x8e959a, roughness: 0.6,  metalness: 0.6,  texture: 'grating' },
  glass:         { color: 0x6f8f9e, roughness: 0.15, metalness: 0.2,  texture: null, transparent: true, opacity: 0.55 },
  rubber:        { color: 0x1d1e20, roughness: 0.95, metalness: 0.0,  texture: null },
  door_panel:    { color: 0xc9c2b2, roughness: 0.55, metalness: 0.3,  texture: 'painted_steel' },
};

// ---------------------------------------------------------------- textures (procedural, deterministic, original)
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function makePixels(kind, size) {
  const px = new Uint8Array(size * size * 4);
  const r = rng(kind.length * 7919 + 17);
  const set = (x, y, v, a = 255) => { const i = ((y * size + x) * 4); const c = Math.max(0, Math.min(255, v)); px[i] = c; px[i + 1] = c; px[i + 2] = c; px[i + 3] = a; };
  const noise = new Float32Array(size * size);
  for (let i = 0; i < noise.length; i++) noise[i] = r();
  // smooth value noise on a coarse lattice (tileable)
  const smooth = (cells) => {
    const g = []; for (let i = 0; i < cells * cells; i++) g.push(r());
    return (x, y) => {
      const fx = x / size * cells, fy = y / size * cells;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const at = (a, b) => g[((b % cells) * cells) + (a % cells)];
      const a = at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx;
      const b = at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx;
      return a * (1 - sy) + b * sy;
    };
  };
  if (kind === 'concrete') {
    const n1 = smooth(8), n2 = smooth(32);
    const pits = []; for (let i = 0; i < size / 4; i++) pits.push([r() * size, r() * size, 1 + r() * 2.5]);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let v = 205 + (n1(x, y) - 0.5) * 36 + (n2(x, y) - 0.5) * 22 + (noise[y * size + x] - 0.5) * 14;
      // horizontal form-tie lines every quarter
      if (y % (size / 4) < 2) v -= 22;
      for (const [cx, cy, rad] of pits) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy < rad * rad) { v -= 30; break; } }
      set(x, y, v);
    }
  } else if (kind === 'painted_steel') {
    const n1 = smooth(6);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let v = 222 + (n1(x, y) - 0.5) * 18 + (noise[y * size + x] - 0.5) * 8;
      // subtle scuffs
      if (noise[((x * 7 + y * 3) % (size * size))] > 0.992) v -= 40;
      set(x, y, v);
    }
  } else if (kind === 'corrugated') {
    // vertical trapezoid ribs, 8 ribs across the tile (= 1 m per tile -> rib pitch 0.125 m)
    const ribs = 8, period = size / ribs;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const t = (x % period) / period; // 0..1
      let shade;
      if (t < 0.35) shade = 1.0;            // crown
      else if (t < 0.5) shade = 1.0 - (t - 0.35) / 0.15 * 0.45; // slope down
      else if (t < 0.85) shade = 0.55;       // valley
      else shade = 0.55 + (t - 0.85) / 0.15 * 0.45;            // slope up
      let v = 235 * shade + (noise[y * size + x] - 0.5) * 8;
      // faint horizontal lap seam
      if (y % size < 2) v *= 0.8;
      set(x, y, v);
    }
  } else if (kind === 'grating') {
    // bar grating: bearing bars every 1/8, cross bars every 1/4; holes dark (opaque, cheap)
    const pb = size / 16, pc = size / 8;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const onBar = (x % pb) < pb * 0.3;
      const onCross = (y % pc) < pc * 0.18;
      let v = (onBar || onCross) ? 205 + (noise[y * size + x] - 0.5) * 20 : 38;
      if (onBar && onCross) v += 15;
      set(x, y, v);
    }
  } else if (kind === 'hazard') {
    // diagonal safety-yellow / black stripes; RGB so colour comes from the map
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const t = ((x + y) % (size / 4)) / (size / 4);
      const yel = t < 0.5;
      const i = (y * size + x) * 4, n = (noise[y * size + x] - 0.5) * 12;
      px[i] = (yel ? 236 : 28) + n; px[i + 1] = (yel ? 190 : 28) + n; px[i + 2] = (yel ? 26 : 28) + n; px[i + 3] = 255;
    }
  }
  return px;
}

export const TEXTURES = {
  concrete:       { size: 512, metersPerTile: 2 },
  painted_steel:  { size: 512, metersPerTile: 2 },
  corrugated:     { size: 512, metersPerTile: 1 },
  grating:        { size: 512, metersPerTile: 1 },
  hazard:         { size: 256, metersPerTile: 1 },
};

// Returns raw RGBA pixels for a texture (used by tools/export to write PNGs).
export function texturePixels(kind) { const t = TEXTURES[kind]; return { size: t.size, data: makePixels(kind, t.size) }; }

// ---------------------------------------------------------------- caches (shared geometry + materials => InstancedMesh friendly)
const caches = new WeakMap();
function cacheFor(THREE) {
  let c = caches.get(THREE);
  if (!c) { c = { geo: new Map(), mat: new Map(), tex: new Map() }; caches.set(THREE, c); }
  return c;
}

function getTexture(THREE, kind, opts) {
  const c = cacheFor(THREE);
  if (c.tex.has(kind)) return c.tex.get(kind);
  let tex = null;
  if (opts.textures && opts.textures[kind]) tex = opts.textures[kind];
  else if (opts.textureLoader) tex = opts.textureLoader(kind); // (kind) => THREE.Texture, e.g. loader.load('textures/'+kind+'.png')
  else if (typeof document !== 'undefined') {
    const { size, data } = texturePixels(kind);
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size); img.data.set(data); ctx.putImageData(img, 0, 0);
    tex = new THREE.CanvasTexture(cv);
  } else {
    const { size, data } = texturePixels(kind);
    tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.needsUpdate = true;
  }
  if (tex) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.name = 'ak_' + kind;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
  }
  c.tex.set(kind, tex);
  return tex;
}

export function getMaterial(THREE, name, opts = {}) {
  const c = cacheFor(THREE);
  const key = name + (opts.textures === false ? '|notex' : '');
  if (c.mat.has(key)) return c.mat.get(key);
  if (opts.materials && opts.materials[name]) { c.mat.set(key, opts.materials[name]); return opts.materials[name]; }
  const p = PALETTE[name];
  if (!p) throw new Error('arch-kit: unknown material ' + name);
  const m = new THREE.MeshStandardMaterial({ color: p.color, roughness: p.roughness, metalness: p.metalness });
  if (p.transparent) { m.transparent = true; m.opacity = p.opacity; m.depthWrite = false; }
  if (p.texture && opts.textures !== false) m.map = getTexture(THREE, p.texture, opts);
  m.name = 'ak_' + name;
  m.userData = { archKit: true, slot: name, texture: p.texture, uvMetersPerTile: p.texture ? TEXTURES[p.texture].metersPerTile : null };
  c.mat.set(key, m);
  return m;
}

// ---------------------------------------------------------------- geometry helpers
// Box with UVs scaled in metres so every face tiles at a consistent density.
function boxGeo(THREE, w, h, d, mpt) {
  const c = cacheFor(THREE);
  const key = 'b|' + w + '|' + h + '|' + d + '|' + mpt;
  if (c.geo.has(key)) return c.geo.get(key);
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // BoxGeometry face order: +x,-x,+y,-y,+z,-z ; each face 4 verts
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    uv.setXY(i, uv.getX(i) * dims[f][0] / mpt, uv.getY(i) * dims[f][1] / mpt);
  }
  g.userData.archKitKey = key;
  c.geo.set(key, g);
  return g;
}

function cylGeo(THREE, rt, rb, h, seg, mpt) {
  const c = cacheFor(THREE);
  const key = 'c|' + [rt, rb, h, seg, mpt].join('|');
  if (c.geo.has(key)) return c.geo.get(key);
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.userData.archKitKey = key;
  c.geo.set(key, g);
  return g;
}

class PartList {
  constructor(THREE, opts) { this.THREE = THREE; this.opts = opts; this.parts = []; }
  // add box centred at (x,y,z); size (w,h,d); optional rotation [rx,ry,rz]
  box(mat, w, h, d, x, y, z, rot) { this.parts.push({ kind: 'box', mat, size: [w, h, d], pos: [x, y, z], rot: rot || null }); return this; }
  // box defined by min/max corners (handy for walls)
  span(mat, x0, y0, z0, x1, y1, z1) { return this.box(mat, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); }
  cyl(mat, rt, rb, h, seg, x, y, z, rot) { this.parts.push({ kind: 'cyl', mat, size: [rt, rb, h, seg], pos: [x, y, z], rot: rot || null }); return this; }
}

function partGeometry(THREE, p, matName) {
  const pal = PALETTE[matName];
  const mpt = pal && pal.texture ? TEXTURES[pal.texture].metersPerTile : 1;
  if (p.kind === 'box') return boxGeo(THREE, p.size[0], p.size[1], p.size[2], mpt);
  return cylGeo(THREE, p.size[0], p.size[1], p.size[2], p.size[3], mpt);
}

function triCount(geo) { return (geo.index ? geo.index.count : geo.attributes.position.count) / 3; }

// Merge parts by material into one mesh per material (shared geometry across calls).
function assemble(THREE, name, lod, list, opts) {
  const c = cacheFor(THREE);
  const group = new THREE.Group();
  group.name = name + '_lod' + lod;
  const byMat = new Map();
  for (const p of list.parts) { if (!byMat.has(p.mat)) byMat.set(p.mat, []); byMat.get(p.mat).push(p); }
  let tris = 0;
  for (const [matName, parts] of byMat) {
    const key = 'm|' + name + '|' + lod + '|' + matName;
    let geo = c.geo.get(key);
    if (!geo) {
      geo = mergeParts(THREE, parts);
      c.geo.set(key, geo);
    }
    const mesh = new THREE.Mesh(geo, getMaterial(THREE, matName, opts));
    mesh.name = name + '_' + matName;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData = { piece: name, lod, material: matName };
    tris += triCount(geo);
    group.add(mesh);
  }
  group.userData = { piece: name, lod, tris, grid: GRID, ...(SNAP[name] || {}) };
  return group;
}

// Minimal merge (no BufferGeometryUtils dependency): applies transforms, concatenates attributes.
function mergeParts(THREE, parts) {
  const geos = parts.map(p => {
    const g = partGeometry(THREE, p, p.mat).clone();
    if (p.rot) {
      if (p.rot[0]) g.rotateX(p.rot[0]);
      if (p.rot[1]) g.rotateY(p.rot[1]);
      if (p.rot[2]) g.rotateZ(p.rot[2]);
    }
    g.translate(p.pos[0], p.pos[1], p.pos[2]);
    return g.index ? g : g.toNonIndexed();
  });
  let vCount = 0, iCount = 0;
  for (const g of geos) { vCount += g.attributes.position.count; iCount += g.index.count; }
  const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2);
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  let vo = 0, io = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    uv.set(g.attributes.uv.array, vo * 2);
    const gi = g.index.array;
    for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo;
    io += gi.length; vo += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------- pieces
// Conventions: origin at bottom-centre of the piece footprint (walls: centre of the wall base line).
// Walls run along X, thickness along Z, front face +Z. Storey height 4 m.
const T = 0.3; // wall thickness

function wallFrame(L, lod, openings) {
  // openings: [{x0,x1,y0,y1}] holes in the wall (x in -2..2, y in 0..4)
  const hi = lod === 0;
  // Build wall as panels around openings by splitting into vertical strips.
  const xs = [-2, 2];
  for (const o of openings) { xs.push(o.x0, o.x1); }
  xs.sort((a, b) => a - b);
  const uniq = xs.filter((v, i) => i === 0 || v - xs[i - 1] > 1e-6);
  for (let i = 0; i < uniq.length - 1; i++) {
    const a = uniq[i], b = uniq[i + 1], mid = (a + b) / 2;
    const o = openings.find(o => mid > o.x0 && mid < o.x1);
    if (!o) { L.span('corrugated', a, 0.0, -0.06, b, 4.0, 0.06); continue; }
    if (o.y0 > 0) L.span('corrugated', a, 0, -0.06, b, o.y0, 0.06);
    if (o.y1 < 4) L.span('corrugated', a, o.y1, -0.06, b, 4, 0.06);
  }
  // plinth (concrete base) — split around door openings that reach the floor
  const doors = openings.filter(o => o.y0 <= 0.001);
  let segs = [[-2, 2]];
  for (const d of doors) segs = segs.flatMap(([a, b]) => [[a, Math.max(a, d.x0)], [Math.min(b, d.x1), b]]).filter(([a, b]) => b - a > 1e-6);
  for (const [a, b] of segs) L.span('concrete', a, 0, -T / 2, b, 0.45, T / 2);
  // steel posts at both ends and top/bottom rails
  L.span('steel_blue', -2, 0, -T / 2, -2 + 0.18, 4, T / 2);
  L.span('steel_blue', 2 - 0.18, 0, -T / 2, 2, 4, T / 2);
  L.span('steel_blue', -2, 3.82, -T / 2, 2, 4, T / 2);
  if (hi) {
    // horizontal girts on the back face
    for (const y of [1.4, 2.6]) L.span('steel_dark', -1.82, y, -T / 2, 1.82, y + 0.08, -0.06);
    // bolt heads along the top rail (front)
    for (let x = -1.6; x <= 1.6; x += 0.4) L.cyl('steel_galv', 0.025, 0.025, 0.02, 6, x, 3.91, T / 2 + 0.01, [Math.PI / 2, 0, 0]);
  }
}

function wall_solid(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  wallFrame(L, lod, []);
  return L;
}

function wall_window(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  const o = { x0: -1.2, x1: 1.2, y0: 1.1, y1: 2.9 };
  wallFrame(L, lod, [o]);
  const f = 0.08, z0 = -0.09, z1 = 0.09;
  // frame
  L.span('steel_dark', o.x0 - f, o.y0 - f, z0, o.x1 + f, o.y0, z1);
  L.span('steel_dark', o.x0 - f, o.y1, z0, o.x1 + f, o.y1 + f, z1);
  L.span('steel_dark', o.x0 - f, o.y0, z0, o.x0, o.y1, z1);
  L.span('steel_dark', o.x1, o.y0, z0, o.x1 + f, o.y1, z1);
  if (lod === 0) {
    // mullions: 2x2 panes
    L.span('steel_dark', -0.03, o.y0, z0 + 0.02, 0.03, o.y1, z1 - 0.02);
    L.span('steel_dark', o.x0, 1.97, z0 + 0.02, o.x1, 2.03, z1 - 0.02);
    // security bars on the outside
    for (const x of [-0.8, -0.4, 0.4, 0.8]) L.span('steel_dark', x - 0.015, o.y0, 0.09, x + 0.015, o.y1, 0.12);
  }
  // glass
  L.span('glass', o.x0, o.y0, -0.01, o.x1, o.y1, 0.01);
  // outer trim surround (front face)
  L.span('steel_blue', o.x0 - 0.16, o.y1 + f, 0.06, o.x1 + 0.16, o.y1 + 0.16, 0.08);
  L.span('steel_blue', o.x0 - 0.16, o.y0 - 0.16, 0.06, o.x0 - f, o.y1 + 0.16, 0.08);
  L.span('steel_blue', o.x1 + f, o.y0 - 0.16, 0.06, o.x1 + 0.16, o.y1 + 0.16, 0.08);
  // sill
  L.span('concrete', o.x0 - 0.14, o.y0 - 0.16, -T / 2 - 0.04, o.x1 + 0.14, o.y0 - f, T / 2 + 0.06);
  return L;
}

function wall_door(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  const o = { x0: -0.6, x1: 0.6, y0: 0, y1: 2.3 };
  wallFrame(L, lod, [o]);
  const f = 0.09, z0 = -0.1, z1 = 0.1;
  L.span('steel_dark', o.x0 - f, o.y1, z0, o.x1 + f, o.y1 + f, z1);
  L.span('steel_dark', o.x0 - f, 0, z0, o.x0, o.y1, z1);
  L.span('steel_dark', o.x1, 0, z0, o.x1 + f, o.y1, z1);
  // door leaf (named separately so animation/destruction can target it)
  L.span('door_panel', o.x0 + 0.01, 0.01, -0.025, o.x1 - 0.01, o.y1 - 0.01, 0.025);
  if (lod === 0) {
    L.span('steel_dark', -0.45, 1.55, 0.025, 0.45, 2.1, 0.035); // vision panel frame
    L.span('glass', -0.41, 1.59, 0.03, 0.41, 2.06, 0.04);
    L.span('steel_dark', -0.45, 0.05, 0.025, 0.45, 0.3, 0.035); // kick plate
    L.cyl('steel_galv', 0.02, 0.02, 0.14, 6, 0.45, 1.05, 0.06, [0, 0, Math.PI / 2]); // handle
  }
  // hazard threshold strip
  L.span('hazard', o.x0 - f, 0.0, T / 2, o.x1 + f, 0.02, T / 2 + 0.3);
  return L;
}

function roof_panel(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  // 4x4 panel, origin at centre of its underside; deck sits y 0..0.08
  L.span('corrugated_roof', -2, 0, -2, 2, 0.08, 2);
  // edge trims
  for (const s of [-1, 1]) {
    L.span('steel_blue', -2, -0.12, s * 2 - 0.06, 2, 0.12, s * 2 + 0.06);
    L.span('steel_blue', s * 2 - 0.06, -0.12, -2, s * 2 + 0.06, 0.12, 2);
  }
  if (lod === 0) {
    // purlins underneath
    for (const z of [-1.2, 0, 1.2]) L.span('steel_dark', -2, -0.22, z - 0.05, 2, -0.02, z + 0.05);
    // raised seam ribs on top
    for (let x = -1.75; x <= 1.75; x += 0.5) L.span('steel_galv', x - 0.02, 0.08, -2, x + 0.02, 0.12, 2);
  }
  return L;
}

function column(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  // H-section steel column, 4 m tall, origin at base centre
  L.span('concrete', -0.35, 0, -0.35, 0.35, 0.12, 0.35);        // footing
  L.span('steel_blue', -0.22, 0.12, -0.22, 0.22, 0.15, 0.22);   // base plate
  L.span('steel_blue', -0.2, 0.15, -0.2, 0.2, 3.85, -0.17);     // flange
  L.span('steel_blue', -0.2, 0.15, 0.17, 0.2, 3.85, 0.2);       // flange
  L.span('steel_blue', -0.015, 0.15, -0.17, 0.015, 3.85, 0.17); // web
  L.span('steel_blue', -0.22, 3.85, -0.22, 0.22, 3.88, 0.22);   // cap plate
  if (lod === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.cyl('steel_galv', 0.03, 0.03, 0.04, 6, sx * 0.16, 0.17, sz * 0.16);
    // stiffener plates
    for (const y of [1.3, 2.6]) { L.span('steel_blue', -0.18, y, -0.17, -0.015, y + 0.02, 0.17); L.span('steel_blue', 0.015, y, -0.17, 0.18, y + 0.02, 0.17); }
    // safety-yellow base band
    L.span('safety_yellow', -0.205, 0.15, -0.205, -0.195, 0.6, 0.205);
    L.span('safety_yellow', 0.195, 0.15, -0.205, 0.205, 0.6, 0.205);
  }
  return L;
}

function stairs(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  // Straight stair, 1 flight, rises 4 m over a 4 m run. Origin at bottom-front centre.
  // Climbs toward -Z: bottom at z=+2, top landing edge at z=-2.
  const W = 1.6, n = lod === 0 ? 20 : 8;
  const rise = 4 / n, run = 4 / n;
  for (let i = 0; i < n; i++) {
    const y1 = (i + 1) * rise;
    const z1 = 2 - i * run, z0 = z1 - run;
    if (lod === 0) {
      L.span('grating', -W / 2, y1 - 0.05, z0, W / 2, y1, z1 + 0.02);          // tread
      L.span('safety_yellow', -W / 2, y1 - 0.05, z1 - 0.03, W / 2, y1 + 0.005, z1 + 0.025); // nosing
    } else {
      L.span('grating', -W / 2, y1 - rise, z0, W / 2, y1, z1);                 // solid step blocks
    }
  }
  // stringers
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.04);
    const len = Math.hypot(4, 4);
    L.box('steel_blue', 0.06, 0.32, len, x, 2 - 0.1, 0, [Math.PI / 4, 0, 0]);
  }
  // handrails both sides
  const railH = 1.0;
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.04);
    const len = Math.hypot(4, 4);
    L.box('safety_yellow', 0.05, 0.05, len, x, 2 + railH, 0, [Math.PI / 4, 0, 0]);
    const posts = lod === 0 ? 5 : 2;
    for (let k = 0; k < posts; k++) {
      const t = posts === 1 ? 0 : k / (posts - 1);
      const z = 2 - t * 4, y = t * 4;
      L.span('safety_yellow', x - 0.025, y, z - 0.025, x + 0.025, y + railH, z + 0.025);
    }
    if (lod === 0) L.box('safety_yellow', 0.03, 0.03, len, x, 2 + railH * 0.5, 0, [Math.PI / 4, 0, 0]);
  }
  return L;
}

function catwalk(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  // 4 m long x 1.5 m wide grated walkway section along X. Origin at centre, walking surface at y=0.
  const W = 1.5;
  L.span('grating', -2, -0.04, -W / 2, 2, 0, W / 2);
  for (const k of [-1, 1]) {
    const z0 = k * (W / 2), z1 = k * (W / 2 + 0.06);
    L.span('steel_blue', -2, -0.26, Math.min(z0, z1), 2, 0.02, Math.max(z0, z1));
  }
  if (lod === 0) {
    for (const x of [-1.9, -1.0, 0, 1.0, 1.9]) L.span('steel_dark', x - 0.04, -0.22, -W / 2, x + 0.04, -0.04, W / 2);
    for (const x of [-1.9, 1.9]) for (const k of [-1, 1]) L.span('steel_blue', x - 0.06, -0.5, Math.min(k * (W / 2), k * (W / 2 + 0.06)), x + 0.06, -0.26, Math.max(k * (W / 2), k * (W / 2 + 0.06)));
    // toe plates
    for (const s of [-1, 1]) L.span('safety_yellow', -2, 0, s * (W / 2 - 0.03), 2, 0.1, s * (W / 2));
  }
  return L;
}

function rail(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  // 4 m guard rail along X, 1.1 m high, origin at bottom centre.
  const posts = lod === 0 ? 3 : 2;
  for (let k = 0; k < posts; k++) {
    const x = -2 + 0.03 + k * (4 - 0.06) / (posts - 1);
    L.span('safety_yellow', x - 0.03, 0, -0.03, x + 0.03, 1.1, 0.03);
  }
  L.span('safety_yellow', -2, 1.04, -0.03, 2, 1.1, 0.03);   // top rail
  if (lod === 0) {
    L.span('safety_yellow', -2, 0.52, -0.02, 2, 0.56, 0.02); // mid rail
    L.span('steel_dark', -2, 0, -0.015, 2, 0.12, 0.015);     // kick plate
    for (const x of [-2 + 0.03, 0, 2 - 0.03]) L.span('steel_dark', x - 0.07, 0, -0.07, x + 0.07, 0.015, 0.07); // post base plates
  }
  return L;
}

function loading_dock(THREE, lod, opts) {
  const L = new PartList(THREE, opts);
  // 8 m wide (X) x 4 m deep (Z) dock bay. Origin at centre of footprint on ground.
  // Back wall at z=-2 (outside face toward +Z), platform projects from wall to z=+2? Layout:
  // wall occupies z -2..-1.7, platform z -1.7..+2, height 1.2.
  const W = 8, wallZ0 = -2, wallZ1 = -1.7, H = 5.0;
  const platTop = 1.2;
  // platform
  L.span('concrete', -W / 2, 0, wallZ1, W / 2, platTop, 2);
  // hazard stripe on platform front edge
  L.span('hazard', -W / 2, platTop - 0.25, 2, W / 2, platTop, 2.01);
  L.span('hazard', -W / 2, platTop, 1.75, W / 2, platTop + 0.005, 2);
  // wall: split around roll-up opening (x -1.8..1.8, y platTop..4.4)
  const ox0 = -1.8, ox1 = 1.8, oy1 = 4.4;
  L.span('corrugated', -W / 2, 0, wallZ0, ox0, H, wallZ1);
  L.span('corrugated', ox1, 0, wallZ0, W / 2, H, wallZ1);
  L.span('corrugated', ox0, oy1, wallZ0, ox1, H, wallZ1);
  L.span('corrugated', ox0, 0, wallZ0, ox1, platTop, wallZ1);
  // wall posts and top trim
  for (const x of [-W / 2, -W / 4, W / 4, W / 2 - 0.2]) L.span('steel_blue', x, 0, wallZ0 - 0.02, x + 0.2, H, wallZ1 + 0.02);
  L.span('steel_blue', -W / 2, H - 0.2, wallZ0 - 0.03, W / 2, H, wallZ1 + 0.03);
  // roll-up door frame + curtain
  L.span('steel_dark', ox0 - 0.12, platTop, wallZ1, ox0, oy1 + 0.12, wallZ1 + 0.06);
  L.span('steel_dark', ox1, platTop, wallZ1, ox1 + 0.12, oy1 + 0.12, wallZ1 + 0.06);
  L.span('steel_dark', ox0 - 0.12, oy1, wallZ1, ox1 + 0.12, oy1 + 0.3, wallZ1 + 0.25); // hood
  const slats = lod === 0 ? 16 : 1;
  for (let i = 0; i < slats; i++) {
    const y0 = platTop + (oy1 - platTop) * i / slats, y1 = platTop + (oy1 - platTop) * (i + 1) / slats;
    L.span(i % 2 && lod === 0 ? 'steel_galv' : 'door_panel', ox0, y0, wallZ1 + 0.005, ox1, y1 - (lod === 0 ? 0.015 : 0), wallZ1 + 0.05);
  }
  // bumpers
  for (const x of [-2.3, 2.3]) L.span('rubber', x - 0.15, 0.55, 2, x + 0.15, 1.1, 2.12);
  if (lod === 0) {
    // side steps up to the platform (right side), climbing toward -Z
    for (let i = 0; i < 4; i++) {
      const y = (i + 1) * 0.3;
      L.span('concrete_dark', W / 2, 0, 2 - (i + 1) * 0.3, W / 2 + 0.9, y, 2 - i * 0.3);
    }
    // bollards
    for (const x of [-3.2, 3.2]) { L.cyl('safety_yellow', 0.11, 0.11, 1.0, 10, x, 0.5, 2.6); L.cyl('steel_dark', 0.115, 0.115, 0.12, 10, x, 0.8, 2.6); }
    // dock light over door
    L.span('steel_dark', -0.2, oy1 + 0.35, wallZ1, 0.2, oy1 + 0.5, wallZ1 + 0.3);
  }
  return L;
}

// ---------------------------------------------------------------- metadata
const SNAP = {
  wall_solid:   { footprint: [4, 0.3], size: [4, 4, 0.3], origin: 'bottom centre of wall base line', axis: 'runs along X, faces +Z' },
  wall_window:  { footprint: [4, 0.3], size: [4, 4, 0.3], origin: 'bottom centre of wall base line', axis: 'runs along X, faces +Z' },
  wall_door:    { footprint: [4, 0.3], size: [4, 4, 0.3], origin: 'bottom centre of wall base line', axis: 'runs along X, faces +Z' },
  roof_panel:   { footprint: [4, 4], size: [4.12, 0.34, 4.12], origin: 'centre of panel underside', axis: 'flat, XZ' },
  column:       { footprint: [0.7, 0.7], size: [0.7, 3.88, 0.7], origin: 'base centre', axis: 'vertical' },
  stairs:       { footprint: [1.7, 4], size: [1.8, 5.0, 4], origin: 'bottom-front centre; climbs toward -Z', axis: 'run along Z' },
  catwalk:      { footprint: [4, 1.62], size: [4, 0.36, 1.62], origin: 'centre; walking surface at y=0', axis: 'runs along X' },
  rail:         { footprint: [4, 0.06], size: [4, 1.1, 0.06], origin: 'bottom centre', axis: 'runs along X' },
  loading_dock: { footprint: [8, 4], size: [9.0, 5.0, 4.7], origin: 'centre of 8x4 footprint on ground; dock face +Z', axis: 'front faces +Z' },
};

const BUILDERS = { wall_solid, wall_window, wall_door, roof_panel, column, stairs, catwalk, rail, loading_dock };

export const PIECE_NAMES = Object.keys(BUILDERS);

function snapPoints(name) {
  const s = SNAP[name];
  const [fx, fz] = s.footprint;
  const pts = { origin: [0, 0, 0] };
  if (name.startsWith('wall')) {
    pts.left = [-2, 0, 0]; pts.right = [2, 0, 0]; pts.top = [0, 4, 0];
    pts.topLeft = [-2, 4, 0]; pts.topRight = [2, 4, 0];
  } else if (name === 'column') {
    pts.top = [0, 3.88, 0];
  } else if (name === 'stairs') {
    pts.bottom = [0, 0, 2]; pts.top = [0, 4, -2];
  } else if (name === 'catwalk' || name === 'rail') {
    pts.left = [-2, 0, 0]; pts.right = [2, 0, 0];
  } else if (name === 'roof_panel') {
    pts.corners = [[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]];
  } else if (name === 'loading_dock') {
    pts.corners = [[-4, 0, -2], [4, 0, -2], [4, 0, 2], [-4, 0, 2]];
  }
  pts.footprint = [fx, fz];
  return pts;
}

export const builders = {};
for (const n of PIECE_NAMES) {
  builders[n] = (THREE, opts = {}) => {
    const lod = opts.lod === 1 ? 1 : 0;
    return assemble(THREE, n, lod, BUILDERS[n](THREE, lod, opts), opts);
  };
}

export function buildPiece(THREE, name, opts = {}) {
  if (!builders[name]) throw new Error('arch-kit: unknown piece ' + name);
  return builders[name](THREE, opts);
}

// build(THREE, opts) -> THREE.Group
// opts:
//   piece: 'wall_solid' | ...          single piece at origin
//   pieces: ['wall_solid', ...]        subset, laid out in a row
//   lod: 0 | 1 (default 0)
//   layout: 'row' (default when multiple) | 'origin' (stack all at origin)
//   spacing: metres between row slots (default 6)
//   textures: false to disable maps, or { kind: THREE.Texture }
//   materials: { slot: THREE.Material } to override slots (Fable)
export function build(THREE, opts = {}) {
  const lod = opts.lod === 1 ? 1 : 0;
  const root = new THREE.Group();
  root.name = 'arch_kit_lod' + lod;
  let names;
  if (opts.piece) names = [opts.piece];
  else if (opts.pieces) names = opts.pieces;
  else names = PIECE_NAMES;
  const layout = opts.layout || (names.length === 1 ? 'origin' : 'row');
  const spacing = opts.spacing || 6;
  let x = 0;
  const widths = names.map(n => Math.max(SNAP[n].size[0], 4) + 2);
  const total = widths.reduce((a, b) => a + b, 0);
  x = -total / 2;
  for (let i = 0; i < names.length; i++) {
    const g = buildPiece(THREE, names[i], { ...opts, lod });
    if (layout === 'row') { g.position.x = x + widths[i] / 2; x += widths[i]; }
    root.add(g);
  }
  root.userData = { archKit: true, lod, pieces: names, grid: GRID };
  return root;
}

// Returns [{ material, mesh: THREE.InstancedMesh }] — one InstancedMesh per material of the piece.
// matrices: array of THREE.Matrix4
export function createInstances(THREE, name, lod, matrices, opts = {}) {
  const proto = buildPiece(THREE, name, { ...opts, lod });
  return proto.children.map(m => {
    const im = new THREE.InstancedMesh(m.geometry, m.material, matrices.length);
    matrices.forEach((mx, i) => im.setMatrixAt(i, mx));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true;
    im.name = m.name + '_instanced';
    im.userData = { ...m.userData };
    return im;
  });
}

export function countTris(obj) {
  let t = 0;
  obj.traverse(o => { if (o.isMesh) t += triCount(o.geometry) * (o.isInstancedMesh ? o.count : 1); });
  return t;
}

// Measured triangle counts per LOD (verified by tools/check.mjs against the GLBs).
export const TRIS = {
  wall_solid: { lod0: 300, lod1: 60 },
  wall_window: { lod0: 516, lod1: 204 },
  wall_door: { lod0: 456, lod1: 156 },
  roof_panel: { lod0: 192, lod1: 60 },
  column: { lod0: 240, lod1: 72 },
  stairs: { lod0: 672, lod1: 192 },
  catwalk: { lod0: 168, lod1: 36 },
  rail: { lod0: 108, lod1: 36 },
  loading_dock: { lod0: 616, lod1: 216 },
};

export const PIECES = PIECE_NAMES.map(name => ({
  name,
  tris: TRIS[name],
  ...SNAP[name],
  snapPoints: snapPoints(name),
  glb: { lod0: 'glb/' + name + '_lod0.glb', lod1: 'glb/' + name + '_lod1.glb' },
  builder: 'builders.' + name,
}));

export default build;
