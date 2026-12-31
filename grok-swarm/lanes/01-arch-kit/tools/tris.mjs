import * as THREE from '../../../live/three.module.min.js';
import { PIECE_NAMES, buildPiece, countTris } from '../arch-kit.js';
for (const n of PIECE_NAMES) {
  const a = buildPiece(THREE, n, { lod: 0 }), b = buildPiece(THREE, n, { lod: 1 });
  const ta = countTris(a), tb = countTris(b);
  const bb = new THREE.Box3().setFromObject(a); const s = bb.getSize(new THREE.Vector3());
  console.log(n.padEnd(14), ta, tb, (tb / ta * 100).toFixed(0) + '%', 'bbox', bb.min.toArray().map(v=>v.toFixed(2)).join(','), '->', bb.max.toArray().map(v=>v.toFixed(2)).join(','), 'meshes', a.children.length);
}
