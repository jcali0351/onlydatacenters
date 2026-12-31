// Exports one GLB per piece per LOD using three's GLTFExporter (three 0.160.0, same revision as live/).
// Node has no DOM canvas, so @napi-rs/canvas provides canvas/ImageData for texture embedding.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import canvasPkg from '@napi-rs/canvas';
import * as THREE from '../../../live/three.module.min.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) { blob.arrayBuffer().then(b => { this.result = b; this.onloadend && this.onloadend({ target: this }); }); }
    readAsDataURL(blob) { blob.arrayBuffer().then(b => { this.result = 'data:' + blob.type + ';base64,' + Buffer.from(b).toString('base64'); this.onloadend && this.onloadend({ target: this }); }); }
  };
}
globalThis.ImageData = canvasPkg.ImageData;
globalThis.document = { createElement: (t) => { if (t === 'canvas') return canvasPkg.createCanvas(1, 1); throw new Error('unsupported element ' + t); } };
const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
const kit = await import('../arch-kit.js');

const here = path.dirname(fileURLToPath(import.meta.url));
const lane = path.resolve(here, '..');
const outDir = path.join(lane, 'glb');
const texDir = path.join(lane, 'textures');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(texDir, { recursive: true });

// 1) write texture PNGs
const textures = {};
for (const kind of Object.keys(kit.TEXTURES)) {
  const { size, data } = kit.texturePixels(kind);
  const cv = canvasPkg.createCanvas(size, size);
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
  fs.writeFileSync(path.join(texDir, kind + '.png'), cv.toBuffer('image/png'));
  const tex = new THREE.Texture(cv);
  tex.flipY = false; // glTF UV convention; DataTexture/CanvasTexture in three default flipY true for canvas, exporter handles flipY flag
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.name = 'ak_' + kind;
  tex.needsUpdate = true;
  textures[kind] = tex;
}

// 2) export GLBs
const report = [];
for (const name of kit.PIECE_NAMES) {
  for (const lod of [0, 1]) {
    const g = kit.buildPiece(THREE, name, { lod, textures });
    g.name = name + '_lod' + lod;
    const exporter = new GLTFExporter();
    const buf = await exporter.parseAsync(g, { binary: true, onlyVisible: true });
    const file = path.join(outDir, name + '_lod' + lod + '.glb');
    fs.writeFileSync(file, Buffer.from(buf));
    report.push({ file: path.relative(lane, file), bytes: buf.byteLength, tris: kit.countTris(g) });
  }
}
console.table(report);
