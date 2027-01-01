// Regression suite for PR #11 (dot-architect-001a):
// Verifies atomic transactional undo/redo across:
//   Build 42U AI rack (40U) -> Replicate 4 racks (39U, h=1 override) -> Switch neighbor (R2)
//   -> Undo (restores 40U, 1 rack, active r1, 0 links, cleared height overrides, BOM, save)
//   -> Redo (restores 39U, 4 racks, active r2, 27 links, height overrides, BOM, save)
//   -> Cancel preview (zero mutation) -> Active rack deletion + cascade + Undo/Redo.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyHallScene,
  cloneHallScene,
  syncRackProjectToHall,
  rackProjectFromHall,
  applyHallProposal,
  simulatePlan,
  buildBOM
} from '../static/rack/dot-protocol.js';
import { preset, totals } from '../static/rack/model.js';
import { normalize as normalizePower } from '../static/rack/power.js';

function cloneProject(p) {
  return {
    ...p,
    items: (p.items || []).map(i => ({ ...i })),
    power: normalizePower(p.power)
  };
}

function syncHeightsForRack(map, rackId, items = []) {
  const next = { ...(map || {}) };
  const prefix = `${rackId}:`;
  for (const k of Object.keys(next)) {
    if (k.startsWith(prefix)) delete next[k];
  }
  for (const it of items) {
    if (it?.id && Number.isInteger(it.h) && it.h >= 1) next[`${rackId}:${it.id}`] = it.h;
  }
  return next;
}

function build4RackRowActions(existingHall) {
  const actions = [];
  for (const existing of existingHall.racks) {
    actions.push({ action: 'remove_rack', rack_id: existing.id });
  }
  for (let bay = 1; bay <= 4; bay++) {
    const rid = `r${bay}`;
    actions.push(
      { action: 'create_rack', rack_id: rid, units: 42, row: 1, bay, sku_id: '' },
      { action: 'place_item', rack_id: rid, item_id: 'patch', type: 'patch', u: 42, sku_id: '', h: 1 },
      { action: 'place_item', rack_id: rid, item_id: 'sw1', type: 'switch', u: 41, sku_id: 'cisco-n9k-c93180yc-ex', h: 1 },
      { action: 'place_item', rack_id: rid, item_id: 'sw2', type: 'switch', u: 40, sku_id: '', h: 1 },
      { action: 'place_item', rack_id: rid, item_id: 'srv', type: 'server', u: 38, sku_id: 'cisco-ucs-c220-m6', h: 1 },
      { action: 'place_item', rack_id: rid, item_id: 'gpu1', type: 'gpu', u: 30, sku_id: '', h: 8 },
      { action: 'place_item', rack_id: rid, item_id: 'gpu2', type: 'gpu', u: 22, sku_id: '', h: 8 },
      { action: 'place_item', rack_id: rid, item_id: 'gpu3', type: 'gpu', u: 14, sku_id: '', h: 8 },
      { action: 'place_item', rack_id: rid, item_id: 'nvme', type: 'storage', u: 10, sku_id: '', h: 4 },
      { action: 'place_item', rack_id: rid, item_id: 'blank', type: 'blank', u: 9, sku_id: '', h: 1 },
      { action: 'place_item', rack_id: rid, item_id: 'cdu', type: 'cdu', u: 5, sku_id: 'coolit-chx200', h: 4 },
      { action: 'place_item', rack_id: rid, item_id: 'pdu', type: 'pdu', u: 1, sku_id: '', h: 2 },
      { action: 'connect', link_id: `${rid}-f1`, medium: 'fiber', a_rack: rid, a_item: 'gpu1', b_rack: rid, b_item: 'sw1' },
      { action: 'connect', link_id: `${rid}-f2`, medium: 'fiber', a_rack: rid, a_item: 'gpu2', b_rack: rid, b_item: 'sw1' },
      { action: 'connect', link_id: `${rid}-f3`, medium: 'fiber', a_rack: rid, a_item: 'gpu3', b_rack: rid, b_item: 'sw2' },
      { action: 'connect', link_id: `${rid}-c1`, medium: 'copper', a_rack: rid, a_item: 'srv', b_rack: rid, b_item: 'sw2' },
      { action: 'connect', link_id: `${rid}-w1`, medium: 'coolant', a_rack: rid, a_item: 'cdu', b_rack: rid, b_item: 'gpu1' },
      { action: 'connect', link_id: `${rid}-p1`, medium: 'power', a_rack: rid, a_item: 'pdu', b_rack: rid, b_item: 'gpu1' }
    );
  }
  actions.push(
    { action: 'connect', link_id: 'pod-trunk-12', medium: 'fiber', a_rack: 'r1', a_item: 'sw1', b_rack: 'r2', b_item: 'sw1' },
    { action: 'connect', link_id: 'pod-trunk-23', medium: 'fiber', a_rack: 'r2', a_item: 'sw1', b_rack: 'r3', b_item: 'sw1' },
    { action: 'connect', link_id: 'pod-trunk-34', medium: 'fiber', a_rack: 'r3', a_item: 'sw1', b_rack: 'r4', b_item: 'sw1' }
  );
  return actions;
}

// Mirrors studio.js + dot-bridge.js single unified transaction stack
function createHarnessState() {
  let project = { ...preset('training'), power: normalizePower(), fault: 'pump' };
  let activeRackId = 'r1';
  let heightsByKey = {};
  let hallScene = syncRackProjectToHall(project, emptyHallScene(0), activeRackId);
  let savedJson = JSON.stringify({ ...project, v: 1 });
  const undo = [];
  const redo = [];

  const capture = () => ({
    project: cloneProject(project),
    hall: cloneHallScene(hallScene),
    activeRackId,
    heightsByKey: { ...heightsByKey }
  });
  const save = () => { savedJson = JSON.stringify({ ...project, v: 1 }); };
  const restore = entry => {
    project = cloneProject(entry.project);
    hallScene = cloneHallScene(entry.hall);
    activeRackId = entry.activeRackId;
    heightsByKey = { ...entry.heightsByKey };
    save();
  };

  return {
    get: () => ({ project, hallScene, activeRackId, heightsByKey, savedJson, undoDepth: undo.length, redoDepth: redo.length, bom: buildBOM(project, hallScene) }),
    commitLocalPlan(actions) {
      const sim = simulatePlan(project, actions, {});
      assert.equal(sim.ok, true);
      undo.push(capture());
      redo.length = 0;
      const nextHall = syncRackProjectToHall(sim.draft, hallScene, activeRackId);
      nextHall.revision = hallScene.revision + 1;
      hallScene = nextHall;
      heightsByKey = syncHeightsForRack(heightsByKey, activeRackId, sim.draft.items);
      project = cloneProject(sim.draft);
      save();
      return sim;
    },
    commitHallProposal(proposal) {
      const applied = applyHallProposal(hallScene, proposal, { baseProject: project, activeRackId, heightsByKey });
      assert.equal(applied.ok, true, JSON.stringify(applied.errors));
      undo.push(capture());
      redo.length = 0;
      hallScene = applied.hall;
      activeRackId = applied.activeRackId || 'r1';
      heightsByKey = applied.heightsByKey;
      project = cloneProject(applied.draft);
      save();
      return applied;
    },
    switchHallRack(rackId) {
      assert.ok(hallScene.racks.some(r => r.id === rackId));
      hallScene = syncRackProjectToHall(project, hallScene, activeRackId);
      heightsByKey = syncHeightsForRack(heightsByKey, activeRackId, project.items);
      activeRackId = rackId;
      project = cloneProject(rackProjectFromHall(hallScene, project, { rackId, heightsByKey }));
      save();
    },
    undo() {
      if (!undo.length) return false;
      redo.push(capture());
      restore(undo.pop());
      return true;
    },
    redo() {
      if (!redo.length) return false;
      undo.push(capture());
      restore(redo.pop());
      return true;
    }
  };
}

test('PR #11 regression: build 42U (40U) -> replicate 4 racks (39U) -> switch neighbor R2 -> Undo -> Redo restores single transaction', () => {
  const h = createHarnessState();

  // 1. Build 42U AI rack (40U, no h overrides)
  h.commitLocalPlan([
    { type: 'add_rack', params: { name: 'AI Training Rack · 42U', units: 42, limit: 50, load: 80, air: 18, water: 35 } },
    {
      type: 'populate_rack',
      params: {
        clear: true,
        devices: [
          { skuId: 'odc-pwr-2u-pdu', u: 1 },
          { skuId: 'odc-cool-4u-cdu', u: 3 },
          { skuId: 'odc-sto-4u-nvme', u: 7 },
          { skuId: 'odc-gpu-8u-hgx', u: 11 },
          { skuId: 'odc-gpu-8u-hgx', u: 19 },
          { skuId: 'odc-gpu-8u-hgx', u: 27 },
          { skuId: 'odc-srv-2u-epyc', u: 35 },
          { skuId: 'odc-net-1u-400g', u: 39 },
          { skuId: 'odc-net-1u-400g', u: 40 },
          { skuId: 'odc-net-1u-fiber', u: 41 },
          { skuId: 'odc-air-1u-blank', u: 42 }
        ]
      }
    }
  ]);
  let s = h.get();
  assert.equal(totals(s.project).used, 40);
  assert.equal(s.hallScene.racks.length, 1);
  assert.equal(s.hallScene.links.length, 0);
  assert.equal(s.bom.totalU, 40);
  assert.deepEqual(s.heightsByKey, {});

  // 2. Replicate 4-rack row (39U per rack because srv has h=1 SKU override, 27 links)
  h.commitHallProposal({
    proposal_id: 'mock-4rack-row',
    base_revision: s.hallScene.revision,
    actions: build4RackRowActions(s.hallScene)
  });
  s = h.get();
  assert.equal(totals(s.project).used, 39);
  assert.equal(s.hallScene.racks.length, 4);
  assert.equal(s.hallScene.links.length, 27);
  assert.equal(s.activeRackId, 'r1');
  assert.equal(s.heightsByKey['r1:srv'], 1);
  const undoDepthBeforeSwitch = s.undoDepth;

  // 3. Switch to neighbor rack R2 (must NOT push a fake undo entry)
  h.switchHallRack('r2');
  s = h.get();
  assert.equal(s.activeRackId, 'r2');
  assert.equal(s.project.name, 'R2 · R1 B2 (42U)');
  assert.equal(totals(s.project).used, 39);
  assert.equal(s.undoDepth, undoDepthBeforeSwitch);
  assert.equal(JSON.parse(s.savedJson).name, 'R2 · R1 B2 (42U)');

  // 4. Undo -> MUST restore 40U original single-rack hall, active r1, cleared heightsByKey, 0 links, BOM, and saved project
  assert.equal(h.undo(), true);
  s = h.get();
  assert.equal(s.hallScene.racks.length, 1);
  assert.equal(s.hallScene.links.length, 0);
  assert.equal(s.activeRackId, 'r1');
  assert.equal(s.project.name, 'AI Training Rack · 42U');
  assert.equal(totals(s.project).used, 40, 'Undo must restore original 40U equipment state, NOT stale 39U!');
  assert.equal(s.bom.totalU, 40);
  assert.equal(s.bom.hallLinks, 0);
  assert.deepEqual(s.heightsByKey, {});
  assert.equal(JSON.parse(s.savedJson).name, 'AI Training Rack · 42U');

  // 5. Redo -> MUST restore 4-rack 39U state with activeRackId=r2, 27 links, height overrides, BOM, and saved project
  assert.equal(h.redo(), true);
  s = h.get();
  assert.equal(s.hallScene.racks.length, 4);
  assert.equal(s.hallScene.links.length, 27);
  assert.equal(s.activeRackId, 'r2');
  assert.equal(s.project.name, 'R2 · R1 B2 (42U)');
  assert.equal(totals(s.project).used, 39);
  assert.equal(s.bom.totalU, 39);
  assert.equal(s.bom.hallLinks, 27);
  assert.equal(s.heightsByKey['r2:srv'], 1);
  assert.equal(JSON.parse(s.savedJson).name, 'R2 · R1 B2 (42U)');

  // 6. Active rack deletion (remove_rack on active r2) -> cascades links, purges r2 height overrides, switches to r1, undoable/redoable
  h.commitHallProposal({
    proposal_id: 'del-r2',
    base_revision: s.hallScene.revision,
    actions: [{ action: 'remove_rack', rack_id: 'r2' }]
  });
  s = h.get();
  assert.equal(s.hallScene.racks.length, 3);
  assert.equal(s.hallScene.links.length, 19);
  assert.equal(s.activeRackId, 'r1');
  assert.equal(s.heightsByKey['r2:srv'], undefined);
  assert.equal(JSON.parse(s.savedJson).name, 'R1 · R1 B1 (42U)');

  // Undo active rack deletion -> restores r2 as active, 4 racks, 27 links, heightsByKey, saved project
  assert.equal(h.undo(), true);
  s = h.get();
  assert.equal(s.hallScene.racks.length, 4);
  assert.equal(s.hallScene.links.length, 27);
  assert.equal(s.activeRackId, 'r2');
  assert.equal(s.heightsByKey['r2:srv'], 1);
  assert.equal(JSON.parse(s.savedJson).name, 'R2 · R1 B2 (42U)');

  // Stale proposal check: proposal targeting old revision must be rejected with zero mutation
  const staleRes = applyHallProposal(s.hallScene, {
    proposal_id: 'stale-del',
    base_revision: s.hallScene.revision - 1,
    actions: [{ action: 'remove_rack', rack_id: 'r2' }]
  }, { baseProject: s.project, activeRackId: s.activeRackId, heightsByKey: s.heightsByKey });
  assert.equal(staleRes.ok, false);
  assert.equal(staleRes.stale, true);
});
