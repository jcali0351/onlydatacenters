// GAME-TECH-RACE-007 — Isolated Hardware Workbench Standard Gamepad Controller
// Active-overlay-only polling, deterministic spatial navigation, edge-triggered confirm/back,
// focus recovery across re-renders, concise glyph hints, and pause-menu shielding without
// modifying rampage.js, gamepad.js, campaign.js, saves.js, kit.js, or the Gemini engine.
// Zero off-Workbench loops, zero network fetches, zero localStorage writes.

export const TECH_RACE_GAMEPAD_VERSION = 'game-tech-race-007.v1';

// W3C Standard Gamepad button indices
export const GP_BUTTON = Object.freeze({
  CONFIRM: 0,      // A / Cross
  BACK: 1,         // B / Circle
  COMPARE: 2,      // X / Square
  NEXT_STEP: 3,    // Y / Triangle
  STAGE_PREV: 4,   // LB / L1
  STAGE_NEXT: 5,   // RB / R1
  ZOOM_OUT: 6,     // LT / L2
  ZOOM_IN: 7,      // RT / R2
  CUTAWAY: 8,      // View / Create
  CLOSE: 9,        // Menu / Options
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15
});

const XBOX_GLYPHS = Object.freeze(['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '↑', '↓', '←', '→']);
const PS_GLYPHS = Object.freeze(['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→']);

const FOCUS_SELECTOR = [
  'button:not(:disabled):not([aria-disabled="true"])',
  'select:not(:disabled):not([aria-disabled="true"])',
  'input:not(:disabled):not([type="hidden"])',
  'a[href]',
  '[tabindex="0"]'
].join(',');

const CONTROLLER_STORE_KEY = 'odc.total-demolition.controller.v1';
const BTN_THRESHOLD = 0.35;
const STICK_NAV_THRESHOLD = 0.55;
const DEFAULT_DEADZONE = 0.16;
const NAV_INITIAL_DELAY_S = 0.36;
const NAV_REPEAT_INTERVAL_S = 0.12;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function detectControllerFamily(id, pref = 'auto') {
  if (pref === 'ps' || pref === 'xbox') return pref;
  return /054c|dualshock|dualsense|playstation|wireless controller/i.test(id || '') && !/xbox/i.test(id || '')
    ? 'ps'
    : 'xbox';
}

export function readControllerGlyphPreference() {
  // Strictly read-only inspection of Total Demolition's existing preference key; never writes storage.
  try {
    if (typeof localStorage === 'undefined') return { glyphs: 'auto', dead: DEFAULT_DEADZONE };
    const raw = localStorage.getItem(CONTROLLER_STORE_KEY);
    if (!raw) return { glyphs: 'auto', dead: DEFAULT_DEADZONE };
    const parsed = JSON.parse(raw);
    const glyphs = parsed && (parsed.glyphs === 'xbox' || parsed.glyphs === 'ps' || parsed.glyphs === 'auto')
      ? parsed.glyphs
      : 'auto';
    const dead = parsed && Number.isFinite(parsed.dead) ? clamp(parsed.dead, 0.05, 0.4) : DEFAULT_DEADZONE;
    return { glyphs, dead };
  } catch {
    return { glyphs: 'auto', dead: DEFAULT_DEADZONE };
  }
}

export function glyphLabel(buttonIndex, family = 'xbox') {
  const table = family === 'ps' ? PS_GLYPHS : XBOX_GLYPHS;
  return table[buttonIndex] ?? String(buttonIndex);
}

export function buildGamepadHints({ family = 'xbox', compareOpen = false, hasPickedPart = false, hasNextStep = true, canCutaway = false } = {}) {
  const g = idx => glyphLabel(idx, family);
  const backLabel = compareOpen ? 'Close Compare' : hasPickedPart ? 'Cancel Pick' : 'Close';
  const hints = [
    { key: 'D-Pad', label: 'Move' },
    { key: g(GP_BUTTON.CONFIRM), label: 'Confirm' },
    { key: g(GP_BUTTON.BACK), label: backLabel }
  ];
  if (hasNextStep) hints.push({ key: g(GP_BUTTON.NEXT_STEP), label: 'Next Step' });
  hints.push({ key: g(GP_BUTTON.COMPARE), label: compareOpen ? 'Hide Compare' : 'Compare' });
  hints.push({ key: `${g(GP_BUTTON.STAGE_PREV)}/${g(GP_BUTTON.STAGE_NEXT)}`, label: 'Stage' });
  if (canCutaway) hints.push({ key: g(GP_BUTTON.CUTAWAY), label: 'Shell' });
  hints.push({ key: 'R', label: 'Orbit' });
  return hints;
}

export function readStick(x, y, dead = DEFAULT_DEADZONE, outer = 0.95) {
  const len = Math.hypot(x || 0, y || 0);
  if (!Number.isFinite(len) || len <= dead) return { x: 0, y: 0, mag: 0 };
  const scale = clamp((len - dead) / Math.max(0.05, outer - dead), 0, 1);
  return { x: (x / len) * scale, y: (y / len) * scale, mag: scale };
}

export function sampleButtonStates(buttons) {
  const out = new Array(16).fill(false);
  if (!buttons) return out;
  const count = Math.min(16, buttons.length || 0);
  for (let i = 0; i < count; i++) {
    const b = buttons[i];
    if (!b) continue;
    if (typeof b === 'boolean') out[i] = b;
    else out[i] = Boolean(b.pressed || (Number.isFinite(b.value) && b.value > BTN_THRESHOLD));
  }
  return out;
}

export function readButtonValue(buttons, idx) {
  const b = buttons?.[idx];
  if (!b) return 0;
  if (typeof b === 'boolean') return b ? 1 : 0;
  return Math.max(Number.isFinite(b.value) ? b.value : 0, b.pressed ? 1 : 0);
}

/**
 * Pure deterministic edge-triggered rising-edge detector.
 * Held buttons return false on subsequent frames, guaranteeing zero duplicate install/commission.
 */
export function detectRisingEdges(prevButtons, nextButtons) {
  const edges = new Array(16).fill(false);
  for (let i = 0; i < 16; i++) {
    edges[i] = Boolean(nextButtons[i] && !prevButtons[i]);
  }
  return edges;
}

/**
 * Pure directional repeat state machine for D-Pad / left-stick navigation ONLY.
 * Never used for Confirm / Back / Next Step / Stage actions.
 */
export function stepDirectionalRepeat(state, dir, dt, { initialDelay = NAV_INITIAL_DELAY_S, repeatInterval = NAV_REPEAT_INTERVAL_S } = {}) {
  if (!dir) {
    return { fire: null, next: { dir: '', timer: 0 } };
  }
  if (dir !== state.dir) {
    return { fire: dir, next: { dir, timer: initialDelay } };
  }
  const rem = state.timer - Math.max(0, Math.min(0.1, dt || 0));
  if (rem <= 0) {
    return { fire: dir, next: { dir, timer: repeatInterval } };
  }
  return { fire: null, next: { dir, timer: rem } };
}

/**
 * Pure deterministic 2D spatial candidate selector following Modern Web Guidance:
 * - Edge-based direction filter (never center-only)
 * - Perpendicular-axis overlap preference first (smallest gap, then perpendicular center offset)
 * - Weighted fallback (gap + 3.2 * perpOffset) when no candidate overlaps perpendicularly
 * - Deterministic index tie-break
 */
export function chooseSpatialCandidate(rects, currentIndex, dir, tolerance = 6) {
  if (!Array.isArray(rects) || !rects.length) return -1;
  const cur = rects[currentIndex];
  if (!cur) return 0;

  const isHoriz = dir === 'left' || dir === 'right';
  const isPos = dir === 'right' || dir === 'down';
  if (!isHoriz && dir !== 'up' && dir !== 'down') return -1;

  const curCx = cur.x + cur.w / 2;
  const curCy = cur.y + cur.h / 2;

  let bestAlignedIdx = -1;
  let bestAlignedGap = Infinity;
  let bestAlignedOff = Infinity;

  let bestFallbackIdx = -1;
  let bestFallbackScore = Infinity;

  for (let i = 0; i < rects.length; i++) {
    if (i === currentIndex) continue;
    const b = rects[i];
    if (!b || b.w <= 0 || b.h <= 0) continue;

    const gap = isHoriz
      ? (isPos ? b.x - (cur.x + cur.w) : cur.x - (b.x + b.w))
      : (isPos ? b.y - (cur.y + cur.h) : cur.y - (b.y + b.h));

    if (gap < -tolerance) continue;
    const clampedGap = Math.max(0, gap);

    const bCx = b.x + b.w / 2;
    const bCy = b.y + b.h / 2;
    const perpGap = isHoriz
      ? Math.max(0, b.y - (cur.y + cur.h), cur.y - (b.y + b.h))
      : Math.max(0, b.x - (cur.x + cur.w), cur.x - (b.x + b.w));
    const perpCenter = isHoriz ? Math.abs(bCy - curCy) : Math.abs(bCx - curCx);

    if (perpGap <= 2) {
      if (
        clampedGap < bestAlignedGap - 0.5 ||
        (Math.abs(clampedGap - bestAlignedGap) <= 0.5 && perpCenter < bestAlignedOff - 0.5)
      ) {
        bestAlignedGap = clampedGap;
        bestAlignedOff = perpCenter;
        bestAlignedIdx = i;
      }
    } else {
      const score = clampedGap + perpGap * 3.2 + perpCenter * 0.4;
      if (score < bestFallbackScore - 0.5) {
        bestFallbackScore = score;
        bestFallbackIdx = i;
      }
    }
  }

  return bestAlignedIdx >= 0 ? bestAlignedIdx : bestFallbackIdx;
}

export function isFocusableVisible(el) {
  if (!el || !el.isConnected) return false;
  if (el.disabled || el.getAttribute?.('aria-disabled') === 'true') return false;
  if (el.hidden || el.closest?.('[hidden]')) return false;
  if (typeof el.checkVisibility === 'function') {
    if (!el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return false;
  } else if (typeof getComputedStyle === 'function') {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  }
  const r = el.getBoundingClientRect?.();
  return Boolean(r && r.width > 0 && r.height > 0);
}

function findScrollContainer(el, root) {
  let cur = el?.parentElement;
  while (cur && cur !== root && cur !== document.body) {
    if (cur.scrollHeight > cur.clientHeight + 4 || cur.scrollWidth > cur.clientWidth + 4) {
      if (typeof getComputedStyle === 'function') {
        const cs = getComputedStyle(cur);
        if (/auto|scroll/.test(cs.overflowY) || /auto|scroll/.test(cs.overflowX)) {
          return cur;
        }
      }
    }
    cur = cur.parentElement;
  }
  return null;
}

export function getWorkbenchFocusables(root, currentEl = null) {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  const currentScroll = currentEl ? findScrollContainer(currentEl, root) : null;
  const all = [...root.querySelectorAll(FOCUS_SELECTOR)];
  return all.filter(el => {
    if (!isFocusableVisible(el)) return false;
    const sc = findScrollContainer(el, root);
    if (sc && sc !== currentScroll) {
      const er = el.getBoundingClientRect();
      const sr = sc.getBoundingClientRect();
      if (er.bottom <= sr.top + 2 || er.top >= sr.bottom - 2 || er.right <= sr.left + 2 || er.left >= sr.right - 2) {
        return false;
      }
    }
    return true;
  });
}

export function getLogicalFocusKey(el) {
  if (!el) return null;
  if (el.id) return { kind: 'id', value: el.id };
  const ds = el.dataset || {};
  const attrOrder = [
    ['checklistAction', 'data-checklist-action'],
    ['upgradeId', 'data-upgrade-id'],
    ['inspectRack', 'data-inspect-rack'],
    ['slotId', 'data-slot-id'],
    ['stage', 'data-stage'],
    ['leftTab', 'data-left-tab'],
    ['pipeStage', 'data-pipe-stage'],
    ['cam', 'data-cam'],
    ['acceptContract', 'data-accept-contract'],
    ['partId', 'data-part-id'],
    ['skuId', 'data-sku-id']
  ];
  for (const [prop, attr] of attrOrder) {
    if (ds[prop]) return { kind: 'attr', attr, value: ds[prop], tag: el.tagName };
  }
  if (el.classList?.contains('trw-commit-btn')) return { kind: 'class', value: 'trw-commit-btn' };
  const card = el.closest?.('[data-sku-id],[data-part-id],[data-contract-id]');
  if (card) {
    if (card.dataset.skuId) return { kind: 'card-sku', value: card.dataset.skuId };
    if (card.dataset.partId) return { kind: 'card-part', value: card.dataset.partId };
    if (card.dataset.contractId) return { kind: 'card-contract', value: card.dataset.contractId };
  }
  return null;
}

function findElementByLogicalKey(root, key) {
  if (!root || !key) return null;
  const esc = v => (typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(String(v)) : String(v).replace(/["\\]/g, '\\$&'));
  if (key.kind === 'id') return root.querySelector(`#${esc(key.value)}`);
  if (key.kind === 'attr') return root.querySelector(`[${key.attr}="${esc(key.value)}"]`);
  if (key.kind === 'class') return root.querySelector(`.${esc(key.value)}`);
  if (key.kind === 'card-sku') return root.querySelector(`[data-sku-id="${esc(key.value)}"] button:not(:disabled)`);
  if (key.kind === 'card-part') return root.querySelector(`[data-part-id="${esc(key.value)}"] button:not(:disabled)`);
  if (key.kind === 'card-contract') return root.querySelector(`[data-contract-id="${esc(key.value)}"] button:not(:disabled)`);
  return null;
}

export function findStandardGamepad(getGamepadsFn = null) {
  const getter = getGamepadsFn || (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? () => navigator.getGamepads() : null);
  if (!getter) return null;
  let raw = null;
  try {
    raw = getter();
  } catch {
    return null;
  }
  if (!raw) return null;
  const list = [...raw].filter(p => p && p.connected && p.buttons && p.buttons.length >= 12);
  if (!list.length) return null;
  return list.find(p => p.buttons.some(b => b && (b.pressed || b.value > BTN_THRESHOLD))) || list[0];
}

/**
 * Active-overlay-only Workbench Gamepad Controller.
 * Mounts only while the Hardware Assembly Workbench is open and tears down completely on dispose().
 */
export function createWorkbenchGamepad(opts = {}) {
  const {
    root,
    container,
    getGamepads = null,
    onStageStep = null,
    onNextStep = null,
    onToggleCompare = null,
    onToggleCutaway = null,
    onBack = null,
    onClose = null,
    onOrbit = null,
    onZoom = null,
    onHintsChange = null,
    onConnectionChange = null,
    getUiState = () => ({})
  } = opts;

  let disposed = false;
  let rafId = 0;
  let lastTs = 0;
  let connected = false;
  let active = false;
  let padIndex = -1;
  let padId = '';
  let family = 'xbox';
  let prevButtons = null;
  let navRepeat = { dir: '', timer: 0 };
  let focusedEl = null;
  let lastLogicalKey = null;
  let closingViaGamepad = false;
  let actionInFlight = false;
  let confirmCount = 0;

  // Pause-menu isolation shield: while Workbench overlay (#trBenchModal) is open,
  // hide #menu so rampage.js's screen() returns null and gamepad.js never steals focus or clicks #resume.
  const closingModal = container && typeof container.closest === 'function' ? container.closest('#trBenchModal') : null;
  const inCampaignModal = Boolean(closingModal);
  const menuEl = inCampaignModal && typeof document !== 'undefined' ? document.getElementById('menu') : null;
  let hidMenuForOverlay = false;
  if (menuEl && !menuEl.hidden) {
    menuEl.hidden = true;
    hidMenuForOverlay = true;
  }

  function clearFocusVisual() {
    if (focusedEl && focusedEl.removeAttribute) {
      focusedEl.removeAttribute('data-gp-focus');
    }
    for (const prev of root.querySelectorAll('[data-gp-focus]')) {
      prev.removeAttribute('data-gp-focus');
    }
    focusedEl = null;
  }

  function setGpMode(isActive) {
    if (active === isActive) return;
    active = isActive;
    root.dataset.gpMode = isActive ? 'active' : (connected ? 'connected' : 'off');
    if (!isActive) clearFocusVisual();
    emitHints();
  }

  function emitHints() {
    if (typeof onHintsChange !== 'function') return;
    const ui = getUiState() || {};
    onHintsChange({
      connected,
      active,
      family,
      padId,
      hints: connected
        ? buildGamepadHints({
          family,
          compareOpen: Boolean(ui.compareOpen),
          hasPickedPart: Boolean(ui.hasPickedPart),
          hasNextStep: Boolean(ui.hasNextStep),
          canCutaway: Boolean(ui.canCutaway)
        })
        : []
    });
  }

  function focusElement(el, { markGamepad = true } = {}) {
    if (!el || !isFocusableVisible(el)) return false;
    if (focusedEl && focusedEl !== el) {
      focusedEl.removeAttribute('data-gp-focus');
    }
    focusedEl = el;
    lastLogicalKey = getLogicalFocusKey(el);
    if (markGamepad) {
      el.setAttribute('data-gp-focus', 'true');
    }
    try { el.focus({ preventScroll: true }); } catch {}
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch {}
    return true;
  }

  function pickDefaultTarget() {
    const ui = getUiState() || {};
    if (ui.compareOpen) {
      const inspectBtn = root.querySelector('#trw-compare-panel button[data-inspect-rack]:not(:disabled)');
      if (isFocusableVisible(inspectBtn)) return inspectBtn;
      const closeCmp = root.querySelector('#trw-compare-close');
      if (isFocusableVisible(closeCmp)) return closeCmp;
    }
    const nextBtn = root.querySelector('#trw-next-step-btn');
    if (isFocusableVisible(nextBtn)) return nextBtn;
    const commitBtn = root.querySelector('.trw-commit-btn');
    if (isFocusableVisible(commitBtn)) return commitBtn;
    const activeTab = root.querySelector('.trw-tab[aria-selected="true"]');
    if (isFocusableVisible(activeTab)) return activeTab;
    return getWorkbenchFocusables(root)[0] || null;
  }

  function ensureFocus() {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && root.contains(activeEl) && isFocusableVisible(activeEl)) {
      return focusElement(activeEl, { markGamepad: true });
    }
    if (focusedEl && root.contains(focusedEl) && isFocusableVisible(focusedEl)) {
      return focusElement(focusedEl, { markGamepad: true });
    }
    if (lastLogicalKey) {
      const recovered = findElementByLogicalKey(root, lastLogicalKey);
      if (isFocusableVisible(recovered)) {
        return focusElement(recovered, { markGamepad: true });
      }
    }
    const fallback = pickDefaultTarget();
    return fallback ? focusElement(fallback, { markGamepad: true }) : false;
  }

  function syncFocusAfterRender() {
    if (disposed) return;
    emitHints();
    if (!active) return;
    ensureFocus();
  }

  function moveDirection(dir) {
    const current = (focusedEl && root.contains(focusedEl) && isFocusableVisible(focusedEl))
      ? focusedEl
      : (typeof document !== 'undefined' && root.contains(document.activeElement) && isFocusableVisible(document.activeElement)
        ? document.activeElement
        : null);

    const list = getWorkbenchFocusables(root, current);
    if (!list.length) return false;

    if (!current) {
      return ensureFocus();
    }

    // Native <select> cycles options deterministically on Left / Right while Up / Down leave the control
    if (current.tagName === 'SELECT' && (dir === 'left' || dir === 'right') && current.options?.length) {
      const delta = dir === 'right' ? 1 : -1;
      const nextIdx = clamp(current.selectedIndex + delta, 0, current.options.length - 1);
      if (nextIdx !== current.selectedIndex) {
        current.selectedIndex = nextIdx;
        current.dispatchEvent(new Event('change', { bubbles: true }));
        focusElement(current, { markGamepad: true });
        return true;
      }
      return false;
    }

    const idx = list.indexOf(current);
    if (idx < 0) {
      return ensureFocus();
    }
    const rects = list.map(node => {
      const r = node.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    });
    const nextIdx = chooseSpatialCandidate(rects, idx, dir);
    if (nextIdx >= 0 && list[nextIdx]) {
      return focusElement(list[nextIdx], { markGamepad: true });
    }
    return false;
  }

  function activateFocused() {
    if (actionInFlight) return false;
    if (!ensureFocus() || !focusedEl) return false;
    const target = focusedEl;
    if (!isFocusableVisible(target)) return false;

    actionInFlight = true;
    try {
      if (target.tagName === 'SELECT' && target.options?.length > 1) {
        target.selectedIndex = (target.selectedIndex + 1) % target.options.length;
        target.dispatchEvent(new Event('change', { bubbles: true }));
        confirmCount++;
        return true;
      }
      if (typeof target.click === 'function') {
        target.click();
        confirmCount++;
        return true;
      }
      return false;
    } finally {
      actionInFlight = false;
      if (!disposed && active) ensureFocus();
    }
  }

  function handleBackOrClose(forceClose = false) {
    if (actionInFlight) return;
    actionInFlight = true;
    try {
      if (!forceClose && typeof onBack === 'function' && onBack()) {
        if (!disposed && active) ensureFocus();
        return;
      }
      if (typeof onClose === 'function') {
        closingViaGamepad = true;
        onClose();
      }
    } finally {
      actionInFlight = false;
    }
  }

  function updateConnectionState(pad) {
    const prefs = readControllerGlyphPreference();
    if (!pad) {
      if (connected) {
        connected = false;
        padIndex = -1;
        padId = '';
        prevButtons = null;
        navRepeat = { dir: '', timer: 0 };
        setGpMode(false);
        root.dataset.gpMode = 'off';
        if (typeof onConnectionChange === 'function') {
          onConnectionChange({ connected: false, family, padId: '' });
        }
        emitHints();
      }
      return false;
    }

    const nextFamily = detectControllerFamily(pad.id || '', prefs.glyphs);
    const switchedPad = !connected || pad.index !== padIndex;
    if (switchedPad) {
      connected = true;
      padIndex = pad.index;
      padId = pad.id || 'Standard Gamepad';
      family = nextFamily;
      // Snapshot currently held buttons on mount/connect so a button held while opening
      // the Workbench (e.g. A pressed on #mBench) NEVER triggers a phantom Confirm.
      prevButtons = sampleButtonStates(pad.buttons);
      navRepeat = { dir: '', timer: 0 };
      const gameAlreadyPadded = typeof document !== 'undefined' && document.body?.classList?.contains('padded');
      if (gameAlreadyPadded) {
        active = true;
      }
      root.dataset.gpMode = active ? 'active' : 'connected';
      if (typeof onConnectionChange === 'function') {
        onConnectionChange({ connected: true, family, padId });
      }
      emitHints();
    } else if (nextFamily !== family) {
      family = nextFamily;
      emitHints();
    }
    return true;
  }

  function pollOnce(dt = 0.016) {
    if (disposed) return;
    // Yield cleanly if Total Demolition's own Controller Settings sheet (#padset) is open
    const padset = typeof document !== 'undefined' ? document.getElementById('padset') : null;
    if (padset && !padset.hidden) return;

    const pad = findStandardGamepad(getGamepads);
    if (!updateConnectionState(pad)) return;

    const prefs = readControllerGlyphPreference();
    const nowButtons = sampleButtonStates(pad.buttons);
    const edges = detectRisingEdges(prevButtons || nowButtons, nowButtons);
    const leftStick = readStick(pad.axes?.[0] || 0, pad.axes?.[1] || 0, prefs.dead);
    const rightStick = readStick(pad.axes?.[2] || 0, pad.axes?.[3] || 0, prefs.dead);
    const ltVal = readButtonValue(pad.buttons, GP_BUTTON.ZOOM_OUT);
    const rtVal = readButtonValue(pad.buttons, GP_BUTTON.ZOOM_IN);

    const anyEdge = edges.some(Boolean);
    const anyStick = leftStick.mag > 0.25 || rightStick.mag > 0.25 || ltVal > BTN_THRESHOLD || rtVal > BTN_THRESHOLD;
    const wasActive = active;

    if (active && (!focusedEl || !root.contains(focusedEl) || !isFocusableVisible(focusedEl))) {
      ensureFocus();
    }

    if (anyEdge || anyStick) {
      if (!active) {
        setGpMode(true);
        ensureFocus();
      }
    }

    // 1. Directional navigation (D-Pad or Left Stick, with directional repeat ONLY)
    const dir = nowButtons[GP_BUTTON.DPAD_UP] || leftStick.y < -STICK_NAV_THRESHOLD ? 'up'
      : nowButtons[GP_BUTTON.DPAD_DOWN] || leftStick.y > STICK_NAV_THRESHOLD ? 'down'
        : nowButtons[GP_BUTTON.DPAD_LEFT] || leftStick.x < -STICK_NAV_THRESHOLD ? 'left'
          : nowButtons[GP_BUTTON.DPAD_RIGHT] || leftStick.x > STICK_NAV_THRESHOLD ? 'right'
            : '';
    const rep = stepDirectionalRepeat(navRepeat, dir, dt);
    navRepeat = rep.next;
    if (rep.fire) {
      if (wasActive) {
        moveDirection(rep.fire);
      } else {
        ensureFocus();
      }
    }

    // 2. Right Stick 3D camera orbit & LT/RT zoom (ONLY invokes viewport when non-zero -> 0 idle renders!)
    if (rightStick.mag > 0 && typeof onOrbit === 'function') {
      onOrbit(rightStick.x * 2.2 * dt, rightStick.y * 1.6 * dt);
    }
    if ((ltVal > BTN_THRESHOLD || rtVal > BTN_THRESHOLD) && typeof onZoom === 'function') {
      const zDelta = (ltVal > BTN_THRESHOLD ? ltVal : 0) - (rtVal > BTN_THRESHOLD ? rtVal : 0);
      if (Math.abs(zDelta) > 0.05) {
        onZoom(1 + zDelta * 1.2 * dt);
      }
    }

    // 3. Strictly edge-triggered actions (held buttons NEVER repeat or duplicate!)
    if (edges[GP_BUTTON.CONFIRM]) {
      // Only activate on Confirm when visible gamepad focus was already shown (prevents blind activation on wake)
      if (wasActive) {
        activateFocused();
      } else {
        ensureFocus();
      }
    } else if (edges[GP_BUTTON.BACK]) {
      handleBackOrClose(false);
    } else if (edges[GP_BUTTON.CLOSE]) {
      handleBackOrClose(true);
    } else if (edges[GP_BUTTON.NEXT_STEP]) {
      if (typeof onNextStep === 'function') {
        onNextStep();
        if (!disposed && active) ensureFocus();
      }
    } else if (edges[GP_BUTTON.COMPARE]) {
      if (typeof onToggleCompare === 'function') {
        onToggleCompare();
        if (!disposed && active) {
          const ui = getUiState() || {};
          if (ui.compareOpen) {
            const target = root.querySelector('#trw-compare-panel button[data-inspect-rack]:not(:disabled)') || root.querySelector('#trw-compare-close');
            if (isFocusableVisible(target)) focusElement(target, { markGamepad: true });
            else ensureFocus();
          } else {
            const toggle = root.querySelector('#trw-compare-toggle');
            if (isFocusableVisible(toggle)) focusElement(toggle, { markGamepad: true });
            else ensureFocus();
          }
        }
      }
    } else if (edges[GP_BUTTON.STAGE_PREV] || edges[GP_BUTTON.STAGE_NEXT]) {
      if (typeof onStageStep === 'function') {
        onStageStep(edges[GP_BUTTON.STAGE_NEXT] ? 1 : -1);
        if (!disposed && active) {
          const activeTab = root.querySelector('.trw-tab[aria-selected="true"]');
          if (isFocusableVisible(activeTab)) focusElement(activeTab, { markGamepad: true });
          else ensureFocus();
        }
      }
    } else if (edges[GP_BUTTON.CUTAWAY]) {
      if (typeof onToggleCutaway === 'function') {
        onToggleCutaway();
      }
    }

    prevButtons = nowButtons;
  }

  function loop(ts) {
    if (disposed) return;
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0.001, 0.05) : 0.016;
    lastTs = ts;
    pollOnce(dt);
    if (!disposed) {
      rafId = requestAnimationFrame(loop);
    }
  }

  // Seamless handoff back to mouse/touch/keyboard without disabling controller detection
  function onPointerOrKey(e) {
    if (disposed) return;
    if (e.isTrusted && active) {
      setGpMode(false);
    }
  }

  function onConnected(e) {
    if (disposed) return;
    updateConnectionState(e?.gamepad || findStandardGamepad(getGamepads));
  }

  function onDisconnected(e) {
    if (disposed) return;
    const remaining = findStandardGamepad(getGamepads);
    if (!remaining || (e?.gamepad && e.gamepad.index === padIndex && !remaining)) {
      updateConnectionState(null);
    } else {
      updateConnectionState(remaining);
    }
  }

  root.dataset.gpMode = 'off';
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('gamepadconnected', onConnected);
    window.addEventListener('gamepaddisconnected', onDisconnected);
  }
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('pointerdown', onPointerOrKey, { passive: true, capture: true });
    root.addEventListener('keydown', onPointerOrKey, { passive: true, capture: true });
  }

  // Check initial connected controller cleanly and start overlay-scoped polling loop
  updateConnectionState(findStandardGamepad(getGamepads));
  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(loop);
  }

  function restorePauseMenu() {
    if (!hidMenuForOverlay || !menuEl) return;
    hidMenuForOverlay = false;
    const finishRestore = () => {
      const activeModal = typeof document !== 'undefined' ? document.getElementById('trBenchModal') : null;
      if (activeModal && activeModal !== closingModal) return;
      menuEl.hidden = false;
      const benchBtn = document.getElementById('mBench') || document.getElementById('resume');
      if (benchBtn && typeof benchBtn.focus === 'function') {
        try { benchBtn.focus({ preventScroll: true }); } catch {}
      }
    };
    if (closingViaGamepad && typeof requestAnimationFrame === 'function') {
      // Wait 2 rAF frames so rampage.js's pad.poll() latches held B/Menu while screen() is still null.
      requestAnimationFrame(() => requestAnimationFrame(finishRestore));
    } else {
      finishRestore();
    }
  }

  return {
    version: TECH_RACE_GAMEPAD_VERSION,
    pollOnce,
    syncFocusAfterRender,
    focusElement,
    moveDirection,
    getState() {
      return {
        version: TECH_RACE_GAMEPAD_VERSION,
        connected,
        active,
        family,
        padId,
        padIndex,
        focusedId: focusedEl?.id || null,
        focusedKey: lastLogicalKey,
        confirmCount,
        hidMenuForOverlay,
        disposed
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('gamepadconnected', onConnected);
        window.removeEventListener('gamepaddisconnected', onDisconnected);
      }
      if (typeof root.removeEventListener === 'function') {
        root.removeEventListener('pointerdown', onPointerOrKey, { capture: true });
        root.removeEventListener('keydown', onPointerOrKey, { capture: true });
      }
      clearFocusVisual();
      delete root.dataset.gpMode;
      restorePauseMenu();
    }
  };
}
