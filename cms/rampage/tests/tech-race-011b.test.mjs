// GAME-TECH-RACE-011B — Unified 60k + Pilot Rack Sign-Off Solvency, Legacy Live-Save Recovery,
// Commissioned-Cluster Expansion, Corrupt/Future Save Rejection, Locked-Rack Uncommissioned Server
// Non-Destructive Compatibility & Two-Step Confirmation Tests
// Run with: node --test cms/rampage/tests/tech-race-011b.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadTechRacePackageData,
  createNativeTechRaceAdapter,
  PILOT_RACK_SIGNOFF
} from '../tech-race-adapter.js';
import {
  defaultTechRaceExt,
  hydrateCheckpointWithTechRace,
  procurePart,
  createServerFromChassis,
  installComponent,
  createRack,
  mountRackItem,
  computeRackMetrics,
  expandCommissionedCluster,
  computeHallTierForRacks,
  evaluatePilotRackSignoff,
  claimPilotRackSignoff
} from '../tech-race/js/tech_race_engine.mjs';
import {
  defaultTechRaceExt as codecDefaultTechRaceExt,
  validateTechRaceExt,
  loadTechRaceFromCheckpoint,
  writeTechRaceToCheckpoint,
  loadFromPortableExport,
  writeToPortableExport,
  preserveTechRaceOnSiteSave,
  PORTABLE_KIND,
  PORTABLE_VERSION
} from '../tech-race/js/checkpoint_v2_adapter_v4.mjs';
import { buildProgressionDashboard } from '../tech-race-progression.js';
import { buildChallengeBoard } from '../tech-race-contracts.js';
import { buildClusterWorkspace } from '../tech-race-cluster.js';
import { createSaves, CURRENT as SAVES_CURRENT } from '../saves.js';
import { createGear } from '../gear.js';
import * as GEAR_RULES from '../gear.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

function makeMemStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); }
  };
}

function buildCommissionedServer(adapter, { includeRails = false, reuseChassisUid = null } = {}) {
  let chassisUid = reuseChassisUid;
  if (!chassisUid) {
    const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
    assert.equal(ch.ok, true, `Failed to procure chassis: ${ch.message}`);
    chassisUid = ch.part.uid;
  }
  const created = adapter.createServer({ chassisUid });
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

function buildCommissioned2ServerRack(adapter, { includeRails = false, firstServerChassisUid = null } = {}) {
  const s1 = buildCommissionedServer(adapter, { includeRails, reuseChassisUid: firstServerChassisUid });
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

test('GAME-TECH-RACE-011B: unified 60,000 cr start preserves legacy saves verbatim with zero schema bloat, zero retroactive grant, and strict corrupt/future save rejection', async () => {
  const pkg = await loadTechRacePackageData();
  const freshEngine = defaultTechRaceExt();
  const freshCodec = codecDefaultTechRaceExt();
  assert.equal(freshEngine.credits, 60000);
  assert.equal(freshCodec.credits, 60000);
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

  // Existing post-C01 legacy save preserves exact credits & blocks retroactive Pilot Rack Sign-Off!
  const charStr = '{"name":"John H.","role":"engineer","xp":777}';
  const postC01Ext = {
    ...freshEngine,
    credits: 12080,
    claimed_drops: ['contract_c01_first_light'],
    inventory: [{ uid: 'legacy_dimm_1', item_id: 'dimm_ecc_64', rarity: 'rare', durability: 100 }],
    current_tick: 42
  };
  const legacySite = { v: 1, cash: 60000, raids: 0, contract: 0, nextRaid: 150, units: [], tech_race_ext: postC01Ext };
  const rawLegacy = JSON.stringify([JSON.stringify(legacySite), charStr]);

  const loaded = loadTechRaceFromCheckpoint(rawLegacy);
  assert.equal(loaded.tech_race_ext.credits, 12080);
  assert.deepEqual(loaded.tech_race_ext.claimed_drops, ['contract_c01_first_light']);

  const adapter = createNativeTechRaceAdapter(pkg);
  adapter.begin(loaded.tech_race_ext);
  assert.equal(adapter.getState().credits, 12080, 'Hydration MUST NOT silently mint credits');
  const po = adapter.getState().pilotObjective;
  assert.equal(po.status, 'superseded');
  assert.equal(po.eligible, false);
  assert.equal(po.blockReason, 'STARTER_SUPERSEDED');

  const beforeRetro = JSON.stringify(adapter.exportExt());
  const retroRes = adapter.claimPilotObjective();
  assert.equal(retroRes.ok, false);
  assert.equal(retroRes.code, 'STARTER_SUPERSEDED');
  assert.equal(retroRes.mutated, false);
  assert.equal(JSON.stringify(adapter.exportExt()), beforeRetro, 'Post-C01 save MUST NOT receive retroactive starter grant');

  // Strict corrupt & future-version save rejection (zero mutation on bad input)
  assert.throws(() => validateTechRaceExt({ ...freshCodec, schema_ver: '2.0' }), /UNSUPPORTED_SAVE_VERSION/);
  assert.throws(() => hydrateCheckpointWithTechRace({ version: 'checkpoint.v2', tech_race_ext: { ...freshEngine, schema_ver: '9.9' } }), /UNSUPPORTED_SAVE_VERSION/);
  assert.throws(() => loadTechRaceFromCheckpoint(JSON.stringify([JSON.stringify({ v: 1, tech_race_ext: { ...freshCodec, schema_ver: '2.0' } }), charStr])), /UNSUPPORTED_SAVE_VERSION/);
  assert.throws(() => loadTechRaceFromCheckpoint(JSON.stringify([JSON.stringify({ v: 1, tech_race_ext: null }), charStr])), /MALFORMED_SAVE/);
  assert.throws(() => loadTechRaceFromCheckpoint(JSON.stringify([JSON.stringify({ v: 1, tech_race_ext: { ...freshCodec, credits: -50 } }), charStr])), /MALFORMED_SAVE/);
  assert.throws(() => loadTechRaceFromCheckpoint(JSON.stringify([JSON.stringify({ v: 1, tech_race_ext: { ...freshCodec, claimed_drops: [123] } }), charStr])), /MALFORMED_SAVE/);
  assert.throws(() => loadTechRaceFromCheckpoint('{corrupt json'), /MALFORMED_SAVE/);
  assert.throws(() => loadFromPortableExport({ kind: PORTABLE_KIND, v: 2, when: 1767225600000, data: [null, null] }), /UNSUPPORTED_SAVE_VERSION/);
  assert.throws(() => loadFromPortableExport({ kind: PORTABLE_KIND, v: 1, when: 1234.5, data: [null, null] }), /MALFORMED_SAVE/);

  // Exact [null,null] reset still preserved verbatim (001F guarantee)
  const rawNull = '[null,null]';
  assert.equal(writeTechRaceToCheckpoint(rawNull, loadTechRaceFromCheckpoint(rawNull).tech_race_ext), rawNull);
  assert.equal(preserveTechRaceOnSiteSave(null, JSON.stringify(legacySite)), null);
});

test('GAME-TECH-RACE-011B: Native HOLD live legacy save (55,800 cr + chassis_4u_gpu_1_1) preserves exact state until deliberate Pilot Rack Sign-Off, supports backup/restore & slots 0-2, and clears C01->C04 + Tier 2 Hall A', async () => {
  const pkg = await loadTechRacePackageData();
  const storage = makeMemStorage();
  const gear = createGear({ storage: makeMemStorage() });
  const saves = createSaves({ storage, now: () => 1767225600000, rules: GEAR_RULES });
  const charObj = { ...gear.state, level: 4, xp: 120 };
  const charStr = JSON.stringify(charObj);

  // 1. Construct exact Native pre-011B live save: started at 60,000 cr, bought 1 common chassis_4u_gpu -> 55,800 cr + chassis_4u_gpu_1_1
  const nativeLegacyExt = defaultTechRaceExt();
  const buyChassis = procurePart(nativeLegacyExt, pkg.catalog, 'chassis_4u_gpu', 'common', 'chassis_4u_gpu_1_1');
  assert.equal(buyChassis.cost, 4200);
  assert.equal(nativeLegacyExt.credits, 55800);
  assert.equal(nativeLegacyExt.inventory[0].uid, 'chassis_4u_gpu_1_1');

  const nativeSite = {
    v: 1,
    cash: 60000,
    raids: 0,
    contract: 0,
    nextRaid: 150,
    units: [['pod', -18, -52, 0, 34]],
    tech_race_ext: nativeLegacyExt
  };
  assert.equal(saves.checkpoint(nativeSite, charObj), true);
  assert.equal(saves.save(0), true, 'Backup to slot 0 before recovery');
  const portableBackupBeforeRecovery = saves.text();
  assert.ok(portableBackupBeforeRecovery.includes('chassis_4u_gpu_1_1'));

  // 2. Reload on candidate -> MUST preserve exact 55,800 cr + chassis_4u_gpu_1_1 verbatim!
  const loaded = loadTechRaceFromCheckpoint(storage.getItem(SAVES_CURRENT));
  assert.equal(loaded.tech_race_ext.credits, 55800);
  assert.equal(loaded.tech_race_ext.inventory[0].uid, 'chassis_4u_gpu_1_1');
  assert.equal(loaded.characterJsonString, charStr);

  const adapter = createNativeTechRaceAdapter(pkg);
  adapter.begin(loaded.tech_race_ext);
  assert.equal(adapter.getState().credits, 55800);

  // Pilot Rack Sign-Off is NOT yet eligible before commissioning rack_01
  const preRackPilot = adapter.claimPilotObjective();
  assert.equal(preRackPilot.ok, false);
  assert.equal(preRackPilot.code, 'GATE_PILOT_RACK_REQUIRED');
  assert.equal(adapter.getState().credits, 55800);

  // 3. Follow Native's EXACT repro steps:
  //    Commission rack_01 (2 servers, reusing chassis_4u_gpu_1_1) -> 28,540 cr
  const r1 = buildCommissioned2ServerRack(adapter, { firstServerChassisUid: 'chassis_4u_gpu_1_1' });
  assert.equal(adapter.getState().credits, 28540, 'Exact Native balance after rack_01 commissioned');

  //    Build & commission srv_03 and srv_04 -> 3,480 cr
  const s3 = buildCommissionedServer(adapter);
  const s4 = buildCommissionedServer(adapter);
  assert.equal(adapter.getState().credits, 3480, 'Exact Native balance after srv_03/srv_04 commissioned');

  //    Buy & seat second rack frame -> 1,280 cr (reproduces Native's exact -2,920 cr wall!)
  const fr2 = adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  assert.equal(fr2.ok, true);
  const rk2 = adapter.createRack();
  assert.equal(rk2.ok, true);
  const r2 = rk2.rack.id;
  assert.equal(adapter.getState().credits, 1280, 'Exact Native 1,280 cr wall reproduced');

  //    Confirm PDU (1,400) & switch (2,800) fail INSUFFICIENT_CREDITS and C01 fails GATE_RACKS_FAILED before sign-off
  assert.equal(adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 }).code, 'INSUFFICIENT_CREDITS');
  assert.equal(adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 }).code, 'INSUFFICIENT_CREDITS');
  assert.equal(adapter.acceptContract({ contractId: 'C01' }).code, 'GATE_RACKS_FAILED');

  // 4. Guided progression & Challenge Board now surface Pilot Rack Sign-Off (+10,000 cr) for explicit review!
  let st = adapter.getState();
  let rackAsm = st.assemblies.find(a => a.id === r2);
  const prog = buildProgressionDashboard(st, rackAsm);
  assert.equal(prog.nextStep.action.type, 'claim_pilot_objective');
  const board = buildChallengeBoard(st, { contractsPack: pkg.contractsPack, canSubmit: true, canClaimPilot: true });
  assert.equal(board.pilotObjective.eligible, true);
  assert.equal(board.pilotObjective.canClaimNow, true);
  assert.equal(board.pilotObjective.qualifyingRackId, r1);
  assert.equal(board.contracts.length, 12, '12 core contracts unchanged');

  // 5. Deliberate redemption of Pilot Rack Sign-Off -> +10,000 cr (1,280 -> 11,280 cr) and duplicate blocked!
  const pilotClaim = adapter.claimPilotObjective();
  assert.equal(pilotClaim.ok, true, `Pilot sign-off failed: ${pilotClaim.message}`);
  assert.equal(pilotClaim.reward.credits, 10000);
  assert.equal(pilotClaim.reward.claimKey, PILOT_RACK_SIGNOFF.claim_key);
  assert.equal(adapter.getState().credits, 11280);

  const dupSnap = JSON.stringify(adapter.exportExt());
  const dupPilot = adapter.claimPilotObjective();
  assert.equal(dupPilot.ok, false);
  assert.equal(dupPilot.code, 'DUPLICATE_CLAIM');
  assert.equal(JSON.stringify(adapter.exportExt()), dupSnap);

  // 6. Finish rack_02 (PDU 1,400 + switch 2,800 -> 7,080 cr left), seat cluster_01, claim C01->C03, build rack_03->C04, rack_04->Tier 2 Hall A!
  const pdu2 = adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
  const sw2 = adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
  assert.equal(pdu2.ok, true);
  assert.equal(sw2.ok, true);
  assert.equal(adapter.installPart({ assemblyId: r2, slotId: 'u01', partId: pdu2.part.uid }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: r2, slotId: 'u03', partId: s3 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: r2, slotId: 'u07', partId: s4 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: r2, slotId: 'u42', partId: sw2.part.uid }).ok, true);
  assert.equal(adapter.commitAssembly({ assemblyId: r2 }).ok, true);
  assert.equal(adapter.getState().credits, 7080);

  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  assert.equal(adapter.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);

  // Claim C01 (+12k), C02 (+15k), C03 (+18k) -> 52,080 cr!
  assert.equal(adapter.acceptContract({ contractId: 'C01' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C02' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C03' }).ok, true);
  assert.equal(adapter.getState().credits, 52080);

  // Build rack_03 (31,460 cr) -> expand cluster_01 -> claim C04 (+24k -> 44,620 cr)!
  const r3 = buildCommissioned2ServerRack(adapter);
  const exp3 = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r3 });
  assert.equal(exp3.ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C04' }).ok, true);
  assert.equal(adapter.getState().credits, 44620);

  // Build rack_04 (31,460 cr) -> expand cluster_01 -> reaches Tier 2 · Hall A!
  const r4 = buildCommissioned2ServerRack(adapter);
  const exp4 = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r4 });
  assert.equal(exp4.ok, true);
  assert.equal(exp4.hallTier, 2);
  assert.match(adapter.getState().tierLabel, /Tier 2 · Hall A/);

  // 7. Save redemption state across checkpoint, all 3 slots (slot 1 & 2), portable export, backup restore (slot 0), and wipe/reset!
  const postRecoverySite = { ...nativeSite, tech_race_ext: adapter.save() };
  assert.equal(saves.checkpoint(postRecoverySite, charObj), true);
  assert.equal(saves.save(1), true);
  assert.equal(saves.save(2), true);
  const portableAfterRecovery = saves.text();

  // Reload from slot 1 -> redemption key persists, cannot re-claim Pilot Rack Sign-Off!
  assert.equal(saves.load(1), true);
  const reloadedSlot1 = loadTechRaceFromCheckpoint(storage.getItem(SAVES_CURRENT));
  assert.equal(reloadedSlot1.characterJsonString, charStr);
  assert.ok(reloadedSlot1.tech_race_ext.claimed_drops.includes(PILOT_RACK_SIGNOFF.claim_key));
  const checkAdapter = createNativeTechRaceAdapter(pkg);
  checkAdapter.begin(reloadedSlot1.tech_race_ext);
  assert.equal(checkAdapter.claimPilotObjective().code, 'DUPLICATE_CLAIM');

  // Restore pre-recovery portable backup -> exact original 55,800 cr + chassis_4u_gpu_1_1, no pilot claim!
  assert.equal(saves.restore(portableBackupBeforeRecovery), true);
  const restoredPre = loadTechRaceFromCheckpoint(storage.getItem(SAVES_CURRENT));
  assert.equal(restoredPre.tech_race_ext.credits, 55800);
  assert.equal(restoredPre.tech_race_ext.claimed_drops.length, 0);
  assert.equal(restoredPre.characterJsonString, charStr);

  // Restore post-recovery portable export -> exact C04 + Tier 2 Hall A + claimed pilot key!
  assert.equal(saves.restore(portableAfterRecovery), true);
  const restoredPost = loadTechRaceFromCheckpoint(storage.getItem(SAVES_CURRENT));
  assert.equal(restoredPost.tech_race_ext.credits, 13160);
  assert.equal(restoredPost.tech_race_ext.clusters.cluster_01.hall_tier, 2);
  assert.ok(restoredPost.tech_race_ext.claimed_drops.includes(PILOT_RACK_SIGNOFF.claim_key));

  // Wipe/reset clears site cleanly without resurrecting old state
  assert.equal(saves.resetSite(charObj), true);
  const afterReset = loadTechRaceFromCheckpoint(storage.getItem(SAVES_CURRENT));
  assert.equal(afterReset.tech_race_ext.credits, 60000);
  assert.equal(afterReset.tech_race_ext.claimed_drops.length, 0);
  assert.equal(writeTechRaceToCheckpoint(storage.getItem(SAVES_CURRENT), checkAdapter.save()), JSON.stringify([null, charStr]));
});

test('GAME-TECH-RACE-011B: legacy save with nonessential parts bought (DIMMs/SSDs/NIC/rails/legacy CPU) still recovers cleanly via Pilot Rack Sign-Off without cheats', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  // Simulate legacy 60k player who bought nonessential upgrades before building racks:
  // dimm_ecc_64 (320) + ssd_nvme_4t (410) + nic_opt_200 (680) + rails_4u_slide (220) + cpu_legacy_s1 (400) = 2,030 cr!
  for (const skuId of ['dimm_ecc_64', 'ssd_nvme_4t', 'nic_opt_200', 'rails_4u_slide', 'cpu_legacy_s1']) {
    assert.equal(adapter.procurePart({ skuId, qty: 1 }).ok, true);
  }
  assert.equal(adapter.getState().credits, 60000 - 2030);

  // Build rack_01 (31,460 cr) -> 26,510 cr left -> claim Pilot Rack Sign-Off (+10,000 cr -> 36,510 cr)
  const r1 = buildCommissioned2ServerRack(adapter);
  assert.equal(adapter.getState().credits, 26510);
  const pilot = adapter.claimPilotObjective();
  assert.equal(pilot.ok, true);
  assert.equal(adapter.getState().credits, 36510);

  // Build rack_02 (31,460 cr) -> 5,050 cr left -> form cluster_01 -> claim C01 (+12k) -> completely solvent!
  const r2 = buildCommissioned2ServerRack(adapter);
  assert.equal(adapter.getState().credits, 5050);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  assert.equal(adapter.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C01' }).ok, true);
  assert.equal(adapter.getState().credits, 17050);
});

test('GAME-TECH-RACE-011B: disposable fresh 60k playthrough progresses legitimately Pilot Sign-Off -> C01 -> C07 and Tier 1 -> Tier 2 Hall A with zero injected credits and lossless reload', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  assert.equal(adapter.getState().credits, 60000);

  // Build rack_01 with rails (31,820 cr -> 28,180 cr left) -> claim Pilot Rack Sign-Off (+10,000 cr -> 38,180 cr)
  const r1 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  assert.equal(adapter.getState().credits, 60000 - 31820);
  const pilotRes = adapter.claimPilotObjective();
  assert.equal(pilotRes.ok, true);
  assert.equal(adapter.getState().credits, 60000 - 31820 + 10000);

  // Build rack_02 with rails (31,820 cr -> 6,360 cr left)
  const r2 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  assert.equal(adapter.getState().credits, 6360);

  // Seat into cluster_01 and commission First Cluster (Tier 1 · Pod Alpha)
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  const commRes = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(commRes.ok, true);
  assert.equal(commRes.hallTier, 1);

  // Claim C01 (+12k), C02 (+15k), C03 (+18k) and verify duplicate claim rejects atomically
  for (const [cid, reward] of [['C01', 12000], ['C02', 15000], ['C03', 18000]]) {
    const beforeCr = adapter.getState().credits;
    const clm = adapter.acceptContract({ contractId: cid });
    assert.equal(clm.ok, true, `${cid} should succeed: ${clm.message}`);
    assert.equal(clm.reward.credits, reward);
    assert.equal(adapter.getState().credits, beforeCr + reward);
  }
  const dupBefore = JSON.stringify(adapter.exportExt());
  assert.equal(adapter.acceptContract({ contractId: 'C01' }).code, 'DUPLICATE_CLAIM');
  assert.equal(adapter.claimPilotObjective().code, 'DUPLICATE_CLAIM');
  assert.equal(JSON.stringify(adapter.exportExt()), dupBefore);

  // Verify post-commissioned cluster_01 guides to rack_03 -> confirmed expansion -> C04
  const r3 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  assert.equal(adapter.selectStage('cluster_row').ok, true);
  const st3 = adapter.getState();
  const prog3 = buildProgressionDashboard(st3, st3.assemblies.find(a => a.kind === 'cluster_row'));
  assert.equal(prog3.nextStep.action.type, 'expand_cluster');
  assert.equal(prog3.nextStep.action.rackId, r3);
  const ws3 = buildClusterWorkspace(st3, { catalog: pkg.catalog, canSetConnected: true, canCommitCluster: true, canExpandCluster: true, canInstallRack: true, canRemoveRack: true });
  assert.equal(ws3.expansionControl.canExpand, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-3', partId: r3 }).code, 'CLUSTER_LOCKED');

  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: r3 }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C04' }).ok, true);

  // rack_04 -> Tier 2 · Hall A -> C05 & C06
  const r4 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  const exp4 = adapter.expandCluster({ clusterId: 'cluster_01', rackId: r4 });
  assert.equal(exp4.ok, true);
  assert.equal(exp4.hallTier, 2);
  assert.match(adapter.getState().tierLabel, /Tier 2 · Hall A/);
  assert.equal(adapter.acceptContract({ contractId: 'C05' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C06' }).ok, true);

  // rack_05 -> C07
  const r5 = buildCommissioned2ServerRack(adapter, { includeRails: true });
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: r5 }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C07' }).ok, true);

  const expectedFinalCredits = 60000 + 10000 - 5 * 31820 + (12000 + 15000 + 18000 + 24000 + 32000 + 36000 + 42000);
  assert.equal(adapter.getState().credits, expectedFinalCredits);
  assert.equal(expectedFinalCredits, 89900);

  // Lossless checkpoint + portable round-trip
  const charStr = '{"name":"John H.","role":"engineer","xp":999}';
  const baseRaw = JSON.stringify([JSON.stringify({ v: 1, cash: 60000, raids: 0, contract: 0, nextRaid: 150, units: [] }), charStr]);
  const savedRaw = writeTechRaceToCheckpoint(baseRaw, adapter.save());
  const reloaded = loadTechRaceFromCheckpoint(savedRaw);
  const adapter2 = createNativeTechRaceAdapter(pkg);
  adapter2.begin(reloaded.tech_race_ext);
  assert.equal(adapter2.getState().credits, 89900);
  assert.equal(adapter2.exportExt().clusters.cluster_01.rack_ids.length, 5);
  assert.equal(adapter2.exportExt().clusters.cluster_01.hall_tier, 2);
  assert.equal(adapter2.exportExt().claimed_drops.length, 8); // 1 pilot sign-off + 7 contracts C01-C07
  assert.equal(JSON.parse(savedRaw)[1], charStr);

  const port = { kind: PORTABLE_KIND, v: PORTABLE_VERSION, when: 1767225600000, data: JSON.parse(savedRaw) };
  const pRound = writeToPortableExport(port, loadFromPortableExport(port).tech_race_ext);
  assert.equal(JSON.parse(pRound.data[0]).tech_race_ext.credits, 89900);
  assert.equal(pRound.data[1], charStr);
});

test('GAME-TECH-RACE-011B: uncommissioned-server mount loophole closed AND legitimate legacy mounted uncommissioned servers inside locked racks (both standalone & inside commissioned clusters) remain non-destructive', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);

  // 1. New uncommissioned server mount MUST reject atomically with SERVER_NOT_COMMISSIONED
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  const srv = adapter.createServer({ chassisUid: ch.part.uid }).server;
  const dimm = adapter.procurePart({ skuId: 'dimm_ecc_64', qty: 1 });
  assert.equal(adapter.installPart({ assemblyId: srv.id, slotId: 'dimm-0', partId: dimm.part.uid }).ok, true);
  adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  const rk = adapter.createRack().rack;
  const beforeSnap = JSON.stringify(adapter.exportExt());
  const rejMount = adapter.installPart({ assemblyId: rk.id, slotId: 'u03', partId: srv.id });
  assert.equal(rejMount.ok, false);
  assert.equal(rejMount.code, 'SERVER_NOT_COMMISSIONED');
  assert.equal(JSON.stringify(adapter.exportExt()), beforeSnap);

  const rawExt = defaultTechRaceExt();
  const rawCh = procurePart(rawExt, pkg.catalog, 'chassis_4u_gpu').part;
  createServerFromChassis(rawExt, pkg.catalog, 'srv_raw', rawCh.uid);
  createRack(rawExt, 'rack_raw', 42);
  assert.throws(() => mountRackItem(rawExt, pkg.catalog, 'rack_raw', 'server', 'srv_raw', 3), /SERVER_NOT_COMMISSIONED/);

  // 2. Build a realistic legacy save containing a commissioned rack (rack_01) AND commissioned cluster (cluster_01)
  //    whose already-mounted server srv_01 had commissioned: false from pre-011B rules!
  const seedAdapter = createNativeTechRaceAdapter(pkg);
  const sr1 = buildCommissioned2ServerRack(seedAdapter);
  assert.equal(seedAdapter.claimPilotObjective().ok, true);
  const sr2 = buildCommissioned2ServerRack(seedAdapter);
  assert.equal(seedAdapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: sr1 }).ok, true);
  assert.equal(seedAdapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: sr2 }).ok, true);
  assert.equal(seedAdapter.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);
  assert.equal(seedAdapter.acceptContract({ contractId: 'C01' }).ok, true);
  assert.equal(seedAdapter.acceptContract({ contractId: 'C02' }).ok, true);
  assert.equal(seedAdapter.acceptContract({ contractId: 'C03' }).ok, true);

  // Case A: Standalone commissioned rack (NOT in cluster) containing a mounted uncommissioned server
  const standaloneExt = seedAdapter.exportExt();
  delete standaloneExt.clusters.cluster_01;
  standaloneExt.racks[sr1].cluster_id = null;
  standaloneExt.racks[sr2].cluster_id = null;
  standaloneExt.servers.srv_01.commissioned = false; // legacy pre-011B mounted uncommissioned server in locked rack!

  const adA = createNativeTechRaceAdapter(pkg);
  adA.begin(standaloneExt);
  assert.equal(adA.exportExt().racks[sr1].commissioned, true);
  assert.equal(adA.exportExt().servers.srv_01.commissioned, false);
  // Hot-installing a component directly into a server mounted in a locked rack MUST reject atomically!
  const spareDimm = adA.procurePart({ skuId: 'dimm_ecc_64', qty: 1 });
  assert.equal(spareDimm.ok, true);
  const snapA = JSON.stringify(adA.exportExt());
  assert.equal(adA.installPart({ assemblyId: 'srv_01', slotId: 'dimm-0', partId: spareDimm.part.uid }).code, 'SERVER_MOUNTED_IN_RACK');
  assert.equal(adA.removePart({ assemblyId: 'srv_01', slotId: 'cpu-0' }).code, 'SERVER_MOUNTED_IN_RACK');
  assert.throws(() => installComponent(adA.exportExt(), pkg.catalog, 'srv_01', spareDimm.part.uid, 0), /SERVER_MOUNTED_IN_LOCKED_RACK/);
  assert.equal(JSON.stringify(adA.exportExt()), snapA, 'Rejected hot-edit on locked rack server must leave state untouched');

  // Non-destructive recovery on standalone locked rack: unmount srv_01 -> rack unlocks cleanly -> commission srv_01 -> remount -> re-commission!
  assert.equal(adA.removePart({ assemblyId: sr1, slotId: 'u03' }).ok, true);
  assert.equal(adA.exportExt().racks[sr1].commissioned, false);
  assert.equal(adA.commitAssembly({ assemblyId: 'srv_01' }).ok, true);
  assert.equal(adA.installPart({ assemblyId: sr1, slotId: 'u03', partId: 'srv_01' }).ok, true);
  assert.equal(adA.commitAssembly({ assemblyId: sr1 }).ok, true);

  // Case B: Locked rack INSIDE a commissioned cluster containing a legacy mounted uncommissioned server
  const clusteredExt = seedAdapter.exportExt();
  clusteredExt.servers.srv_01.commissioned = false;
  const adB = createNativeTechRaceAdapter(pkg);
  adB.begin(clusteredExt);
  const mB = computeRackMetrics(adB.exportExt(), pkg.catalog, sr1);
  assert.equal(mB.serverCount, 2);
  assert.equal(mB.computePts, 1200);
  const srvViewB = adB.getState().assemblies.find(a => a.id === 'srv_01');
  assert.ok(srvViewB.diagnostics.some(d => d.code === 'LEGACY_MOUNTED_SERVER'));

  // Locked cluster prevents destructive unmount or hot-edits on legacy mounted server
  const snapB = JSON.stringify(adB.exportExt());
  assert.equal(adB.removePart({ assemblyId: sr1, slotId: 'u03' }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adB.removePart({ assemblyId: 'srv_01', slotId: 'gpu-0' }).code, 'SERVER_MOUNTED_IN_RACK');
  assert.equal(JSON.stringify(adB.exportExt()), snapB);

  // Expanding cluster_01 with a new commissioned rack_03 STILL succeeds non-destructively!
  const sr3 = buildCommissioned2ServerRack(adB);
  const expB = adB.expandCluster({ clusterId: 'cluster_01', rackId: sr3 });
  assert.equal(expB.ok, true, `Expansion with legacy rack_01 must succeed: ${expB.message}`);
  assert.equal(expB.cluster.rack_ids.length, 3);
  assert.equal(adB.acceptContract({ contractId: 'C04' }).ok, true);
});

test('GAME-TECH-RACE-011B: Pilot Rack Sign-Off & expandCluster enforce every engine invariant atomically', async () => {
  const pkg = await loadTechRacePackageData();

  // Pilot Rack Sign-Off rejects low-compute (< 600 pts) commissioned rack (e.g. legacy 1-DIMM rack = 35 pts)
  const lowExt = defaultTechRaceExt();
  lowExt.servers.srv_low = {
    id: 'srv_low', chassis_uid: 'ch_1', chassis_item_id: 'chassis_4u_gpu', asset_id: 'asset_chassis_4u_gpu_meshy',
    socket: 'sim_s4', u_height: 4, slots: { cpu: 2, gpu: 4, dimm: 4, ssd: 2, nic: 1, psu: 2, cooling: 2, rails: 1 },
    installed: [{ uid: 'd1', item_id: 'dimm_ecc_64', slot_type: 'dimm', slot_index: 0, asset_id: 'asset_dimm_ecc_64', rarity: 'common', durability: 100 }],
    commissioned: true
  };
  lowExt.racks.rack_low = {
    id: 'rack_low', asset_id: 'asset_rack_42u_existing', u_total: 42, commissioned: true, cluster_id: null,
    placements: [
      { kind: 'pdu', ref_id: 'pdu_zero_u_20kw', asset_id: 'asset_pdu_20kw', u_start: 1, u_height: 2 },
      { kind: 'server', ref_id: 'srv_low', asset_id: 'asset_chassis_4u_gpu_meshy', u_start: 3, u_height: 4 },
      { kind: 'switch', ref_id: 'switch_tor_1u', asset_id: 'asset_switch_tor_1u', u_start: 42, u_height: 1 }
    ]
  };
  const lowEval = evaluatePilotRackSignoff(lowExt, pkg.catalog);
  assert.equal(lowEval.eligible, false);
  assert.equal(lowEval.blockReason, 'GATE_PILOT_COMPUTE_FAILED');
  assert.throws(() => claimPilotRackSignoff(lowExt, pkg.catalog), /GATE_PILOT_COMPUTE_FAILED/);

  // expandCluster rejects uncommissioned cluster, unlinking interconnect, duplicate rack, uncommissioned rack, 1-server rack
  const adapter = createNativeTechRaceAdapter(pkg);
  const r1 = buildCommissioned2ServerRack(adapter);
  assert.equal(adapter.claimPilotObjective().ok, true);
  const r2 = buildCommissioned2ServerRack(adapter);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);

  const beforeStaging = JSON.stringify(adapter.exportExt());
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: r1 }).code, 'CLUSTER_NOT_COMMISSIONED');
  assert.equal(JSON.stringify(adapter.exportExt()), beforeStaging);

  assert.equal(adapter.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C01' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C02' }).ok, true);
  assert.equal(adapter.acceptContract({ contractId: 'C03' }).ok, true);

  const beforeLocked = JSON.stringify(adapter.exportExt());
  assert.equal(adapter.setClusterConnected({ clusterId: 'cluster_01', connected: false }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adapter.removePart({ assemblyId: 'cluster_01', slotId: 'bay-1' }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adapter.removePart({ assemblyId: r1, slotId: 'u42' }).code, 'CLUSTER_COMMISSIONED');
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: r1 }).code, 'DUPLICATE_RACK_IN_CLUSTER');
  assert.equal(JSON.stringify(adapter.exportExt()), beforeLocked);

  const sSolo = buildCommissionedServer(adapter);
  adapter.procurePart({ skuId: 'rack_42u_frame', qty: 1 });
  const rSolo = adapter.createRack().rack.id;
  const pdu = adapter.procurePart({ skuId: 'pdu_zero_u_20kw', qty: 1 });
  const sw = adapter.procurePart({ skuId: 'switch_tor_1u', qty: 1 });
  assert.equal(adapter.installPart({ assemblyId: rSolo, slotId: 'u01', partId: pdu.part.uid }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rSolo, slotId: 'u03', partId: sSolo }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rSolo, slotId: 'u42', partId: sw.part.uid }).ok, true);
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: rSolo }).code, 'RACK_NOT_COMMISSIONED');
  assert.equal(adapter.commitAssembly({ assemblyId: rSolo }).ok, true);
  assert.equal(adapter.expandCluster({ clusterId: 'cluster_01', rackId: rSolo }).code, 'INSUFFICIENT_SERVERS');

  assert.equal(computeHallTierForRacks(pkg.catalog, 2), 1);
  assert.equal(computeHallTierForRacks(pkg.catalog, 4), 2);
  assert.equal(computeHallTierForRacks(pkg.catalog, 12), 3);
  assert.equal(computeHallTierForRacks(pkg.catalog, 24), 4);
  assert.throws(() => expandCommissionedCluster(adapter.exportExt(), pkg.catalog, 'missing_cl', rSolo), /CLUSTER_NOT_FOUND/);
});

test('GAME-TECH-RACE-011B: UI two-step confirmation guards enforce single nonce-checked confirm call site for BOTH expandCluster and claimPilotObjective', () => {
  const uiSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-ui.js'), 'utf8');
  const expandCalls = uiSrc.match(/engine\.expandCluster\s*\(/g) || [];
  assert.equal(expandCalls.length, 1, 'UI must only call engine.expandCluster() inside confirmPendingClusterAction');
  const pilotCalls = uiSrc.match(/engine\.claimPilotObjective\s*\(/g) || [];
  assert.equal(pilotCalls.length, 1, 'UI must only call engine.claimPilotObjective() inside confirmPendingPilotClaim');
  assert.ok(uiSrc.includes("requestClusterActionReview('expand'"));
  assert.ok(uiSrc.includes('requestPilotClaimReview('));
  assert.ok(uiSrc.includes("'aria-describedby': 'trw-cluster-confirm-prompt'"));
  assert.ok(uiSrc.includes("'aria-describedby': 'trw-pilot-confirm-prompt'"));
  assert.ok(uiSrc.includes("action.type === 'expand_cluster'"));
  assert.ok(uiSrc.includes("action.type === 'claim_pilot_objective'"));
});
