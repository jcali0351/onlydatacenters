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
  addPart,
  procurePart,
  createServerFromChassis,
  installComponent,
  createRack,
  mountRackItem,
  computeRackMetrics,
  expandCommissionedCluster,
  computeHallTierForRacks,
  evaluatePilotRackSignoff,
  claimPilotRackSignoff,
  findLegacyUncommissionedMembers,
  decommissionLegacyClusterForRepair,
  evaluateStarterInventoryReturns,
  computePreC01BudgetReserve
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
import { createCampaign, startingSite } from '../campaign.js';
import { createSaves, CURRENT as SAVES_CURRENT, SLOT as SAVES_SLOT } from '../saves.js';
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

function createRealCampaignHarness({ storage, initialSite = null, initialCharacter = null } = {}) {
  const map = storage || new Map();
  const box = {
    writes: 0,
    getItem: k => map.get(k) ?? null,
    setItem(k, v) { this.writes++; map.set(k, String(v)); },
    removeItem: k => map.delete(k)
  };
  if (initialSite !== null || initialCharacter !== null) {
    map.set(SAVES_CURRENT, JSON.stringify([
      initialSite ? JSON.stringify(initialSite) : null,
      initialCharacter ? JSON.stringify(initialCharacter) : null
    ]));
  }
  const saves = createSaves({ storage: box, rules: GEAR_RULES, startingSite });
  const gear = GEAR_RULES.createGear({ storage: saves.character });
  if (initialCharacter) {
    gear.recall();
  } else {
    gear.take(gear.make({ kind: 'helmet', l: 2, r: 1 }));
    gear.gain(120);
  }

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

test('GAME-TECH-RACE-011B (HOLD-1): campaign validate-before-bind preserves rejected future schema_ver 9.9 and corrupt credits -1 tech_race_ext verbatim across autosave, store(), retry, reload, slots, and portable export', async () => {
  const pkg = await loadTechRacePackageData();
  const baseChar = GEAR_RULES.createGear({ storage: makeMemStorage() }).state;
  const charStr = JSON.stringify(baseChar);

  // Case A: Future schema_ver '9.9' with 55,800 cr + chassis_4u_gpu_1_1 + future payload field
  const futureExt = {
    ...defaultTechRaceExt(),
    schema_ver: '9.9',
    credits: 55800,
    inventory: [{ uid: 'chassis_4u_gpu_1_1', item_id: 'chassis_4u_gpu', rarity: 'common', durability: 100 }],
    future_flag: { proof: 99 }
  };
  const futureSite = { ...startingSite(), cash: 64200, tech_race_ext: futureExt };
  const hA = createRealCampaignHarness({ initialSite: futureSite, initialCharacter: baseChar });
  try {
    assert.equal(hA.campaign.begin(), true);
    assert.equal(hA.campaign.techRace, null);

    // First Workbench open / bind attempt MUST throw BEFORE binding campaign.techRace
    assert.throws(
      () => createNativeTechRaceAdapter({ ...pkg, campaign: hA.campaign }),
      /UNSUPPORTED_SAVE_VERSION/
    );
    assert.equal(hA.campaign.techRace, null, 'campaign.techRace MUST stay null on rejected future save');

    // Explicit store() immediately after rejected bind: BOTH futureExt AND character bytes stay byte-identical!
    assert.equal(hA.campaign.store(), true);
    const afterImmediatePair = JSON.parse(hA.map.get(SAVES_CURRENT));
    assert.deepEqual(JSON.parse(afterImmediatePair[0]).tech_race_ext, futureExt);
    assert.equal(afterImmediatePair[1], charStr, 'Character bytes MUST remain exact on explicit store()');

    // Simulate >10s live campaign autosave (operate(dt) calls store() every 10s) AND explicit store()
    const writesBeforeAuto = hA.box.writes;
    for (let i = 0; i < 12; i++) hA.campaign.step(1, false);
    assert.ok(hA.box.writes > writesBeforeAuto, '10s campaign autosave must have executed');
    assert.equal(hA.campaign.store(), true);

    // Check raw stored checkpoint: rejected future tech_race_ext MUST still be preserved verbatim!
    const afterAutoPair = JSON.parse(hA.map.get(SAVES_CURRENT));
    const afterAutoSite = JSON.parse(afterAutoPair[0]);
    assert.deepEqual(afterAutoSite.tech_race_ext, futureExt, '10s autosave & store() MUST NOT overwrite future schema_ver 9.9 with default 1.0/60k');
    assert.equal(afterAutoPair[1], JSON.stringify(hA.gear.state), 'Live campaign character state remains intact during autosave');

    // Retry Workbench bind -> STILL rejects without binding or corrupting!
    assert.throws(
      () => createNativeTechRaceAdapter({ ...pkg, campaign: hA.campaign }),
      /UNSUPPORTED_SAVE_VERSION/
    );
    assert.equal(hA.campaign.techRace, null);

    // Save to slots 0..2 and portable export -> verify verbatim preservation across hard reload!
    assert.equal(hA.saves.save(0), true);
    assert.equal(hA.saves.save(1), true);
    assert.equal(hA.saves.save(2), true);
    const portable = hA.saves.text();
    const portableSite = JSON.parse(JSON.parse(portable).data[0]);
    assert.deepEqual(portableSite.tech_race_ext, futureExt, 'Portable export MUST preserve opaque rejected future save verbatim');

    // Hard reload into a brand-new campaign instance
    const hA2 = createRealCampaignHarness({ storage: new Map(hA.map) });
    try {
      assert.equal(hA2.campaign.begin(), true);
      assert.equal(hA2.campaign.store(), true);
      const reloadedSite = JSON.parse(JSON.parse(hA2.map.get(SAVES_CURRENT))[0]);
      assert.deepEqual(reloadedSite.tech_race_ext, futureExt);
    } finally {
      hA2.cleanup();
    }
  } finally {
    hA.cleanup();
  }

  // Case B: Corrupt credits: -1
  const corruptExt = { ...defaultTechRaceExt(), credits: -1 };
  const corruptSite = { ...startingSite(), tech_race_ext: corruptExt };
  const hB = createRealCampaignHarness({ initialSite: corruptSite, initialCharacter: baseChar });
  try {
    assert.equal(hB.campaign.begin(), true);
    assert.throws(
      () => createNativeTechRaceAdapter({ ...pkg, campaign: hB.campaign }),
      /MALFORMED_SAVE/
    );
    assert.equal(hB.campaign.techRace, null, 'campaign.techRace MUST stay null on corrupt credits: -1');
    for (let i = 0; i < 12; i++) hB.campaign.step(1, false);
    assert.equal(hB.campaign.store(), true);
    const storedB = JSON.parse(JSON.parse(hB.map.get(SAVES_CURRENT))[0]);
    assert.deepEqual(storedB.tech_race_ext, corruptExt, 'Explicit store() and autosave MUST preserve corrupt tech_race_ext verbatim');
  } finally {
    hB.cleanup();
  }

  // Case C: Already-bound valid adapter detaches cleanly when loading a slot with future schema_ver 9.9!
  const validSite = { ...startingSite(), tech_race_ext: defaultTechRaceExt() };
  const hC = createRealCampaignHarness({ initialSite: validSite, initialCharacter: baseChar });
  try {
    assert.equal(hC.campaign.begin(), true);
    const validAdapter = createNativeTechRaceAdapter({ ...pkg, campaign: hC.campaign });
    assert.equal(hC.campaign.techRace, validAdapter);
    // Write future save into slot 1 and load it into the active campaign
    hC.map.set(SAVES_SLOT + 1, JSON.stringify({
      kind: PORTABLE_KIND,
      v: PORTABLE_VERSION,
      when: 1767225600000,
      data: [JSON.stringify(futureSite), charStr]
    }));
    assert.equal(hC.saves.load(1), true);
    assert.equal(hC.campaign.begin(), true);
    assert.equal(hC.campaign.techRace, null, 'Bound adapter MUST detach when begin() loads an incompatible future save');
    assert.equal(hC.campaign.store(), true);
    const storedC = JSON.parse(JSON.parse(hC.map.get(SAVES_CURRENT))[0]);
    assert.deepEqual(storedC.tech_race_ext, futureExt, 'Detached previous adapter MUST NOT overwrite newly loaded future save');
  } finally {
    hC.cleanup();
  }
});

test('GAME-TECH-RACE-011B (HOLD-2): authentic pre-011B legacy locked cluster with empty srv_01 supports opt-in reversible maintenance and full recovery with zero hot-edit loophole or duplicate rewards', async () => {
  const pkg = await loadTechRacePackageData();

  // 1. Construct Native's EXACT authentic pre-011B live save:
  //    empty srv_01 (4,200 cr, commissioned: false) + 3 complete commissioned servers (3 * 12,530 = 37,590 cr)
  //    + 2 commissioned racks (2 * 6,400 = 12,800 cr) + commissioned cluster_01 -> 5,410 cr remaining!
  const legacyExt = defaultTechRaceExt();
  const ch1 = procurePart(legacyExt, pkg.catalog, 'chassis_4u_gpu').part;
  createServerFromChassis(legacyExt, pkg.catalog, 'srv_01', ch1.uid); // intentionally empty & uncommissioned!

  const makeCompleteServer = (sid) => {
    const ch = procurePart(legacyExt, pkg.catalog, 'chassis_4u_gpu').part;
    createServerFromChassis(legacyExt, pkg.catalog, sid, ch.uid);
    for (const skuId of ['cpu_nexus_x8', 'gpu_tensor_a4', 'psu_plat_2400', 'cool_manifold_1800']) {
      const p = procurePart(legacyExt, pkg.catalog, skuId).part;
      installComponent(legacyExt, pkg.catalog, sid, p.uid, 0);
    }
    legacyExt.servers[sid].commissioned = true;
  };
  makeCompleteServer('srv_02');
  makeCompleteServer('srv_03');
  makeCompleteServer('srv_04');

  // Create rack_01 (with legacy empty srv_01 at u03 and complete srv_02 at u07) and rack_02 (srv_03, srv_04)
  for (const [rid, sA, sB] of [['rack_01', 'srv_01', 'srv_02'], ['rack_02', 'srv_03', 'srv_04']]) {
    const fr = procurePart(legacyExt, pkg.catalog, 'rack_42u_frame').part;
    const pdu = procurePart(legacyExt, pkg.catalog, 'pdu_zero_u_20kw').part;
    const sw = procurePart(legacyExt, pkg.catalog, 'switch_tor_1u').part;
    legacyExt.inventory = legacyExt.inventory.filter(p => ![fr.uid, pdu.uid, sw.uid].includes(p.uid));
    createRack(legacyExt, rid, 42);
    legacyExt.racks[rid].placements.push(
      { kind: 'pdu', ref_id: 'pdu_zero_u_20kw', asset_id: 'asset_pdu_2u_20kw', u_start: 1, u_height: 2, inventory_uid: pdu.uid },
      { kind: 'server', ref_id: sA, asset_id: 'asset_chassis_4u_gpu_meshy', u_start: 3, u_height: 4 },
      { kind: 'server', ref_id: sB, asset_id: 'asset_chassis_4u_gpu_meshy', u_start: 7, u_height: 4 },
      { kind: 'switch', ref_id: 'switch_tor_1u', asset_id: 'asset_switch_tor_1u_meshy', u_start: 42, u_height: 1, inventory_uid: sw.uid }
    );
    legacyExt.racks[rid].commissioned = true;
    legacyExt.racks[rid].cluster_id = 'cluster_01';
  }
  legacyExt.clusters.cluster_01 = {
    id: 'cluster_01',
    rack_ids: ['rack_01', 'rack_02'],
    connected: true,
    commissioned: true,
    hall_tier: 1,
    score: 888
  };
  assert.equal(legacyExt.credits, 5410, 'Exact Native authentic pre-011B balance must be 5,410 cr');

  // 2. Load unchanged on candidate: verify exact pre-repair brick barriers & detection
  const ad = createNativeTechRaceAdapter(pkg);
  ad.begin(legacyExt);
  assert.equal(ad.getState().credits, 5410);
  const legacyList = findLegacyUncommissionedMembers(ad.exportExt(), pkg.catalog, 'cluster_01');
  assert.equal(legacyList.length, 1);
  assert.equal(legacyList[0].serverId, 'srv_01');
  assert.equal(legacyList[0].rackId, 'rack_01');
  assert.equal(legacyList[0].slotId, 'u03');
  assert.equal(ad.getState().legacyMaintenance.hasLockedIncompleteMember, true);

  // Pre-repair barriers confirmed intact (zero silent auto-mutation)
  const preRepairSnap = JSON.stringify(ad.exportExt());
  assert.equal(ad.removePart({ assemblyId: 'rack_01', slotId: 'u03' }).code, 'CLUSTER_COMMISSIONED');
  const tmpPsu = ad.procurePart({ skuId: 'psu_plat_2400', qty: 1 });
  assert.equal(tmpPsu.ok, true);
  assert.equal(ad.installPart({ assemblyId: 'srv_01', slotId: 'psu-0', partId: tmpPsu.part.uid }).code, 'SERVER_MOUNTED_IN_RACK');
  assert.equal(ad.commitAssembly({ assemblyId: 'srv_01' }).code, 'EMPTY_SERVER');
  // Return the test PSU to get back to exact 5,410 cr before starting repair flow
  assert.equal(ad.returnStarterPart({ partUid: tmpPsu.part.uid }).ok, true);
  assert.equal(ad.getState().credits, 5410);

  // Cluster Workspace projection surfaces opt-in legacy repair action cleanly
  const wsBefore = buildClusterWorkspace(ad.getState(), {
    catalog: pkg.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canExpandCluster: true,
    canRepairLegacy: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });
  assert.equal(wsBefore.legacyRepairControl.canDecommissionForRepair, true);
  assert.equal(wsBefore.fixActions[0].action.type, 'review_legacy_repair');

  // 3. Test REVERSIBILITY: opt-in unlock preserves all IDs/racks/connected/credits & immediately re-commissions cleanly!
  const unlock1 = ad.repairLegacyCluster({ clusterId: 'cluster_01' });
  assert.equal(unlock1.ok, true);
  assert.equal(ad.exportExt().clusters.cluster_01.commissioned, false);
  assert.deepEqual(ad.exportExt().clusters.cluster_01.rack_ids, ['rack_01', 'rack_02']);
  assert.equal(ad.exportExt().clusters.cluster_01.connected, true);
  assert.equal(ad.getState().credits, 5410);
  const relock = ad.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(relock.ok, true, 'Unlocking legacy cluster MUST be 100% reversible before unmounting');
  assert.equal(ad.exportExt().clusters.cluster_01.commissioned, true);

  // 4. Test FULL RECOVERY: unlock -> unmount srv_01 -> claim Pilot Sign-Off (rack_02) -> buy 4 real parts (8,330 cr)
  //    -> commission srv_01 (600 pts) -> remount -> re-commission rack_01 (1,200 pts) -> re-commission cluster_01 (2,400 pts)!
  assert.equal(ad.repairLegacyCluster({ clusterId: 'cluster_01' }).ok, true);
  // Zero hot-edit loophole: srv_01 and srv_02 are STILL mounted in rack_01, so editing either while mounted MUST reject!
  assert.equal(ad.removePart({ assemblyId: 'srv_02', slotId: 'cpu-0' }).code, 'SERVER_MOUNTED_IN_RACK');

  // Unmount empty srv_01 from rack_01/u03 (rack_02 & srv_02..04 preserved verbatim)
  const unm = ad.removePart({ assemblyId: 'rack_01', slotId: 'u03' });
  assert.equal(unm.ok, true);
  assert.equal(ad.exportExt().racks.rack_01.commissioned, false);
  assert.equal(ad.exportExt().racks.rack_02.commissioned, true);

  // Claim Pilot Rack Sign-Off (+10,000 cr via rack_02 -> 15,410 cr), zero free parts!
  const po = ad.claimPilotObjective();
  assert.equal(po.ok, true);
  assert.equal(po.reward.rackId, 'rack_02');
  assert.equal(ad.getState().credits, 15410);

  // Buy & install all 4 required real components (1,600 + 5,400 + 590 + 740 = 8,330 cr -> 7,080 cr left)
  for (const [slotId, skuId] of [['cpu-0', 'cpu_nexus_x8'], ['gpu-0', 'gpu_tensor_a4'], ['psu-0', 'psu_plat_2400'], ['cooling-0', 'cool_manifold_1800']]) {
    const p = ad.procurePart({ skuId, qty: 1 });
    assert.equal(p.ok, true);
    assert.equal(ad.installPart({ assemblyId: 'srv_01', slotId, partId: p.part.uid }).ok, true);
  }
  assert.equal(ad.getState().credits, 7080);
  const cmSrv = ad.commitAssembly({ assemblyId: 'srv_01' });
  assert.equal(cmSrv.ok, true);
  assert.equal(cmSrv.metrics.computePts, 600);

  // Remount commissioned srv_01 at u03, re-commission rack_01 (1,200 pts), re-commission cluster_01 (2,400 pts)
  assert.equal(ad.installPart({ assemblyId: 'rack_01', slotId: 'u03', partId: 'srv_01' }).ok, true);
  const cmRk1 = ad.commitAssembly({ assemblyId: 'rack_01' });
  assert.equal(cmRk1.ok, true);
  assert.equal(cmRk1.metrics.computePts, 1200);

  const cmCl = ad.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(cmCl.ok, true);
  assert.equal(cmCl.metrics.computePts, 2400);
  assert.equal(cmCl.score, 1138);

  // 5. After recovery (and on any normal commissioned cluster), repairLegacyCluster MUST reject NO_LEGACY_INCOMPLETE_MEMBER!
  assert.deepEqual(findLegacyUncommissionedMembers(ad.exportExt(), pkg.catalog, 'cluster_01'), []);
  const normalSnap = JSON.stringify(ad.exportExt());
  assert.equal(ad.repairLegacyCluster({ clusterId: 'cluster_01' }).code, 'NO_LEGACY_INCOMPLETE_MEMBER');
  assert.throws(() => decommissionLegacyClusterForRepair(ad.exportExt(), pkg.catalog, 'cluster_01'), /NO_LEGACY_INCOMPLETE_MEMBER/);
  assert.equal(JSON.stringify(ad.exportExt()), normalSnap);

  // 6. Pre-claimed C01 case: legacy repair MUST preserve claimed_drops and prevent duplicate C01 or retroactive Pilot Sign-Off!
  const preClaimedExt = structuredClone(legacyExt);
  preClaimedExt.claimed_drops.push('contract_c01_first_light');
  preClaimedExt.credits = 17410; // 5,410 + 12,000 already claimed
  const adPre = createNativeTechRaceAdapter(pkg);
  adPre.begin(preClaimedExt);
  assert.equal(adPre.repairLegacyCluster({ clusterId: 'cluster_01' }).ok, true);
  assert.equal(adPre.removePart({ assemblyId: 'rack_01', slotId: 'u03' }).ok, true);
  for (const [slotId, skuId] of [['cpu-0', 'cpu_nexus_x8'], ['gpu-0', 'gpu_tensor_a4'], ['psu-0', 'psu_plat_2400'], ['cooling-0', 'cool_manifold_1800']]) {
    const p = adPre.procurePart({ skuId, qty: 1 });
    assert.equal(adPre.installPart({ assemblyId: 'srv_01', slotId, partId: p.part.uid }).ok, true);
  }
  assert.equal(adPre.commitAssembly({ assemblyId: 'srv_01' }).ok, true);
  assert.equal(adPre.installPart({ assemblyId: 'rack_01', slotId: 'u03', partId: 'srv_01' }).ok, true);
  assert.equal(adPre.commitAssembly({ assemblyId: 'rack_01' }).ok, true);
  assert.equal(adPre.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);
  assert.equal(adPre.acceptContract({ contractId: 'C01' }).code, 'DUPLICATE_CLAIM', 'C01 MUST NOT be claimable twice after legacy repair');
  assert.equal(adPre.claimPilotObjective().code, 'STARTER_SUPERSEDED', 'Pilot Sign-Off MUST stay closed when C01 was already claimed');
});

test('GAME-TECH-RACE-011B (HOLD-3): exact overstock repro (16 DIMMs, 16 SSDs, 4 NICs) recovers cleanly via pre-C01 verified acquisition return through C01->C04 with zero unbounded mint', async () => {
  const pkg = await loadTechRacePackageData();
  const ad = createNativeTechRaceAdapter(pkg);
  assert.equal(ad.getState().credits, 60000);

  // 1. Reproduce Native's EXACT overstock spend: 16 DIMMs (320) + 16 SSDs (480) + 4 NICs (650) = 15,400 cr -> 44,600 cr left
  for (let i = 0; i < 16; i++) assert.equal(ad.procurePart({ skuId: 'dimm_ecc_64', qty: 1 }).ok, true);
  for (let i = 0; i < 16; i++) assert.equal(ad.procurePart({ skuId: 'ssd_nvme_4t', qty: 1 }).ok, true);
  for (let i = 0; i < 4; i++) assert.equal(ad.procurePart({ skuId: 'nic_opt_200', qty: 1 }).ok, true);
  assert.equal(ad.getState().credits, 44600);

  // Verify raw 45% salvage math reproduces Native's exact shortfall (30,072 < 31,460)
  const rawSalvage = 16 * Math.round(320 * 0.45) + 16 * Math.round(480 * 0.45) + 4 * Math.round(650 * 0.45);
  assert.equal(rawSalvage, 6932);
  assert.equal(44600 - 31460 + 10000 + rawSalvage, 30072);

  // 2. Build minimum rack_01 (31,460 cr) -> 13,140 cr left; claim Pilot Rack Sign-Off (+10,000 cr) -> 23,140 cr left
  const r1 = buildCommissioned2ServerRack(ad);
  assert.equal(ad.getState().credits, 13140);
  assert.equal(ad.claimPilotObjective().ok, true);
  assert.equal(ad.getState().credits, 23140);

  // 3. Budget reserve warning + procurement warnings + guided next step surface verified acquisition return
  const stWarn = ad.getState();
  assert.equal(stWarn.starterBudget.applies, true);
  assert.equal(stWarn.starterBudget.belowReserve, true);
  assert.equal(stWarn.starterBudget.minRemainingRequiredSpend, 31460);
  assert.equal(stWarn.starterBudget.shortfallCredits, 8320);
  assert.equal(stWarn.starterReturns.optionalCount, 36);
  assert.equal(stWarn.starterReturns.optionalRefund, 15400);
  assert.equal(stWarn.procurement.find(p => p.skuId === 'dimm_ecc_64').exceedsStarterReserve, true);

  const progWarn = buildProgressionDashboard(stWarn, stWarn.assemblies.find(a => a.id === r1));
  assert.equal(progWarn.nextStep.action.type, 'return_starter_spares');

  // 4. Test single-part verified return (+320 cr) followed by optional batch return (+15,080 cr -> 38,540 cr total; net mint <= 0!)
  const firstDimmUid = stWarn.starterReturns.optionalParts.find(p => p.itemId === 'dimm_ecc_64').uid;
  const singleRet = ad.returnStarterPart({ partUid: firstDimmUid });
  assert.equal(singleRet.ok, true);
  assert.equal(singleRet.returned.refund, 320);
  assert.equal(ad.getState().credits, 23460);
  // Duplicate return of same UID must reject
  assert.equal(ad.returnStarterPart({ partUid: firstDimmUid }).code, 'PART_NOT_FOUND');

  const batchRet = ad.returnUnusedStarterParts({ optionalOnly: true });
  assert.equal(batchRet.ok, true);
  assert.equal(batchRet.returned.returnedCount, 35);
  assert.equal(batchRet.returned.totalRefund, 15080);
  assert.equal(ad.getState().credits, 38540, '100% verified acquisition return restores exact 38,540 cr (zero net mint)');
  assert.equal(ad.getState().starterBudget.belowReserve, false);
  assert.equal(ad.getState().starterReturns.optionalCount, 0);

  // 5. Complete rack_02 (31,460 cr -> 7,080 cr left), cluster_01, C01->C03, rack_03->expand->C04, rack_04->Tier 2 Hall A!
  const r2 = buildCommissioned2ServerRack(ad);
  assert.equal(ad.getState().credits, 7080);
  assert.equal(ad.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(ad.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  assert.equal(ad.commitAssembly({ assemblyId: 'cluster_01' }).ok, true);
  assert.equal(ad.acceptContract({ contractId: 'C01' }).ok, true);
  assert.equal(ad.acceptContract({ contractId: 'C02' }).ok, true);
  assert.equal(ad.acceptContract({ contractId: 'C03' }).ok, true);

  // Post-C01: starter return window MUST close permanently!
  const postDimm = ad.procurePart({ skuId: 'dimm_ecc_64', qty: 1 });
  assert.equal(postDimm.ok, true);
  assert.equal(ad.returnStarterPart({ partUid: postDimm.part.uid }).code, 'STARTER_RETURN_CLOSED');
  assert.equal(ad.returnUnusedStarterParts({ optionalOnly: true }).code, 'STARTER_RETURN_CLOSED');
  assert.equal(ad.getState().starterBudget.applies, false);

  // Continue through C04 & Tier 2 Hall A
  const r3 = buildCommissioned2ServerRack(ad);
  assert.equal(ad.expandCluster({ clusterId: 'cluster_01', rackId: r3 }).ok, true);
  assert.equal(ad.acceptContract({ contractId: 'C04' }).ok, true);
  const r4 = buildCommissioned2ServerRack(ad);
  const exp4 = ad.expandCluster({ clusterId: 'cluster_01', rackId: r4 });
  assert.equal(exp4.ok, true);
  assert.equal(exp4.hallTier, 2);

  // 6. Anti-minting guards: loot, fabricated/unprocured items, rare items, and damaged items MUST ALL reject atomically!
  const guardExt = defaultTechRaceExt();
  // Fabricated item (no PART_PROCURED event)
  const fab = addPart(guardExt, pkg.catalog, 'dimm_ecc_64', 'common', 'fab_dimm_1');
  // Loot-dropped item (LOOT_DROPPED event)
  const loot = addPart(guardExt, pkg.catalog, 'ssd_nvme_4t', 'common', 'loot_ssd_1');
  guardExt.events_log.push({ tick: 2, type: 'LOOT_DROPPED', uid: loot.uid, contract_key: 'fake_drop', rarity: 'common' });
  // Rare procured item (not starter common)
  const rare = procurePart(guardExt, pkg.catalog, 'dimm_ecc_64', 'rare', 'rare_dimm_1').part;
  // Damaged procured item (durability < base_durability)
  const dmg = procurePart(guardExt, pkg.catalog, 'nic_opt_200', 'common', 'dmg_nic_1').part;
  dmg.durability = 85;
  // Inflated-cost event cap proof (even if event had higher cost, capped by catalog common price)
  const capped = procurePart(guardExt, pkg.catalog, 'dimm_ecc_64', 'common', 'cap_dimm_1').part;
  const capEvt = guardExt.events_log.find(e => e.type === 'PART_PROCURED' && e.uid === capped.uid);
  capEvt.cost = 99999;

  const adGuard = createNativeTechRaceAdapter(pkg);
  adGuard.begin(guardExt);
  const beforeGuard = JSON.stringify(adGuard.exportExt());
  assert.equal(adGuard.returnStarterPart({ partUid: fab.uid }).code, 'UNVERIFIED_ACQUISITION_COST');
  assert.equal(adGuard.returnStarterPart({ partUid: loot.uid }).code, 'LOOT_NOT_RETURNABLE');
  assert.equal(adGuard.returnStarterPart({ partUid: rare.uid }).code, 'PART_NOT_STARTER_COMMON');
  assert.equal(adGuard.returnStarterPart({ partUid: dmg.uid }).code, 'PART_NOT_UNUSED');
  assert.equal(JSON.stringify(adGuard.exportExt()), beforeGuard, 'Rejected returns MUST leave state untouched');

  const capRes = adGuard.returnStarterPart({ partUid: capped.uid });
  assert.equal(capRes.ok, true);
  assert.equal(capRes.returned.refund, 320, 'Verified refund MUST be capped by catalog common cost (zero minting)');
  assert.equal(evaluateStarterInventoryReturns(adGuard.exportExt(), pkg.catalog).eligibleCount, 0);
  assert.equal(computePreC01BudgetReserve(adGuard.exportExt(), pkg.catalog).applies, true);
});

test('GAME-TECH-RACE-011B: UI two-step confirmation guards enforce single nonce-checked confirm call site for expandCluster, claimPilotObjective, repairLegacyCluster, and starter returns', () => {
  const uiSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-ui.js'), 'utf8');
  assert.equal((uiSrc.match(/engine\.expandCluster\s*\(/g) || []).length, 1, 'UI must only call engine.expandCluster() inside confirmPendingClusterAction');
  assert.equal((uiSrc.match(/engine\.claimPilotObjective\s*\(/g) || []).length, 1, 'UI must only call engine.claimPilotObjective() inside confirmPendingPilotClaim');
  assert.equal((uiSrc.match(/engine\.repairLegacyCluster\s*\(/g) || []).length, 1, 'UI must only call engine.repairLegacyCluster() inside confirmPendingClusterAction');
  assert.equal((uiSrc.match(/engine\.returnUnusedStarterParts\s*\(/g) || []).length, 1, 'UI must only call engine.returnUnusedStarterParts() inside confirmPendingStarterReturn');
  assert.equal((uiSrc.match(/engine\.returnStarterPart\s*\(/g) || []).length, 1, 'UI must only call engine.returnStarterPart() inside confirmPendingStarterReturn');
  assert.ok(uiSrc.includes("requestClusterActionReview('expand'"));
  assert.ok(uiSrc.includes("requestClusterActionReview('legacy_repair'"));
  assert.ok(uiSrc.includes('requestPilotClaimReview('));
  assert.ok(uiSrc.includes('requestStarterReturnReview('));
  assert.ok(uiSrc.includes("'aria-describedby': 'trw-cluster-confirm-prompt'"));
  assert.ok(uiSrc.includes("'aria-describedby': 'trw-pilot-confirm-prompt'"));
  assert.ok(uiSrc.includes("'aria-describedby': 'trw-return-confirm-prompt'"));
  assert.ok(uiSrc.includes("action.type === 'expand_cluster'"));
  assert.ok(uiSrc.includes("action.type === 'claim_pilot_objective'"));
  assert.ok(uiSrc.includes("action.type === 'return_starter_spares'"));
});
