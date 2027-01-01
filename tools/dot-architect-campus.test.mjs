// Regression suite for PR #12 (dot-architect-campus-001a):
// Verifies stale-preview protection, base revision capture, zero-mutation stale confirm rejection,
// auto-cancellation on manual design/scene edits, and consistent transactional Undo/Redo.

import test from 'node:test';
import assert from 'node:assert/strict';
import { apply001BProposal, mountCampusDotArchitect } from '../static/rack/dot-campus-bridge.js';

class MiniNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.attrs = {};
    this.listeners = new Map();
    this.className = '';
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this.value = '';
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.classList = {
      add: (...cls) => {
        const s = new Set(this.className.split(/\s+/).filter(Boolean));
        cls.forEach(c => s.add(c));
        this.className = [...s].join(' ');
      },
      contains: c => this.className.split(/\s+/).includes(c)
    };
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k === 'id') this.id = String(v);
    if (k === 'hidden') this.hidden = true;
    if (k === 'disabled') this.disabled = true;
  }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  click() {
    if (this.disabled) return;
    for (const fn of this.listeners.get('click') || []) fn({ preventDefault() {} });
  }
  append(...nodes) {
    for (const n of nodes) {
      if (n instanceof MiniNode) this.children.push(n);
      else this.textContent += String(n);
    }
  }
  findAll(pred, out = []) {
    if (pred(this)) out.push(this);
    for (const c of this.children) c.findAll(pred, out);
    return out;
  }
}

function installMiniDom() {
  const prevDoc = globalThis.document;
  const prevNode = globalThis.Node;
  const prevWin = globalThis.window;
  globalThis.Node = MiniNode;
  globalThis.document = {
    createElement: tag => new MiniNode(tag),
    createTextNode: text => String(text),
    querySelector: () => true,
    head: new MiniNode('head')
  };
  globalThis.window = {};
  return () => {
    globalThis.document = prevDoc;
    globalThis.Node = prevNode;
    globalThis.window = prevWin;
  };
}

// Mirrors cms/campus3d.js campusBridgeApi revision, change subscription, stale guard, and tx undo/redo
function createFakeCampus() {
  let revision = 1;
  let activeHall = 0;
  let design = { mw: 100, halls: 2, cooling: 'air' };
  let ws = { racks: [{ key: '0,0', type: 'rack42' }] };
  const undoStack = [];
  const redoStack = [];
  const listeners = new Set();
  let txHooks = null;

  const notify = (reason, detail = {}) => {
    revision++;
    const ev = { revision, reason, activeHall, ...detail };
    listeners.forEach(fn => fn(ev));
  };

  return {
    getRevision: () => revision,
    subscribeChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setTransactionHooks(hooks) { txHooks = hooks; },
    getState: () => ({
      revision,
      activeHall,
      design: { ...design },
      whiteSpace: JSON.parse(JSON.stringify(ws)),
      canUndo: undoStack.length > 0,
      canRedo: redoStack.length > 0,
      undoDepth: undoStack.length,
      redoDepth: redoStack.length
    }),
    manualChangeDesign(patch) {
      design = { ...design, ...patch };
      notify('design', { design: { ...design } });
    },
    manualEditScene(nextRackKey) {
      undoStack.push({ ws: JSON.parse(JSON.stringify(ws)), hallMeta: txHooks?.capture?.() ?? null });
      redoStack.length = 0;
      ws = { racks: [...ws.racks, { key: nextRackKey, type: 'rack42' }] };
      notify('scene');
    },
    enterHall(idx) {
      activeHall = idx;
      notify('hall_switch', { activeHall });
    },
    visit() {},
    setOverlay() {},
    setDesign(patch) { this.manualChangeDesign(patch); },
    explain() {},
    apply001BHallScene(hallScene, { expectedRevision = null, afterTrack = null } = {}) {
      if (Number.isInteger(expectedRevision) && expectedRevision !== revision) {
        return { ok: false, stale: true, mutated: false, revision, expectedRevision };
      }
      undoStack.push({ ws: JSON.parse(JSON.stringify(ws)), hallMeta: txHooks?.capture?.() ?? null });
      redoStack.length = 0;
      if (typeof afterTrack === 'function') afterTrack();
      ws = { racks: (hallScene.racks || []).map(r => ({ key: `${r.bay},${r.row}`, type: 'rack48liq' })) };
      notify('apply_proposal');
      return { ok: true, stale: false, mutated: true, revision };
    },
    undo() {
      const entry = undoStack.pop();
      if (!entry) return false;
      redoStack.push({ ws: JSON.parse(JSON.stringify(ws)), hallMeta: txHooks?.capture?.() ?? null });
      ws = JSON.parse(JSON.stringify(entry.ws));
      txHooks?.restore?.(entry.hallMeta, { action: 'undo' });
      notify('undo');
      return true;
    },
    redo() {
      const entry = redoStack.pop();
      if (!entry) return false;
      undoStack.push({ ws: JSON.parse(JSON.stringify(ws)), hallMeta: txHooks?.capture?.() ?? null });
      ws = JSON.parse(JSON.stringify(entry.ws));
      txHooks?.restore?.(entry.hallMeta, { action: 'redo' });
      notify('redo');
      return true;
    }
  };
}

test('PR #12: apply001BProposal rejects mismatched base_revision with stale:true', () => {
  const res = apply001BProposal({ revision: 3, racks: [], links: [] }, {
    proposal_id: 'stale-p1',
    base_revision: 2,
    actions: [{ action: 'create_rack', rack_id: 'r1', units: 48, row: 1, bay: 1 }]
  });
  assert.equal(res.ok, false);
  assert.equal(res.stale, true);
});

test('PR #12: stale-preview auto-cancel on manual design/scene change, zero-mutation stale confirm reject, and consistent undo/redo', () => {
  const cleanup = installMiniDom();
  try {
    const host = new MiniNode('div');
    const campus = createFakeCampus();
    const api = mountCampusDotArchitect({ host, campus });

    // 1. Preview captures base revision
    const p1 = api.runPrompt('Build an 8-rack liquid-cooled AI hall pod');
    assert.equal(api.hasPendingProposal(), true);
    assert.equal(p1.baseSceneRevision, 1);
    assert.equal(api.getPendingProposal().baseSceneRevision, 1);

    // 2. Manual design change auto-cancels / marks preview stale
    campus.manualChangeDesign({ mw: 200 });
    assert.equal(api.hasPendingProposal(), false);
    assert.equal(api.getSceneRevision(), 2);
    const staleCards = host.findAll(n => n.classList.contains('is-stale'));
    assert.equal(staleCards.length, 1);
    const firstConfirmBtn = staleCards[0].findAll(n => n.classList.contains('dca-primary'))[0];
    assert.equal(firstConfirmBtn.disabled, true);

    // Direct stale confirm against campus engine MUST reject with ZERO mutation
    const racksBeforeStale = campus.getState().whiteSpace.racks.length;
    const undoBeforeStale = campus.getState().undoDepth;
    const engineStale = campus.apply001BHallScene({ revision: 1, racks: [{ id: 'r1', bay: 1, row: 1, units: 48, items: [] }], links: [] }, { expectedRevision: 1 });
    assert.equal(engineStale.ok, false);
    assert.equal(engineStale.stale, true);
    assert.equal(engineStale.mutated, false);
    assert.equal(campus.getState().whiteSpace.racks.length, racksBeforeStale);
    assert.equal(campus.getState().undoDepth, undoBeforeStale);

    // 3. Second preview -> manual 3D scene edit auto-cancels it
    api.runPrompt('Build an 8-rack liquid-cooled AI hall pod');
    assert.equal(api.hasPendingProposal(), true);
    assert.equal(api.getPendingProposal().baseSceneRevision, 2);
    campus.manualEditScene('1,0');
    assert.equal(api.hasPendingProposal(), false);
    assert.equal(campus.getState().whiteSpace.racks.length, 2);

    // 4. Fresh preview -> Confirm -> builds 8 racks atomically -> Consistent Undo & Redo
    const p3 = api.runPrompt('Build an 8-rack liquid-cooled AI hall pod');
    assert.equal(api.hasPendingProposal(), true);
    assert.equal(p3.baseSceneRevision, campus.getRevision());
    const confirmed = api.confirmPending();
    assert.equal(confirmed.ok, true);
    assert.equal(confirmed.mutated, true);
    assert.equal(campus.getState().whiteSpace.racks.length, 8);
    assert.equal(api.getHallScene().racks.length, 8);
    assert.equal(api.getHallScene().revision, 1);

    // Undo via Campus Studio directly (NOT even Dot's button!) must restore BOTH whiteSpace AND Dot hallScene!
    assert.equal(campus.undo(), true);
    assert.equal(campus.getState().whiteSpace.racks.length, 2);
    assert.equal(api.getHallScene().racks.length, 0);
    assert.equal(api.getHallScene().revision, 0);

    // Redo via Dot restores BOTH 8-rack whiteSpace AND Dot hallScene!
    assert.equal(api.redo(), true);
    assert.equal(campus.getState().whiteSpace.racks.length, 8);
    assert.equal(api.getHallScene().racks.length, 8);
    assert.equal(api.getHallScene().revision, 1);

    // Undo via Dot restores 2-rack manual state & hall rev 0 again cleanly!
    assert.equal(api.undo(), true);
    assert.equal(campus.getState().whiteSpace.racks.length, 2);
    assert.equal(api.getHallScene().racks.length, 0);
    assert.equal(api.getHallScene().revision, 0);
  } finally {
    cleanup();
  }
});

test('PR #12: mounts #dca-toggle inline in .studio-head .files and #dca-panel inline in .panel before .body-panel', () => {
  const cleanup = installMiniDom();
  try {
    const host = new MiniNode('div');
    const studio = new MiniNode('div'); studio.className = 'studio';
    const head = new MiniNode('div'); head.className = 'studio-head';
    const files = new MiniNode('div'); files.className = 'files';
    const panel = new MiniNode('div'); panel.className = 'panel';
    const tabs = new MiniNode('div'); tabs.className = 'tabs';
    const bodyPanel = new MiniNode('div'); bodyPanel.className = 'body-panel';
    head.append(files);
    panel.append(tabs, bodyPanel);
    studio.append(head, panel);
    host.append(studio);

    host.querySelector = sel => {
      if (sel === '.studio-head .files') return files;
      if (sel === '.panel') return panel;
      return null;
    };
    panel.querySelector = sel => (sel === '.body-panel' ? bodyPanel : null);
    panel.insertBefore = (node, ref) => {
      const idx = panel.children.indexOf(ref);
      if (idx >= 0) panel.children.splice(idx, 0, node);
      else panel.children.push(node);
      return node;
    };

    const campus = createFakeCampus();
    const api = mountCampusDotArchitect({ host, campus });
    assert.ok(api);
    assert.equal(files.children.some(c => c.id === 'dca-toggle'), true, '#dca-toggle must mount inside .studio-head .files');
    const panelIdx = panel.children.findIndex(c => c.id === 'dca-panel');
    const bodyIdx = panel.children.indexOf(bodyPanel);
    assert.ok(panelIdx > 0 && panelIdx < bodyIdx, '#dca-panel must mount inline inside .panel before .body-panel');
    assert.equal(panel.children[panelIdx].hidden, true);
    api.open();
    assert.equal(panel.children[panelIdx].hidden, false);
    api.close();
    assert.equal(panel.children[panelIdx].hidden, true);
  } finally {
    cleanup();
  }
});
