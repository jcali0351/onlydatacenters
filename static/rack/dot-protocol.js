// Typed, allowlisted JSON action protocol, physical/engineering validator,
// BOM generator, and DOT-ARCHITECT-001B hall-scene state engine.
// Supports BOTH:
//   1. DOT-ARCHITECT-001B server wire contract v1 (create_rack, place_item, move_item,
//      remove_item, remove_rack, connect, disconnect; revision guard; exact scene keys;
//      renderer h hint preservation without leaking h back into wire scene items)
//   2. DOT-ARCHITECT-001A local offline client actions & viewport inspection actions
// Pure ES module (zero DOM dependency; zero eval/Function/arbitrary code execution).

import { parts, preset, rows, totals, free, nextSlot, span, watts, controls } from './model.js';
import { normalize as normalizePower, solve as solvePower } from './power.js';
import {
  CATALOG_VERSION,
  RACK_CATALOG_BY_TYPE,
  resolveCatalogAsset,
  listAssets,
  searchAssets
} from './dot-assets.js';

export const PROTOCOL_VERSION = 'odc.dot.architect.v1';
export const SERVER_CONTRACT_VERSION = 1;

export const BUDGETS = Object.freeze({
  maxActionsPerTurn: 200,
  maxPromptChars: 900,
  maxResponseBytes: 512 * 1024,
  maxRequestBytes: 128 * 1024,
  timeoutMs: 75000,
  maxRacks: 128,
  maxItems: 2000,
  maxLinks: 1000,
  maxRow: 20,
  maxBay: 40,
  maxRackWidthMm: 482.6,
  maxRackDepthMm: 1000,
  warnRackMassKg: 1400,
  maxRackMassKg: 1950
});

// Client-side local + viewport action allowlist
export const ALLOWED_ACTIONS = Object.freeze([
  'list_assets',
  'search_assets',
  'get_scene_state',
  'get_bom',
  'add_rack',
  'populate_rack',
  'add_device',
  'move_object',
  'rotate_object',
  'remove_object',
  'select_object',
  'focus_camera',
  'set_rack_config',
  'set_view_mode',
  'preview_plan',
  'confirm_plan',
  'cancel_plan',
  'undo',
  'redo'
]);

// DOT-ARCHITECT-001B server primitive action allowlist (matches intelligence/architect/scene.py)
export const HALL_ACTIONS = Object.freeze([
  'create_rack',
  'place_item',
  'move_item',
  'remove_item',
  'remove_rack',
  'connect',
  'disconnect'
]);

export const HALL_MEDIA = Object.freeze(['fiber', 'copper', 'power', 'coolant']);
const HALL_ACTION_SET = new Set(HALL_ACTIONS);
const HALL_MEDIA_SET = new Set(HALL_MEDIA);
const HALL_ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

const ALLOWED_SET = new Set(ALLOWED_ACTIONS);
const MUTATING_ACTIONS = new Set([
  'add_rack',
  'populate_rack',
  'add_device',
  'move_object',
  'rotate_object',
  'remove_object',
  'set_rack_config'
]);
const ALLOWED_VIEWS = new Set(['angle', 'front', 'rear', 'side', 'plan']);
const ALLOWED_MODES = new Set(['real', 'heat', 'power']);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainObject(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function hasUnsafeKeys(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.some(hasUnsafeKeys);
  for (const key of Object.keys(obj)) {
    if (UNSAFE_KEYS.has(key)) return true;
    if (hasUnsafeKeys(obj[key])) return true;
  }
  return false;
}

function round2(n) {
  return Number((Number.isFinite(n) ? n : 0).toFixed(2));
}

function sanitizeId(raw, fallback) {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '').slice(0, 32);
  return HALL_ID_RE.test(s) ? s : fallback;
}

function cloneProject(project) {
  return {
    ...project,
    items: (project.items || []).map(i => ({ ...i })),
    power: normalizePower(project.power)
  };
}

function nextItemId(items) {
  let max = 0;
  for (const item of items) {
    const m = /^n(\d+)$/.exec(String(item.id || ''));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return 'n' + (max + 1);
}

// =============================================================================
// DOT-ARCHITECT-001B Wire Hall Scene Helpers (exact contract parity with scene.py)
// =============================================================================

export function emptyHallScene(revision = 0) {
  return { revision: Number.isInteger(revision) && revision >= 0 ? revision : 0, racks: [], links: [] };
}

export function cloneHallScene(hall) {
  const src = hall || emptyHallScene();
  return {
    revision: Number.isInteger(src.revision) ? src.revision : 0,
    racks: (src.racks || []).map(r => ({
      id: r.id,
      units: r.units,
      row: r.row,
      bay: r.bay,
      sku_id: typeof r.sku_id === 'string' ? r.sku_id : '',
      items: (r.items || []).map(i => ({
        id: i.id,
        type: i.type,
        u: i.u,
        sku_id: typeof i.sku_id === 'string' ? i.sku_id : ''
      }))
    })),
    links: (src.links || []).map(l => ({
      link_id: l.link_id,
      medium: l.medium,
      a_rack: l.a_rack,
      a_item: l.a_item,
      b_rack: l.b_rack,
      b_item: l.b_item
    }))
  };
}

// Strictly strips any renderer-only keys (like `h`) so scene.py load() always accepts it.
export function serializeHallScene(hall) {
  const copy = cloneHallScene(hall);
  return {
    revision: copy.revision,
    racks: copy.racks
      .slice()
      .sort((a, b) => (a.row - b.row) || (a.bay - b.bay))
      .map(r => ({
        id: r.id,
        units: r.units,
        row: r.row,
        bay: r.bay,
        sku_id: r.sku_id,
        items: r.items
          .slice()
          .sort((a, b) => b.u - a.u)
          .map(i => ({ id: i.id, type: i.type, u: i.u, sku_id: i.sku_id }))
      })),
    links: copy.links.map(l => ({
      link_id: l.link_id,
      medium: l.medium,
      a_rack: l.a_rack,
      a_item: l.a_item,
      b_rack: l.b_rack,
      b_item: l.b_item
    }))
  };
}

// Convert current Rack Studio single-rack project into a valid 001B hall scene,
// preserving any multi-rack siblings and links already in `existingHall`.
export function syncRackProjectToHall(project, existingHall = null, activeRackId = 'r1') {
  const hall = existingHall ? cloneHallScene(existingHall) : emptyHallScene(0);
  const items = project?.items || [];
  if (!items.length && hall.racks.length === 0) {
    return serializeHallScene(hall);
  }
  const rackId = sanitizeId(activeRackId, 'r1');
  let target = hall.racks.find(r => r.id === rackId);
  if (!target) {
    if (!items.length) return serializeHallScene(hall);
    target = { id: rackId, units: [42, 48].includes(project.units) ? project.units : 42, row: 1, bay: 1, sku_id: '', items: [] };
    hall.racks.push(target);
  }
  const prevSkuById = new Map(target.items.map(i => [i.id, i.sku_id || '']));
  target.units = [42, 48].includes(project.units) ? project.units : 42;
  const usedIds = new Set();
  const nextItems = [];
  for (let idx = 0; idx < items.length; idx++) {
    const it = items[idx];
    if (!Object.hasOwn(parts, it.type)) continue;
    let id = sanitizeId(it.id, `n${idx + 1}`);
    while (usedIds.has(id)) id = sanitizeId(`${id}-${idx + 1}`, `i${idx + 1}`);
    usedIds.add(id);
    const sku = typeof it.sku_id === 'string' ? it.sku_id : (prevSkuById.get(id) || '');
    nextItems.push({ id, type: it.type, u: it.u, sku_id: sku });
  }
  target.items = nextItems;
  // Drop any links pointing to items removed manually in Rack Studio
  hall.links = hall.links.filter(l => {
    const aRack = hall.racks.find(r => r.id === l.a_rack);
    const bRack = hall.racks.find(r => r.id === l.b_rack);
    return Boolean(
      aRack && bRack &&
      aRack.items.some(i => i.id === l.a_item) &&
      bRack.items.some(i => i.id === l.b_item)
    );
  });
  return serializeHallScene(hall);
}

// Convert one rack from a 001B hall into a Rack Studio project (preserving exact renderer `h` hints).
export function rackProjectFromHall(hall, baseProject, { rackId = null, heightsByKey = {} } = {}) {
  const base = cloneProject(baseProject || { ...preset('empty'), power: normalizePower(), fault: 'pump' });
  const rack = (rackId && hall.racks.find(r => r.id === rackId)) || hall.racks[0] || null;
  if (!rack) {
    return { ...base, name: 'Empty hall', units: base.units || 42, items: [] };
  }
  const items = rack.items
    .slice()
    .sort((a, b) => a.u - b.u)
    .map(i => {
      const hHint = heightsByKey[`${rack.id}:${i.id}`];
      const entry = { id: i.id, type: i.type, u: i.u };
      if (Number.isInteger(hHint) && hHint >= 1 && hHint <= rack.units) entry.h = hHint;
      if (i.sku_id) entry.sku_id = i.sku_id;
      return entry;
    });
  const candidate = {
    ...base,
    name: `${rack.id.toUpperCase()} · R${rack.row} B${rack.bay} (${rack.units}U)`,
    units: rack.units,
    items
  };
  // Ensure rack planning budget reflects active modeled load smoothly without hiding real warnings
  const t = totals(candidate);
  if (candidate.limit < 50 && t.load > candidate.limit && t.load <= 50) {
    candidate.limit = 50;
  }
  return candidate;
}

// Atomically validate and apply a DOT-ARCHITECT-001B proposal onto `currentHall`.
// Implements every client rule in intelligence/architect/README.md:
//   - Requires currentHall.revision === proposal.base_revision
//   - Applies all primitive actions or none, in order; increments revision to base_revision + 1
//   - Reads `place_item.h` for rendering without putting `h` back into scene items
//   - Cascades link deletion on remove_item and remove_rack
export function applyHallProposal(currentHall, proposal, { baseProject, activeRackId = null, heightsByKey = {} } = {}) {
  const hall = cloneHallScene(currentHall);
  const nextHeights = { ...(heightsByKey || {}) };
  const errors = [];

  if (!isPlainObject(proposal) || hasUnsafeKeys(proposal)) {
    return { ok: false, stale: false, errors: [{ index: null, code: 'bad_proposal', message: 'Proposal must be a safe JSON object.' }] };
  }
  if (!Number.isInteger(proposal.base_revision) || proposal.base_revision !== hall.revision) {
    return {
      ok: false,
      stale: true,
      errors: [{
        index: null,
        code: 'revision_mismatch',
        message: `Proposal targets revision ${proposal.base_revision}, but active hall is at revision ${hall.revision}.`
      }]
    };
  }
  const actions = proposal.actions;
  if (!Array.isArray(actions) || actions.length === 0 || actions.length > BUDGETS.maxActionsPerTurn) {
    return { ok: false, stale: false, errors: [{ index: null, code: 'bad_actions', message: `Expected 1..${BUDGETS.maxActionsPerTurn} actions.` }] };
  }

  const rackMap = new Map(hall.racks.map(r => [r.id, { ...r, items: new Map(r.items.map(i => [i.id, { ...i }])) }]));
  const linkMap = new Map(hall.links.map(l => [l.link_id, { ...l }]));
  let totalItems = [...rackMap.values()].reduce((s, r) => s + r.items.size, 0);

  const itemHeight = (rackId, item) => {
    const h = nextHeights[`${rackId}:${item.id}`];
    if (Number.isInteger(h) && h >= 1) return h;
    return parts[item.type]?.h || 1;
  };

  const fits = (rack, u, size, ignoreId = null) => {
    if (!Number.isInteger(u) || u < 1 || u + size - 1 > rack.units) {
      return { ok: false, code: 'out_of_rack', message: `${size}U at U${u} does not fit in ${rack.units}U rack '${rack.id}'.` };
    }
    for (const other of rack.items.values()) {
      if (other.id === ignoreId) continue;
      const oh = itemHeight(rack.id, other);
      if (!(u + size <= other.u || other.u + oh <= u)) {
        return { ok: false, code: 'overlap', message: `U${u}..U${u + size - 1} overlaps '${other.id}' in '${rack.id}'.` };
      }
    }
    return { ok: true };
  };

  const previewSlotsByRack = new Map();
  const animatedIdsByRack = new Map();
  const pushSlot = (rId, slot) => {
    const arr = previewSlotsByRack.get(rId) || [];
    arr.push(slot);
    previewSlotsByRack.set(rId, arr);
  };
  const pushAnim = (rId, id) => {
    const arr = animatedIdsByRack.get(rId) || [];
    arr.push(id);
    animatedIdsByRack.set(rId, arr);
  };

  let touchedRackId = activeRackId;

  for (let index = 0; index < actions.length; index++) {
    const act = actions[index];
    if (!isPlainObject(act) || hasUnsafeKeys(act) || typeof act.action !== 'string' || !HALL_ACTION_SET.has(act.action)) {
      errors.push({ index, code: 'unknown_action', message: `Action "${String(act?.action)}" is not on the 001B allowlist.` });
      break;
    }
    switch (act.action) {
      case 'create_rack': {
        const { rack_id, units, row, bay, sku_id } = act;
        if (!HALL_ID_RE.test(String(rack_id || '')) || rackMap.has(rack_id)) {
          errors.push({ index, code: 'duplicate_rack', message: `Rack id '${rack_id}' is invalid or already exists.` });
          break;
        }
        if (rackMap.size >= BUDGETS.maxRacks) {
          errors.push({ index, code: 'too_many_racks', message: `At most ${BUDGETS.maxRacks} racks.` });
          break;
        }
        if (![42, 48].includes(units) || !Number.isInteger(row) || row < 1 || row > BUDGETS.maxRow || !Number.isInteger(bay) || bay < 1 || bay > BUDGETS.maxBay) {
          errors.push({ index, code: 'bad_arguments', message: `Invalid rack dimensions or coordinates for '${rack_id}'.` });
          break;
        }
        if ([...rackMap.values()].some(r => r.row === row && r.bay === bay)) {
          errors.push({ index, code: 'position_taken', message: `Row ${row} bay ${bay} already holds a rack.` });
          break;
        }
        rackMap.set(rack_id, { id: rack_id, units, row, bay, sku_id: typeof sku_id === 'string' ? sku_id : '', items: new Map() });
        if (!touchedRackId || !rackMap.has(touchedRackId)) touchedRackId = rack_id;
        break;
      }
      case 'place_item': {
        const { rack_id, item_id, type, u, sku_id, h } = act;
        const rack = rackMap.get(rack_id);
        if (!rack) {
          errors.push({ index, code: 'unknown_rack', message: `Rack '${rack_id}' does not exist.` });
          break;
        }
        if (!HALL_ID_RE.test(String(item_id || '')) || rack.items.has(item_id)) {
          errors.push({ index, code: 'duplicate_item', message: `Item '${item_id}' is invalid or already used in '${rack_id}'.` });
          break;
        }
        if (totalItems >= BUDGETS.maxItems) {
          errors.push({ index, code: 'too_many_items', message: `At most ${BUDGETS.maxItems} items.` });
          break;
        }
        if (!Object.hasOwn(parts, type)) {
          errors.push({ index, code: 'bad_arguments', message: `Unknown item type '${type}'.` });
          break;
        }
        const heightU = Number.isInteger(h) && h >= 1 && h <= 48 ? h : parts[type].h;
        const check = fits(rack, u, heightU);
        if (!check.ok) {
          errors.push({ index, code: check.code, message: check.message });
          pushSlot(rack_id, { id: item_id, u: Math.max(1, Math.min(rack.units, Number(u) || 1)), h: heightU, valid: false, type, label: parts[type].name });
          break;
        }
        rack.items.set(item_id, { id: item_id, type, u, sku_id: typeof sku_id === 'string' ? sku_id : '' });
        nextHeights[`${rack_id}:${item_id}`] = heightU;
        totalItems++;
        touchedRackId = touchedRackId || rack_id;
        pushSlot(rack_id, { id: item_id, u, h: heightU, valid: true, type, label: parts[type].name });
        pushAnim(rack_id, item_id);
        break;
      }
      case 'move_item': {
        const { rack_id, item_id, u } = act;
        const rack = rackMap.get(rack_id);
        const item = rack?.items.get(item_id);
        if (!rack || !item) {
          errors.push({ index, code: rack ? 'unknown_item' : 'unknown_rack', message: `Item '${item_id}' not found in rack '${rack_id}'.` });
          break;
        }
        const heightU = itemHeight(rack_id, item);
        const check = fits(rack, u, heightU, item_id);
        if (!check.ok) {
          errors.push({ index, code: check.code, message: check.message });
          pushSlot(rack_id, { id: item_id, u: Math.max(1, Math.min(rack.units, Number(u) || 1)), h: heightU, valid: false, type: item.type, label: parts[item.type].name });
          break;
        }
        item.u = u;
        touchedRackId = rack_id;
        pushSlot(rack_id, { id: item_id, u, h: heightU, valid: true, type: item.type, label: parts[item.type].name });
        pushAnim(rack_id, item_id);
        break;
      }
      case 'remove_item': {
        const { rack_id, item_id } = act;
        const rack = rackMap.get(rack_id);
        if (!rack || !rack.items.has(item_id)) {
          errors.push({ index, code: rack ? 'unknown_item' : 'unknown_rack', message: `Item '${item_id}' not found in rack '${rack_id}'.` });
          break;
        }
        rack.items.delete(item_id);
        delete nextHeights[`${rack_id}:${item_id}`];
        totalItems--;
        for (const [lid, l] of linkMap.entries()) {
          if ((l.a_rack === rack_id && l.a_item === item_id) || (l.b_rack === rack_id && l.b_item === item_id)) {
            linkMap.delete(lid);
          }
        }
        touchedRackId = rack_id;
        break;
      }
      case 'remove_rack': {
        const { rack_id } = act;
        const rack = rackMap.get(rack_id);
        if (!rack) {
          errors.push({ index, code: 'unknown_rack', message: `Rack '${rack_id}' does not exist.` });
          break;
        }
        for (const item_id of rack.items.keys()) delete nextHeights[`${rack_id}:${item_id}`];
        totalItems -= rack.items.size;
        rackMap.delete(rack_id);
        for (const [lid, l] of linkMap.entries()) {
          if (l.a_rack === rack_id || l.b_rack === rack_id) linkMap.delete(lid);
        }
        if (touchedRackId === rack_id) touchedRackId = rackMap.keys().next().value || null;
        break;
      }
      case 'connect': {
        const { link_id, medium, a_rack, a_item, b_rack, b_item } = act;
        if (!HALL_ID_RE.test(String(link_id || '')) || linkMap.has(link_id)) {
          errors.push({ index, code: 'duplicate_link', message: `Link '${link_id}' is invalid or already exists.` });
          break;
        }
        if (!HALL_MEDIA_SET.has(medium)) {
          errors.push({ index, code: 'bad_arguments', message: `Unsupported link medium '${medium}'.` });
          break;
        }
        if (linkMap.size >= BUDGETS.maxLinks) {
          errors.push({ index, code: 'too_many_links', message: `At most ${BUDGETS.maxLinks} links.` });
          break;
        }
        if (a_rack === b_rack && a_item === b_item) {
          errors.push({ index, code: 'self_link', message: 'A link needs two different items.' });
          break;
        }
        const itemA = rackMap.get(a_rack)?.items.get(a_item);
        const itemB = rackMap.get(b_rack)?.items.get(b_item);
        if (!itemA || !itemB) {
          errors.push({ index, code: 'unknown_item', message: `Link '${link_id}' references a missing endpoint.` });
          break;
        }
        const kinds = new Set([itemA.type, itemB.type]);
        if (kinds.has('blank')) {
          errors.push({ index, code: 'bad_link', message: 'A blanking panel has no ports.' });
          break;
        }
        if (medium === 'coolant' && !kinds.has('cdu')) {
          errors.push({ index, code: 'bad_link', message: 'A coolant link needs a coolant unit.' });
          break;
        }
        if (medium === 'power' && !kinds.has('pdu') && !kinds.has('ups')) {
          errors.push({ index, code: 'bad_link', message: 'A power link needs a distribution shelf or battery backup.' });
          break;
        }
        linkMap.set(link_id, { link_id, medium, a_rack, a_item, b_rack, b_item });
        break;
      }
      case 'disconnect': {
        const { link_id } = act;
        if (!linkMap.has(link_id)) {
          errors.push({ index, code: 'unknown_link', message: `Link '${link_id}' does not exist.` });
          break;
        }
        linkMap.delete(link_id);
        break;
      }
    }
    if (errors.length) break;
  }

  if (errors.length) {
    return {
      ok: false,
      stale: false,
      errors,
      previewSlots: previewSlotsByRack.get(touchedRackId || activeRackId || 'r1') || []
    };
  }

  const nextHall = serializeHallScene({
    revision: proposal.base_revision + 1,
    racks: [...rackMap.values()].map(r => ({
      id: r.id,
      units: r.units,
      row: r.row,
      bay: r.bay,
      sku_id: r.sku_id,
      items: [...r.items.values()]
    })),
    links: [...linkMap.values()]
  });

  const displayRackId = (touchedRackId && nextHall.racks.some(r => r.id === touchedRackId))
    ? touchedRackId
    : (nextHall.racks[0]?.id || null);

  const beforeProj = rackProjectFromHall(hall, baseProject, { rackId: displayRackId, heightsByKey });
  const draft = rackProjectFromHall(nextHall, baseProject, { rackId: displayRackId, heightsByKey: nextHeights });
  const beforeT = totals(beforeProj);
  const afterT = totals(draft);
  const eng = validateEngineering(draft);

  return {
    ok: true,
    stale: false,
    hall: nextHall,
    activeRackId: displayRackId,
    heightsByKey: nextHeights,
    draft,
    previewSlots: previewSlotsByRack.get(displayRackId) || [],
    animatedIds: animatedIdsByRack.get(displayRackId) || [],
    validation: { ok: true, errors: [], warnings: eng.warnings },
    diff: {
      deltaU: afterT.used - beforeT.used,
      deltaKW: round2(afterT.load - beforeT.load),
      deltaCoolingKW: round2(afterT.capacity - beforeT.capacity),
      deltaKg: round2(afterT.kg - beforeT.kg),
      deltaRacks: nextHall.racks.length - hall.racks.length,
      deltaLinks: nextHall.links.length - hall.links.length
    },
    bom: buildBOM(draft, nextHall)
  };
}

// =============================================================================
// Local Client Action Simulator, Engineering Validator & BOM Generator
// =============================================================================

function findObject(draft, params) {
  if (params.id) {
    return draft.items.find(i => i.id === params.id) || null;
  }
  if (Number.isInteger(params.from_u)) {
    return draft.items.find(i => {
      const h = i.h || parts[i.type]?.h || 1;
      return params.from_u >= i.u && params.from_u < i.u + h;
    }) || null;
  }
  if (typeof params.type === 'string' || typeof params.asset === 'string') {
    const spec = resolveCatalogAsset(params.asset || params.type);
    const type = spec?.type || params.type;
    const matches = draft.items.filter(i => i.type === type).sort((a, b) => a.u - b.u);
    const idx = Number.isInteger(params.ordinal) ? params.ordinal : 0;
    return matches[idx] || null;
  }
  return null;
}

export function buildBOM(project, hall = null) {
  const list = rows(project).sort((a, b) => b.u - a.u);
  const t = totals(project);
  const pwr = solvePower(project.power, t.load);
  const byCategory = new Map();
  const lines = list.map(item => {
    const catalog = RACK_CATALOG_BY_TYPE[item.type] || null;
    const modeledKW = round2(watts(item, project.load));
    const line = {
      id: item.id,
      type: item.type,
      skuId: item.sku_id || catalog?.skuId || item.type,
      verifiedSku: Boolean(item.sku_id),
      name: catalog?.name || item.name,
      category: item.group,
      u: item.u,
      h: item.h,
      span: span(item),
      peakKW: round2(item.kw),
      modeledKW,
      massKg: round2(item.kg),
      depthMm: catalog?.depthMm || 850,
      coolingClass: catalog?.coolingClass || 'air',
      glbUrl: catalog?.glbUrl || null
    };
    const cat = byCategory.get(item.group) || {
      category: item.group,
      qty: 0,
      totalU: 0,
      peakKW: 0,
      modeledKW: 0,
      massKg: 0,
      skus: new Set()
    };
    cat.qty += 1;
    cat.totalU += item.h;
    cat.peakKW = round2(cat.peakKW + item.kw);
    cat.modeledKW = round2(cat.modeledKW + modeledKW);
    cat.massKg = round2(cat.massKg + item.kg);
    cat.skus.add(line.skuId);
    byCategory.set(item.group, cat);
    return line;
  });

  const categories = [...byCategory.values()].map(c => ({
    ...c,
    skus: [...c.skus]
  }));

  return {
    totalItems: lines.length,
    totalU: t.used,
    freeU: t.remaining,
    rackUnits: project.units,
    loadPct: project.load,
    powerLimitKW: project.limit,
    modeledKW: round2(t.load),
    peakKW: round2(t.max),
    servedKW: round2(pwr.servedKW),
    powerStatus: pwr.status,
    coolingKW: round2(t.capacity),
    coolingMarginKW: round2(t.capacity - t.load),
    totalKg: round2(t.kg),
    cduCount: t.cdu,
    gpuCount: t.nodes,
    hallRacks: hall ? hall.racks.length : 1,
    hallLinks: hall ? hall.links.length : 0,
    hallRevision: hall ? hall.revision : 0,
    categories,
    lines
  };
}

export function buildSceneContext(project, runtime = {}) {
  const hall = runtime.hall || null;
  const bom = buildBOM(project, hall);
  const rotations = runtime.rotations || {};
  return {
    protocol: PROTOCOL_VERSION,
    serverContractVersion: SERVER_CONTRACT_VERSION,
    catalogVersion: CATALOG_VERSION,
    studio: 'rack',
    rack: {
      name: project.name,
      units: project.units,
      usedU: bom.totalU,
      freeU: bom.freeU,
      loadPct: project.load,
      powerLimitKW: project.limit,
      modeledLoadKW: bom.modeledKW,
      peakLoadKW: bom.peakKW,
      servedKW: bom.servedKW,
      powerStatus: bom.powerStatus,
      airCapacityKW: project.air,
      waterPerCduKW: project.water,
      coolingCapacityKW: bom.coolingKW,
      coolingMarginKW: bom.coolingMarginKW,
      totalMassKg: bom.totalKg,
      cduCount: bom.cduCount,
      gpuCount: bom.gpuCount
    },
    hall: hall ? serializeHallScene(hall) : syncRackProjectToHall(project),
    objects: bom.lines.map(l => ({
      ...l,
      rotationDeg: Number.isFinite(rotations[l.id]) ? rotations[l.id] : 0
    })),
    viewport: {
      view: runtime.view || 'angle',
      mode: runtime.mode || 'real',
      selectedId: runtime.selectedId ?? null,
      rackYawDeg: Number.isFinite(runtime.rackYawDeg) ? runtime.rackYawDeg : 0
    },
    history: {
      canUndo: Boolean(runtime.canUndo),
      canRedo: Boolean(runtime.canRedo),
      undoDepth: Number.isInteger(runtime.undoDepth) ? runtime.undoDepth : 0,
      redoDepth: Number.isInteger(runtime.redoDepth) ? runtime.redoDepth : 0
    },
    assetsLoaded: runtime.assetsLoaded || { realGlbCount: 0, uniqueGlbUrls: [] }
  };
}

export function validateActionEnvelope(actions) {
  const errors = [];
  if (!Array.isArray(actions)) {
    errors.push({ code: 'INVALID_ENVELOPE', actionIndex: -1, field: 'actions', message: 'Actions payload must be a JSON array.' });
    return errors;
  }
  if (actions.length === 0) {
    errors.push({ code: 'EMPTY_PLAN', actionIndex: -1, field: 'actions', message: 'Action array cannot be empty.' });
    return errors;
  }
  if (actions.length > BUDGETS.maxActionsPerTurn) {
    errors.push({
      code: 'ACTION_BUDGET_EXCEEDED',
      actionIndex: -1,
      field: 'actions',
      message: `Plan exceeds budget of ${BUDGETS.maxActionsPerTurn} actions per turn (received ${actions.length}).`
    });
    return errors;
  }
  actions.forEach((act, idx) => {
    if (!isPlainObject(act)) {
      errors.push({ code: 'INVALID_ACTION_OBJECT', actionIndex: idx, field: 'action', message: 'Each action must be a plain JSON object.' });
      return;
    }
    if (hasUnsafeKeys(act)) {
      errors.push({ code: 'UNSAFE_KEY_REJECTED', actionIndex: idx, field: 'action', message: 'Prototype-polluting or unsafe keys are rejected.' });
      return;
    }
    if (typeof act.type !== 'string' || !ALLOWED_SET.has(act.type)) {
      errors.push({
        code: 'UNKNOWN_ACTION',
        actionIndex: idx,
        field: 'type',
        message: `Action "${String(act.type)}" is not on the strict allowlist.`
      });
    }
  });
  return errors;
}

export function validateEngineering(draft) {
  const errors = [];
  const warnings = [];
  const t = totals(draft);
  const pwr = solvePower(draft.power, t.load);
  const list = rows(draft);

  for (const item of list) {
    const spec = RACK_CATALOG_BY_TYPE[item.type];
    if (spec && spec.widthMm > BUDGETS.maxRackWidthMm) {
      errors.push({
        code: 'DIMENSION_WIDTH_EXCEEDED',
        field: item.id,
        message: `${item.name} width (${spec.widthMm} mm) exceeds 19-inch EIA-310 rail width (${BUDGETS.maxRackWidthMm} mm).`
      });
    }
    if (spec && spec.depthMm > BUDGETS.maxRackDepthMm) {
      errors.push({
        code: 'DIMENSION_DEPTH_EXCEEDED',
        field: item.id,
        message: `${item.name} depth (${spec.depthMm} mm) exceeds cabinet mounting depth (${BUDGETS.maxRackDepthMm} mm).`
      });
    }
  }
  if (t.kg > BUDGETS.maxRackMassKg) {
    errors.push({
      code: 'MASS_LIMIT_EXCEEDED',
      field: 'kg',
      message: `Total equipment mass ${round2(t.kg)} kg exceeds ${BUDGETS.maxRackMassKg} kg cabinet static load limit.`
    });
  } else if (t.kg > BUDGETS.warnRackMassKg) {
    warnings.push({
      code: 'MASS_HIGH_WARNING',
      field: 'kg',
      message: `Total equipment mass ${round2(t.kg)} kg is high; verify raised-floor tile load rating.`
    });
  }

  if (t.load > draft.limit + 1e-6) {
    errors.push({
      code: 'POWER_OVER_BUDGET',
      field: 'limit',
      message: `Modeled load ${round2(t.load)} kW exceeds rack power budget of ${draft.limit} kW.`
    });
  } else if (t.max > draft.limit + 1e-6) {
    warnings.push({
      code: 'PEAK_EXCEEDS_BUDGET',
      field: 'limit',
      message: `Peak nameplate draw (${round2(t.max)} kW) exceeds ${draft.limit} kW rack budget at 100% compute load.`
    });
  }
  if (t.load > pwr.servedKW + 0.01) {
    errors.push({
      code: 'UPSTREAM_FEED_INSUFFICIENT',
      field: 'power',
      message: `Upstream power feeds serve ${round2(pwr.servedKW)} kW, short of ${round2(t.load)} kW modeled rack demand.`
    });
  } else if (pwr.status === 'warn') {
    warnings.push({
      code: 'POWER_RESILIENCE_WARN',
      field: 'power',
      message: pwr.summary
    });
  }
  const hasPdu = list.some(i => i.type === 'pdu');
  if (t.load > 5 && !hasPdu) {
    warnings.push({
      code: 'MISSING_PDU_ADVISORY',
      field: 'pdu',
      message: 'Active rack exceeds 5 kW without an installed metered PDU distribution shelf.'
    });
  }

  if (t.load > t.capacity + 1e-6) {
    errors.push({
      code: 'COOLING_UNDERSIZED',
      field: 'cooling',
      message: `Modeled heat load ${round2(t.load)} kW exceeds available cooling capacity ${round2(t.capacity)} kW (${draft.air} kW air + ${t.cdu}×${draft.water} kW liquid).`
    });
  }
  const gpuLoadKW = list.filter(i => i.type === 'gpu').reduce((s, i) => s + watts(i, draft.load), 0);
  if (t.nodes >= 2 && t.cdu === 0 && gpuLoadKW > draft.air * 0.85) {
    errors.push({
      code: 'COMPATIBILITY_COOLING_REQUIRED',
      field: 'cdu',
      message: `${t.nodes} high-density AI accelerator nodes (${round2(gpuLoadKW)} kW) require a compatible in-rack Coolant Distribution Unit (CDU) for direct liquid cooling.`
    });
  } else if (t.nodes >= 1 && t.cdu === 0) {
    warnings.push({
      code: 'DLC_CDU_RECOMMENDED',
      field: 'cdu',
      message: 'Accelerator node installed without an in-rack CDU; operating on air cooling margin only.'
    });
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function simulatePlan(currentProject, actions, runtime = {}) {
  const envelopeErrors = validateActionEnvelope(actions);
  if (envelopeErrors.length) {
    return {
      ok: false,
      mutatesScene: false,
      draft: cloneProject(currentProject),
      validation: { ok: false, errors: envelopeErrors, warnings: [] },
      actionResults: [],
      previewSlots: [],
      animatedIds: [],
      viewportOps: [],
      rotations: { ...(runtime.rotations || {}) },
      diff: { added: [], moved: [], removed: [], rotated: [], deltaU: 0, deltaKW: 0, deltaCoolingKW: 0, deltaKg: 0 },
      bom: buildBOM(currentProject)
    };
  }

  const before = cloneProject(currentProject);
  const beforeTotals = totals(before);
  let draft = cloneProject(currentProject);
  const rotations = { ...(runtime.rotations || {}) };
  const errors = [];
  const warnings = [];
  const actionResults = [];
  const previewSlots = [];
  const animatedIds = [];
  const viewportOps = [];
  const added = [];
  const moved = [];
  const removed = [];
  const rotated = [];
  let mutatesScene = false;

  const installDevice = (deviceSpec, actionIndex, labelPrefix = '') => {
    const ref = deviceSpec.skuId || deviceSpec.asset || deviceSpec.type;
    const asset = resolveCatalogAsset(ref);
    if (!asset) {
      errors.push({
        code: 'UNKNOWN_ASSET',
        actionIndex,
        field: 'asset',
        message: `${labelPrefix}Unknown catalog asset "${String(ref)}".`
      });
      return null;
    }
    if (!asset.rackMountable || !Object.hasOwn(parts, asset.type)) {
      errors.push({
        code: 'INCOMPATIBLE_NON_RACK_ASSET',
        actionIndex,
        field: 'asset',
        message: `${labelPrefix}${asset.name} (${asset.skuId}) is a facility/enclosure reference and cannot mount in 19-inch rack U slots.`
      });
      return null;
    }
    if (!asset.compatibleRackUnits.includes(draft.units)) {
      errors.push({
        code: 'INCOMPATIBLE_RACK_HEIGHT',
        actionIndex,
        field: 'units',
        message: `${labelPrefix}${asset.name} is not compatible with ${draft.units}U cabinet.`
      });
      return null;
    }
    const reqU = deviceSpec.u === 'auto' || deviceSpec.u === undefined ? nextSlot(draft, asset.type) : deviceSpec.u;
    if (!Number.isInteger(reqU)) {
      errors.push({
        code: 'NO_FREE_SLOT',
        actionIndex,
        field: 'u',
        message: `${labelPrefix}No open ${asset.h}U block available for ${asset.name}.`
      });
      return null;
    }
    if (reqU < 1 || reqU + asset.h - 1 > draft.units) {
      errors.push({
        code: 'U_OUT_OF_BOUNDS',
        actionIndex,
        field: 'u',
        message: `${labelPrefix}${asset.name} (${asset.h}U) at U${reqU} exceeds ${draft.units}U cabinet bounds.`
      });
      previewSlots.push({ u: Math.max(1, Math.min(draft.units, reqU)), h: asset.h, valid: false, type: asset.type, label: asset.shortName });
      return null;
    }
    if (!free(draft, asset.type, reqU)) {
      const blocker = draft.items.find(i => !(reqU + asset.h <= i.u || i.u + (i.h || parts[i.type].h) <= reqU));
      errors.push({
        code: 'U_COLLISION',
        actionIndex,
        field: 'u',
        message: `${labelPrefix}${asset.name} (${asset.h}U) at U${reqU}–${reqU + asset.h - 1} collides with ${blocker ? parts[blocker.type].name + ' at U' + blocker.u : 'existing hardware'}.`
      });
      previewSlots.push({ u: reqU, h: asset.h, valid: false, type: asset.type, label: asset.shortName });
      return null;
    }
    const id = nextItemId(draft.items);
    const entry = { id, type: asset.type, u: reqU };
    draft.items.push(entry);
    mutatesScene = true;
    animatedIds.push(id);
    added.push({ id, type: asset.type, skuId: asset.skuId, name: asset.name, u: reqU, h: asset.h, span: span({ ...parts[asset.type], u: reqU }), glbUrl: asset.glbUrl });
    previewSlots.push({ id, u: reqU, h: asset.h, valid: true, type: asset.type, label: asset.shortName });
    return { id, asset, u: reqU, h: asset.h, span: span({ ...parts[asset.type], u: reqU }) };
  };

  for (let idx = 0; idx < actions.length; idx++) {
    const act = actions[idx];
    const p = isPlainObject(act.params) ? act.params : act;
    switch (act.type) {
      case 'list_assets': {
        const items = listAssets({
          category: typeof p.category === 'string' ? p.category : null,
          rackMountableOnly: Boolean(p.rackMountableOnly)
        });
        actionResults.push({ index: idx, type: act.type, ok: true, count: items.length, assets: items });
        break;
      }
      case 'search_assets': {
        const items = searchAssets(p.query || '', {
          category: typeof p.category === 'string' ? p.category : null,
          rackMountableOnly: Boolean(p.rackMountableOnly),
          limit: Number.isInteger(p.limit) ? p.limit : 12
        });
        actionResults.push({ index: idx, type: act.type, ok: true, query: String(p.query || ''), count: items.length, assets: items });
        break;
      }
      case 'get_scene_state': {
        actionResults.push({ index: idx, type: act.type, ok: true, scene: buildSceneContext(draft, { ...runtime, rotations }) });
        break;
      }
      case 'get_bom': {
        actionResults.push({ index: idx, type: act.type, ok: true, bom: buildBOM(draft) });
        break;
      }
      case 'add_rack': {
        const units = p.units === undefined ? 42 : p.units;
        if (![42, 48].includes(units)) {
          errors.push({ code: 'INVALID_RACK_HEIGHT', actionIndex: idx, field: 'units', message: `Unsupported rack height ${units}U. Supported cabinets are 42U or 48U.` });
          break;
        }
        const base = preset('empty');
        const name = typeof p.name === 'string' && p.name.trim() ? p.name.replace(/[\x00-\x1f]/g, ' ').trim().slice(0, 48) : `${units}U AI Rack`;
        const limit = Number.isInteger(p.limit) ? Math.max(controls.limit[0], Math.min(controls.limit[1], p.limit)) : 50;
        const load = Number.isInteger(p.load) ? Math.max(controls.load[0], Math.min(controls.load[1], p.load)) : 80;
        const air = Number.isInteger(p.air) ? Math.max(controls.air[0], Math.min(controls.air[1], p.air)) : base.air;
        const water = Number.isInteger(p.water) ? Math.max(controls.water[0], Math.min(controls.water[1], p.water)) : base.water;
        draft = {
          ...base,
          name,
          units,
          limit,
          load,
          air,
          water,
          items: [],
          power: normalizePower(p.power || draft.power),
          fault: draft.fault || 'pump'
        };
        for (const k of Object.keys(rotations)) delete rotations[k];
        mutatesScene = true;
        actionResults.push({ index: idx, type: act.type, ok: true, name, units, limit, load, air, water });
        break;
      }
      case 'set_rack_config': {
        const nextUnits = p.units !== undefined ? p.units : draft.units;
        if (![42, 48].includes(nextUnits)) {
          errors.push({ code: 'INVALID_RACK_HEIGHT', actionIndex: idx, field: 'units', message: `Unsupported rack height ${nextUnits}U.` });
          break;
        }
        if (rows(draft).some(i => i.u + i.h - 1 > nextUnits)) {
          errors.push({ code: 'RACK_SHRINK_BLOCKED', actionIndex: idx, field: 'units', message: `Cannot shrink rack to ${nextUnits}U while equipment occupies slots above U${nextUnits}.` });
          break;
        }
        draft.units = nextUnits;
        if (typeof p.name === 'string' && p.name.trim()) draft.name = p.name.replace(/[\x00-\x1f]/g, ' ').trim().slice(0, 48);
        for (const field of ['limit', 'load', 'air', 'water', 'supply', 'buffer', 'threshold']) {
          if (p[field] !== undefined) {
            const [lo, hi] = controls[field];
            if (!Number.isInteger(p[field]) || p[field] < lo || p[field] > hi) {
              errors.push({ code: 'CONFIG_OUT_OF_RANGE', actionIndex: idx, field, message: `${field} must be an integer between ${lo} and ${hi}.` });
            } else {
              draft[field] = p[field];
            }
          }
        }
        mutatesScene = true;
        actionResults.push({ index: idx, type: act.type, ok: true, units: draft.units, limit: draft.limit, load: draft.load });
        break;
      }
      case 'add_device': {
        const placed = installDevice(p, idx);
        if (placed) {
          actionResults.push({
            index: idx,
            type: act.type,
            ok: true,
            objectId: placed.id,
            skuId: placed.asset.skuId,
            deviceType: placed.asset.type,
            span: placed.span,
            glbUrl: placed.asset.glbUrl
          });
        }
        break;
      }
      case 'populate_rack': {
        const devices = Array.isArray(p.devices) ? p.devices : Array.isArray(p.items) ? p.items : null;
        if (!devices || !devices.length) {
          errors.push({ code: 'INVALID_PARAMS', actionIndex: idx, field: 'devices', message: 'populate_rack requires a non-empty devices array.' });
          break;
        }
        if (devices.length > 48) {
          errors.push({ code: 'DEVICE_BATCH_TOO_LARGE', actionIndex: idx, field: 'devices', message: 'populate_rack accepts at most 48 devices.' });
          break;
        }
        if (p.clear === true) {
          draft.items = [];
          for (const k of Object.keys(rotations)) delete rotations[k];
          mutatesScene = true;
        }
        const installed = [];
        for (let di = 0; di < devices.length; di++) {
          const itemSpec = devices[di];
          if (!isPlainObject(itemSpec)) {
            errors.push({ code: 'INVALID_PARAMS', actionIndex: idx, field: `devices[${di}]`, message: 'Each device entry must be an object.' });
            continue;
          }
          const placed = installDevice(itemSpec, idx, `Device #${di + 1}: `);
          if (placed) installed.push({ objectId: placed.id, skuId: placed.asset.skuId, type: placed.asset.type, u: placed.u, span: placed.span, glbUrl: placed.asset.glbUrl });
        }
        actionResults.push({ index: idx, type: act.type, ok: installed.length === devices.length, installedCount: installed.length, installed });
        break;
      }
      case 'move_object': {
        const obj = findObject(draft, p);
        if (!obj) {
          errors.push({ code: 'OBJECT_NOT_FOUND', actionIndex: idx, field: 'id', message: 'Target object to move was not found in the rack.' });
          break;
        }
        const targetU = p.to_u ?? p.u;
        const h = obj.h || parts[obj.type].h;
        if (!Number.isInteger(targetU) || targetU < 1 || targetU + h - 1 > draft.units) {
          errors.push({ code: 'U_OUT_OF_BOUNDS', actionIndex: idx, field: 'to_u', message: `Cannot move ${parts[obj.type].name} (${h}U) to U${targetU} in ${draft.units}U rack.` });
          break;
        }
        if (!free(draft, obj.type, targetU, obj.id)) {
          errors.push({ code: 'U_COLLISION', actionIndex: idx, field: 'to_u', message: `Target slot U${targetU}–${targetU + h - 1} is occupied.` });
          previewSlots.push({ u: targetU, h, valid: false, type: obj.type, label: parts[obj.type].name });
          break;
        }
        const fromU = obj.u;
        obj.u = targetU;
        mutatesScene = true;
        animatedIds.push(obj.id);
        moved.push({ id: obj.id, type: obj.type, name: parts[obj.type].name, fromU, toU: targetU, span: span({ ...parts[obj.type], u: targetU, h }) });
        previewSlots.push({ id: obj.id, u: targetU, h, valid: true, type: obj.type, label: parts[obj.type].name });
        actionResults.push({ index: idx, type: act.type, ok: true, objectId: obj.id, fromU, toU: targetU, span: span({ ...parts[obj.type], u: targetU, h }) });
        break;
      }
      case 'rotate_object': {
        const deg = Number(p.degrees ?? p.yawDeg ?? p.angle ?? 0);
        if (!Number.isFinite(deg) || Math.abs(deg) > 360) {
          errors.push({ code: 'INVALID_ROTATION', actionIndex: idx, field: 'degrees', message: 'Rotation degrees must be finite and within [-360, 360].' });
          break;
        }
        if (p.target === 'rack' || (!p.id && !p.type && !p.asset && !Number.isInteger(p.from_u))) {
          viewportOps.push({ op: 'rotate_rack', degrees: deg });
          rotated.push({ target: 'rack', degrees: deg });
          actionResults.push({ index: idx, type: act.type, ok: true, target: 'rack', degrees: deg });
        } else {
          const obj = findObject(draft, p);
          if (!obj) {
            errors.push({ code: 'OBJECT_NOT_FOUND', actionIndex: idx, field: 'id', message: 'Target object to rotate was not found.' });
            break;
          }
          rotations[obj.id] = deg;
          viewportOps.push({ op: 'rotate_object', id: obj.id, degrees: deg });
          rotated.push({ target: obj.id, type: obj.type, degrees: deg });
          actionResults.push({ index: idx, type: act.type, ok: true, objectId: obj.id, degrees: deg });
        }
        break;
      }
      case 'remove_object': {
        const obj = findObject(draft, p);
        if (!obj) {
          errors.push({ code: 'OBJECT_NOT_FOUND', actionIndex: idx, field: 'id', message: 'Target object to remove was not found.' });
          break;
        }
        draft.items = draft.items.filter(i => i.id !== obj.id);
        delete rotations[obj.id];
        mutatesScene = true;
        removed.push({ id: obj.id, type: obj.type, name: parts[obj.type].name, u: obj.u });
        actionResults.push({ index: idx, type: act.type, ok: true, objectId: obj.id, removedU: obj.u });
        break;
      }
      case 'select_object': {
        const obj = p.id === null ? null : findObject(draft, p);
        if (p.id !== null && !obj) {
          errors.push({ code: 'OBJECT_NOT_FOUND', actionIndex: idx, field: 'id', message: 'Target object to select was not found.' });
          break;
        }
        viewportOps.push({ op: 'select', id: obj?.id ?? null });
        actionResults.push({ index: idx, type: act.type, ok: true, selectedId: obj?.id ?? null });
        break;
      }
      case 'focus_camera': {
        const view = typeof p.view === 'string' && ALLOWED_VIEWS.has(p.view) ? p.view : null;
        const obj = (p.id || p.type || p.asset || Number.isInteger(p.from_u)) ? findObject(draft, p) : null;
        const zoom = Number.isFinite(p.zoom) ? Math.max(0.75, Math.min(2.6, p.zoom)) : null;
        if ((p.id || p.type || p.asset) && !obj && !view) {
          errors.push({ code: 'OBJECT_NOT_FOUND', actionIndex: idx, field: 'id', message: 'Target object for camera focus was not found.' });
          break;
        }
        viewportOps.push({ op: 'focus', id: obj?.id ?? null, view: view || 'angle', zoom });
        actionResults.push({ index: idx, type: act.type, ok: true, objectId: obj?.id ?? null, view: view || 'angle', zoom });
        break;
      }
      case 'set_view_mode': {
        if (p.mode && !ALLOWED_MODES.has(p.mode)) {
          errors.push({ code: 'INVALID_MODE', actionIndex: idx, field: 'mode', message: `Unsupported mode "${p.mode}". Use real, heat, or power.` });
          break;
        }
        if (p.view && !ALLOWED_VIEWS.has(p.view)) {
          errors.push({ code: 'INVALID_VIEW', actionIndex: idx, field: 'view', message: `Unsupported view "${p.view}".` });
          break;
        }
        viewportOps.push({ op: 'set_view_mode', mode: p.mode || null, view: p.view || null });
        actionResults.push({ index: idx, type: act.type, ok: true, mode: p.mode || null, view: p.view || null });
        break;
      }
      case 'preview_plan':
      case 'confirm_plan':
      case 'cancel_plan':
      case 'undo':
      case 'redo': {
        viewportOps.push({ op: act.type });
        actionResults.push({ index: idx, type: act.type, ok: true });
        break;
      }
    }
  }

  const eng = validateEngineering(draft);
  const allErrors = [...errors, ...eng.errors];
  const allWarnings = [...warnings, ...eng.warnings];
  const afterTotals = totals(draft);

  return {
    ok: allErrors.length === 0,
    mutatesScene,
    draft,
    validation: { ok: allErrors.length === 0, errors: allErrors, warnings: allWarnings },
    actionResults,
    previewSlots,
    animatedIds,
    viewportOps,
    rotations,
    diff: {
      added,
      moved,
      removed,
      rotated,
      deltaU: afterTotals.used - beforeTotals.used,
      deltaKW: round2(afterTotals.load - beforeTotals.load),
      deltaCoolingKW: round2(afterTotals.capacity - beforeTotals.capacity),
      deltaKg: round2(afterTotals.kg - beforeTotals.kg)
    },
    bom: buildBOM(draft)
  };
}

export function isMutatingPlan(actions) {
  return Array.isArray(actions) && actions.some(a => a && MUTATING_ACTIONS.has(a.type));
}
