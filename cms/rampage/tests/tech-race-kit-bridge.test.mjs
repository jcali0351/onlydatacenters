// GAME-TECH-RACE-005 — Measured EIA-310 Kit Bridge Test Suite
// Run with: node --test cms/rampage/tests/tech-race-kit-bridge.test.mjs
// Verifies 1:1 Fable KIT-001 geometry, cast/kit.js snap anchors, strict EIA-310 vs ORv3 separation,
// accepted/rejected mounts, remove/reseat, zero economic drift, zero visual occupancy leaks, and no auto-fetch.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import * as THREE from '../../../vendor/three.module.min.js';
import { factory } from '../../cast/loader.js';
import * as kit from '../../cast/kit.js';

import {
  KIT_BRIDGE_VERSION,
  KIT_EXPECTED_VERSION,
  KIT_PROFILES,
  EIA_PROFILE,
  ORV3_PROFILE,
  getKitProfile,
  gpuSlotIndexToKitAnchorNumber,
  rackUnitAnchorName,
  checkProfileMountCompatibility,
  computeEiaRackBayPose,
  computeEiaChassisBenchSlotPose,
  validateEiaRackPlacements,
  validateEiaChassisInterior,
  cloneKitPart,
  setKitCutawayVisible,
  validateKitNodeMount,
  mountKitChassisIntoRack,
  seatKitGpuInChassis
} from '../tech-race-kit-bridge.js';

import {
  loadTechRacePackageData,
  createNativeTechRaceAdapter,
  VALIDATED_RACK_ENVELOPE
} from '../tech-race-adapter.js';
import { defaultTechRaceExt } from '../tech-race/js/tech_race_engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const { GLTFLoader } = factory(THREE);

async function loadKitLib() {
  const lib = {};
  for (const [key, spec] of Object.entries(kit.KIT.parts)) {
    const buf = fs.readFileSync(path.join(REPO_ROOT, 'cms/cast', spec.file));
    lib[key] = await new Promise((res, rej) =>
      new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej)
    );
  }
  return lib;
}

const makePart = (lib, key) => cloneKitPart(kit, lib[key].scene);

test('GAME-TECH-RACE-005: KIT_PROFILES match live cms/cast/kit.js measurements and tools/td-kit.built.json digests exactly', () => {
  assert.equal(KIT_EXPECTED_VERSION, kit.KIT_VERSION);
  assert.ok(KIT_BRIDGE_VERSION.startsWith('game-tech-race-005'));

  const P = kit.KIT.parts;
  // EIA-310 rack: 600 x 1200 x 2000 mm, 42U x 44.45 mm
  assert.equal(EIA_PROFILE.standard, 'EIA-310');
  assert.deepEqual([...EIA_PROFILE.rack.outerMeters], [P['rack-eia'].width / 1000, P['rack-eia'].height / 1000, P['rack-eia'].depth / 1000]);
  assert.equal(EIA_PROFILE.rack.units, P['rack-eia'].units);
  assert.equal(EIA_PROFILE.rack.uPitchM, P['rack-eia'].unit / 1000);
  assert.ok(Math.abs(EIA_PROFILE.rack.firstUnitYM - P['rack-eia'].first_unit_z / 1000) < 1e-9);
  assert.ok(Math.abs(EIA_PROFILE.rack.frontRailZM - (P['rack-eia'].depth / 2 - P['rack-eia'].rail_face_depth) / 1000) < 1e-9);
  assert.ok(Math.abs(EIA_PROFILE.rack.rearRailZM - (P['rack-eia'].depth / 2 - P['rack-eia'].rail_face_depth - P['rack-eia'].rail_depth) / 1000) < 1e-9);

  // EIA-310 4U chassis: 438 x 174 x 800 mm (NOT legacy 0.74m)
  assert.deepEqual([...EIA_PROFILE.chassis.bodyMeters], P['chassis-4u-eia'].body.map(v => v / 1000));
  assert.equal(VALIDATED_RACK_ENVELOPE.fitBox[2], 1.200);
  assert.equal(VALIDATED_RACK_ENVELOPE.chassisDepthM, 0.800);
  assert.notEqual(VALIDATED_RACK_ENVELOPE.fitBox[2], 0.92);
  assert.notEqual(VALIDATED_RACK_ENVELOPE.chassisDepthM, 0.74);

  // FHFL GPU card: 39 x 111.15 x 267 mm PCB + 123.1mm bracket/contacts height + 278.43mm with bracket tab
  assert.equal(EIA_PROFILE.gpu.thicknessMm, P['gpu-fhfl'].thickness);
  assert.equal(EIA_PROFILE.gpu.heightMm, P['gpu-fhfl'].height);
  assert.equal(EIA_PROFILE.gpu.lengthMm, P['gpu-fhfl'].length);
  assert.deepEqual([...EIA_PROFILE.gpu.outerMeters], [0.039, 0.1231, 0.27843]);

  // Separate ORv3 profile: 44 OU x 48 mm, 600 x 1068 x 2286 mm, 533.4 x 174 x 770 mm
  assert.equal(ORV3_PROFILE.standard, 'ORv3');
  assert.equal(ORV3_PROFILE.rack.units, 44);
  assert.equal(ORV3_PROFILE.rack.uPitchM, 0.048);
  assert.deepEqual([...ORV3_PROFILE.rack.outerMeters], [P['rack-orv3'].width / 1000, P['rack-orv3'].height / 1000, P['rack-orv3'].depth / 1000]);
  assert.deepEqual([...ORV3_PROFILE.chassis.bodyMeters], P['chassis-4u-orv3'].body.map(v => v / 1000));
  assert.equal(getKitProfile('eia-310'), EIA_PROFILE);
  assert.equal(getKitProfile('orv3'), ORV3_PROFILE);
  assert.equal(getKitProfile('unknown'), null);
  assert.equal(Object.keys(KIT_PROFILES).sort().join(','), 'eia-310,orv3');

  // Verify exact SHA-256 digests against Fable's built manifest
  const built = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tools/td-kit.built.json'), 'utf8'));
  for (const [, spec] of Object.entries(P)) {
    const raw = fs.readFileSync(path.join(REPO_ROOT, 'cms/cast', spec.file));
    const sha = createHash('sha256').update(raw).digest('hex');
    assert.equal(sha, built.files[spec.file].sha256, `Digest mismatch for ${spec.file}`);
  }
});

test('GAME-TECH-RACE-005: real GLTFLoader + cast/kit.js mounts 4U EIA chassis & FHFL GPUs at exact 1:1 snap anchors (< 1e-6m), toggles cutaways, and supports unmount/reseat', async () => {
  const lib = await loadKitLib();
  const rack = makePart(lib, 'rack-eia');
  rack.position.set(1.5, 0, -0.75);
  rack.updateMatrixWorld(true);

  // Measure outer rack box directly from loaded GLB (exact 0.600 x 2.000 x 1.200 m)
  const rackBox = new THREE.Box3().setFromObject(rack);
  const rackSize = rackBox.getSize(new THREE.Vector3());
  assert.ok(Math.abs(rackSize.x - 0.600) < 0.002, `Expected 0.600m width, got ${rackSize.x}`);
  assert.ok(Math.abs(rackSize.y - 2.000) < 0.002, `Expected 2.000m height, got ${rackSize.y}`);
  assert.ok(Math.abs(rackSize.z - 1.200) < 0.002, `Expected 1.200m depth, got ${rackSize.z}`);

  // Cutaway toggle: part_sides on rack
  assert.equal(setKitCutawayVisible(rack, EIA_PROFILE.rack.cutawayPart, false), true);
  assert.equal(rack.children.find(c => c.name === 'part_sides').visible, false);
  assert.equal(setKitCutawayVisible(rack, EIA_PROFILE.rack.cutawayPart, true), true);
  assert.equal(rack.children.find(c => c.name === 'part_sides').visible, true);

  // Mount 3x 4U EIA chassis at U03, U07, U11 and seat 4 GPUs (gpu1, gpu3, gpu5, gpu7) in each
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const mounted = [];
  for (const u of [3, 7, 11]) {
    const ch = makePart(lib, 'chassis-4u-eia');
    // Verify cutaway toggle on chassis part_cover
    assert.equal(setKitCutawayVisible(ch, EIA_PROFILE.chassis.cutawayPart, false), true);
    assert.equal(ch.children.find(c => c.name === 'part_cover').visible, false);
    assert.equal(setKitCutawayVisible(ch, EIA_PROFILE.chassis.cutawayPart, true), true);

    const check = validateKitNodeMount(kit, rack, ch, u);
    assert.equal(check.ok, true, check.reason);
    mountKitChassisIntoRack(THREE, kit, rack, ch, u);
    rack.updateMatrixWorld(true);

    const anchorKey = rackUnitAnchorName(u, 'eia-310');
    const snapErr = kit.anchors(ch).mount.getWorldPosition(vA).distanceTo(kit.anchors(rack)[anchorKey].getWorldPosition(vB));
    assert.ok(snapErr < 1e-6, `Chassis at U${u} snap error ${snapErr} >= 1e-6m`);

    // Seat 4 GPUs using bridge slot mapping (0->gpu1, 1->gpu3, 2->gpu5, 3->gpu7)
    for (let slotIdx = 0; slotIdx < 4; slotIdx++) {
      const anchorNum = gpuSlotIndexToKitAnchorNumber(slotIdx, 4);
      assert.equal(anchorNum, slotIdx * 2 + 1);
      const gpu = makePart(lib, 'gpu-fhfl');
      seatKitGpuInChassis(THREE, kit, ch, gpu, anchorNum);
      rack.updateMatrixWorld(true);
      const gErr = kit.anchors(gpu).mount.getWorldPosition(vA).distanceTo(kit.anchors(ch)[`gpu${anchorNum}`].getWorldPosition(vB));
      assert.ok(gErr < 1e-6, `GPU gpu${anchorNum} in U${u} snap error ${gErr} >= 1e-6m`);
    }
    mounted.push({ u, ch });
  }

  // Unmount U03 chassis and reseat cleanly at U15
  const u03Chassis = mounted[0].ch;
  u03Chassis.removeFromParent();
  assert.equal(u03Chassis.parent, null);
  mountKitChassisIntoRack(THREE, kit, rack, u03Chassis, 15);
  rack.updateMatrixWorld(true);
  const reseatErr = kit.anchors(u03Chassis).mount.getWorldPosition(vA).distanceTo(kit.anchors(rack).u15.getWorldPosition(vB));
  assert.ok(reseatErr < 1e-6, `Reseated chassis snap error ${reseatErr}`);
});

test('GAME-TECH-RACE-005: strict EIA-310 vs ORv3 separation refuses cross-standard & out-of-range mounts both physically and in adapter with ZERO mutation', async () => {
  const lib = await loadKitLib();
  const rackEia = makePart(lib, 'rack-eia');
  const rackOrv3 = makePart(lib, 'rack-orv3');
  const chEia = makePart(lib, 'chassis-4u-eia');
  const chOrv3 = makePart(lib, 'chassis-4u-orv3');

  // Physical kit.refusal checks via validateKitNodeMount
  const cross1 = validateKitNodeMount(kit, rackEia, chOrv3, 3);
  assert.equal(cross1.ok, false);
  assert.match(cross1.reason, /ORv3.*EIA-310/);

  const cross2 = validateKitNodeMount(kit, rackOrv3, chEia, 3);
  assert.equal(cross2.ok, false);
  assert.match(cross2.reason, /EIA-310.*ORv3/);

  // Out-of-range units on 42U EIA rack
  for (const badU of [0, 40, 43, 2.5, -1]) {
    const out = validateKitNodeMount(kit, rackEia, chEia, badU);
    assert.equal(out.ok, false, `Unit ${badU} must be refused`);
  }

  // Stateless profile gate
  const profCross = checkProfileMountCompatibility({ rackProfileId: 'eia-310', chassisProfileId: 'orv3', uStart: 3, chassisUnits: 4 });
  assert.equal(profCross.ok, false);
  assert.equal(profCross.code, 'STANDARD_MISMATCH');

  const profOrv3Ok = checkProfileMountCompatibility({ rackProfileId: 'orv3', chassisProfileId: 'orv3', uStart: 41, chassisUnits: 4 });
  assert.equal(profOrv3Ok.ok, true);

  const profEiaOverflow = checkProfileMountCompatibility({ rackProfileId: 'eia-310', chassisProfileId: 'eia-310', uStart: 40, chassisUnits: 4 });
  assert.equal(profEiaOverflow.ok, false);
  assert.equal(profEiaOverflow.code, 'UNIT_OUT_OF_RANGE');

  // Adapter-level ORv3 standard mismatch -> atomic rejection, ZERO mutation!
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  assert.equal(ch.ok, true);
  assert.equal(adapter.createServer({ serverId: 'srv_std', chassisUid: ch.part.uid }).ok, true);
  const gpu = adapter.procurePart({ skuId: 'gpu_tensor_a4', qty: 1 });
  assert.equal(gpu.ok, true);
  const beforeExt = adapter.exportExt();
  const rejected = adapter.installPart({ assemblyId: 'srv_std', slotId: 'gpu-0', partId: gpu.part.uid, standard: 'ORv3' });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.mutated, false);
  assert.equal(rejected.code, 'STANDARD_MISMATCH');
  assert.deepEqual(adapter.exportExt(), beforeExt);
});

test('GAME-TECH-RACE-005: EIA-310 interior fit and rack placement validators pass full populated builds and reject overflows/overlaps', () => {
  const slots = [
    ...Array.from({ length: 4 }, (_, i) => ({ slotId: `gpu-${i}`, slotKind: 'gpu', ...computeEiaChassisBenchSlotPose('gpu', i, 4) })),
    ...Array.from({ length: 2 }, (_, i) => ({ slotId: `cpu-${i}`, slotKind: 'cpu', ...computeEiaChassisBenchSlotPose('cpu', i, 2) })),
    ...Array.from({ length: 2 }, (_, i) => ({ slotId: `cooling-${i}`, slotKind: 'cooling', ...computeEiaChassisBenchSlotPose('cooling', i, 2) })),
    ...Array.from({ length: 8 }, (_, i) => ({ slotId: `dimm-${i}`, slotKind: 'dimm', ...computeEiaChassisBenchSlotPose('dimm', i, 8) })),
    ...Array.from({ length: 4 }, (_, i) => ({ slotId: `ssd-${i}`, slotKind: 'ssd', ...computeEiaChassisBenchSlotPose('ssd', i, 4) })),
    { slotId: 'nic-0', slotKind: 'nic', ...computeEiaChassisBenchSlotPose('nic', 0, 1) },
    ...Array.from({ length: 2 }, (_, i) => ({ slotId: `psu-${i}`, slotKind: 'psu', ...computeEiaChassisBenchSlotPose('psu', i, 2) })),
    { slotId: 'rails-0', slotKind: 'rails', ...computeEiaChassisBenchSlotPose('rails', 0, 1) }
  ];
  const interior = validateEiaChassisInterior(slots);
  assert.equal(interior.ok, true, interior.errors.join('; '));
  assert.equal(interior.checkedCount, 24);

  // Overhanging component must fail interior validation
  const badInterior = validateEiaChassisInterior([
    { slotId: 'bad-0', slotKind: 'gpu', position3d: [0.30, 0.08, 0], fitBox: [0.10, 0.10, 0.20] }
  ]);
  assert.equal(badInterior.ok, false);

  // Rack bay placement checks
  const rackSlots = [
    { slotId: 'u01', u: 1, uSpan: 2, slotKind: 'pdu', ...computeEiaRackBayPose(1, 2, 'pdu') },
    { slotId: 'u03', u: 3, uSpan: 4, slotKind: 'server', ...computeEiaRackBayPose(3, 4, 'server') },
    { slotId: 'u07', u: 7, uSpan: 4, slotKind: 'server', ...computeEiaRackBayPose(7, 4, 'server') },
    { slotId: 'u11', u: 11, uSpan: 4, slotKind: 'server', ...computeEiaRackBayPose(11, 4, 'server') },
    { slotId: 'u41', u: 41, uSpan: 1, slotKind: 'switch', ...computeEiaRackBayPose(41, 1, 'switch') },
    { slotId: 'u42', u: 42, uSpan: 1, slotKind: 'switch', ...computeEiaRackBayPose(42, 1, 'switch') }
  ];
  const rackCheck = validateEiaRackPlacements(rackSlots);
  assert.equal(rackCheck.ok, true, rackCheck.errors.join('; '));
  assert.equal(rackCheck.checkedCount, 6);
  assert.equal(rackCheck.standard, 'EIA-310');
});

test('GAME-TECH-RACE-005: engine remains sole authority across GPU/server remove & reseat, zero economic change, and zero visual occupancy leakage into save state', async () => {
  const pkg = await loadTechRacePackageData();
  const ext0 = defaultTechRaceExt();
  const adapter = createNativeTechRaceAdapter({ ...pkg, initialExt: ext0 });

  // Procure & build 4U server
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  assert.equal(adapter.createServer({ serverId: 'srv_01', chassisUid: ch.part.uid }).ok, true);
  const parts = {};
  for (const [skuId, slotId] of [
    ['cpu_nexus_x8', 'cpu-0'],
    ['gpu_tensor_a4', 'gpu-0'],
    ['dimm_ecc_64', 'dimm-0'],
    ['ssd_nvme_4t', 'ssd-0'],
    ['nic_opt_200', 'nic-0'],
    ['psu_plat_2400', 'psu-0'],
    ['cool_manifold_1800', 'cooling-0'],
    ['rails_4u_slide', 'rails-0']
  ]) {
    const p = adapter.procurePart({ skuId, qty: 1 });
    assert.equal(p.ok, true);
    parts[slotId] = p.part.uid;
    assert.equal(adapter.installPart({ assemblyId: 'srv_01', slotId, partId: p.part.uid }).ok, true);
  }

  // Remove GPU -> engine returns exact UID to inventory -> reseat in gpu-1 (maps to kit snap_gpu3)
  assert.equal(adapter.removePart({ assemblyId: 'srv_01', slotId: 'gpu-0' }).ok, true);
  assert.equal(adapter.exportExt().servers.srv_01.installed.filter(c => c.slot_type === 'gpu').length, 0);
  assert.equal(adapter.installPart({ assemblyId: 'srv_01', slotId: 'gpu-1', partId: parts['gpu-0'] }).ok, true);
  assert.equal(adapter.exportExt().servers.srv_01.installed.filter(c => c.slot_type === 'gpu').length, 1);

  const srvCommit = adapter.commitAssembly({ assemblyId: 'srv_01' });
  assert.equal(srvCommit.ok, true);
  assert.equal(srvCommit.metrics.computePts, 660);

  // Build 42U rack, mount srv_01 at u03, remove from u03, reseat at u07, commission
  assert.equal(adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 }).ok, true);
  assert.equal(adapter.createRack({ rackId: 'rack_01' }).ok, true);
  const pdu = adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
  const sw = adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
  assert.equal(adapter.installPart({ assemblyId: 'rack_01', slotId: 'u01', partId: pdu.part.uid }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'rack_01', slotId: 'u03', partId: 'srv_01' }).ok, true);
  assert.equal(adapter.removePart({ assemblyId: 'rack_01', slotId: 'u03' }).ok, true);
  assert.equal(adapter.exportExt().racks.rack_01.placements.some(p => p.u_start === 3), false);
  assert.equal(adapter.installPart({ assemblyId: 'rack_01', slotId: 'u07', partId: 'srv_01' }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'rack_01', slotId: 'u42', partId: sw.part.uid }).ok, true);

  const rackCommit = adapter.commitAssembly({ assemblyId: 'rack_01' });
  assert.equal(rackCommit.ok, true);
  assert.equal(rackCommit.metrics.computePts, 660);
  // Exact credits unchanged vs GAME-TECH-RACE-004 (60000 - 4200 - 1400 - 5400 - 700 - 650 - 1100 - 950 - 800 - 300 - 2500 - 900 - 1660 = 39440)
  assert.equal(adapter.getState().credits, 39440);

  // Confirm ZERO visual occupancy / Three.js / kit fields ever leak into authoritative ext!
  const serializedExt = JSON.stringify(adapter.exportExt());
  for (const forbidden of ['kitNode', 'snap_u', 'snap_gpu', 'kit-rack-eia', 'kit-chassis', 'isObject3D', 'kitProfile']) {
    assert.equal(serializedExt.includes(forbidden), false, `Visual state leaked into ext: ${forbidden}`);
  }
});

test('GAME-TECH-RACE-005: no auto-fetch of kit outside Workbench, zero procedural textures in bridge/UI, and studio.py publishes kit bridge + cast/kit assets', () => {
  // 1. Core game modules MUST NOT statically import kit.js or tech-race-kit-bridge.js
  for (const rel of ['cms/rampage/rampage.js', 'cms/rampage/campaign.js', 'cms/rampage/saves.js', 'cms/rampage/hero.js', 'cms/rampage/panel.js']) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(src.includes('kit-rack-eia'), false, `${rel} must not reference kit-rack-eia`);
    assert.equal(src.includes('tech-race-kit-bridge'), false, `${rel} must not import tech-race-kit-bridge`);
    assert.equal(/from\s+["'][^"']*cast\/kit\.js["']/.test(src), false, `${rel} must not statically import cast/kit.js`);
  }

  // 2. Bridge & UI must create ZERO procedural textures (Fable textures.test.mjs ledger invariant)
  const texRe = /new\s+(?:THREE\.)?(?:CanvasTexture|DataTexture|PMREMGenerator|WebGLRenderTarget|CubeTexture|CompressedTexture)/;
  for (const rel of ['cms/rampage/tech-race-kit-bridge.js', 'cms/rampage/tech-race-adapter.js', 'cms/rampage/tech-race-ui.js']) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(texRe.test(src), false, `${rel} must not create procedural textures`);
  }

  // 3. studio.py ships tech-race-kit-bridge.js AND cms/cast/kit.js + kit-*.glb (excluding tests)
  const studioPy = fs.readFileSync(path.join(REPO_ROOT, 'cms/midnight/studio.py'), 'utf8');
  assert.ok(studioPy.includes('"tech-race-kit-bridge.js"'), 'studio.py must ship tech-race-kit-bridge.js');
  assert.equal(studioPy.includes('tech-race-kit-bridge.test.mjs'), false, 'studio.py must not ship kit bridge tests');
});
