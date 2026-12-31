// Validates the kit: GLB headers/JSON parse, tri counts from GLB accessors vs module, budgets, texture sizes, UV presence.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../../live/three.module.min.js';
import { TRIS, PIECE_NAMES, buildPiece, countTris, build, createInstances } from '../arch-kit.js';

const lane = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

function parseGLB(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('bad magic');
  if (b.readUInt32LE(4) !== 2) throw new Error('not glTF 2');
  if (b.readUInt32LE(8) !== b.length) throw new Error('length mismatch');
  const jsonLen = b.readUInt32LE(12);
  if (b.readUInt32LE(16) !== 0x4e4f534a) throw new Error('first chunk not JSON');
  const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));
  return { json, bytes: b.length };
}
function glbTris(json) {
  let t = 0;
  for (const mesh of json.meshes || []) for (const p of mesh.primitives) {
    if ((p.mode ?? 4) !== 4) throw new Error('non-triangle primitive');
    t += (p.indices !== undefined ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count) / 3;
  }
  return t;
}
function pngSize(file) {
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

const rows = [];
for (const name of PIECE_NAMES) {
  const r = { piece: name };
  for (const lod of [0, 1]) {
    const file = path.join(lane, 'glb', name + '_lod' + lod + '.glb');
    let parsed;
    try { parsed = parseGLB(file); } catch (e) { fail(name + ' lod' + lod + ' GLB: ' + e.message); continue; }
    const gt = glbTris(parsed.json);
    const mt = countTris(buildPiece(THREE, name, { lod }));
    if (gt !== mt) fail(name + ' lod' + lod + ' tri mismatch glb ' + gt + ' module ' + mt);
    for (const mesh of parsed.json.meshes) for (const p of mesh.primitives) {
      if (p.attributes.TEXCOORD_0 === undefined) fail(name + ' lod' + lod + ' missing UVs');
      if (p.attributes.NORMAL === undefined) fail(name + ' lod' + lod + ' missing normals');
    }
    r['lod' + lod] = gt;
    r['glb' + lod + '_bytes'] = parsed.bytes;
    r['images' + lod] = (parsed.json.images || []).length;
    r['mats' + lod] = (parsed.json.materials || []).map(m => m.name).join(',');
  }
  if (TRIS[name].lod0 !== r.lod0 || TRIS[name].lod1 !== r.lod1) fail(name + ' PIECES.tris metadata stale');
  r.ratio = +(r.lod1 / r.lod0 * 100).toFixed(1) + '%';
  if (r.lod0 > 3000) fail(name + ' LOD0 over 3000');
  if (r.lod1 > 0.4 * r.lod0) fail(name + ' LOD1 over 40% of LOD0');
  rows.push(r);
}
console.table(rows);

for (const f of fs.readdirSync(path.join(lane, 'textures'))) {
  const [w, h] = pngSize(path.join(lane, 'textures', f));
  console.log('texture', f, w + 'x' + h);
  if (w > 1024 || h > 1024) fail(f + ' larger than 1024');
}
// embedded GLB image sizes
for (const f of fs.readdirSync(path.join(lane, 'glb'))) {
  const b = fs.readFileSync(path.join(lane, 'glb', f));
  const jsonLen = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  for (const img of json.images || []) {
    const bv = json.bufferViews[img.bufferView];
    const png = b.subarray(binStart + (bv.byteOffset || 0), binStart + (bv.byteOffset || 0) + bv.byteLength);
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    if (w > 1024 || h > 1024) fail(f + ' embedded image ' + w + 'x' + h);
  }
}
// instancing smoke test
const mats = [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(4, 0, 0)];
const inst = createInstances(THREE, 'wall_solid', 0, mats);
console.log('instancing wall_solid lod0:', inst.length, 'InstancedMesh(es), count', inst[0].count, inst.every(i => i.isInstancedMesh));
const all = build(THREE, {});
console.log('build() default children:', all.children.length);

console.log(fails ? fails + ' FAILURES' : 'ALL CHECKS PASSED');
process.exit(fails ? 1 : 0);
