import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createNativeTechRaceAdapter } from '../tech-race-adapter.js';
import {
  TECH_RACE_INSPECT_VERSION,
  UNAVAILABLE_LABEL,
  CATALOG_TRUTH_NOTICE,
  buildInspectionCatalog,
  deriveCategoryOptions,
  filterCatalogRecords,
  buildPartComparison
} from '../tech-race-inspect.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

function loadPkg() {
  const dataDir = path.join(REPO_ROOT, 'cms/rampage/tech-race/data');
  return {
    catalog: JSON.parse(fs.readFileSync(path.join(dataDir, 'tech_catalog_v1.json'), 'utf8')),
    catalogPatch: JSON.parse(fs.readFileSync(path.join(dataDir, 'tech_catalog_v1_001c.patch.json'), 'utf8')),
    contractsPack: JSON.parse(fs.readFileSync(path.join(dataDir, 'engineering_contracts_v1.json'), 'utf8'))
  };
}

function activeAsm(state) {
  return state.assemblies.find(a => a.id === state.activeAssemblyId) || state.assemblies[0];
}

test('GAME-TECH-RACE-008: catalog inspection uses sole-truth engine data, marks missing fields Unavailable, and causes zero state mutation', () => {
  assert.equal(TECH_RACE_INSPECT_VERSION, 'game-tech-race-008.v1');
  const adapter = createNativeTechRaceAdapter(loadPkg());
  const beforeBytes = JSON.stringify(adapter.exportExt());

  const state0 = adapter.getState();
  const records0 = buildInspectionCatalog(state0, activeAsm(state0), adapter.assets);
  const catalogRecs = records0.filter(r => r.source === 'catalog');
  assert.equal(catalogRecs.length, 13, 'All 13 verbatim tech_catalog_v1 items must be indexed');

  // Before seating a chassis: chassis_4u_gpu fits bench, internal parts report needs_enclosure, switch reports stage_mismatch
  const chassis = catalogRecs.find(r => r.skuId === 'chassis_4u_gpu');
  const gpu = catalogRecs.find(r => r.skuId === 'gpu_tensor_a4');
  const psu = catalogRecs.find(r => r.skuId === 'psu_plat_2400');
  const sw = catalogRecs.find(r => r.skuId === 'switch_tor_1u');
  const legacyCpu = catalogRecs.find(r => r.skuId === 'cpu_legacy_s1');

  assert.equal(chassis.compat.status, 'compatible');
  assert.equal(gpu.compat.status, 'needs_enclosure');
  assert.equal(sw.compat.status, 'stage_mismatch');
  assert.equal(sw.compat.requiredStageLabel, '42U Rack');

  // Exact engine values present, missing fields explicitly Unavailable (never invented)
  assert.equal(gpu.fields.cost.value, 5400);
  assert.equal(gpu.fields.computePts.value, 480);
  assert.equal(gpu.fields.powerW.value, 450);
  assert.equal(gpu.fields.heatW.value, 450);
  assert.equal(gpu.fields.coolingCapW.available, false);
  assert.equal(gpu.fields.coolingCapW.display, UNAVAILABLE_LABEL);
  assert.equal(gpu.fields.powerSupplyW.available, false);
  assert.equal(gpu.fields.uHeight.available, false);

  assert.equal(psu.fields.powerSupplyW.value, 2400);
  assert.equal(psu.fields.computePts.available, false);
  assert.equal(psu.fields.computePts.display, UNAVAILABLE_LABEL);
  assert.equal(psu.fields.ptsPer1kCr.available, false);

  const pdu = catalogRecs.find(r => r.skuId === 'pdu_zero_u_20kw');
  const frame = catalogRecs.find(r => r.skuId === 'rack_42u_frame');
  assert.equal(sw.fields.uHeight.value, 1);
  assert.equal(sw.fields.socket.available, false);
  assert.equal(sw.fields.socket.display, UNAVAILABLE_LABEL);
  assert.equal(sw.fields.extraSpecs.available, false, 'Unprojected switch fields must remain Unavailable rather than invented');
  assert.equal(pdu.fields.extraSpecs.display, 'Capacity: 20 kW');
  assert.equal(frame.fields.extraSpecs.display, 'Envelope: 42U');

  assert.equal(legacyCpu.fields.socket.value, 'legacy_s1');

  // Strictly zero mutation from building & reading the catalog
  assert.equal(JSON.stringify(adapter.exportExt()), beforeBytes);
});

test('GAME-TECH-RACE-008: search/category/fits/owned filters, incompatible socket restriction, and read-only two-part comparison', () => {
  const adapter = createNativeTechRaceAdapter(loadPkg());

  // Seat 4U chassis so sim_s4 socket & internal bays become active; also buy Nexus X8 + Legacy S1 CPU
  assert.equal(adapter.procurePart({ skuId: 'chassis_4u_gpu', qty: 1 }).ok, true);
  assert.equal(adapter.installPart({ assemblyId: 'bench-new-chassis', slotId: 'chassis-0', partId: 'chassis_4u_gpu' }).ok, true);
  assert.equal(adapter.procurePart({ skuId: 'cpu_nexus_x8', qty: 1 }).ok, true);
  assert.equal(adapter.procurePart({ skuId: 'cpu_legacy_s1', qty: 1 }).ok, true);

  const snapBeforeInspect = JSON.stringify(adapter.exportExt());
  const st = adapter.getState();
  const asm = activeAsm(st);
  const allRecs = buildInspectionCatalog(st, asm, adapter.assets);

  // Category options derived strictly from actual records
  const catOptions = deriveCategoryOptions(allRecs, 'catalog');
  assert.equal(catOptions[0], 'All');
  assert.ok(catOptions.includes('Compute') && catOptions.includes('Power') && catOptions.includes('Network'));

  // Search + category + fitsOnly + ownedOnly filters
  const computeCatalog = filterCatalogRecords(allRecs, { source: 'catalog', category: 'Compute' });
  assert.deepEqual(computeCatalog.map(r => r.skuId).sort(), ['cpu_legacy_s1', 'cpu_nexus_x8', 'gpu_tensor_a4']);

  const fitsCompute = filterCatalogRecords(allRecs, { source: 'catalog', category: 'Compute', fitsOnly: true });
  assert.deepEqual(fitsCompute.map(r => r.skuId).sort(), ['cpu_nexus_x8', 'gpu_tensor_a4'], 'Incompatible cpu_legacy_s1 must be excluded by fitsOnly');

  const ownedCatalog = filterCatalogRecords(allRecs, { source: 'catalog', ownedOnly: true });
  assert.deepEqual(ownedCatalog.map(r => r.skuId).sort(), ['cpu_legacy_s1', 'cpu_nexus_x8']);

  const searchLegacy = filterCatalogRecords(allRecs, { source: 'inventory', query: 'legacy s1' });
  assert.equal(searchLegacy.length, 1);
  assert.equal(searchLegacy[0].partId, 'cpu_legacy_s1');
  assert.equal(searchLegacy[0].compat.status, 'incompatible_socket');
  assert.equal(searchLegacy[0].compat.socketMismatch, true);
  assert.equal(searchLegacy[0].compat.canInstallNow, false);
  assert.equal(searchLegacy[0].compat.canTestEngineReject, true);

  // Read-only two-part comparison: Owned Nexus X8 CPU vs Owned Legacy S1 CPU
  const recNexus = allRecs.find(r => r.source === 'inventory' && r.partId === 'cpu_nexus_x8');
  const recLegacy = allRecs.find(r => r.source === 'inventory' && r.partId === 'cpu_legacy_s1');
  const cmpCpu = buildPartComparison(recNexus, recLegacy);
  assert.equal(cmpCpu.unavailableNotice, CATALOG_TRUTH_NOTICE);
  const costRow = cmpCpu.rows.find(r => r.key === 'cost');
  const compRow = cmpCpu.rows.find(r => r.key === 'computePts');
  const coolRow = cmpCpu.rows.find(r => r.key === 'coolingCapW');
  assert.equal(costRow.aDisplay, '1,600 cr');
  assert.equal(costRow.bDisplay, '400 cr');
  assert.equal(costRow.deltaDisplay, '-1,200 cr');
  assert.equal(compRow.deltaDisplay, '-80 pts');
  assert.equal(coolRow.aDisplay, UNAVAILABLE_LABEL);
  assert.equal(coolRow.bDisplay, UNAVAILABLE_LABEL);
  assert.equal(coolRow.deltaDisplay, null, 'Must never fabricate a delta when both sides are Unavailable');

  // Asymmetric comparison: Catalog GPU vs Catalog PSU -> missing side shows Unavailable & null delta
  const recGpu = allRecs.find(r => r.source === 'catalog' && r.skuId === 'gpu_tensor_a4');
  const recPsu = allRecs.find(r => r.source === 'catalog' && r.skuId === 'psu_plat_2400');
  const cmpAsym = buildPartComparison(recGpu, recPsu);
  const asymComp = cmpAsym.rows.find(r => r.key === 'computePts');
  const asymSup = cmpAsym.rows.find(r => r.key === 'powerSupplyW');
  assert.equal(asymComp.aAvailable, true);
  assert.equal(asymComp.bAvailable, false);
  assert.equal(asymComp.deltaDisplay, null);
  assert.equal(asymSup.aAvailable, false);
  assert.equal(asymSup.bAvailable, true);
  assert.equal(asymSup.deltaDisplay, null);

  // Zero mutation after all inspection/filtering/comparison operations!
  assert.equal(JSON.stringify(adapter.exportExt()), snapBeforeInspect);

  // Actionable install: Nexus X8 succeeds; Legacy S1 is rejected by real Gemini engine with ZERO mutation!
  const okInstall = adapter.installPart({ assemblyId: asm.id, slotId: 'cpu-0', partId: 'cpu_nexus_x8' });
  assert.equal(okInstall.ok, true);
  const snapBeforeReject = JSON.stringify(adapter.exportExt());
  const badInstall = adapter.installPart({ assemblyId: asm.id, slotId: 'cpu-1', partId: 'cpu_legacy_s1' });
  assert.equal(badInstall.ok, false);
  assert.equal(badInstall.code, 'INCOMPATIBLE_SOCKET');
  assert.equal(JSON.stringify(adapter.exportExt()), snapBeforeReject, 'Incompatible install must cause zero state mutation');
});

test('GAME-TECH-RACE-008: strict isolation — zero DOM/textures/storage/fetch in tech-race-inspect.js, zero shared-file overlap, exact studio.py publish list', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-inspect.js'), 'utf8');
  const studioPy = fs.readFileSync(path.join(REPO_ROOT, 'cms/midnight/studio.py'), 'utf8');

  assert.equal(/document\.|window\.|localStorage|sessionStorage|\bfetch\s*\(|CanvasTexture|DataTexture/.test(src), false,
    'tech-race-inspect.js must be pure read-only JS with zero DOM, storage, fetch, or texture creation');
  assert.ok(studioPy.includes('"tech-race-inspect.js"'), 'studio.py must publish tech-race-inspect.js');
  assert.equal(studioPy.includes('tech-race-inspect.test.mjs'), false, 'studio.py must not publish test files');

  for (const locked of ['rampage.js', 'gamepad.js', 'campaign.js', 'saves.js', 'gear.js', 'hero.js', 'panel.js']) {
    const lockedSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage', locked), 'utf8');
    assert.equal(lockedSrc.includes('tech-race-inspect'), false, `${locked} must remain untouched and never import tech-race-inspect.js`);
  }
});
