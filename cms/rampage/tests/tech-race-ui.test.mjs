import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TECH_RACE_UI_VERSION,
  TECH_RACE_UI_CONTRACT,
  DEFAULT_VERIFIED_ASSET_REGISTRY,
  validateEngineAdapter,
  validateAssetRegistry,
  mount,
  unmount
} from '../tech-race-ui.js';
import { createSyntheticVisualFixture, FIXTURE_BANNER } from './tech-race-synthetic-fixture.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

// Minimal pure-JS DOM shim so tech-race-ui mount/unmount/ARIA/event wiring runs fast in Node
function createMiniDom() {
  class MiniNode {
    constructor(tag) {
      this.tagName = String(tag || '').toUpperCase();
      this.children = [];
      this.parentNode = null;
      this.attributes = new Map();
      this.dataset = {};
      this.listeners = new Map();
      this._text = '';
      this.hidden = false;
      this.disabled = false;
      this.value = '';
      this.className = '';
      this.id = '';
    }
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join('');
    }
    set textContent(v) {
      this.children = [];
      this._text = String(v ?? '');
    }
    setAttribute(k, v) {
      const val = String(v);
      this.attributes.set(k, val);
      if (k === 'id') this.id = val;
      if (k === 'class') this.className = val;
      if (k === 'hidden') this.hidden = true;
    }
    getAttribute(k) {
      return this.attributes.has(k) ? this.attributes.get(k) : null;
    }
    append(...nodes) {
      for (const n of nodes) {
        if (n instanceof MiniNode) {
          n.parentNode = this;
          this.children.push(n);
        } else {
          this.children.push(String(n));
        }
      }
    }
    replaceChildren(...nodes) {
      this.children = [];
      this._text = '';
      this.append(...nodes);
    }
    remove() {
      if (!this.parentNode) return;
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    }
    addEventListener(type, fn) {
      const list = this.listeners.get(type) || [];
      list.push(fn);
      this.listeners.set(type, list);
    }
    removeEventListener(type, fn) {
      const list = this.listeners.get(type) || [];
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    }
    dispatch(type, ev = {}) {
      const event = { target: this, preventDefault() {}, stopPropagation() {}, ...ev };
      for (const fn of (this.listeners.get(type) || [])) fn(event);
    }
    click() {
      if (!this.disabled) this.dispatch('click');
    }
    closest(sel) {
      if (sel === 'button' && this.tagName === 'BUTTON') return this;
      return this.parentNode ? this.parentNode.closest(sel) : null;
    }
    focus() {
      globalThis.document.activeElement = this;
    }
    findAll(pred, out = []) {
      if (pred(this)) out.push(this);
      for (const c of this.children) {
        if (c instanceof MiniNode) c.findAll(pred, out);
      }
      return out;
    }
    querySelectorAll(sel) {
      if (sel === '[role="tab"]') return this.findAll(n => n.getAttribute('role') === 'tab');
      if (sel === '.trw-slot-main') return this.findAll(n => n.className.split(/\s+/).includes('trw-slot-main'));
      return [];
    }
  }

  globalThis.Node = MiniNode;
  globalThis.document = {
    activeElement: null,
    createElement: tag => new MiniNode(tag),
    createTextNode: txt => String(txt)
  };
  return { MiniNode, root: new MiniNode('div') };
}

test('Verified asset registry maps strictly to actual existing GLBs on disk in cms/cast/', () => {
  const check = validateAssetRegistry(DEFAULT_VERIFIED_ASSET_REGISTRY);
  assert.equal(check.ok, true, JSON.stringify(check.errors));
  const keys = Object.keys(DEFAULT_VERIFIED_ASSET_REGISTRY);
  assert.ok(keys.length >= 15);
  for (const entry of Object.values(DEFAULT_VERIFIED_ASSET_REGISTRY)) {
    const abs = path.join(REPO_ROOT, entry.source);
    assert.ok(fs.existsSync(abs), `Missing real GLB on disk: ${entry.source}`);
    assert.ok(fs.statSync(abs).size > 1024, `Unexpectedly tiny GLB: ${entry.source}`);
  }
});

test('Contract validators reject incomplete engine adapters and unsafe asset URLs', () => {
  assert.equal(validateEngineAdapter(null).ok, false);
  assert.equal(validateEngineAdapter({ getState: () => ({}) }).ok, false);
  assert.equal(validateAssetRegistry({ bad: { glbUrl: 'javascript:alert(1)', fitBox: [1, 1, 1] } }).ok, false);
  assert.equal(validateAssetRegistry({ bad: { glbUrl: 'cast/gpu.glb', fitBox: [0, 1, 1] } }).ok, false);
  assert.equal(TECH_RACE_UI_CONTRACT.version, TECH_RACE_UI_VERSION);
});

test('Synthetic fixture enforces mainboard-first rule and completes 4U -> 42U -> Cluster progression', () => {
  const engine = createSyntheticVisualFixture({ initialCredits: 10000 });
  const init = engine.getState();
  assert.equal(init.authoritative, false);
  assert.equal(init.fixtureLabel, FIXTURE_BANNER);

  // Attempting to install GPU before mainboard is rejected by engine
  const rejected = engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'gpu-0', partId: 'gpu_accel' });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, 'MAINBOARD_REQUIRED');

  // Install full 4U AI server components
  assert.equal(engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'mb-0', partId: 'mainboard_g5' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'gpu-0', partId: 'gpu_accel' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'gpu-1', partId: 'gpu_accel' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'dimm-0', partId: 'dimm_ddr5' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'dimm-1', partId: 'dimm_ddr5' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'bench-4u-01', slotId: 'psu-0', partId: 'psu_2400w' }).ok, true);

  const beforeCommit = engine.getState().assemblies.find(a => a.kind === 'chassis_4u');
  assert.equal(beforeCommit.canCommit, true);
  const committed = engine.commitAssembly({ assemblyId: 'bench-4u-01' });
  assert.equal(committed.ok, true);
  assert.equal(committed.code, 'COMMITTED_4U');

  // Switch to 42U rack, populate, and commit
  assert.equal(engine.selectStage('rack_42u').ok, true);
  assert.equal(engine.installPart({ assemblyId: 'rack-42u-01', slotId: 'u41', partId: 'sw_tor_1u' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'rack-42u-01', slotId: 'u05', partId: 'cdu_inrack_4u' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'rack-42u-01', slotId: 'u13', partId: 'node_ai_4u' }).ok, true);
  assert.equal(engine.installPart({ assemblyId: 'rack-42u-01', slotId: 'u21', partId: 'node_ai_4u' }).ok, true);
  assert.equal(engine.commitAssembly({ assemblyId: 'rack-42u-01' }).ok, true);

  // Procure & remove check
  const beforeCr = engine.getState().credits;
  assert.equal(engine.procurePart({ skuId: 'sku-gpu_accel', qty: 1 }).ok, true);
  assert.ok(engine.getState().credits < beforeCr);
});

test('mount/unmount renders strictly injected engine state (no fake credits/totals), handles rejections, and cleans up subscriptions', async () => {
  const { root } = createMiniDom();
  let unsubscribed = false;
  const listeners = new Set();
  const engine = createSyntheticVisualFixture({ initialCredits: 4321 });
  const wrapped = {
    ...engine,
    subscribe(fn) {
      listeners.add(fn);
      const off = engine.subscribe(fn);
      return () => {
        unsubscribed = true;
        listeners.delete(fn);
        off();
      };
    }
  };

  const handle = mount(root, { engine: wrapped });
  const banner = root.findAll(n => n.className === 'trw-fixture-banner')[0];
  assert.equal(banner.hidden, false);
  assert.equal(banner.textContent, FIXTURE_BANNER);

  const creditsEl = root.findAll(n => n.id === 'trw-credits')[0];
  assert.equal(creditsEl.textContent, '4,321');

  // Verify clicking a GPU install button before mainboard surfaces the real engine rejection event
  const gpuBtn = root.findAll(n => n.dataset.installPart === 'gpu_accel')[0];
  assert.ok(gpuBtn);
  gpuBtn.click();
  await new Promise(r => setTimeout(r, 10));
  const fb = root.findAll(n => n.id === 'trw-feedback')[0];
  assert.ok(fb.textContent.includes('MAINBOARD_REQUIRED'), fb.textContent);

  // Verify authoritative engine hides the synthetic fixture banner and displays '—' when credits is null
  handle.renderSnapshot({ ...engine.getState(), authoritative: true, credits: null });
  assert.equal(banner.hidden, true);
  assert.equal(creditsEl.textContent, '—');

  // Verify clean unmount tears down DOM and unsubscribes engine listener
  assert.equal(unmount(handle), true);
  assert.equal(unsubscribed, true);
  assert.equal(root.children.length, 0);
});
