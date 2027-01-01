// GAME-TECH-RACE-006 — Guided Build Progression, Next-Rack Flow & Commissioned Rack Comparison Tests
// Run with: node --test cms/rampage/tests/tech-race-progression.test.mjs
// Strictly verifies existing Gemini engine & catalog as sole truth, zero new save schema/economics,
// next-rack progression (rack_01 -> rack_02 comparison), rejected actions, and studio.py scoping.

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
  TECH_RACE_PROGRESSION_VERSION,
  buildProgressionDashboard,
  deriveActiveObjective,
  deriveCommissionedRackComparison,
  derivePartBenefitSummary
} from '../tech-race-progression.js';
import {
  defaultTechRaceExt,
  computeRackMetrics
} from '../tech-race/js/tech_race_engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

// Helper: execute guided nextStep action strictly via real adapter methods (simulates player clicks)
function runGuidedAction(adapter, action) {
  assert.ok(action && action.type, 'Expected executable guided action');
  if (action.type === 'procure') return adapter.procurePart({ skuId: action.skuId, qty: 1 });
  if (action.type === 'install') return adapter.installPart({ assemblyId: action.assemblyId, slotId: action.slotId, partId: action.partId });
  if (action.type === 'commit') return adapter.commitAssembly({ assemblyId: action.assemblyId });
  if (action.type === 'select_stage') return adapter.selectStage(action.stageId);
  if (action.type === 'select_assembly') return adapter.selectAssembly(action.assemblyId);
  if (action.type === 'accept_contract') return adapter.acceptContract({ contractId: action.contractId });
  throw new Error(`Unsupported guided action type: ${action.type}`);
}

test('GAME-TECH-RACE-006: guided step-by-step build commissions srv_01 -> rack_01 -> next rack progression (srv_02 -> rack_02) and compares actual engine metrics with zero invented math', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  assert.ok(TECH_RACE_PROGRESSION_VERSION.startsWith('game-tech-race-006'));

  // 1. Fresh start: active objective is C01 First Light Cluster, guided step buys 4U chassis (4,200 cr)
  let st = adapter.getState();
  let active = st.assemblies.find(a => a.id === st.activeAssemblyId);
  let prog = buildProgressionDashboard(st, active);
  assert.equal(prog.objective.contractId, 'C01');
  assert.equal(prog.objective.rewardCredits, 12000);
  assert.equal(prog.nextStep.action.type, 'procure');
  assert.equal(prog.nextStep.action.skuId, 'chassis_4u_gpu');
  assert.equal(prog.comparison.rows.length, 0);

  // Follow guided actions automatically until rack_01 is commissioned!
  let guard = 0;
  while (!adapter.exportExt().racks.rack_01?.commissioned && guard++ < 40) {
    st = adapter.getState();
    active = st.assemblies.find(a => a.id === st.activeAssemblyId);
    prog = buildProgressionDashboard(st, active);
    const res = runGuidedAction(adapter, prog.nextStep.action);
    assert.equal(res.ok, true, `Guided step failed (${prog.nextStep.headline}): ${res.message}`);
  }
  assert.equal(adapter.exportExt().racks.rack_01?.commissioned, true, 'Guided flow must commission rack_01');

  // Verify exact unchanged catalog economics for rack_01 with 011B 70,000 cr fresh-start balance:
  // 4U chassis (4200) + CPU (1600) + GPU (5400) + PSU (590) + Cooling (740) = 12,530 cr
  // + Rack frame (2200) + PDU (1400) + Switch (2800) = 6,400 cr -> total spent 18,930 cr -> 51,070 cr left
  assert.equal(adapter.getState().credits, 70000 - 18930);

  // 2. Next Rack Progression: guided next step after commissioning rack_01 opens a fresh 4U server bench!
  st = adapter.getState();
  active = st.assemblies.find(a => a.id === st.activeAssemblyId);
  prog = buildProgressionDashboard(st, active);
  assert.equal(prog.nextStep.action.type, 'select_assembly');
  assert.equal(prog.nextStep.action.assemblyId, 'bench-new-chassis');

  const openNewSrv = runGuidedAction(adapter, prog.nextStep.action);
  assert.equal(openNewSrv.ok, true);
  assert.equal(adapter.getState().activeAssemblyId, 'bench-new-chassis', 'selectAssembly(bench-new-chassis) must stay on empty bench');

  // Build upgraded srv_02 with 2x GPU + 1x ECC DIMM (still well inside remaining 41,070 cr!)
  for (const skuId of ['chassis_4u_gpu', 'cpu_nexus_x8', 'gpu_tensor_a4', 'gpu_tensor_a4', 'dimm_ecc_64', 'psu_plat_2400', 'cool_manifold_1800']) {
    assert.equal(adapter.procurePart({ skuId, qty: 1 }).ok, true);
  }
  assert.equal(adapter.installPart({ assemblyId: 'bench-new-chassis', slotId: 'chassis-0', partId: 'chassis_4u_gpu' }).ok, true);
  assert.equal(adapter.getState().activeServerId, 'srv_02');
  for (const [slotId, partId] of [
    ['cpu-0', 'cpu_nexus_x8'],
    ['gpu-0', 'gpu_tensor_a4'],
    ['gpu-1', 'gpu_tensor_a4'],
    ['dimm-0', 'dimm_ecc_64'],
    ['psu-0', 'psu_plat_2400'],
    ['cooling-0', 'cool_manifold_1800']
  ]) {
    assert.equal(adapter.installPart({ assemblyId: 'srv_02', slotId, partId }).ok, true);
  }
  assert.equal(adapter.commitAssembly({ assemblyId: 'srv_02' }).ok, true);

  // Open brand-new rack_02 via selectAssembly('bench-new-rack') -> MUST NOT snap back to rack_01!
  assert.equal(adapter.selectAssembly('bench-new-rack').ok, true);
  assert.equal(adapter.getState().activeAssemblyId, 'bench-new-rack');
  for (const skuId of ['rack_42u_frame', 'pdu_zero_u_20kw', 'switch_tor_1u']) {
    assert.equal(adapter.procurePart({ skuId, qty: 1 }).ok, true);
  }
  assert.equal(adapter.installPart({ assemblyId: 'bench-new-rack', slotId: 'frame-0', partId: 'rack_42u_frame' }).ok, true);
  assert.equal(adapter.getState().activeRackId, 'rack_02');
  assert.equal(adapter.installPart({ assemblyId: 'rack_02', slotId: 'u01', partId: 'pdu_zero_u_20kw' }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'rack_02', slotId: 'u03', partId: 'srv_02' }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'rack_02', slotId: 'u42', partId: 'switch_tor_1u' }).ok, true);
  assert.equal(adapter.commitAssembly({ assemblyId: 'rack_02' }).ok, true);

  // 3. Verify Commissioned Rack Comparison matches verbatim Gemini computeRackMetrics() to the exact integer!
  const ext = adapter.exportExt();
  const rawR1 = computeRackMetrics(ext, adapter.catalog, 'rack_01');
  const rawR2 = computeRackMetrics(ext, adapter.catalog, 'rack_02');
  const cmp = deriveCommissionedRackComparison(adapter.getState());

  assert.equal(cmp.rows.length, 2);
  assert.equal(cmp.baselineRackId, 'rack_01');
  assert.equal(cmp.topComputeRackId, 'rack_02');

  const [row1, row2] = cmp.rows;
  assert.equal(row1.id, 'rack_01');
  assert.equal(row1.computePts, rawR1.computePts);
  assert.equal(row1.totalCost, rawR1.totalCost);
  assert.equal(row1.powerDrawW, rawR1.powerDrawW);
  assert.equal(row1.powerSupplyW, rawR1.powerSupplyW);
  assert.equal(row1.heatW, rawR1.heatW);
  assert.equal(row1.coolingCapW, rawR1.coolingCapW);
  assert.equal(row1.uptimePct, rawR1.uptimePct);
  assert.equal(row1.uUsed, 7); // 2U PDU + 4U server + 1U switch

  assert.equal(row2.id, 'rack_02');
  assert.equal(row2.computePts, rawR2.computePts);
  assert.equal(row2.totalCost, rawR2.totalCost);
  assert.equal(row2.deltaComputePts, rawR2.computePts - rawR1.computePts); // +515 pts (480 GPU + 35 DIMM)
  assert.equal(row2.deltaCost, rawR2.totalCost - rawR1.totalCost); // +5,720 cr (5400 GPU + 320 DIMM)
  assert.equal(cmp.totals.computePts, rawR1.computePts + rawR2.computePts);
  assert.equal(cmp.totals.totalCost, rawR1.totalCost + rawR2.totalCost);

  // Verify ZERO new top-level save keys leaked into ext!
  const defaultKeys = Object.keys(defaultTechRaceExt()).sort();
  assert.deepEqual(Object.keys(ext).sort(), defaultKeys);
});

test('GAME-TECH-RACE-006: part benefit formatter, objective advancement on contract claim, and atomic rejection rollback preserve wantNew flags & state', async () => {
  const pkg = await loadTechRacePackageData();
  const adapter = createNativeTechRaceAdapter(pkg);
  const st0 = adapter.getState();

  const gpuSku = st0.procurement.find(p => p.skuId === 'gpu_tensor_a4');
  const gpuSummary = derivePartBenefitSummary(gpuSku);
  assert.match(gpuSummary, /\+480 pts/);
  assert.match(gpuSummary, /450 W draw/);
  assert.match(gpuSummary, /86% eff/);
  assert.match(gpuSummary, /89 pts\/1k cr/);

  // Verify incompatible legacy CPU is NEVER recommended by guided build checklist
  const ch = adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 });
  assert.equal(adapter.createServer({ serverId: 'srv_01', chassisUid: ch.part.uid }).ok, true);
  const stSrv = adapter.getState();
  const progSrv = buildProgressionDashboard(stSrv, stSrv.assemblies[0]);
  const cpuItem = progSrv.checklist.items.find(i => i.id === 'cpu');
  assert.equal(cpuItem.action.skuId, 'cpu_nexus_x8');

  // Verify rejected ORv3 mount leaves bench selection & ext untouched
  const beforeSnap = adapter.exportExt();
  assert.equal(adapter.selectAssembly('bench-new-rack').ok, true);
  const badOrv3 = adapter.installPart({ assemblyId: 'bench-new-rack', slotId: 'frame-0', partId: 'rack_42u_frame', standard: 'ORv3' });
  assert.equal(badOrv3.ok, false);
  assert.equal(badOrv3.code, 'STANDARD_MISMATCH');
  assert.equal(badOrv3.mutated, false);
  assert.deepEqual(adapter.exportExt(), beforeSnap);
  assert.equal(adapter.getState().activeAssemblyId, 'bench-new-rack', 'Rejected action must preserve active selection');

  // Objective advances from C01 -> C02 after C01 is legitimately claimed via Gemini contract_rewards_v3
  const extRich = defaultTechRaceExt();
  extRich.claimed_drops.push('contract_c01_first_light');
  const adC02 = createNativeTechRaceAdapter({ ...pkg, initialExt: extRich });
  const obj2 = deriveActiveObjective(adC02.getState());
  assert.equal(obj2.contractId, 'C02');
  assert.equal(obj2.completedCount, 1);
  assert.equal(obj2.rewardCredits, 15000);
});

test('GAME-TECH-RACE-006: zero procedural textures, zero off-Workbench imports, and exact studio.py publish scoping', () => {
  const texRe = /new\s+(?:THREE\.)?(?:CanvasTexture|DataTexture|PMREMGenerator|WebGLRenderTarget|CubeTexture|CompressedTexture)/;
  for (const rel of [
    'cms/rampage/tech-race-progression.js',
    'cms/rampage/tech-race-kit-bridge.js',
    'cms/rampage/tech-race-adapter.js',
    'cms/rampage/tech-race-ui.js'
  ]) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(texRe.test(src), false, `${rel} must create zero procedural textures`);
  }

  for (const rel of ['cms/rampage/rampage.js', 'cms/rampage/campaign.js', 'cms/rampage/saves.js', 'cms/rampage/hero.js', 'cms/rampage/panel.js']) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(src.includes('tech-race-progression'), false, `${rel} must not statically import tech-race-progression`);
  }

  const studioPy = fs.readFileSync(path.join(REPO_ROOT, 'cms/midnight/studio.py'), 'utf8');
  assert.ok(studioPy.includes('"tech-race-progression.js"'), 'studio.py must publish tech-race-progression.js');
  assert.equal(studioPy.includes('tech-race-progression.test.mjs'), false, 'studio.py must exclude progression tests');
});
