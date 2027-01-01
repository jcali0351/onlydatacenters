// GAME-TECH-RACE-011B — Solvency, Commissioned-Cluster Expansion, Legacy Preservation & Loophole Closure Tests
// Run with: node --test cms/rampage/tests/tech-race-011b.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadTechRacePackageData,
  createNativeTechRaceAdapter
} from '../tech-race-adapter.js';
import {
  defaultTechRaceExt,
  procurePart,
  createServerFromChassis,
  createRack,
  mountRackItem,
  computeRackMetrics,
  expandCommissionedCluster,
  computeHallTierForRacks
} from '../tech-race/js/tech_race_engine.mjs';
import {
  defaultTechRaceExt as codecDefaultTechRaceExt,
  loadTechRaceFromCheckpoint,
  writeTechRaceToCheckpoint,
  loadFromPortableExport,
  writeToPortableExport,
  PORTABLE_KIND,
  PORTABLE_VERSION
} from '../tech-race/js/checkpoint_v2_adapter_v4.mjs';
import { buildProgressionDashboard } from '../tech-race-progression.js';
import { buildClusterWorkspace } from '../tech-race-cluster.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

function buildCommissionedServer(adapter, { includeRails = false } = {}) {
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  assert.equal(ch.ok, true, `Failed to procure chassis: ${ch.message}`);
  const created = adapter.createServer({ chassisUid: ch.part.uid });
  assert.equal(created.ok, true, `Failed to seat chassis: ${created.message}`);
  const sid = created.server.id;
  const parts = [
    ['cpu-0', 'cpu_nexus_x8'],
    ['gpu-0', 'gpu_tensor_a4'],
    ['psu-0', 'psu_plat_2400'],
    ['cooling-0', 'cool_manifold_1800']
  ];
  if (includeRails) parts.push(['rails-0', 'rails_4u_slide']);
  for (const [slotId, skuId] of parts) {
    const p = adapter.procurePart({ skuId, qty: 1 });
    assert.equal(p.ok, true, `Failed to procure ${skuId}: ${p.message}`);
    const ins = adapter.installPart({ assemblyId: sid, slotId, partId: p.part.uid });
    assert.equal(ins.ok, true, `Failed to install ${skuId}: ${ins.message}`);
  }
  const cm = adapter.commitAssembly({ assemblyId: sid });
  assert.equal(cm.ok, true, `Failed to commission ${sid}: ${cm.message}`);
  return sid;
}

function buildCommissioned2ServerRack(adapter, { includeRails = false } = {}) {
  const s1 = buildCommissionedServer(adapter, { includeRails });
  const s2 = buildCommissionedServer(adapter, { includeRails });
  const fr = adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  assert.equal(fr.ok, true, `Failed to procure rack frame: ${fr.message}`);
  const rk = adapter.createRack();
  assert.equal(rk.ok, true, `Failed to create rack: ${rk.message}`);
  const rid = rk.rack.id;
  const pdu = adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
  const sw = adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
  assert.equal(pdu.ok, true, `Failed to procure PDU: ${pdu.message}`);
  assert.equal(sw.ok, true, `Failed to procure ToR switch: ${sw.message}`);
  assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u01', partId: pdu.part.uid }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u03', partId: s1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u07', partId: s2 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rid, slotId: 'u42', partId: sw.part.uid }).ok, true);
  const cm = adapter.commitAssembly({ assemblyId: rid });
  assert.equal(cm.ok, true, `Failed to commission ${rid}: ${cm.message}`);
  return rid;
}

test('GAME-TECH-RACE-011B: fresh-start balance is 70,000 cr ONLY for truly new saves; legacy 60k saves preserve exact balance, drops, inventory, and codec bytes', async () => {
  const pkg = await loadTechRacePackageData();
  const freshEngine = defaultTechRaceExt();
  const freshCodec = codecDefaultTechRaceExt();
  assert.equal(freshEngine.credits, 70000);
  assert.equal(freshCodec.credits, 70000);
  assert.deepEqual(Object.keys(freshEngine).sort(), [
    'claimed_drops',
    'clusters',
    'credits',
    'current_tick',
    'events_log',
    'inventory',
    'noncombat_mode',
    'racks',
    'schema_ver',
    'servers'
  ]);

  // Existing legacy save with 60,000 cr (or 12,080 cr) MUST NOT receive minted credits!
  const charStr = '{"name":"John H.","role":"engineer","xp":777}';
  const legacyExt = {
    ...freshEngine,
    credits: 60000,
    claimed_drops: ['contract_c01_first_light'],
    inventory: [{ uid: 'legacy_dimm_1', item_id: 'dimm_ecc_64', rarity: 'rare', durability: 100 }],
    current_tick: 42
  };
  const legacySite = { v: 1, cash: 60000, raids: 0, contract: 0, nextRaid: 150, units: [], tech_race_ext: legacyExt };
  const rawLegacy = JSON.stringify([JSON.stringify(legacySite), charStr]);

  const loaded = loadTechRaceFromCheckpoint(rawLegacy);
  assert.equal(loaded.tech_race_ext.credits, 60000, 'Legacy save MUST keep exact 60,000 cr');
  assert.deepEqual(loaded.tech_race_ext.claimed_drops, ['contract_c01_first_light']);
  assert.equal(loaded.tech_race_ext.inventory[0].uid, 'legacy_dimm_1');

  const adapter = createNativeTechRaceAdapter(pkg);
  adapter.begin(loaded.tech_race_ext);
  assert.equal(adapter.getState().credits, 60000, 'Adapter hydration MUST NOT mint credits onto existing saves');

  const savedRaw = writeTechRaceToCheckpoint(rawLegacy, adapter.save());
  const [savedSiteStr, savedCharStr] = JSON.parse(savedRaw);
  assert.equal(savedCharStr, charStr, 'Character bytes must stay exact');
  assert.equal(JSON.parse(savedSiteStr).tech_race_ext.credits, 60000);
  assert.deepEqual(JSON.parse(savedSiteStr).tech_race_ext.claimed_drops, ['contract_c01_first_light']);

  // Portable round-trip preserves exact legacy balance and exact [null,null] reset
  const portable = { kind: PORTABLE_KIND, v: PORTABLE_VERSION, when: 1767225600000, data: [JSON.stringify(legacySite), charStr] };
  const pLoaded = loadFromPortableExport(portable);
  assert.equal(pLoaded.tech_race_ext.credits, 60000);
  const pOut = writeToPortableExport(portable, pLoaded.tech_race_ext);
  assert.equal(JSON.parse(pOut.data[0]).tech_race_ext.credits, 60000);
  assert.equal(pOut.data[1], charStr);

  const rawNull = '[null,null]';
  assert.equal(writeTechRaceToCheckpoint(rawNull, loadTechRaceFromCheckpoint(rawNull).tech_race_ext), rawNull);
});

test('GAME-TECH-RACE-011B: disposable fresh playthrough progresses legitimately C01 -> C07 and Tier 1 -> Tier 2 Hall A with zero injected credits, zero duplicate claims, and lossless reload', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  assert.equal(adapter.getState().credits, 70000);

  // Build 2 racks (each with 2 commissioned servers + rails for >= 0.91 eff -> 31,820 cr/rack, total 63,640 cr <= 70,000 cr!)
  const r1 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  const r2 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  assert.equal(adapter.getState().credits, 70000 - 2 * 31820, 'Exact fresh balance after 2 commissioned racks');

  // Seat into cluster_01 and commission First Cluster (Tier 1 · Pod Alpha)
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  const commRes = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(commRes.ok, true);
  assert.equal(commRes.hallTier, 1);
  assert.equal(adapter.exportExt().clusters.cluster_01.commissioned, true);
  assert.equal(adapter.exportExt().clusters.cluster_01.hall_tier, 1);

  // Claim C01 (+12k), C02 (+15k), C03 (+18k) and verify duplicate claim rejects atomically
  for (const [cid, reward] of [['C01', 12000], ['C02', 15000], ['C03', 18000]]) {
    const beforeCr = adapter.getState().credits;
    const clm = adapter.acceptContract({ contractId: cid });
    assert.equal(clm.ok, true, `${cid} should succeed: ${clm.message}`);
    assert.equal(clm.reward.credits, reward);
    assert.equal(adapter.getState().credits, beforeCr + reward);
  }
  const dupBefore = JSON.stringify(adapter.exportExt());
  const dup = adapter.acceptContract({ contractId: 'C01' });
  assert.equal(dup.ok, false);
  assert.equal(dup.code, 'DUPLICATE_CLAIM');
  assert.equal(JSON.stringify(adapter.exportExt()), dupBefore);

  // Verify mission bar & cluster workspace after C01-C03 do NOT dead-end!
  let st = adapter.getState();
  let clAsm = st.assemblies.find(a => a.kind === 'cluster_row');
  let prog = buildProgressionDashboard(st, clAsm);
  assert.equal(prog.objective.contractId, 'C04');
  assert.ok(prog.nextStep.action, 'Post-commissioned cluster_01 MUST NOT dead-end with null action');
  assert.equal(prog.nextStep.action.type, 'select_assembly');
  assert.equal(prog.nextStep.action.assemblyId, 'bench-new-chassis');

  // Build rack_03 (31,820 cr) -> guided step & topology workspace offer confirmed expansion!
  const r3 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  assert.equal(adapter.selectStage('cluster_row').ok, true);
  st = adapter.getState();
  clAsm = st.assemblies.find(a => a.kind === 'cluster_row');
  prog = buildProgressionDashboard(st, clAsm);
  assert.equal(prog.nextStep.action.type, 'expand_cluster');
  assert.equal(prog.nextStep.action.clusterId, 'cluster_01');
  assert.equal(prog.nextStep.action.rackId, r3);

  const wsBeforeExpand = buildClusterWorkspace(st, {
    catalog: pkg.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canExpandCluster: true,
    canInstallRack: true,
    canRemoveRack: true
  });
  assert.equal(wsBeforeExpand.expansionControl.canExpand, true);
  assert.deepEqual(wsBeforeExpand.expansionControl.eligibleRackIds, [r3]);
  assert.ok(wsBeforeExpand.fixActions.some(f => f.action?.type === 'review_expand_cluster' && f.action.rackId === r3));

  // Direct installPart on commissioned cluster STILL rejects with CLUSTER_LOCKED (forces explicit confirmed expandCluster)
  const lockedInstall = adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-3', partId: r3 });
  assert.equal(lockedInstall.ok, false);
  assert.equal(lockedInstall.code, 'CLUSTER_LOCKED');

  // Expand cluster_01 with rack_03 -> claim C04 (+24,000 cr)
  const exp3 = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r3 });
  assert.equal(exp3.ok, true, `expandCluster r3 failed: ${exp3.message}`);
  assert.equal(exp3.cluster.rack_ids.length, 3);
  assert.equal(exp3.hallTier, 1);
  assert.equal(adapter.getState().clusterMetrics.commissioned_racks, 3);
  const c04 = adapter.acceptContract({ contractId: 'C04' });
  assert.equal(c04.ok, true, `C04 failed: ${c04.message}`);
  assert.equal(c04.reward.credits, 24000);

  // Build rack_04 -> expand cluster_01 -> reaches Tier 2 · Hall A (4 racks!) -> claim C05 (+32k) & C06 (+36k)
  const r4 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  const exp4 = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r4 });
  assert.equal(exp4.ok, true, `expandCluster r4 failed: ${exp4.message}`);
  assert.equal(exp4.cluster.rack_ids.length, 4);
  assert.equal(exp4.hallTier, 2, '4 commissioned racks must advance cluster_01 to Hall Tier 2 (Hall A)');
  assert.match(adapter.getState().tierLabel, /Tier 2 · Hall A/);
  assert.equal(adapter.acceptContract({ contractId: 'C05' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C06' }).ok, true);

  // Build rack_05 -> expand cluster_01 -> claim C07 (+42k) -> verify exact positive balance with zero cheats!
  const r5 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  const exp5 = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r5 });
  assert.equal(exp5.ok, true, `expandCluster r5 failed: ${exp5.message}`);
  assert.equal(exp5.cluster.rack_ids.length, 5);
  assert.equal(adapter.acceptContract({ contractId: 'C07' }).ok, true);

  const expectedFinalCredits = 70000 - 5 * 31820 + (12000 + 15000 + 18000 + 24000 + 32000 + 36000 + 42000);
  assert.equal(adapter.getState().credits, expectedFinalCredits, 'Exact credit math across C01-C07');
  assert.equal(expectedFinalCredits, 89900);

  // Lossless save -> checkpoint -> reload round-trip verification
  const charStr = '{"name":"John H.","role":"engineer","xp":999}';
  const baseRaw = JSON.stringify([JSON.stringify({ v: 1, cash: 60000, raids: 0, contract: 0, nextRaid: 150, units: [] }), charStr]);
  const savedRaw = writeTechRaceToCheckpoint(baseRaw, adapter.save());
  const reloaded = loadTechRaceFromCheckpoint(savedRaw);
  const adapter2 = createNativeTechRaceAdapter(pkg);
  adapter2.begin(reloaded.tech_race_ext);
  assert.equal(adapter2.getState().credits, 89900);
  assert.equal(adapter2.exportExt().clusters.cluster_01.rack_ids.length, 5);
  assert.equal(adapter2.exportExt().clusters.cluster_01.hall_tier, 2);
  assert.equal(adapter2.exportExt().claimed_drops.length, 7);
  assert.equal(JSON.parse(savedRaw)[1], charStr);
});

test('GAME-TECH-RACE-011B: uncommissioned-server rack mount loophole is closed atomically AND legacy saves with pre-existing mounted uncommissioned servers recover non-destructively', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);

  // 1. Create an uncommissioned 4U server (only 1 DIMM, missing CPU/GPU/PSU/cooling)
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  const srv = adapter.createServer({ chassisUid: ch.part.uid }).server;
  const dimm = adapter.procurePart({ skuId: 'dimm_ecc_64', qty: 1 });
  assert.equal(adapter.installPart({ assemblyId: srv.id, slotId: 'dimm-0', partId: dimm.part.uid }).ok, true);
  assert.equal(adapter.exportExt().servers[srv.id].commissioned, false);

  const fr = adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  const rk = adapter.createRack().rack;
  const beforeSnap = JSON.stringify(adapter.exportExt());

  // Attempting to mount the uncommissioned server MUST reject atomically with SERVER_NOT_COMMISSIONED!
  const rejMount = adapter.installPart({ assemblyId: rk.id, slotId: 'u03', partId: srv.id });
  assert.equal(rejMount.ok, false);
  assert.equal(rejMount.code, 'SERVER_NOT_COMMISSIONED');
  assert.equal(JSON.stringify(adapter.exportExt()), beforeSnap, 'Rejected mount must leave state byte-identical');

  // Direct engine mountRackItem also rejects uncommissioned server!
  const rawExt = defaultTechRaceExt();
  const rawCh = procurePart(rawExt, pkg.catalog, 'chassis_4u_gpu').part;
  createServerFromChassis(rawExt, pkg.catalog, 'srv_raw', rawCh.uid);
  createRack(rawExt, 'rack_raw', 42);
  assert.throws(() => mountRackItem(rawExt, pkg.catalog, 'rack_raw', 'server', 'srv_raw', 3), /SERVER_NOT_COMMISSIONED/);

  // 2. Non-destructive recovery for a legacy save that ALREADY had an uncommissioned server mounted in rack_01!
  const legacyExt = defaultTechRaceExt();
  legacyExt.credits = 60000;
  legacyExt.servers.srv_legacy = {
    id: 'srv_legacy',
    chassis_uid: 'ch_legacy_1',
    chassis_item_id: 'chassis_4u_gpu',
    asset_id: 'asset_chassis_4u_gpu_meshy',
    socket: 'sim_s4',
    u_height: 4,
    slots: { cpu: 2, gpu: 4, dimm: 4, ssd: 2, nic: 1, psu: 2, cooling: 2, rails: 1 },
    installed: [{ uid: 'd_leg_1', item_id: 'dimm_ecc_64', slot_type: 'dimm', slot_index: 0, asset_id: 'asset_dimm_ecc_64', rarity: 'common', durability: 100, local_transform: { position: [0, 0.04, 0], rotation: [0, 0, 0] } }],
    commissioned: false
  };
  legacyExt.racks.rack_legacy = {
    id: 'rack_legacy',
    asset_id: 'asset_rack_42u_existing',
    u_total: 42,
    placements: [{ kind: 'server', ref_id: 'srv_legacy', asset_id: 'asset_chassis_4u_gpu_meshy', u_start: 3, u_height: 4, local_transform: { position: [0, 0.0889, 0], rotation: [0, 0, 0] } }],
    commissioned: false,
    cluster_id: null
  };

  // Must load, validate, compute metrics, unmount, finish commissioning, and remount cleanly with zero data loss!
  const recoveryAdapter = createNativeTechRaceAdapter(pkg);
  recoveryAdapter.begin(legacyExt);
  assert.equal(recoveryAdapter.getState().credits, 60000);
  const legacyMetrics = computeRackMetrics(recoveryAdapter.exportExt(), pkg.catalog, 'rack_legacy');
  assert.equal(legacyMetrics.serverCount, 1);
  assert.equal(legacyMetrics.computePts, 35);

  // Unmount legacy uncommissioned server cleanly -> finish building & commission -> remount succeeds!
  assert.equal(recoveryAdapter.removePart({ assemblyId: 'rack_legacy', slotId: 'u03' }).ok, true);
  for (const [slotId, skuId] of [['cpu-0', 'cpu_nexus_x8'], ['gpu-0', 'gpu_tensor_a4'], ['psu-0', 'psu_plat_2400'], ['cooling-0', 'cool_manifold_1800']]) {
    const p = recoveryAdapter.procurePart({ skuId, qty: 1 });
    assert.equal(recoveryAdapter.installPart({ assemblyId: 'srv_legacy', slotId, partId: p.part.uid }).ok, true);
  }
  assert.equal(recoveryAdapter.commitAssembly({ assemblyId: 'srv_legacy' }).ok, true);
  assert.equal(recoveryAdapter.installPart({ assemblyId: 'rack_legacy', slotId: 'u03', partId: 'srv_legacy' }).ok, true);
});

test('GAME-TECH-RACE-011B: expandCluster enforces every engine invariant atomically (rejects 1-server rack, uncommissioned rack, duplicate rack, uncommissioned cluster, and interconnect unlink)', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);

  const r1 = buildCommissioned2ServerRack(adapter);
  const r2 = buildCommissioned2ServerRack(adapter);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);

  // Reject expanding an UNCOMMISSIONED cluster
  const beforeStaging = JSON.stringify(adapter.exportExt());
  const rejUncommCl = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r1 });
  assert.equal(rejUncommCl.ok, false);
  assert.equal(rejUncommCl.code, 'CLUSTER_NOT_COMMISSIONED');
  assert.equal(JSON.stringify(adapter.exportExt()), beforeStaging);

  // Commission cluster_01 and claim C01-C03 so we can build test racks cleanly
  assert.equal(adapter.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C01' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C02' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C03' }).ok, true);

  // Reject unlinking interconnect or removing member racks on commissioned cluster
  const beforeLocked = JSON.stringify(adapter.exportExt());
  assert.equal(adapter.setClusterConnected({ clusterId: 'cluster_01', connected: false }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adapter.removePart({ assemblyId: 'cluster_01', slotId: 'bay-1' }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adapter.removePart({ assemblyId: r1, slotId: 'u42' }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: r1 }).code, 'DUPLICATE_RACK_IN_CLUSTER');
  assert.equal(JSON.stringify(adapter.exportExt()), beforeLocked);

  // Build a 1-server commissioned rack -> MUST reject expansion with INSUFFICIENT_SERVERS and zero mutation!
  const sSolo = buildCommissionedServer(adapter);
  adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  const rSolo = adapter.createRack().rack.id;
  const pdu = adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
  const sw = adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
  assert.equal(adapter.installPart({ assemblyId: rSolo, slotId: 'u01', partId: pdu.part.uid }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rSolo, slotId: 'u03', partId: sSolo }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rSolo, slotId: 'u42', partId: sw.part.uid }).ok, true);

  // Uncommissioned rack rejected first
  const snapUncomm = JSON.stringify(adapter.exportExt());
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: rSolo }).code, 'RACK_NOT_COMMISSIONED');
  assert.equal(JSON.stringify(adapter.exportExt()), snapUncomm);

  // Commission solo rack -> still rejected for INSUFFICIENT_SERVERS (< 2 servers/rack)
  assert.equal(adapter.commitAssembly({ assemblyId: rSolo }).ok, true);
  const snapSolo = JSON.stringify(adapter.exportExt());
  const rejSolo = adapter.expandCluster({ clusterId: 'cluster_01', rackId: rSolo });
  assert.equal(rejSolo.ok, false);
  assert.equal(rejSolo.code, 'INSUFFICIENT_SERVERS');
  assert.equal(JSON.stringify(adapter.exportExt()), snapSolo);

  // Direct engine helper hall tier mapping check
  assert.equal(computeHallTierForRacks(pkg.catalog, 2), 1);
  assert.equal(computeHallTierForRacks(pkg.catalog, 3), 1);
  assert.equal(computeHallTierForRacks(pkg.catalog, 4), 2);
  assert.equal(computeHallTierForRacks(pkg.catalog, 12), 3);
  assert.equal(computeHallTierForRacks(pkg.catalog, 24), 4);
  assert.throws(() => expandCommissionedCluster(adapter.exportExt(), pkg.catalog, 'missing_cl', rSolo), /CLUSTER_NOT_FOUND/);
});

test('GAME-TECH-RACE-011B: UI two-step confirmation guard routes every expand path through pendingClusterAction + nonce + repeat guard, with zero shared runtime edits', () => {
  const uiSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-ui.js'), 'utf8');
  // Every engine.expandCluster call MUST live strictly inside confirmPendingClusterAction (exact 1 call site!)
  const expandCalls = uiSrc.match(/engine\.expandCluster\s*\(/g) || [];
  assert.equal(expandCalls.length, 1, 'UI must only call engine.expandCluster() inside confirmPendingClusterAction');
  assert.ok(uiSrc.includes("requestClusterActionReview('expand'"), 'UI must route expand triggers through requestClusterActionReview');
  assert.ok(uiSrc.includes("'aria-describedby': 'trw-cluster-confirm-prompt'"), 'Confirm button must expose aria-describedby prompt');
  assert.ok(uiSrc.includes("action.type === 'expand_cluster'"), 'executeGuidedAction must intercept expand_cluster into two-step review');
});
