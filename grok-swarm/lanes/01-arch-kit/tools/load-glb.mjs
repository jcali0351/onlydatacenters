globalThis.self = globalThis;
// Loads every GLB with three's GLTFLoader (same revision) to confirm they parse as real glTF.
import fs from 'node:fs';
import * as THREE from '../../../live/three.module.min.js';
const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
const loader = new GLTFLoader();
let bad = 0;
for (const f of fs.readdirSync('glb').sort()) {
  const b = fs.readFileSync('glb/' + f);
  const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  try {
    const g = await loader.parseAsync(ab, '');
    let tris = 0, meshes = 0, uv = true;
    g.scene.traverse(o => { if (o.isMesh) { meshes++; tris += o.geometry.index.count / 3; if (!o.geometry.attributes.uv) uv = false; } });
    const bb = new THREE.Box3().setFromObject(g.scene);
    console.log(f.padEnd(26), 'meshes', meshes, 'tris', tris, 'uv', uv, 'y', bb.min.y.toFixed(2), '..', bb.max.y.toFixed(2));
  } catch (e) { bad++; console.log('FAIL', f, e.message); }
}
console.log(bad ? bad + ' failed' : 'all GLBs loaded with GLTFLoader');
