import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TECH_RACE_GAMEPAD_VERSION,
  GP_BUTTON,
  detectControllerFamily,
  buildGamepadHints,
  readStick,
  sampleButtonStates,
  detectRisingEdges,
  stepDirectionalRepeat,
  chooseSpatialCandidate,
  createWorkbenchGamepad
} from '../tech-race-gamepad.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

function makePad({ index = 0, id = 'Xbox Wireless Controller (STANDARD GAMEPAD)', connected = true, pressed = [], axes = [0, 0, 0, 0] } = {}) {
  const buttons = Array.from({ length: 16 }, (_, i) => {
    const isDown = pressed.includes(i);
    return { pressed: isDown, touched: isDown, value: isDown ? 1 : 0 };
  });
  return { index, id, connected, mapping: 'standard', buttons, axes };
}

test('GAME-TECH-RACE-007: edge detection prevents duplicate confirm/commission on held buttons and directional repeat is navigation-only', () => {
  assert.equal(TECH_RACE_GAMEPAD_VERSION, 'game-tech-race-007.v1');

  const idle = sampleButtonStates(makePad().buttons);
  const downA = sampleButtonStates(makePad({ pressed: [GP_BUTTON.CONFIRM] }).buttons);

  // Rising edge on initial press
  const e1 = detectRisingEdges(idle, downA);
  assert.equal(e1[GP_BUTTON.CONFIRM], true);
  assert.equal(e1.filter(Boolean).length, 1);

  // Held A across 30 consecutive frames -> ZERO rising edges
  for (let frame = 0; frame < 30; frame++) {
    const heldEdge = detectRisingEdges(downA, downA);
    assert.equal(heldEdge[GP_BUTTON.CONFIRM], false, `Frame ${frame}: held Confirm must not re-fire`);
  }

  // Release then re-press fires once again
  const released = detectRisingEdges(downA, idle);
  assert.equal(released[GP_BUTTON.CONFIRM], false);
  const rePressed = detectRisingEdges(idle, downA);
  assert.equal(rePressed[GP_BUTTON.CONFIRM], true);

  // Directional repeat fires immediately on press, waits initialDelay, then repeats steadily
  let rep = { dir: '', timer: 0 };
  let r = stepDirectionalRepeat(rep, 'down', 0.016);
  assert.equal(r.fire, 'down');
  rep = r.next;
  // Hold for 0.2s (< 0.36s initialDelay) -> no repeat yet
  r = stepDirectionalRepeat(rep, 'down', 0.1);
  assert.equal(r.fire, null);
  rep = r.next;
  r = stepDirectionalRepeat(rep, 'down', 0.1);
  assert.equal(r.fire, null);
  rep = r.next;
  // Cross initialDelay -> fires repeat
  r = stepDirectionalRepeat(rep, 'down', 0.1);
  assert.equal(r.fire, null);
  rep = r.next;
  r = stepDirectionalRepeat(rep, 'down', 0.1);
  assert.equal(r.fire, 'down');
  // Release clears state cleanly
  r = stepDirectionalRepeat(r.next, '', 0.016);
  assert.equal(r.fire, null);
  assert.equal(r.next.dir, '');

  // Deadzone stick filtering returns exact 0 inside deadzone (zero idle orbit renders)
  assert.deepEqual(readStick(0.08, -0.05, 0.16), { x: 0, y: 0, mag: 0 });
  const moved = readStick(0.95, 0, 0.16);
  assert.ok(moved.x > 0.99 && moved.mag > 0.99);
});

test('GAME-TECH-RACE-007: deterministic 2D spatial navigation prefers aligned neighbors and respects edge geometry', () => {
  // 2x3 grid of buttons:
  // [0: top-left]   [1: top-mid]    [2: top-right]
  // [3: bot-left]   [4: bot-mid]    [5: bot-right]
  const rects = [
    { x: 10, y: 10, w: 120, h: 40 },
    { x: 150, y: 10, w: 120, h: 40 },
    { x: 290, y: 10, w: 120, h: 40 },
    { x: 10, y: 80, w: 120, h: 40 },
    { x: 150, y: 80, w: 120, h: 40 },
    { x: 290, y: 80, w: 120, h: 40 }
  ];

  assert.equal(chooseSpatialCandidate(rects, 0, 'right'), 1);
  assert.equal(chooseSpatialCandidate(rects, 1, 'right'), 2);
  assert.equal(chooseSpatialCandidate(rects, 2, 'right'), -1);
  assert.equal(chooseSpatialCandidate(rects, 0, 'down'), 3);
  assert.equal(chooseSpatialCandidate(rects, 1, 'down'), 4);
  assert.equal(chooseSpatialCandidate(rects, 4, 'up'), 1);
  assert.equal(chooseSpatialCandidate(rects, 4, 'left'), 3);
  assert.equal(chooseSpatialCandidate(rects, 3, 'up'), 0);

  // Asymmetric row: wide button below top-left and top-mid should be reached cleanly from either
  const asym = [
    { x: 10, y: 10, w: 100, h: 36 },   // 0
    { x: 120, y: 10, w: 100, h: 36 },  // 1
    { x: 10, y: 70, w: 210, h: 40 },   // 2 (wide button spanning 0 and 1)
    { x: 260, y: 20, w: 100, h: 90 }   // 3 (tall right column)
  ];
  assert.equal(chooseSpatialCandidate(asym, 0, 'down'), 2);
  assert.equal(chooseSpatialCandidate(asym, 1, 'down'), 2);
  assert.equal(chooseSpatialCandidate(asym, 1, 'right'), 3);
  assert.equal(chooseSpatialCandidate(asym, 2, 'right'), 3);
});

test('GAME-TECH-RACE-007: controller family detection and context-sensitive hints adapt without storage writes', () => {
  assert.equal(detectControllerFamily('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox');
  assert.equal(detectControllerFamily('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c)'), 'ps');
  assert.equal(detectControllerFamily('Generic Pad', 'ps'), 'ps');
  assert.equal(detectControllerFamily('DualSense Wireless Controller', 'xbox'), 'xbox');

  const xboxDefault = buildGamepadHints({ family: 'xbox', compareOpen: false, hasNextStep: true, canCutaway: true });
  assert.equal(xboxDefault.find(h => h.label === 'Confirm')?.key, 'A');
  assert.equal(xboxDefault.find(h => h.label === 'Close')?.key, 'B');
  assert.equal(xboxDefault.find(h => h.label === 'Next Step')?.key, 'Y');
  assert.equal(xboxDefault.find(h => h.label === 'Shell')?.key, 'View');

  const psCompare = buildGamepadHints({ family: 'ps', compareOpen: true, hasNextStep: false, canCutaway: false });
  assert.equal(psCompare.find(h => h.label === 'Confirm')?.key, '✕');
  assert.equal(psCompare.find(h => h.label === 'Close Compare')?.key, '○');
  assert.equal(psCompare.find(h => h.label === 'Hide Compare')?.key, '□');
  assert.equal(psCompare.some(h => h.label === 'Next Step'), false);
});

test('GAME-TECH-RACE-007: overlay lifecycle shields #menu, suppresses held Confirm, ignores disabled buttons, and cleans up on dispose', () => {
  // Minimal synthetic DOM harness in Node to verify controller state machine, focus, held-button lock, disconnect/reconnect & cleanup
  let activeEl = null;
  let storageWrites = 0;
  let rafCallbacks = new Map();
  let nextRaf = 1;

  function makeEl({ id = '', tagName = 'BUTTON', rect = { left: 10, top: 10, width: 100, height: 36 }, disabled = false, hidden = false, attrs = {} } = {}) {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      id,
      tagName,
      disabled,
      hidden,
      isConnected: true,
      dataset: {},
      classList: { contains: () => false },
      parentElement: null,
      clicks: 0,
      focus() { activeEl = el; },
      scrollIntoView() {},
      click() { if (!el.disabled) el.clicks++; },
      checkVisibility() { return !el.hidden; },
      getBoundingClientRect() { return { ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height }; },
      getAttribute(k) { return attrMap.get(k) ?? null; },
      setAttribute(k, v) { attrMap.set(k, String(v)); },
      removeAttribute(k) { attrMap.delete(k); },
      closest(sel) {
        if (sel === '[hidden]') return el.hidden ? el : null;
        return null;
      }
    };
    return el;
  }

  const btnNext = makeEl({ id: 'trw-next-step-btn', rect: { left: 20, top: 20, width: 140, height: 36 } });
  const btnDisabled = makeEl({ id: 'trw-disabled-btn', rect: { left: 180, top: 20, width: 140, height: 36 }, disabled: true });
  const btnOther = makeEl({ id: 'trw-compare-toggle', rect: { left: 340, top: 20, width: 140, height: 36 } });
  const allButtons = [btnNext, btnDisabled, btnOther];

  const root = {
    dataset: {},
    contains(n) { return allButtons.includes(n); },
    querySelectorAll(sel) {
      if (sel === '[data-gp-focus]') return allButtons.filter(b => b.getAttribute('data-gp-focus') === 'true');
      return allButtons.filter(b => !b.disabled);
    },
    querySelector(sel) {
      if (sel === '#trw-next-step-btn') return btnNext;
      if (sel === '#trw-compare-toggle') return btnOther;
      return null;
    },
    addEventListener() {},
    removeEventListener() {}
  };

  const menuEl = { id: 'menu', hidden: false };
  const benchBtn = { id: 'mBench', focused: false, focus() { this.focused = true; } };
  const container = { closest(sel) { return sel === '#trBenchModal' ? { id: 'trBenchModal' } : null; } };

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevLS = globalThis.localStorage;
  const prevRAF = globalThis.requestAnimationFrame;
  const prevCAF = globalThis.cancelAnimationFrame;

  globalThis.document = {
    get activeElement() { return activeEl; },
    body: { classList: { contains: () => false } },
    getElementById(id) {
      if (id === 'menu') return menuEl;
      if (id === 'mBench') return benchBtn;
      return null;
    }
  };
  globalThis.window = {
    addEventListener() {},
    removeEventListener() {}
  };
  globalThis.localStorage = {
    getItem() { return null; },
    setItem() { storageWrites++; }
  };
  globalThis.requestAnimationFrame = cb => {
    const id = nextRaf++;
    rafCallbacks.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = id => rafCallbacks.delete(id);

  let currentPad = makePad({ pressed: [GP_BUTTON.CONFIRM] }); // A held while opening from pause menu!
  let closeCalls = 0;
  let compareToggles = 0;
  const connLog = [];

  try {
    const ctrl = createWorkbenchGamepad({
      root,
      container,
      getGamepads: () => (currentPad ? [currentPad] : []),
      onToggleCompare: () => { compareToggles++; },
      onClose: () => { closeCalls++; },
      onConnectionChange: ev => connLog.push(ev.connected),
      getUiState: () => ({ compareOpen: false, hasNextStep: true, canCutaway: false })
    });

    // 1. Pause menu shielded while overlay active; held A on mount did NOT phantom-click
    assert.equal(menuEl.hidden, true, 'Pause #menu must be hidden while Workbench overlay is open');
    assert.equal(btnNext.clicks, 0, 'Held A from pause menu must not phantom-fire on mount');

    // Poll while A is still held -> STILL zero clicks
    for (let i = 0; i < 10; i++) ctrl.pollOnce(0.016);
    assert.equal(btnNext.clicks, 0);

    // 2. Release A, then move D-Pad right -> wakes focus onto btnNext (first move ensures focus), then right skips disabled btnDisabled -> lands on btnOther!
    currentPad = makePad({ pressed: [] });
    ctrl.pollOnce(0.016);
    currentPad = makePad({ pressed: [GP_BUTTON.DPAD_RIGHT] });
    ctrl.pollOnce(0.016);
    assert.equal(activeEl, btnNext);
    assert.equal(btnNext.getAttribute('data-gp-focus'), 'true');

    // Release D-Pad, press D-Pad right again -> skips disabled button, lands on btnOther!
    currentPad = makePad({ pressed: [] });
    ctrl.pollOnce(0.016);
    currentPad = makePad({ pressed: [GP_BUTTON.DPAD_RIGHT] });
    ctrl.pollOnce(0.016);
    assert.equal(activeEl, btnOther, 'D-Pad right must skip disabled button and land on enabled neighbor');
    assert.equal(btnDisabled.clicks, 0);

    // 3. Press & HOLD A across 15 frames on btnOther -> MUST click EXACTLY ONCE!
    currentPad = makePad({ pressed: [] });
    ctrl.pollOnce(0.016);
    currentPad = makePad({ pressed: [GP_BUTTON.CONFIRM] });
    for (let i = 0; i < 15; i++) ctrl.pollOnce(0.016);
    assert.equal(btnOther.clicks, 1, 'Held Confirm must trigger exactly 1 click across 15 frames');

    // 4. Press & HOLD X across 10 frames -> exactly 1 compare toggle
    currentPad = makePad({ pressed: [GP_BUTTON.COMPARE] });
    for (let i = 0; i < 10; i++) ctrl.pollOnce(0.016);
    assert.equal(compareToggles, 1);

    // 5. Disconnect & reconnect recovery
    currentPad = null;
    ctrl.pollOnce(0.016);
    assert.equal(ctrl.getState().connected, false);
    assert.equal(ctrl.getState().active, false);
    assert.equal(btnOther.getAttribute('data-gp-focus'), null);

    currentPad = makePad({ index: 1, id: 'DualSense Wireless Controller (054c)', pressed: [] });
    ctrl.pollOnce(0.016);
    assert.equal(ctrl.getState().connected, true);
    assert.equal(ctrl.getState().family, 'ps');
    assert.deepEqual(connLog, [true, false, true]);

    // 6. Back closes Workbench when no subpanel open
    currentPad = makePad({ index: 1, id: 'DualSense Wireless Controller (054c)', pressed: [GP_BUTTON.BACK] });
    ctrl.pollOnce(0.016);
    assert.equal(closeCalls, 1);

    // 7. Dispose cancels rAF loop, clears focus attrs, and restores #menu cleanly (zero hidden storage writes)
    ctrl.dispose();
    assert.equal(ctrl.getState().disposed, true);
    assert.equal(storageWrites, 0, 'Workbench gamepad must never write to localStorage');
    // Flush the 2 deferred rAF frames used to shield rampage.js's pad.poll() from held B on close
    for (const cb of [...rafCallbacks.values()]) cb(16);
    for (const cb of [...rafCallbacks.values()]) cb(32);
    assert.equal(menuEl.hidden, false, '#menu must restore cleanly after Workbench closes');
    assert.equal(benchBtn.focused, true, 'Closing via gamepad should return focus to #mBench');
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.localStorage = prevLS;
    globalThis.requestAnimationFrame = prevRAF;
    globalThis.cancelAnimationFrame = prevCAF;
  }
});

test('GAME-TECH-RACE-007: strict isolation — zero procedural textures, zero storage writes, zero off-Workbench imports, exact studio.py scoping', () => {
  const gpSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/tech-race-gamepad.js'), 'utf8');
  const rampageSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/rampage.js'), 'utf8');
  const sharedPadSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/gamepad.js'), 'utf8');
  const campaignSrc = fs.readFileSync(path.join(REPO_ROOT, 'cms/rampage/campaign.js'), 'utf8');
  const studioPy = fs.readFileSync(path.join(REPO_ROOT, 'cms/midnight/studio.py'), 'utf8');

  assert.equal(/CanvasTexture|DataTexture|createElement\(['"]canvas/.test(gpSrc), false, 'tech-race-gamepad.js must not create procedural textures');
  assert.equal(/localStorage\.setItem|sessionStorage\.setItem|\bfetch\s*\(/.test(gpSrc), false, 'tech-race-gamepad.js must perform zero storage writes and zero network fetches');
  assert.equal(rampageSrc.includes('tech-race-gamepad'), false, 'rampage.js must not import tech-race-gamepad.js');
  assert.equal(sharedPadSrc.includes('tech-race-gamepad'), false, 'gamepad.js must not import tech-race-gamepad.js');
  assert.equal(campaignSrc.includes('tech-race-gamepad'), false, 'campaign.js must not import tech-race-gamepad.js');
  assert.ok(studioPy.includes('"tech-race-gamepad.js"'), 'studio.py must publish tech-race-gamepad.js');
  assert.equal(studioPy.includes('tech-race-gamepad.test.mjs'), false, 'studio.py must not publish test files');
});
