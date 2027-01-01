import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createNativeTechRaceAdapter,
  loadTechRacePackageData
} from '../tech-race-adapter.js';
import {
  buildClusterWorkspace,
  evaluateClusterGates,
  UNAVAILABLE_TOPOLOGY_FIELDS
} from '../tech-race-cluster.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '../../..');

function buyAndInstall(adapter, assemblyId, slotId, skuId) {
  const proc = adapter.procurePart({ skuId, qty: 1 });
  assert.equal(proc.ok, true, `procure ${skuId} failed: ${proc.code} ${proc.message}`);
  const inst = adapter.installPart({ assemblyId, slotId, partId: proc.part.uid });
  assert.equal(inst.ok, true, `install ${skuId} -> ${assemblyId}/${slotId} failed: ${inst.code} ${inst.message}`);
  return inst;
}

function buildCommissionedServer(adapter) {
  adapter.selectAssembly('bench-new-chassis');
  const ch = buyAndInstall(adapter, 'bench-new-chassis', 'chassis-0', 'chassis_4u_gpu');
  const sid = ch.payload.assemblyId;
  buyAndInstall(adapter, sid, 'cpu-0', 'cpu_nexus_x8');
  buyAndInstall(adapter, sid, 'gpu-0', 'gpu_tensor_a4');
  buyAndInstall(adapter, sid, 'psu-0', 'psu_plat_2400');
  buyAndInstall(adapter, sid, 'cooling-0', 'cool_manifold_1800');
  const committed = adapter.commitAssembly({ assemblyId: sid });
  assert.equal(committed.ok, true, `commit server ${sid} failed: ${committed.code}`);
  return sid;
}

function buildCommissionedRack(adapter, serverCount = 2) {
  const serverIds = [];
  for (let i = 0; i < serverCount; i++) {
    serverIds.push(buildCommissionedServer(adapter));
  }
  adapter.selectAssembly('bench-new-rack');
  const fr = buyAndInstall(adapter, 'bench-new-rack', 'frame-0', 'rack_42u_frame');
  const rid = fr.payload.assemblyId;
  buyAndInstall(adapter, rid, 'u01', 'pdu_zero_u_20kw');
  const srvSlots = ['u03', 'u07', 'u11'];
  serverIds.forEach((sid, idx) => {
    const m = adapter.installPart({ assemblyId: rid, slotId: srvSlots[idx], partId: sid });
    assert.equal(m.ok, true, `mount ${sid} in ${rid}/${srvSlots[idx]} failed: ${m.code}`);
  });
  buyAndInstall(adapter, rid, 'u42', 'switch_tor_1u');
  const committed = adapter.commitAssembly({ assemblyId: rid });
  assert.equal(committed.ok, true, `commit rack ${rid} failed: ${committed.code}`);
  return rid;
}

test('GAME-TECH-RACE-010: empty cluster projection discloses Unavailable topology fields, degrades cleanly read-only, and causes zero mutation', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const extBefore = structuredClone(adapter.exportExt());

  const ws = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });

  assert.equal(ws.cluster.id, 'cluster_01');
  assert.equal(ws.cluster.exists, false);
  assert.equal(ws.totals.rackCount, 0);
  assert.equal(ws.gateEval.blockReason, 'NO_CLUSTER');
  assert.equal(ws.interconnectControl.mode, 'blocked_no_cluster');
  assert.equal(ws.commissionControl.mode, 'blocked_no_cluster');
  assert.ok(ws.fixActions.some(f => f.action?.type === 'select_assembly' && f.action.assemblyId === 'bench-new-chassis'));
  assert.equal(ws.unavailableFields.length, UNAVAILABLE_TOPOLOGY_FIELDS.length);
  assert.ok(ws.unavailableFields.every(f => f.value === 'Unavailable'));

  // Without catalog or action handlers -> degrades cleanly to Unavailable / read-only
  const readOnlyWs = buildClusterWorkspace(adapter.getState(), {
    catalog: null,
    canSetConnected: false,
    canCommitCluster: false,
    canInstallRack: false,
    canRemoveRack: false,
    canNavigate: false
  });
  assert.equal(readOnlyWs.totals.catalogSwitchPortsDisplay, 'Unavailable');
  assert.equal(readOnlyWs.totals.catalogSwitchBandwidthDisplay, 'Unavailable');
  assert.equal(readOnlyWs.interconnectControl.mode, 'unavailable');
  assert.equal(readOnlyWs.commissionControl.mode, 'unavailable');

  // Zero mutation guaranteed
  assert.deepEqual(adapter.exportExt(), extBefore);
});

test('GAME-TECH-RACE-010: detects 1-server commissioned rack blocker (INSUFFICIENT_SERVERS) with exact rack fix navigation and atomic rejection', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const ext = adapter.exportExt();
  ext.credits = 75000;
  adapter.begin(ext);

  const r1 = buildCommissionedRack(adapter, 1);
  const r2 = buildCommissionedRack(adapter, 1);

  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);

  const ws = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });

  assert.equal(ws.cluster.connected, true);
  assert.equal(ws.gateEval.allMet, false);
  assert.equal(ws.gateEval.blockReason, 'INSUFFICIENT_SERVERS');
  assert.equal(ws.commissionControl.canCommission, false);
  assert.equal(ws.commissionControl.mode, 'blocked_verify');

  const srvGate = ws.gateEval.gates.find(g => g.key === 'min_servers_per_rack');
  assert.equal(srvGate.met, false);
  assert.deepEqual(srvGate.offendingRackIds, [r1, r2]);

  const bay1 = ws.bays.find(b => b.slotId === 'bay-1');
  assert.equal(bay1.rack.readyForCluster, false);
  assert.ok(bay1.rack.clusterBlockers[0].includes('1/2'));
  assert.ok(ws.fixActions.some(f => f.action?.type === 'select_assembly' && f.action.assemblyId === r1));

  // Atomic engine rejection -> zero mutation
  const snapBefore = structuredClone(adapter.exportExt());
  const rej = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(rej.ok, false);
  assert.equal(rej.mutated, false);
  assert.equal(rej.code, 'INSUFFICIENT_SERVERS');
  assert.deepEqual(adapter.exportExt(), snapBefore);
});

test('GAME-TECH-RACE-010: full cluster construction, Rack Pool/WIP visibility, atomic link/commission rejections, explicit unlink/relink, Rival Score 1138 & post-commission lock', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const ext = adapter.exportExt();
  ext.credits = 85000;
  adapter.begin(ext);

  const r1 = buildCommissionedRack(adapter, 2);
  const r2 = buildCommissionedRack(adapter, 2);
  // Build one uncommissioned WIP rack (frame only) so Rack Pool & In-Progress table is exercised
  adapter.selectAssembly('bench-new-rack');
  const wipFrame = buyAndInstall(adapter, 'bench-new-rack', 'frame-0', 'rack_42u_frame');
  const r3 = wipFrame.payload.assemblyId;

  const wsPool = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });
  assert.equal(wsPool.rackPool.readyToSeat.length, 2);
  assert.equal(wsPool.rackPool.inProgress.length, 1);
  assert.equal(wsPool.rackPool.inProgress[0].rackId, r3);
  assert.ok(wsPool.rackPool.readyToSeat.every(r => r.readyForCluster && r.canSeat && r.targetBayId === 'bay-1'));

  // Seat rack_01 into bay-1 -> 1/2 racks -> atomic CLUSTER_TOO_SMALL on setClusterConnected & commitAssembly!
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  const wsOne = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });
  assert.equal(wsOne.totals.rackCount, 1);
  assert.equal(wsOne.interconnectControl.mode, 'blocked_verify');
  assert.equal(wsOne.interconnectControl.blockReason, 'CLUSTER_TOO_SMALL');

  const snapOne = structuredClone(adapter.exportExt());
  const rejLink = adapter.setClusterConnected({ clusterId: 'cluster_01', connected: true });
  assert.equal(rejLink.ok, false);
  assert.equal(rejLink.mutated, false);
  assert.equal(rejLink.code, 'CLUSTER_TOO_SMALL');
  assert.deepEqual(adapter.exportExt(), snapOne);

  // Seat rack_02 into bay-2 -> auto-interconnects -> verify exact authoritative power/cooling/compute/catalog specs
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  const wsReady = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });
  assert.equal(wsReady.cluster.connected, true);
  assert.equal(wsReady.totals.rackCount, 2);
  assert.equal(wsReady.totals.serverCount, 4);
  assert.equal(wsReady.totals.switchCount, 2);
  assert.equal(wsReady.totals.pduCount, 2);
  assert.equal(wsReady.totals.computePts, 2400);
  assert.equal(wsReady.totals.powerSupplyW, 40000);
  assert.equal(wsReady.totals.coolingCapW, 8200);
  assert.equal(wsReady.totals.catalogSwitchPorts, 64);
  assert.equal(wsReady.totals.catalogSwitchBandwidthGbps, 12800);
  assert.equal(wsReady.gateEval.allMet, true);
  assert.equal(wsReady.interconnectControl.mode, 'ready_disable');
  assert.equal(wsReady.commissionControl.mode, 'ready_review');

  // Explicit unlink via setClusterConnected(false) -> commission rejects atomically with CLUSTER_NOT_CONNECTED
  assert.equal(adapter.setClusterConnected({ clusterId: 'cluster_01', connected: false }).ok, true);
  const wsUnlinked = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });
  assert.equal(wsUnlinked.cluster.connected, false);
  assert.equal(wsUnlinked.interconnectControl.mode, 'ready_enable');
  assert.equal(wsUnlinked.gateEval.blockReason, 'CLUSTER_NOT_CONNECTED');

  const snapUnlinked = structuredClone(adapter.exportExt());
  const rejUnlinked = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(rejUnlinked.ok, false);
  assert.equal(rejUnlinked.mutated, false);
  assert.equal(rejUnlinked.code, 'CLUSTER_NOT_CONNECTED');
  assert.deepEqual(adapter.exportExt(), snapUnlinked);

  // Explicit re-link via setClusterConnected(true) + bay remove/re-seat check
  assert.equal(adapter.setClusterConnected({ clusterId: 'cluster_01', connected: true }).ok, true);
  assert.equal(adapter.removePart({ assemblyId: 'cluster_01', slotId: 'bay-2' }).ok, true);
  assert.equal(adapter.getState().fleet.clusters[0].connected, false);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  assert.equal(adapter.getState().fleet.clusters[0].connected, true);

  // Commission cluster_01 -> Rival Score 1138, permanently locks cluster & member racks
  const comm = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(comm.ok, true);
  assert.equal(comm.score, 1138);

  const wsDone = buildClusterWorkspace(adapter.getState(), {
    catalog: adapter.catalog,
    canSetConnected: true,
    canCommitCluster: true,
    canInstallRack: true,
    canRemoveRack: true,
    canNavigate: true
  });
  assert.equal(wsDone.cluster.commissioned, true);
  assert.equal(wsDone.totals.rivalScore, 1138);
  assert.equal(wsDone.interconnectControl.mode, 'locked_commissioned');
  assert.equal(wsDone.commissionControl.mode, 'completed');
  assert.equal(wsDone.bays[0].rack.canRemove, false);
  assert.ok(wsDone.fixActions.some(f => f.action?.type === 'open_challenges' && f.action.contractId === 'C01'));

  // Post-commission remove rejects atomically with CLUSTER_COMMISSIONED & zero mutation
  const snapLocked = structuredClone(adapter.exportExt());
  const rejRem = adapter.removePart({ assemblyId: 'cluster_01', slotId: 'bay-1' });
  assert.equal(rejRem.ok, false);
  assert.equal(rejRem.mutated, false);
  assert.equal(rejRem.code, 'CLUSTER_COMMISSIONED');
  assert.deepEqual(adapter.exportExt(), snapLocked);

  // Direct evaluateClusterGates unit sanity
  const emptyEval = evaluateClusterGates({ exists: false, connected: false }, [], adapter.catalog.first_cluster_requirements);
  assert.equal(emptyEval.blockReason, 'NO_CLUSTER');
  assert.equal(emptyEval.allMet, false);
});

test('GAME-TECH-RACE-010: strict isolation, studio.py scoping, and two-step confirmation guard invariants for both cluster & 009 contract actions', () => {
  const clusterSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-cluster.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-ui.js'), 'utf8');
  const studioPy = fs.readFileSync(path.join(REPO_ROOT, 'cms/midnight/studio.py'), 'utf8');

  // Pure projection module isolation
  assert.equal(/\b(document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|THREE|CanvasTexture|Date\.now|Math\.random)\b/.test(clusterSrc), false);
  assert.ok(studioPy.includes('"tech-race-cluster.js"'));
  assert.equal(studioPy.includes('tech-race-cluster.test.mjs'), false);

  // Cluster two-step confirmation guards in tech-race-ui.js
  assert.ok(uiSrc.includes('function requestClusterActionReview('));
  assert.ok(uiSrc.includes('function confirmPendingClusterAction('));
  assert.ok(uiSrc.includes('function cancelPendingClusterAction('));
  assert.ok(uiSrc.includes('if (isClusterAssemblyId(action.assemblyId))'));
  assert.ok(uiSrc.includes("return requestClusterActionReview('commission', action.assemblyId, { focusPanel: true })"));
  assert.ok(uiSrc.includes("if (asm?.kind === 'cluster_row')"));
  assert.ok(uiSrc.includes("id: 'trw-cluster-confirm-action'"));
  assert.ok(uiSrc.includes('expectedNonce !== pendingClusterNonce'));
  assert.ok(uiSrc.includes('const canceledCluster = cancelPendingClusterAction({ restoreFocus: false, rerender: true });'));

  // Preserved 009 contract claim confirmation guard invariants
  assert.ok(uiSrc.includes('function requestContractClaimReview('));
  assert.ok(uiSrc.includes('function confirmPendingContractClaim('));
  assert.ok(uiSrc.includes('const canceledClaim = cancelPendingContractClaim({ restoreFocus: false, rerender: true });'));
});
