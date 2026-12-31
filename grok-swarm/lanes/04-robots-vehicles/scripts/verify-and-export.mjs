#!/usr/bin/env node
// Verifies all 6 Lane 4 build(THREE, opts) modules against live/three.module.min.js,
// checks mobile tri budgets & pivot hierarchies, exports binary glTF 2.0 (.glb) files,
// and dumps world-space geometry for Python PIL concept-sheet & preview rendering.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "../../../live/three.module.min.js";
import { ASSETS } from "../modules/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANE_DIR = path.resolve(__dirname, "..");
const GLB_DIR = path.join(LANE_DIR, "glb");

function countTriangles(obj) {
  let tris = 0;
  let meshes = 0;
  obj.traverse(n => {
    if (n.isMesh && n.geometry) {
      meshes++;
      const g = n.geometry;
      if (g.index) {
        tris += g.index.count / 3;
      } else if (g.attributes.position) {
        tris += g.attributes.position.count / 3;
      }
    }
  });
  return { tris: Math.round(tris), meshes };
}

// Minimal, spec-compliant binary glTF 2.0 (.glb) exporter for Three.js Groups
// Preserves full node/pivot hierarchy, transforms, positions, normals, indices, and MeshStandardMaterial PBR.
function exportGroupToGLB(rootGroup) {
  rootGroup.updateMatrixWorld(true);

  const nodes = [];
  const meshes = [];
  const materials = [];
  const matMap = new Map();
  const bufferViews = [];
  const accessors = [];
  const binChunks = [];
  let binByteLength = 0;

  function pad4(buf) {
    const rem = buf.byteLength % 4;
    if (rem === 0) return buf;
    const out = Buffer.alloc(buf.byteLength + (4 - rem));
    buf.copy(out);
    return out;
  }

  function addBufferView(typedArray, target) {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const padded = pad4(raw);
    const bvIndex = bufferViews.length;
    const bv = {
      buffer: 0,
      byteOffset: binByteLength,
      byteLength: raw.byteLength
    };
    if (target) bv.target = target;
    bufferViews.push(bv);
    binChunks.push(padded);
    binByteLength += padded.byteLength;
    return bvIndex;
  }

  function getMaterialIndex(mat) {
    if (matMap.has(mat)) return matMap.get(mat);
    const idx = materials.length;
    const col = mat.color || new THREE.Color(0xffffff);
    const em = mat.emissive || new THREE.Color(0x000000);
    const emInt = mat.emissiveIntensity ?? 1.0;
    const gltfMat = {
      name: mat.name || `mat_${idx}`,
      pbrMetallicRoughness: {
        baseColorFactor: [col.r, col.g, col.b, mat.opacity ?? 1.0],
        metallicFactor: mat.metalness ?? 0.0,
        roughnessFactor: mat.roughness ?? 0.5
      }
    };
    if (em.r > 0 || em.g > 0 || em.b > 0) {
      gltfMat.emissiveFactor = [
        Math.min(1, em.r * emInt),
        Math.min(1, em.g * emInt),
        Math.min(1, em.b * emInt)
      ];
    }
    materials.push(gltfMat);
    matMap.set(mat, idx);
    return idx;
  }

  function addMesh(meshObj) {
    const g = meshObj.geometry;
    const posAttr = g.attributes.position;
    const normAttr = g.attributes.normal;
    const posArr = new Float32Array(posAttr.count * 3);
    const minP = [Infinity, Infinity, Infinity];
    const maxP = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      posArr[i * 3] = x; posArr[i * 3 + 1] = y; posArr[i * 3 + 2] = z;
      if (x < minP[0]) minP[0] = x; if (y < minP[1]) minP[1] = y; if (z < minP[2]) minP[2] = z;
      if (x > maxP[0]) maxP[0] = x; if (y > maxP[1]) maxP[1] = y; if (z > maxP[2]) maxP[2] = z;
    }
    const posBV = addBufferView(posArr, 34962);
    const posAcc = accessors.length;
    accessors.push({
      bufferView: posBV, componentType: 5126, count: posAttr.count, type: "VEC3", min: minP, max: maxP
    });

    const attrs = { POSITION: posAcc };
    if (normAttr) {
      const normArr = new Float32Array(normAttr.count * 3);
      for (let i = 0; i < normAttr.count; i++) {
        normArr[i * 3] = normAttr.getX(i);
        normArr[i * 3 + 1] = normAttr.getY(i);
        normArr[i * 3 + 2] = normAttr.getZ(i);
      }
      const normBV = addBufferView(normArr, 34962);
      const normAcc = accessors.length;
      accessors.push({ bufferView: normBV, componentType: 5126, count: normAttr.count, type: "VEC3" });
      attrs.NORMAL = normAcc;
    }

    const prim = { attributes: attrs, material: getMaterialIndex(meshObj.material) };
    if (g.index) {
      const idxCount = g.index.count;
      const use32 = posAttr.count > 65535;
      const idxArr = use32 ? new Uint32Array(idxCount) : new Uint16Array(idxCount);
      for (let i = 0; i < idxCount; i++) idxArr[i] = g.index.getX(i);
      const idxBV = addBufferView(idxArr, 34963);
      const idxAcc = accessors.length;
      accessors.push({ bufferView: idxBV, componentType: use32 ? 5125 : 5123, count: idxCount, type: "SCALAR" });
      prim.indices = idxAcc;
    }

    const meshIdx = meshes.length;
    meshes.push({ name: meshObj.name || `mesh_${meshIdx}`, primitives: [prim] });
    return meshIdx;
  }

  function visit(obj) {
    const nodeIdx = nodes.length;
    const node = { name: obj.name || `node_${nodeIdx}` };
    if (obj.position.x !== 0 || obj.position.y !== 0 || obj.position.z !== 0) {
      node.translation = [obj.position.x, obj.position.y, obj.position.z];
    }
    if (obj.quaternion.x !== 0 || obj.quaternion.y !== 0 || obj.quaternion.z !== 0 || obj.quaternion.w !== 1) {
      node.rotation = [obj.quaternion.x, obj.quaternion.y, obj.quaternion.z, obj.quaternion.w];
    }
    if (obj.scale.x !== 1 || obj.scale.y !== 1 || obj.scale.z !== 1) {
      node.scale = [obj.scale.x, obj.scale.y, obj.scale.z];
    }
    if (obj.isMesh && obj.geometry) {
      node.mesh = addMesh(obj);
    }
    nodes.push(node);

    if (obj.children && obj.children.length > 0) {
      node.children = [];
      for (const ch of obj.children) {
        node.children.push(visit(ch));
      }
    }
    return nodeIdx;
  }

  const rootNodeIdx = visit(rootGroup);

  const gltf = {
    asset: { version: "2.0", generator: "Total-Demolition-Lane4-Exporter" },
    scene: 0,
    scenes: [{ name: rootGroup.name || "Scene", nodes: [rootNodeIdx] }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binByteLength }]
  };

  const jsonStr = JSON.stringify(gltf);
  let jsonBuf = Buffer.from(jsonStr, "utf8");
  const jsonPad = (4 - (jsonBuf.byteLength % 4)) % 4;
  if (jsonPad > 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  }
  const binBuf = Buffer.concat(binChunks);

  const totalLen = 12 + 8 + jsonBuf.byteLength + 8 + binBuf.byteLength;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // "glTF"
  header.writeUInt32LE(2, 4);          // version 2
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.byteLength, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // "JSON"

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.byteLength, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // "BIN\0"

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
}

function extractRenderData(group, meta, triLod0, triLod1) {
  group.updateMatrixWorld(true);
  const tris = [];
  const v = new THREE.Vector3();
  const bbox = new THREE.Box3().setFromObject(group);

  group.traverse(n => {
    if (!n.isMesh || !n.geometry) return;
    const g = n.geometry;
    const pos = g.attributes.position;
    const mat = n.material;
    const col = mat.color || new THREE.Color(0xcccccc);
    const em = mat.emissive || new THREE.Color(0x000000);
    const isEmissive = (em.r + em.g + em.b) > 0.05;
    const rgb = [
      Math.round(col.r * 255),
      Math.round(col.g * 255),
      Math.round(col.b * 255)
    ];

    const getPt = idx => {
      v.set(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).applyMatrix4(n.matrixWorld);
      return [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
    };

    if (g.index) {
      for (let i = 0; i < g.index.count; i += 3) {
        tris.push([
          getPt(g.index.getX(i)),
          getPt(g.index.getX(i + 1)),
          getPt(g.index.getX(i + 2)),
          rgb,
          isEmissive ? 1 : 0
        ]);
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        tris.push([getPt(i), getPt(i + 1), getPt(i + 2), rgb, isEmissive ? 1 : 0]);
      }
    }
  });

  const pivotPositions = {};
  for (const [pname, pobj] of Object.entries(group.userData.pivots)) {
    pobj.getWorldPosition(v);
    pivotPositions[pname] = [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
  }

  return {
    meta,
    triLod0,
    triLod1,
    bboxMin: [+bbox.min.x.toFixed(3), +bbox.min.y.toFixed(3), +bbox.min.z.toFixed(3)],
    bboxMax: [+bbox.max.x.toFixed(3), +bbox.max.y.toFixed(3), +bbox.max.z.toFixed(3)],
    pivots: pivotPositions,
    palette: group.userData.palette,
    tris
  };
}

let allPass = true;
const summary = [];
const renderDump = [];

for (const mod of ASSETS) {
  const g0 = mod.build(THREE, { lod: 0 });
  const g1 = mod.build(THREE, { lod: 1 });
  // Test color override
  const gColor = mod.build(THREE, { lod: 0, colors: { primary: 0x2288ff } });

  const c0 = countTriangles(g0);
  const c1 = countTriangles(g1);
  const ratio = c1.tris / c0.tris;

  // Verify pivots
  const missingPivots = mod.META.pivots.filter(p => !g0.userData.pivots[p] || !g0.getObjectByName(p));
  const missingPivots1 = mod.META.pivots.filter(p => !g1.userData.pivots[p] || !g1.getObjectByName(p));

  const passLod0 = c0.tris <= 3000;
  const passLod1 = ratio <= 0.40;
  const passPivots = missingPivots.length === 0 && missingPivots1.length === 0;
  const ok = passLod0 && passLod1 && passPivots;
  if (!ok) allPass = false;

  // Export GLBs
  const glb0 = exportGroupToGLB(g0);
  const glb1 = exportGroupToGLB(g1);
  const glb0Path = path.join(GLB_DIR, `${mod.META.id}.glb`);
  const glb1Path = path.join(GLB_DIR, `${mod.META.id}-lod1.glb`);
  fs.writeFileSync(glb0Path, glb0);
  fs.writeFileSync(glb1Path, glb1);

  summary.push({
    id: mod.META.id,
    name: mod.META.name,
    lod0Tris: c0.tris,
    lod1Tris: c1.tris,
    lod1Pct: +(ratio * 100).toFixed(1),
    pivots: mod.META.pivots.length,
    missingPivots,
    glb0Bytes: glb0.byteLength,
    glb1Bytes: glb1.byteLength,
    status: ok ? "PASS" : "FAIL"
  });

  renderDump.push(extractRenderData(g0, mod.META, c0.tris, c1.tris));
}

fs.writeFileSync(path.join(__dirname, "_render_data.json"), JSON.stringify(renderDump));
console.table(summary);
console.log("ALL_BUDGETS_PASS:", allPass);
if (!allPass) process.exitCode = 1;
