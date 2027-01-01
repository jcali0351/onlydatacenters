// GAME-TECH-RACE-004 — Authoritative Native Adapter, Campaign Store/Hydrate & Gemini 001B/001C/002/001E/002C Test Suite
// Run with: node --test cms/rampage/tests/tech-race-adapter.test.mjs
// Zero synthetic fixtures; tests verbatim Gemini packages + real campaign.js + real saves.js + real gear.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as gearRules from '../gear.js';
import { createCampaign, startingSite } from '../campaign.js';
import { createSaves, CURRENT, SLOT } from '../saves.js';
import {
  loadTechRacePackageData,
  createNativeTechRaceAdapter,
  validateRackAssetAnchors,
  computeValidatedRackSlotPose,
  VALIDATED_RACK_ENVELOPE,
  UPSTREAM_RESET_STATUS
} from '../tech-race-adapter.js';
import {
  loadTechRaceFromCheckpoint,
  writeTechRaceToCheckpoint,
  preserveTechRaceOnSiteSave,
  loadFromPortableExport,
  writeToPortableExport,
  PORTABLE_KIND,
  PORTABLE_VERSION
} from '../tech-race/js/checkpoint_v2_adapter_v4.mjs';
import { claimContractReward } from '../tech-race/js/contract_rewards_v3.mjs';
import { defaultTechRaceExt, addPart } from '../tech-race/js/tech_race_engine.mjs';
import { validateEngineAdapter, validateAssetRegistry } from '../tech-race-ui.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

// Minimal THREE + DOM shim strictly for exercising the REAL createCampaign() from cms/rampage/campaign.js in Node.
function createRealCampaignHarness({ storage, initialSite = null, initialCharacter = null } = {}) {
  const map = storage || new Map();
  const box = {
    writes: 0,
    getItem: k => map.get(k) ?? null,
    setItem(k, v) { this.writes++; map.set(k, String(v)); },
    removeItem: k => map.delete(k)
  };
  if (initialSite !== null || initialCharacter !== null) {
    map.set(CURRENT, JSON.stringify([
      initialSite ? JSON.stringify(initialSite) : null,
      initialCharacter ? JSON.stringify(initialCharacter) : null
    ]));
  }
  const saves = createSaves({ storage: box, rules: gearRules, startingSite });
  const gear = gearRules.createGear({ storage: saves.character });
  if (initialCharacter) {
    gear.recall();
  } else {
    gear.take(gear.make({ kind: 'helmet', l: 2, r: 1 }));
    gear.gain(120);
  }

  // Minimal DOM + THREE stubs required by createCampaign's 3D scene setup (does NOT alter save/hydrate logic)
  const prevDoc = globalThis.document;
  const prevImg = globalThis.Image;
  const mkNode = tag => ({
    tagName: String(tag || 'div').toUpperCase(),
    id: '',
    hidden: false,
    textContent: '',
    innerHTML: '',
    style: { setProperty() {} },
    dataset: {},
    classList: { toggle() {}, add() {} },
    children: [],
    setAttribute() {},
    addEventListener() {},
    querySelectorAll: () => [],
    append(...xs) { this.children.push(...xs); },
    replaceChildren(...xs) { this.children = xs; },
    getContext: () => ({
      beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
      fillRect() {}, fillText() {}, drawImage() {}
    })
  });
  const hud = mkNode('div');
  const nodes = { hud, score: mkNode('span'), sub: mkNode('span'), combo: mkNode('span'), clock: mkNode('span'), goal: mkNode('span'), up: mkNode('div'), gun: mkNode('span'), ammo: mkNode('span') };
  globalThis.document = { createElement: tag => mkNode(tag) };
  globalThis.Image = class { constructor() { this.src = ''; this.complete = false; } };

  class Vec3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { return this.set(v.x, v.y, v.z); }
    clone() { return new Vec3(this.x, this.y, this.z); }
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    length() { return Math.hypot(this.x, this.y, this.z); }
    divideScalar(s) { this.x /= s; this.y /= s; this.z /= s; return this; }
    addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
    applyAxisAngle() { return this; }
  }
  class Obj3D {
    constructor() {
      this.position = new Vec3();
      this.rotation = new Vec3();
      this.scale = { setScalar() {} };
      this.children = [];
      this.visible = true;
    }
    add(...xs) { this.children.push(...xs); }
    remove(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); }
    traverse(fn) { fn(this); this.children.forEach(c => c.traverse?.(fn)); }
  }
  class Geo { rotateX() { return this; } }
  const THREE = {
    Vector3: Vec3,
    Group: Obj3D,
    Mesh: class extends Obj3D { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true; } },
    Sprite: class extends Obj3D { constructor(m) { super(); this.material = m; } },
    BoxGeometry: Geo,
    CylinderGeometry: Geo,
    TorusGeometry: Geo,
    SphereGeometry: Geo,
    PlaneGeometry: Geo,
    ExtrudeGeometry: Geo,
    Shape: class { moveTo() {} lineTo() {} quadraticCurveTo() {} },
    MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); } },
    MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); this.color = { set() {} }; } },
    SpriteMaterial: class { constructor(o) { Object.assign(this, o); } },
    CanvasTexture: class { constructor() { this.needsUpdate = false; } },
    SRGBColorSpace: 'srgb'
  };

  const campaign = createCampaign({
    squads: () => [],
    crowd: 10,
    THREE,
    scene: new Obj3D(),
    cam: { position: new Vec3(), getWorldDirection: v => v.set(0, 0, -1) },
    hand: new Obj3D(),
    touch: false,
    $: id => nodes[id] || mkNode('div'),
    man: { x: 0, z: 0 },
    C: [],
    S: [],
    foes: [],
    place() {},
    solid: () => false,
    spawn: () => null,
    hurtFoe() {},
    BLOW: {},
    explode() {},
    puff() {},
    sparks() {},
    dust() {},
    sound() {},
    say() {},
    label() {},
    money: n => `$${Math.round(n)}`,
    trace() {},
    col: () => false,
    rayChunks: () => ({ i: -1 }),
    load: () => Promise.resolve({ scene: new Obj3D() }),
    gear,
    saves,
    bonus: () => ({ special: new Set(), build: 0, unit: 0, wall: 0, cash: 0, plant: 0, dense: 0, pay: 0, warn: 0, srange: 0, srate: 0, sentry: 0, reach: 0, repair: 0, rise: 0 }),
    driving: () => false,
    roleChanged() {},
    dirty() {}
  });

  const cleanup = () => {
    globalThis.document = prevDoc;
    globalThis.Image = prevImg;
  };
  return { map, box, saves, gear, campaign, cleanup };
}

// Helper: populate and commission a full 4U server via real adapter methods (using real Gemini rules)
function buildServerViaAdapter(adapter, serverId, rarity = 'common') {
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1, rarity });
  assert.equal(ch.ok, true, ch.message);
  const srv = adapter.createServer({ serverId, chassisUid: ch.part.uid });
  assert.equal(srv.ok, true, srv.message);
  const needed = [
    ['cpu_nexus_x8', 'cpu-0'],
    ['gpu_tensor_a4', 'gpu-0'],
    ['dimm_ecc_64', 'dimm-0'],
    ['ssd_nvme_4t', 'ssd-0'],
    ['nic_opt_200', 'nic-0'],
    ['psu_plat_2400', 'psu-0'],
    ['cool_manifold_1800', 'cooling-0'],
    ['rails_4u_slide', 'rails-0']
  ];
  for (const [skuId, slotId] of needed) {
    const p = adapter.procurePart({ skuId, qty: 1, rarity });
    assert.equal(p.ok, true, `Failed procuring ${skuId}: ${p.message}`);
    const ins = adapter.installPart({ assemblyId: serverId, slotId, partId: p.part.uid });
    assert.equal(ins.ok, true, `Failed installing ${skuId} in ${slotId}: ${ins.message}`);
  }
  const commit = adapter.commitAssembly({ assemblyId: serverId });
  assert.equal(commit.ok, true, `Failed committing ${serverId}: ${commit.message}`);
  return commit;
}

test('GAME-TECH-RACE-004: satisfies full TECH_RACE_UI_CONTRACT, 001C GLB rebind, and on-disk verified GLB files + anchors', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);

  // All 8 required methods present
  const engineCheck = validateEngineAdapter(adapter);
  assert.equal(engineCheck.ok, true, engineCheck.errors.join('; '));

  // All assets valid & point to REAL existing repo GLB files on disk (no invented Meshy rack!)
  const assetCheck = validateAssetRegistry(adapter.assets);
  assert.equal(assetCheck.ok, true, assetCheck.errors.join('; '));
  for (const [key, entry] of Object.entries(adapter.assets)) {
    const rel = entry.glbUrl.startsWith('/static/')
      ? entry.glbUrl.slice(1)
      : path.join('cms', entry.glbUrl);
    const abs = path.join(REPO_ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `Verified GLB missing on disk for ${key}: ${abs}`);
    assert.ok(fs.statSync(abs).size > 1000, `GLB file too small for ${key}: ${abs}`);
    if (entry.fallbackGlbUrl) {
      const fbAbs = path.join(REPO_ROOT, 'cms', entry.fallbackGlbUrl);
      assert.equal(fs.existsSync(fbAbs), true, `Fallback GLB missing on disk for ${key}: ${fbAbs}`);
    }
  }

  // 001C rack rebinding + 005 Fable KIT-001 measured EIA-310 primary with legacy fallback
  const rackItem = adapter.catalog.items.find(i => i.id === 'rack_42u_frame');
  assert.equal(rackItem.asset_id, 'asset_rack_42u_existing');
  assert.equal(adapter.assets.rack.source, 'cms/cast/kit-rack-eia.glb');
  assert.equal(adapter.assets.rack.fallbackSource, 'cms/cast/rack.glb');
  assert.equal(adapter.assets.ai_server.source, 'cms/cast/kit-chassis-4u-eia.glb');
  assert.equal(adapter.assets.gpu.source, 'cms/cast/kit-gpu-fhfl.glb');
  assert.deepEqual([...VALIDATED_RACK_ENVELOPE.fitBox], [0.600, 2.000, 1.200]);
  assert.equal(VALIDATED_RACK_ENVELOPE.chassisDepthM, 0.800);

  // Authoritative state flag (NOT synthetic fixture)
  const st = adapter.getState();
  assert.equal(st.authoritative, true);
  assert.equal(st.credits, 60000);
  assert.equal(st.contracts.length, 12);
  assert.equal(st.procurement.length, 13);

  // 001C/005 rack anchor validation gate: 2x 4U chassis + 1U switch + 2U PDU fit inside 42U 1U=0.04445m measured EIA envelope with flush front bezel
  const validAnchors = validateRackAssetAnchors([
    { slotId: 'u01', u: 1, uSpan: 2, kind: 'pdu', ...computeValidatedRackSlotPose(1, 2, 'pdu') },
    { slotId: 'u03', u: 3, uSpan: 4, kind: 'server', ...computeValidatedRackSlotPose(3, 4, 'server') },
    { slotId: 'u07', u: 7, uSpan: 4, kind: 'server', ...computeValidatedRackSlotPose(7, 4, 'server') },
    { slotId: 'u42', u: 42, uSpan: 1, kind: 'switch', ...computeValidatedRackSlotPose(42, 1, 'switch') }
  ]);
  assert.equal(validAnchors.ok, true, validAnchors.errors.join('; '));
  assert.equal(validAnchors.checkedCount, 4);
  assert.equal(validAnchors.uPitchM, 0.04445);
  assert.equal(VALIDATED_RACK_ENVELOPE.headerBottomY <= VALIDATED_RACK_ENVELOPE.fitBox[1], true);

  // Overlapping or misaligned faux mounts MUST be rejected by anchor validator!
  const collidingAnchors = validateRackAssetAnchors([
    { slotId: 'u03', u: 3, uSpan: 4, kind: 'server', ...computeValidatedRackSlotPose(3, 4, 'server') },
    { slotId: 'u05', u: 5, uSpan: 4, kind: 'server', ...computeValidatedRackSlotPose(5, 4, 'server') }
  ]);
  assert.equal(collidingAnchors.ok, false);
  const misalignedBezel = validateRackAssetAnchors([
    { slotId: 'u03', u: 3, uSpan: 4, kind: 'server', position3d: [0, 0.24435, 0.0], fitBox: [0.438, 0.174, 0.800] }
  ]);
  assert.equal(misalignedBezel.ok, false);
});

test('GAME-TECH-RACE-004: atomic invalid actions produce ZERO mutation across procure, install, remove, commit, and stage', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const events = [];
  const unsub = adapter.subscribe(ev => events.push(ev.type));

  // Invalid stage -> zero mutation
  const snap0 = adapter.exportExt();
  const badStage = adapter.selectStage('bogus_stage');
  assert.equal(badStage.ok, false);
  assert.equal(badStage.mutated, false);
  assert.equal(badStage.code, 'INVALID_STAGE');
  assert.deepEqual(adapter.exportExt(), snap0);

  // Multi-qty procure exceeding credits -> atomic rollback, ZERO parts bought, ZERO credit change!
  const overBuy = adapter.procurePart({ skuId: 'gpu_tensor_a4', qty: 15 }); // 15 * 5400 = 81,000 > 60,000
  assert.equal(overBuy.ok, false);
  assert.equal(overBuy.mutated, false);
  assert.equal(overBuy.code, 'INSUFFICIENT_CREDITS');
  assert.deepEqual(adapter.exportExt(), snap0);

  // Invalid qty / unknown SKU -> zero mutation
  assert.equal(adapter.procurePart({ skuId: 'gpu_tensor_a4', qty: 0 }).ok, false);
  assert.equal(adapter.procurePart({ skuId: 'gpu_tensor_a4', qty: 1.5 }).ok, false);
  assert.equal(adapter.procurePart({ skuId: 'nonexistent_part', qty: 1 }).ok, false);
  assert.deepEqual(adapter.exportExt(), snap0);

  // Incompatible socket (cpu_legacy_s1 into sim_s4 chassis) -> Gemini INCOMPATIBLE_SOCKET, zero mutation!
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  const srv = adapter.createServer({ serverId: 'srv_test', chassisUid: ch.part.uid });
  const legacy = adapter.procurePart({ skuId: 'cpu_legacy_s1', qty: 1 });
  assert.equal(srv.ok && legacy.ok, true);
  const snapBeforeBadSocket = adapter.exportExt();
  const badInstall = adapter.installPart({ assemblyId: 'srv_test', slotId: 'cpu-0', partId: legacy.part.uid });
  assert.equal(badInstall.ok, false);
  assert.equal(badInstall.mutated, false);
  assert.equal(badInstall.code, 'INCOMPATIBLE_SOCKET');
  assert.deepEqual(adapter.exportExt(), snapBeforeBadSocket);

  // Empty rack commit rejected atomically by Gemini EMPTY_RACK
  const rf = adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  const rk = adapter.createRack({ rackId: 'rack_empty' });
  assert.equal(rf.ok && rk.ok, true);
  const snapBeforeEmptyCommit = adapter.exportExt();
  const badCommit = adapter.commitAssembly({ assemblyId: 'rack_empty' });
  assert.equal(badCommit.ok, false);
  assert.equal(badCommit.mutated, false);
  assert.equal(badCommit.code, 'EMPTY_RACK');
  assert.deepEqual(adapter.exportExt(), snapBeforeEmptyCommit);

  assert.ok(events.includes('action_rejected'));
  unsub();
});

test('GAME-TECH-RACE-004: full authoritative 2-rack First Cluster build, removePart, commit mapping, and C01 contract reward via Gemini 001B/002C', async () => {
  const pkg = await loadTechRacePackageData();
  const initExt = defaultTechRaceExt();
  initExt.credits = 120000; // Sufficient for full 2-rack 4-server procurement test
  const adapter = createNativeTechRaceAdapter({ ...pkg, initialExt: initExt });

  // Build 4 real 4U servers (plus verify removePart & re-install cleanly!)
  buildServerViaAdapter(adapter, 'srv_01', 'rare');
  // Test removePart on uncommissioned server
  const ch2 = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  adapter.createServer({ serverId: 'srv_02', chassisUid: ch2.part.uid });
  const cpu2 = adapter.procurePart({ skuId: 'cpu_nexus_x8', qty: 1 });
  assert.equal(adapter.installPart({ assemblyId: 'srv_02', slotId: 'cpu-0', partId: cpu2.part.uid }).ok, true);
  const rm = adapter.removePart({ assemblyId: 'srv_02', slotId: 'cpu-0' });
  assert.equal(rm.ok, true);
  assert.equal(adapter.exportExt().inventory.some(p => p.uid === cpu2.part.uid), true);
  // Complete srv_02, srv_03, srv_04
  assert.equal(adapter.installPart({ assemblyId: 'srv_02', slotId: 'cpu-0', partId: cpu2.part.uid }).ok, true);
  for (const [skuId, slotId] of [['gpu_tensor_a4', 'gpu-0'], ['dimm_ecc_64', 'dimm-0'], ['ssd_nvme_4t', 'ssd-0'], ['nic_opt_200', 'nic-0'], ['psu_plat_2400', 'psu-0'], ['cool_manifold_1800', 'cooling-0'], ['rails_4u_slide', 'rails-0']]) {
    const p = adapter.procurePart({ skuId, qty: 1 });
    assert.equal(adapter.installPart({ assemblyId: 'srv_02', slotId, partId: p.part.uid }).ok, true);
  }
  assert.equal(adapter.commitAssembly({ assemblyId: 'srv_02' }).ok, true);
  buildServerViaAdapter(adapter, 'srv_03', 'common');
  buildServerViaAdapter(adapter, 'srv_04', 'epic');

  // Build & commission 2x 42U racks
  for (const [rid, sA, sB] of [['rack_01', 'srv_01', 'srv_02'], ['rack_02', 'srv_03', 'srv_04']]) {
    assert.equal(adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 }).ok, true);
    assert.equal(adapter.createRack({ rackId: rid }).ok, true);
    const pdu = adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
    const sw = adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
    assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u01', partId: pdu.part.uid }).ok, true);
    assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u03', partId: sA }).ok, true);
    assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u07', partId: sB }).ok, true);
    assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u42', partId: sw.part.uid }).ok, true);
    assert.equal(adapter.commitAssembly({ assemblyId: rid }).ok, true);
  }

  // Duplicate server placement across racks rejected
  assert.equal(adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 }).ok, true);
  assert.equal(adapter.createRack({ rackId: 'rack_dup' }).ok, true);
  const dupMount = adapter.installPart({ assemblyId: 'rack_dup', slotId: 'u03', partId: 'srv_01' });
  assert.equal(dupMount.ok, false);
  assert.equal(dupMount.code, 'DUPLICATE_PLACEMENT');

  // Mount rack_01 & rack_02 into cluster_01 and commission First Cluster
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: 'rack_01' }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: 'rack_02' }).ok, true);
  const clusterCommit = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(clusterCommit.ok, true, clusterCommit.message);
  assert.ok(clusterCommit.score > 0);

  // Claim C01 First Light Cluster via verbatim Gemini contract_rewards_v3.mjs
  const creditsBeforeC01 = adapter.getState().credits;
  const c01 = adapter.acceptContract({ contractId: 'C01', seed: 4242 });
  assert.equal(c01.ok, true, c01.message);
  assert.equal(adapter.getState().credits, creditsBeforeC01 + 12000);
  assert.equal(adapter.getState().committed.clusters.cluster_01.score, clusterCommit.score);
  assert.ok(adapter.getState().committed.claimedDrops.includes('contract_c01_first_light'));

  // Duplicate claim MUST be rejected with ZERO mutation
  const snapAfterC01 = adapter.exportExt();
  const dupC01 = adapter.acceptContract({ contractId: 'C01', seed: 4242 });
  assert.equal(dupC01.ok, false);
  assert.equal(dupC01.code, 'DUPLICATE_CLAIM');
  assert.deepEqual(adapter.exportExt(), snapAfterC01);
});

test('GAME-TECH-RACE-004: 60 valid contract rewards PASS & 540+ invalid metric vectors REJECT with zero mutation (Gemini 002C)', async () => {
  const { catalog, contractsPack } = await loadTechRacePackageData();
  const seeds = [101, 202, 303, 404, 505];
  const superMetrics = {
    commissioned_racks: 10,
    min_servers_per_rack: 3,
    min_switches_per_rack: 2,
    min_pdus_per_rack: 2,
    interconnected: true,
    compute_pts: 25000,
    avg_efficiency: 0.95,
    heat_to_cooling_ratio: 0.72
  };

  // 60 valid rewards (12 contracts * 5 seeds)
  let validClaims = 0;
  for (const seed of seeds) {
    const ext = defaultTechRaceExt();
    for (const c of contractsPack.contracts) {
      const beforeCr = ext.credits;
      const r = claimContractReward(ext, catalog, contractsPack, c.id, superMetrics, seed);
      assert.equal(r.contract_id, c.id);
      assert.equal(ext.credits, beforeCr + c.rewards.credits);
      assert.ok(c.rewards.loot_pool.includes(r.item.item_id));
      validClaims++;
    }
  }
  assert.equal(validClaims, 60);

  // 540+ invalid metric vectors (12 contracts * 5 channels * 9 invalid values = 540) -> ZERO mutation
  const badValues = ['invalid', NaN, Infinity, -Infinity, -0.5, null, undefined, '0.5', {}];
  const channels = ['commissioned_racks', 'min_servers_per_rack', 'compute_pts', 'avg_efficiency', 'heat_to_cooling_ratio'];
  let invalidRejected = 0;
  for (const c of contractsPack.contracts) {
    const ext = defaultTechRaceExt();
    // Satisfy prereqs so every contract actually reaches the metric validator (not PREREQ_NOT_MET)
    for (const prev of contractsPack.contracts) {
      if (prev.id === c.id) break;
      ext.claimed_drops.push(prev.rewards.claim_key);
    }
    const snap = structuredClone(ext);
    for (const ch of channels) {
      for (const bad of badValues) {
        const badMetrics = { ...superMetrics, [ch]: bad };
        assert.throws(() => claimContractReward(ext, catalog, contractsPack, c.id, badMetrics, 42), /INVALID_METRICS/);
        assert.deepEqual(ext, snap);
        invalidRejected++;
      }
    }
  }
  assert.equal(invalidRejected, 540);
});

test('GAME-TECH-RACE-004: real campaign.js + saves.js import -> modify -> autosave -> reload / 3 slots / portable export preserves character bytes & site keys', async () => {
  const pkg = await loadTechRacePackageData();
  const baseSite = {
    ...startingSite(),
    cash: 142500,
    raids: 3,
    contract: 2,
    nextRaid: 98,
    mission_ext: { v: 1, completed: ['M01'] }
  };
  baseSite.units.push(['sentry', -14, -44, 0.785, 30]);

  const h1 = createRealCampaignHarness({ initialSite: baseSite });
  try {
    // Capture exact pre-existing character JSON bytes before Tech Race touches anything
    const charBeforeBytes = JSON.stringify(h1.gear.state);
    h1.saves.checkpoint(baseSite, h1.gear.state);
    const rawBefore = JSON.parse(h1.map.get(CURRENT));
    assert.equal(rawBefore[1], charBeforeBytes);

    // 1. Legacy autosave WITHOUT techRace attached preserves site & character cleanly and does not inject tech_race_ext
    assert.equal(h1.campaign.begin(), true);
    assert.equal(h1.campaign.store(), true);
    const siteWithoutTech = h1.saves.site();
    assert.equal(siteWithoutTech.cash, 142500);
    assert.equal(siteWithoutTech.raids, 3);
    assert.equal(siteWithoutTech.contract, 2);
    assert.deepEqual(siteWithoutTech.mission_ext, { v: 1, completed: ['M01'] });
    assert.equal(Object.hasOwn(siteWithoutTech, 'tech_race_ext'), false);
    assert.equal(JSON.parse(h1.map.get(CURRENT))[1], charBeforeBytes);

    // 2. Attach native adapter, modify via real Gemini engine -> triggers real campaign.store() autosave!
    const adapter1 = createNativeTechRaceAdapter({ ...pkg, campaign: h1.campaign });
    buildServerViaAdapter(adapter1, 'srv_camp_01', 'common');
    assert.equal(adapter1.procurePart({ skuId: 'rack_42u_frame', qty: 1 }).ok, true);
    assert.equal(adapter1.createRack({ rackId: 'rack_camp_01' }).ok, true);
    const pdu = adapter1.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
    const sw = adapter1.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
    assert.equal(adapter1.installPart({ assemblyId: 'rack_camp_01', slotId: 'u01', partId: pdu.part.uid }).ok, true);
    assert.equal(adapter1.installPart({ assemblyId: 'rack_camp_01', slotId: 'u03', partId: 'srv_camp_01' }).ok, true);
    assert.equal(adapter1.installPart({ assemblyId: 'rack_camp_01', slotId: 'u42', partId: sw.part.uid }).ok, true);
    assert.equal(adapter1.commitAssembly({ assemblyId: 'rack_camp_01' }).ok, true);

    // Verify campaign autosave stored tech_race_ext AND preserved exact character bytes & all existing site keys!
    const rawAfter = JSON.parse(h1.map.get(CURRENT));
    assert.equal(rawAfter[1], charBeforeBytes, 'Character JSON bytes MUST remain byte-identical!');
    const savedSite = JSON.parse(rawAfter[0]);
    assert.equal(savedSite.cash, 142500);
    assert.equal(savedSite.raids, 3);
    assert.equal(savedSite.contract, 2);
    assert.equal(savedSite.units.length, 5);
    assert.deepEqual(savedSite.mission_ext, { v: 1, completed: ['M01'] });
    assert.equal(savedSite.tech_race_ext.racks.rack_camp_01.commissioned, true);
    assert.equal(savedSite.tech_race_ext.servers.srv_camp_01.commissioned, true);

    // 3. Save into Slot 0, Slot 1, Slot 2 AND export portable JSON string
    assert.equal(h1.saves.save(0), true);
    assert.equal(h1.saves.save(1), true);
    assert.equal(h1.saves.save(2), true);
    const portableText = h1.saves.text();
    const portableObj = JSON.parse(portableText);
    // Validate portable export with verbatim Gemini 001E loader (safe non-negative integer when!)
    const loadedPortable = loadFromPortableExport(portableObj);
    assert.equal(loadedPortable.characterJsonString, charBeforeBytes);
    assert.equal(loadedPortable.tech_race_ext.racks.rack_camp_01.commissioned, true);
    // Fractional timestamp MUST reject
    assert.throws(() => loadFromPortableExport({ ...portableObj, when: 0.5 }), /MALFORMED_SAVE/);

    // 4. Reload into a BRAND-NEW session (campaign + saves + adapter) from Slot 1 AND from Portable Export!
    h1.cleanup();
    const h2 = createRealCampaignHarness({ storage: h1.map });
    try {
      assert.equal(h2.saves.fresh(), true);
      assert.equal(h2.saves.load(1), true);
      const adapter2 = createNativeTechRaceAdapter({ ...pkg, campaign: h2.campaign });
      assert.equal(h2.campaign.begin(), true);
      assert.equal(adapter2.getState().committed.racks.rack_camp_01.computePts > 0, true);
      assert.equal(adapter2.getState().committed.servers.srv_camp_01.computePts > 0, true);
      assert.equal(JSON.parse(h2.map.get(CURRENT))[1], charBeforeBytes);

      // Even if a subsequent campaign autosave runs WITHOUT techRace attached, campaign.js keptTech preserves tech_race_ext!
      h2.campaign.techRace = null;
      assert.equal(h2.campaign.store(), true);
      assert.equal(h2.saves.site().tech_race_ext.racks.rack_camp_01.commissioned, true);

      // Restore from portable export after fresh wipe
      assert.equal(h2.saves.fresh(), true);
      assert.equal(h2.saves.restore(portableText), true);
      assert.equal(h2.gear.recall(), true);
      const adapter3 = createNativeTechRaceAdapter({ ...pkg, campaign: h2.campaign });
      assert.equal(h2.campaign.begin(), true);
      assert.equal(adapter3.getState().committed.racks.rack_camp_01.computePts > 0, true);
      assert.equal(JSON.parse(h2.map.get(CURRENT))[1], charBeforeBytes);

      // Site wipe (campaign.wipe()) resets site to null while preserving exact character bytes,
      // and 001F adapter v4 load->write preserves [null, charBytes] verbatim!
      assert.equal(h2.campaign.wipe(), true);
      const afterWipeRaw = h2.map.get(CURRENT);
      assert.equal(afterWipeRaw, JSON.stringify([null, charBeforeBytes]));
      const loadedWiped = loadTechRaceFromCheckpoint(afterWipeRaw);
      assert.equal(writeTechRaceToCheckpoint(afterWipeRaw, loadedWiped.tech_race_ext), afterWipeRaw);
    } finally {
      h2.cleanup();
    }
  } finally {
    h1.cleanup();
  }
});

test('GAME-TECH-RACE-004: GAME-TECH-RACE-001F adapter v4 load->write nullable-site/reset regressions & true mountWorkbench/unmountWorkbench lifecycle', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);

  // Verified 001F adapter v4 resolution
  assert.equal(UPSTREAM_RESET_STATUS.fixed, true);
  assert.equal(UPSTREAM_RESET_STATUS.verifiedWith, 'GAME-TECH-RACE-001F');
  assert.equal(adapter.upstreamResetStatus.fixed, true);

  // 1. Raw "[null,null]" -> load -> write(raw, loaded.tech_race_ext) === "[null,null]"
  const rawNull = '[null,null]';
  const loadedReset = loadTechRaceFromCheckpoint(rawNull);
  assert.equal(writeTechRaceToCheckpoint(rawNull, loadedReset.tech_race_ext), rawNull);

  // 2. Previously held non-default ext written onto "[null,null]" still preserves "[null,null]"
  const heldExt = defaultTechRaceExt();
  heldExt.credits = 99999;
  heldExt.claimed_drops.push('contract_c01_first_light');
  assert.equal(writeTechRaceToCheckpoint(rawNull, heldExt), rawNull);

  // 3. Portable [null,null] load -> write preserves portable object verbatim
  const portableIn = { kind: PORTABLE_KIND, v: PORTABLE_VERSION, when: 1767225600000, data: [null, null] };
  const portableLoaded = loadFromPortableExport(portableIn);
  assert.deepEqual(writeToPortableExport(portableIn, portableLoaded.tech_race_ext), portableIn);

  // 4. Absent site with valid character bytes preserves [null, charStr] verbatim on load -> write
  const charStr = '{"name":"John H.","role":"engineer"}';
  const rawCharOnly = JSON.stringify([null, charStr]);
  const loadedCharOnly = loadTechRaceFromCheckpoint(rawCharOnly);
  assert.equal(writeTechRaceToCheckpoint(rawCharOnly, loadedCharOnly.tech_race_ext), rawCharOnly);

  // 5. preserveTechRaceOnSiteSave(null, prev) returns null
  assert.equal(preserveTechRaceOnSiteSave(null, JSON.stringify({ tech_race_ext: heldExt })), null);

  // True mount / unmount lifecycle using lightweight DOM node (no WebGL)
  const prevDoc = globalThis.document;
  const prevNode = globalThis.Node;
  const prevWin = globalThis.window;
  class MiniNode {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.children = [];
      this.attrs = {};
      this.dataset = {};
      this.listeners = new Map();
      this.className = '';
      this.textContent = '';
      this.hidden = false;
      this.disabled = false;
      this.parentNode = null;
      this.style = {};
      this.classList = { add() {}, toggle() {} };
    }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'hidden') this.hidden = true; }
    addEventListener(t, fn) { if (!this.listeners.has(t)) this.listeners.set(t, []); this.listeners.get(t).push(fn); }
    removeEventListener(t, fn) { this.listeners.set(t, (this.listeners.get(t) || []).filter(f => f !== fn)); }
    append(...xs) { for (const x of xs) { if (x instanceof MiniNode) { x.parentNode = this; this.children.push(x); } else this.textContent += String(x); } }
    replaceChildren(...xs) { this.children = []; this.textContent = ''; this.append(...xs); }
    remove() { if (this.parentNode) { this.parentNode.children = this.parentNode.children.filter(c => c !== this); this.parentNode = null; } }
    querySelectorAll() { return []; }
    querySelector() { return null; }
    contains() { return false; }
  }
  globalThis.Node = MiniNode;
  globalThis.document = { createElement: t => new MiniNode(t), createTextNode: s => String(s), activeElement: null };
  globalThis.window = { matchMedia: () => ({ matches: true }), devicePixelRatio: 1 };
  try {
    const host = new MiniNode('div');
    const handle = adapter.mountWorkbench(host, { assetBaseUrl: '/cms' });
    assert.ok(handle);
    assert.equal(host.children.length, 1);
    assert.equal(handle.getState().authoritative, true);
    assert.equal(adapter.getMountedHandle(), handle);

    // Mutate while mounted -> UI receives subscribed update cleanly
    assert.equal(adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 }).ok, true);
    assert.equal(handle.getState().credits, 60000 - 4200);

    // Unmount -> removes DOM, cleans up listener, idempotent second call returns false
    assert.equal(adapter.unmountWorkbench(), true);
    assert.equal(host.children.length, 0);
    assert.equal(adapter.getMountedHandle(), null);
    assert.equal(adapter.unmountWorkbench(), false);

    // Post-unmount mutations do not throw
    assert.equal(adapter.procurePart({ skuId: 'cpu_nexus_x8', qty: 1 }).ok, true);
  } finally {
    globalThis.document = prevDoc;
    globalThis.Node = prevNode;
    globalThis.window = prevWin;
  }
});

test('GAME-TECH-RACE-004: preserves validated additive top-level site fields (future_ext:{proof:37}) on load/store/slots/portable, clears cleanly on wipe/reset without resurrection, and keeps character bytes exact', async () => {
  const pkg = await loadTechRacePackageData();
  const baseSite = {
    ...startingSite(),
    cash: 118000,
    raids: 1,
    contract: 1,
    mission_ext: { v: 1, completed: ['M01'] },
    future_ext: { proof: 37, tags: ['rtx-review', 'v2'], ok: true },
    invalid_fn_like: undefined
  };
  // Also inject a parsed JSON __proto__ key and invalid deep/non-finite key directly into storage to verify sanitization
  const h1 = createRealCampaignHarness({ initialSite: baseSite });
  try {
    const charBeforeBytes = JSON.stringify(h1.gear.state);
    const rawSiteJson = JSON.stringify(baseSite).replace(
      '"future_ext"',
      '"__proto__":{"polluted":true},"bad_key with spaces":1,"future_ext"'
    );
    h1.map.set(CURRENT, JSON.stringify([rawSiteJson, charBeforeBytes]));

    // 1. Load + store (without Tech Race attached) preserves future_ext:{proof:37} and drops unsafe keys
    assert.equal(h1.campaign.begin(), true);
    assert.equal(h1.campaign.store(), true);
    const stored1 = JSON.parse(JSON.parse(h1.map.get(CURRENT))[0]);
    assert.deepEqual(stored1.future_ext, { proof: 37, tags: ['rtx-review', 'v2'], ok: true });
    assert.equal(Object.hasOwn(stored1, '__proto__'), false);
    assert.equal(Object.hasOwn(stored1, 'bad_key with spaces'), false);
    assert.equal(JSON.parse(h1.map.get(CURRENT))[1], charBeforeBytes);

    // 2. Attach Tech Race adapter, procure & commit -> autosave preserves BOTH tech_race_ext AND future_ext AND exact char bytes
    const adapter1 = createNativeTechRaceAdapter({ ...pkg, campaign: h1.campaign });
    assert.equal(adapter1.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 }).ok, true);
    const stored2 = JSON.parse(JSON.parse(h1.map.get(CURRENT))[0]);
    assert.deepEqual(stored2.future_ext, { proof: 37, tags: ['rtx-review', 'v2'], ok: true });
    assert.ok(stored2.tech_race_ext);
    assert.equal(stored2.tech_race_ext.credits, 60000 - 4200);
    assert.equal(JSON.parse(h1.map.get(CURRENT))[1], charBeforeBytes);

    // 3. Save to all 3 slots + portable export -> verify future_ext + tech_race_ext + exact char bytes in every copy
    for (const i of [0, 1, 2]) {
      assert.equal(h1.saves.save(i), true);
      const slotParsed = JSON.parse(h1.map.get(SLOT + i));
      assert.equal(slotParsed.data[1], charBeforeBytes);
      assert.deepEqual(JSON.parse(slotParsed.data[0]).future_ext, { proof: 37, tags: ['rtx-review', 'v2'], ok: true });
    }
    const portableText = h1.saves.text();
    const portableObj = JSON.parse(portableText);
    assert.equal(portableObj.data[1], charBeforeBytes);
    assert.deepEqual(JSON.parse(portableObj.data[0]).future_ext, { proof: 37, tags: ['rtx-review', 'v2'], ok: true });

    // 4. Reset via campaign.wipe() -> site becomes null, character bytes remain exact, AND starting a fresh site NEVER resurrects old future_ext or old tech_race_ext!
    assert.equal(h1.campaign.wipe(), true);
    assert.equal(h1.map.get(CURRENT), JSON.stringify([null, charBeforeBytes]));
    const loadedReset = loadTechRaceFromCheckpoint(h1.map.get(CURRENT));
    assert.equal(writeTechRaceToCheckpoint(h1.map.get(CURRENT), loadedReset.tech_race_ext), h1.map.get(CURRENT));

    // Begin brand-new site right after wipe -> store -> must NOT contain resurrected future_ext or old credits!
    assert.equal(h1.campaign.begin(), false);
    assert.equal(h1.campaign.store(), true);
    const freshSite = JSON.parse(JSON.parse(h1.map.get(CURRENT))[0]);
    assert.equal(Object.hasOwn(freshSite, 'future_ext'), false, 'Reset MUST NOT resurrect old future_ext!');
    assert.equal(freshSite.cash, 60000);
    assert.equal(freshSite.tech_race_ext.credits, 60000);
    assert.equal(JSON.parse(h1.map.get(CURRENT))[1], charBeforeBytes);

    // 5. Restore portable export in fresh session -> future_ext:{proof:37} and tech_race_ext come back cleanly across begin()+store()
    assert.equal(h1.saves.restore(portableText), true);
    assert.equal(h1.campaign.begin(), true);
    assert.equal(h1.campaign.store(), true);
    const restoredSite = JSON.parse(JSON.parse(h1.map.get(CURRENT))[0]);
    assert.deepEqual(restoredSite.future_ext, { proof: 37, tags: ['rtx-review', 'v2'], ok: true });
    assert.equal(restoredSite.tech_race_ext.credits, 60000 - 4200);
    assert.equal(JSON.parse(h1.map.get(CURRENT))[1], charBeforeBytes);
  } finally {
    h1.cleanup();
  }
});

test('GAME-TECH-RACE-004: studio.py publishes exact scoped Tech Race runtime files (excluding tests) and rampage.js wires visible #mBench pause entry while keeping Fable surfaces & voice', () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const studioPy = fs.readFileSync(path.join(repoRoot, 'cms/midnight/studio.py'), 'utf8');
  const rampageJs = fs.readFileSync(path.join(repoRoot, 'cms/rampage/rampage.js'), 'utf8');

  const requiredPublished = [
    'tech-race-kit-bridge.js',
    'tech-race-progression.js',
    'tech-race-inspect.js',
    'tech-race-contracts.js',
    'tech-race-cluster.js',
    'tech-race-gamepad.js',
    'tech-race-adapter.js',
    'tech-race-ui.js',
    'tech-race-ui.css',
    'tech-race/js/tech_race_engine.mjs',
    'tech-race/js/checkpoint_v2_adapter_v4.mjs',
    'tech-race/js/contract_rewards_v3.mjs',
    'tech-race/data/tech_catalog_v1.json',
    'tech-race/data/tech_catalog_v1_001c.patch.json',
    'tech-race/data/engineering_contracts_v1.json'
  ];
  for (const rel of requiredPublished) {
    assert.ok(studioPy.includes(`"${rel}"`), `studio.py missing required Tech Race runtime asset: ${rel}`);
    assert.ok(fs.existsSync(path.join(repoRoot, 'cms/rampage', rel)), `Missing file on disk: cms/rampage/${rel}`);
  }
  assert.equal(studioPy.includes('test_001f.mjs'), false, 'studio.py must not publish test files');
  assert.equal(studioPy.includes('tech-race-native-harness.html'), false, 'studio.py must not publish harness files');

  // Verify Fable surfaces opt-in & voice remain intact in studio.py and rampage.js, and pause-menu #mBench is wired
  assert.ok(studioPy.includes('"surfaces.js"'), 'studio.py must preserve Fable surfaces.js');
  assert.ok(studioPy.includes('"voice-bridge.mjs"'), 'studio.py must preserve voice-bridge.mjs');
  assert.ok(rampageJs.includes('from "./surfaces.js"'), 'rampage.js must preserve Fable surfaces.js import');
  assert.ok(rampageJs.includes('id="mBench"') || rampageJs.includes('wb.id="mBench"'), 'rampage.js must render visible #mBench pause entry');
  assert.ok(rampageJs.includes('camp.openWorkbench()'), 'rampage.js #mBench must open Campaign Workbench');
});

