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
  TECH_RACE_CONTRACTS_VERSION,
  UNAVAILABLE_TEXT,
  evaluateContractGates,
  evaluateRackReadinessForContract,
  buildChallengeBoard,
  filterChallengeContracts
} from '../tech-race-contracts.js';

function buyAndInstall(adapter, assemblyId, slotId, skuId) {
  const p = adapter.procurePart({ skuId, qty: 1 });
  assert.equal(p.ok, true, `procure ${skuId} failed: ${p.code} ${p.message}`);
  const i = adapter.installPart({ assemblyId, slotId, partId: p.part.uid });
  assert.equal(i.ok, true, `install ${skuId} -> ${assemblyId}/${slotId} failed: ${i.code} ${i.message}`);
  return i;
}

function buildCommissionedServer(adapter) {
  adapter.selectAssembly('bench-new-chassis');
  const seat = buyAndInstall(adapter, 'bench-new-chassis', 'chassis-0', 'chassis_4u_gpu');
  const srvId = seat.payload.assemblyId;
  buyAndInstall(adapter, srvId, 'cpu-0', 'cpu_nexus_x8');
  buyAndInstall(adapter, srvId, 'gpu-0', 'gpu_tensor_a4');
  buyAndInstall(adapter, srvId, 'psu-0', 'psu_plat_2400');
  buyAndInstall(adapter, srvId, 'cooling-0', 'cool_manifold_1800');
  const c = adapter.commitAssembly({ assemblyId: srvId });
  assert.equal(c.ok, true, `commit ${srvId} failed: ${c.code} ${c.message}`);
  return srvId;
}

function buildCommissionedTwoServerRack(adapter) {
  const s1 = buildCommissionedServer(adapter);
  const s2 = buildCommissionedServer(adapter);
  adapter.selectAssembly('bench-new-rack');
  const seatFrame = buyAndInstall(adapter, 'bench-new-rack', 'frame-0', 'rack_42u_frame');
  const rackId = seatFrame.payload.assemblyId;
  buyAndInstall(adapter, rackId, 'u01', 'pdu_zero_u_20kw');
  assert.equal(adapter.installPart({ assemblyId: rackId, slotId: 'u03', partId: s1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: rackId, slotId: 'u07', partId: s2 }).ok, true);
  buyAndInstall(adapter, rackId, 'u42', 'switch_tor_1u');
  const c = adapter.commitAssembly({ assemblyId: rackId });
  assert.equal(c.ok, true, `commit ${rackId} failed: ${c.code} ${c.message}`);
  return rackId;
}

test('GAME-TECH-RACE-009: Challenge Board projects all 12 contracts, all 8 real gates, Hall Race tiers, and Unavailable fallbacks with zero mutation', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const extBefore = JSON.stringify(adapter.exportExt());
  const st = adapter.getState();

  const board = buildChallengeBoard(st, { contractsPack: adapter.contractsPack, canSubmit: true });
  assert.equal(board.version, TECH_RACE_CONTRACTS_VERSION);
  assert.equal(board.contracts.length, 12);
  assert.deepEqual(board.tiers, ['All', 1, 2, 3]);
  assert.equal(board.scoreboard.completedCount, 0);
  assert.equal(board.scoreboard.totalContracts, 12);
  assert.equal(board.scoreboard.readyCount, 0);
  assert.equal(board.scoreboard.availableCount, 1);
  assert.equal(board.scoreboard.lockedCount, 11);
  assert.equal(board.scoreboard.creditsClaimed, 0);
  assert.equal(board.scoreboard.creditsRemaining, 538000);
  assert.equal(board.scoreboard.hasCommissionedCluster, false);
  assert.equal(board.scoreboard.rivalScoreDisplay, 'Not commissioned');
  assert.equal(board.scoreboard.hallTiers.length, 4);
  assert.equal(board.scoreboard.hallTiers[0].name, 'Pod Alpha (10 MW Pilot)');

  // C01 surfaces ALL 8 authoritative engine gates (including switches, PDUs, and interconnect!)
  const c01 = board.contracts.find(c => c.contractId === 'C01');
  assert.equal(c01.status, 'available');
  assert.equal(c01.eligible, false);
  assert.equal(c01.blockReason, 'GATE_RACKS_FAILED');
  assert.equal(c01.prereqSummary, 'None (Starter Contract)');
  assert.equal(c01.gateEval.totalCount, 8);
  assert.deepEqual(
    c01.gateEval.gates.map(g => g.key),
    [
      'min_commissioned_racks',
      'min_servers_per_rack',
      'min_switches_per_rack',
      'min_pdus_per_rack',
      'require_interconnect',
      'min_compute_pts',
      'min_avg_efficiency',
      'max_heat_to_cooling_ratio'
    ]
  );
  assert.equal(c01.actionSupport.mode, 'gate_blocked');
  assert.equal(c01.actionSupport.canClaimNow, false);
  assert.ok(Array.isArray(c01.lootPool) && c01.lootPool.length === 3);
  assert.ok(c01.failureCriteria && c01.failureCriteria.includes('Missing PDU/switch'));

  // C02..C12 show exact sequential prerequisites and locked status
  const c02 = board.contracts.find(c => c.contractId === 'C02');
  assert.equal(c02.status, 'locked');
  assert.equal(c02.blockReason, 'PREREQ_NOT_MET');
  assert.equal(c02.prereqSummary, 'C01 (pending)');
  assert.equal(c02.actionSupport.mode, 'locked');

  // Filtering by Tier, Status, and Search
  assert.equal(filterChallengeContracts(board.contracts, { tier: 1 }).length, 3);
  assert.equal(filterChallengeContracts(board.contracts, { tier: 2 }).length, 4);
  assert.equal(filterChallengeContracts(board.contracts, { tier: 3 }).length, 5);
  assert.equal(filterChallengeContracts(board.contracts, { status: 'available' }).length, 1);
  assert.equal(filterChallengeContracts(board.contracts, { status: 'locked' }).length, 11);
  assert.equal(filterChallengeContracts(board.contracts, { status: 'ready' }).length, 0);
  assert.deepEqual(filterChallengeContracts(board.contracts, { query: 'dual-pdu' }).map(c => c.contractId), ['C09', 'C11']);
  assert.deepEqual(filterChallengeContracts(board.contracts, { query: 'redundant hall sign-off' }).map(c => c.contractId), ['C12']);

  // Without contractsPack or acceptContract method -> honest Unavailable & read_only_no_method (zero invention!)
  const stripped = buildChallengeBoard(st, { contractsPack: null, canSubmit: false });
  const c01Stripped = stripped.contracts.find(c => c.contractId === 'C01');
  assert.equal(c01Stripped.prereqSummary, UNAVAILABLE_TEXT);
  assert.equal(c01Stripped.failureCriteria, null);
  assert.equal(c01Stripped.lootPool, null);
  assert.equal(c01Stripped.actionSupport.mode, 'read_only_no_method');
  assert.equal(c01Stripped.actionSupport.canSubmitMethod, false);

  // Zero mutation from all read-only inspection & filtering
  assert.equal(JSON.stringify(adapter.exportExt()), extBefore);
});

test('GAME-TECH-RACE-009: end-to-end C01 cluster eligibility, atomic rejected/completed/repeated claims, Rival Score, and rack readiness', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  // Hydrate validated checkpoint with campaign-earned credits (75,000 cr) sufficient for a 2-rack 4-server C01 cluster (62,920 cr)
  const fundedExt = adapter.exportExt();
  fundedExt.credits = 75000;
  adapter.begin(fundedExt);

  // 1. Atomic rejected submissions before meeting gates & prereqs -> ZERO mutation
  const snap0 = JSON.stringify(adapter.exportExt());
  const rej1 = adapter.acceptContract({ contractId: 'C01' });
  assert.equal(rej1.ok, false);
  assert.equal(rej1.mutated, false);
  assert.equal(rej1.code, 'GATE_RACKS_FAILED');
  assert.equal(JSON.stringify(adapter.exportExt()), snap0);

  const rejLocked = adapter.acceptContract({ contractId: 'C02' });
  assert.equal(rejLocked.ok, false);
  assert.equal(rejLocked.mutated, false);
  assert.equal(rejLocked.code, 'PREREQ_NOT_MET');
  assert.equal(JSON.stringify(adapter.exportExt()), snap0);

  // 2. Build 2 compliant 2-server 42U racks (62,920 cr total)
  const r1 = buildCommissionedTwoServerRack(adapter);
  const r2 = buildCommissionedTwoServerRack(adapter);

  // Before clustering: 7/8 gates pass, ONLY require_interconnect fails -> GATE_INTERCONNECT_FAILED!
  const beforeClusterBoard = buildChallengeBoard(adapter.getState(), { contractsPack: adapter.contractsPack, canSubmit: true });
  const c01Pre = beforeClusterBoard.contracts.find(c => c.contractId === 'C01');
  assert.equal(c01Pre.gateEval.metCount, 7);
  assert.equal(c01Pre.gateEval.totalCount, 8);
  assert.equal(c01Pre.blockReason, 'GATE_INTERCONNECT_FAILED');
  assert.equal(c01Pre.eligible, false);
  const snapPreCluster = JSON.stringify(adapter.exportExt());
  const rejInterconnect = adapter.acceptContract({ contractId: 'C01' });
  assert.equal(rejInterconnect.ok, false);
  assert.equal(rejInterconnect.code, 'GATE_INTERCONNECT_FAILED');
  assert.equal(JSON.stringify(adapter.exportExt()), snapPreCluster);

  // 3. Seat both racks into cluster_01 (auto-interconnects) & commission cluster -> Rival Score > 0 & C01 READY (8/8)!
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-1', partId: r1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'cluster_01', slotId: 'bay-2', partId: r2 }).ok, true);
  const commCluster = adapter.commitAssembly({ assemblyId: 'cluster_01' });
  assert.equal(commCluster.ok, true, `${commCluster.code}: ${commCluster.message}`);
  assert.ok(commCluster.score > 0);

  const readyBoard = buildChallengeBoard(adapter.getState(), { contractsPack: adapter.contractsPack, canSubmit: true });
  assert.equal(readyBoard.scoreboard.hasCommissionedCluster, true);
  assert.equal(readyBoard.scoreboard.bestRivalScore, commCluster.score);
  assert.equal(readyBoard.scoreboard.readyCount, 1);

  const c01Ready = readyBoard.contracts.find(c => c.contractId === 'C01');
  assert.equal(c01Ready.eligible, true);
  assert.equal(c01Ready.gateEval.metCount, 8);
  assert.equal(c01Ready.gateEval.allGatesMet, true);
  assert.equal(c01Ready.actionSupport.mode, 'claim_ready');
  assert.equal(c01Ready.rackReadiness.length, 2);
  assert.equal(c01Ready.rackReadiness.every(r => r.readyForContract), true);

  // C09 (dual PDU) rack readiness honestly flags both racks as needing 2nd PDU
  const c09 = readyBoard.contracts.find(c => c.contractId === 'C09');
  assert.equal(c09.rackReadiness.every(r => !r.readyForContract && r.blockers.some(b => b.includes('PDUs 1/2'))), true);

  // 4. Explicit submission via acceptContract -> exact +12,000 cr, loot item, completed status, C02 unlocked!
  const creditsBeforeClaim = adapter.getState().credits;
  const claimRes = adapter.acceptContract({ contractId: 'C01' });
  assert.equal(claimRes.ok, true, `${claimRes.code}: ${claimRes.message}`);
  assert.equal(claimRes.reward.credits, 12000);
  assert.equal(adapter.getState().credits, creditsBeforeClaim + 12000);

  const postBoard = buildChallengeBoard(adapter.getState(), { contractsPack: adapter.contractsPack, canSubmit: true });
  assert.equal(postBoard.scoreboard.completedCount, 1);
  assert.equal(postBoard.scoreboard.creditsClaimed, 12000);
  assert.equal(postBoard.scoreboard.creditsRemaining, 538000 - 12000);
  const c01Done = postBoard.contracts.find(c => c.contractId === 'C01');
  assert.equal(c01Done.status, 'completed');
  assert.equal(c01Done.actionSupport.mode, 'completed');
  const c02Unlocked = postBoard.contracts.find(c => c.contractId === 'C02');
  assert.equal(c02Unlocked.status, 'available');
  assert.equal(c02Unlocked.prereqSummary, 'C01 ✓');

  // 5. Repeated claim of C01 -> atomic DUPLICATE_CLAIM with ZERO mutation!
  const snapAfterClaim = JSON.stringify(adapter.exportExt());
  const dupRes = adapter.acceptContract({ contractId: 'C01' });
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.mutated, false);
  assert.equal(dupRes.code, 'DUPLICATE_CLAIM');
  assert.equal(JSON.stringify(adapter.exportExt()), snapAfterClaim);

  // Helper edge checks
  assert.equal(evaluateContractGates(null, null).totalCount, 0);
  assert.deepEqual(evaluateRackReadinessForContract([], null, null), []);
});

test('GAME-TECH-RACE-009: strict isolation — zero DOM/textures/storage/fetch/timestamps in tech-race-contracts.js and exact studio.py publish scoping', () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const modSrc = fs.readFileSync(path.join(repoRoot, 'cms/rampage/tech-race-contracts.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(repoRoot, 'cms/rampage/tech-race-ui.js'), 'utf8');
  const studioPy = fs.readFileSync(path.join(repoRoot, 'cms/midnight/studio.py'), 'utf8');

  for (const forbidden of ['document.', 'window.', 'localStorage', 'sessionStorage', 'fetch(', 'CanvasTexture', 'DataTexture', 'Date.now', 'new Date']) {
    assert.equal(modSrc.includes(forbidden), false, `tech-race-contracts.js must stay pure (found ${forbidden})`);
  }
  assert.equal(uiSrc.includes('CanvasTexture') || uiSrc.includes('DataTexture'), false);
  assert.ok(studioPy.includes('"tech-race-contracts.js"'), 'studio.py must publish tech-race-contracts.js');
  assert.equal(studioPy.includes('tech-race-contracts.test.mjs'), false, 'studio.py must NOT publish test files');

  for (const rel of [
    'cms/rampage/rampage.js',
    'cms/rampage/gamepad.js',
    'cms/rampage/campaign.js',
    'cms/rampage/saves.js',
    'cms/rampage/gear.js',
    'cms/rampage/hero.js',
    'cms/rampage/panel.js',
    'cms/cast/kit.js'
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.equal(src.includes('tech-race-contracts'), false, `${rel} must remain untouched`);
  }
});

test('GAME-TECH-RACE-009: every claim path (including guided CTA and Gamepad Y shortcut) routes through explicit two-step review with nonce, repeat, and reconnect guards', () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const uiSrc = fs.readFileSync(path.join(repoRoot, 'cms/rampage/tech-race-ui.js'), 'utf8');

  // executeGuidedAction MUST NOT call engine.acceptContract() directly — it MUST route to requestContractClaimReview()
  const guidedStart = uiSrc.indexOf('function executeGuidedAction(action)');
  const guidedEnd = uiSrc.indexOf('function renderMissionBar(prog)', guidedStart);
  assert.ok(guidedStart > 0 && guidedEnd > guidedStart);
  const guidedBody = uiSrc.slice(guidedStart, guidedEnd);
  assert.equal(guidedBody.includes('engine.acceptContract'), false, 'executeGuidedAction must never bypass two-step review');
  assert.ok(guidedBody.includes('requestContractClaimReview(action.contractId'), 'executeGuidedAction must route accept_contract to requestContractClaimReview');

  // Deliberate confirmation must check board open, contract match, pendingClaimContractId, and pendingClaimNonce, and block key repeat
  const confirmStart = uiSrc.indexOf('function confirmPendingContractClaim(');
  const confirmEnd = uiSrc.indexOf('function openChallengeBoard(', confirmStart);
  assert.ok(confirmStart > 0 && confirmEnd > confirmStart);
  const confirmBody = uiSrc.slice(confirmStart, confirmEnd);
  assert.ok(confirmBody.includes('!contractsBoardOpen || selectedContractId !== contractId || pendingClaimContractId !== contractId || expectedNonce !== pendingClaimNonce'));
  assert.ok(uiSrc.includes('if (e.repeat)'), 'Confirm button must block auto-repeat keydowns');

  // Controller disconnect / reconnect must cancel any armed pending claim safely
  const connStart = uiSrc.indexOf('onConnectionChange({ connected, family })');
  const connEnd = uiSrc.indexOf('getUiState:', connStart);
  assert.ok(connStart > 0 && connEnd > connStart);
  assert.ok(uiSrc.slice(connStart, connEnd).includes('cancelPendingContractClaim('));
});

