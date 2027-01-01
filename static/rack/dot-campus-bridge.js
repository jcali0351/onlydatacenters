// DOT-ARCHITECT-CAMPUS-001A — Campus & Hall 3D Builder Client Bridge (Public Local / Guided Preview)
// Uses the converged DOT-ARCHITECT-001B v1 hall scene schema (serializeHallScene, apply001BProposal)
// strictly locally in the browser — zero remote fetches, zero token/endpoint controls on the public site,
// Preview/Confirm, Undo, and opt-in browser-local-only speech (localService === true) + live captions.

const HALL_ACTIONS = new Set(['create_rack', 'place_item', 'move_item', 'remove_item', 'remove_rack', 'connect', 'disconnect']);
const HALL_MEDIA = new Set(['fiber', 'copper', 'power', 'coolant']);
const HALL_ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const PROFILE_H = { gpu: 8, server: 2, storage: 4, switch: 1, patch: 1, cdu: 4, ups: 3, pdu: 2, blank: 1 };

function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) n.setAttribute(k, '');
    else n.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c === undefined || c === null || c === false) continue;
    n.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return n;
}

function hasUnsafeKeys(v) {
  if (!v || typeof v !== 'object') return false;
  if (Array.isArray(v)) return v.some(hasUnsafeKeys);
  for (const k of Object.keys(v)) {
    if (UNSAFE_KEYS.has(k) || hasUnsafeKeys(v[k])) return true;
  }
  return false;
}

export function serializeHallScene(hall) {
  const src = hall || { revision: 0, racks: [], links: [] };
  return {
    revision: Number.isInteger(src.revision) && src.revision >= 0 ? src.revision : 0,
    racks: (src.racks || []).map(r => ({
      id: r.id,
      units: r.units,
      row: r.row,
      bay: r.bay,
      sku_id: typeof r.sku_id === 'string' ? r.sku_id : '',
      items: (r.items || []).map(i => ({ id: i.id, type: i.type, u: i.u, sku_id: typeof i.sku_id === 'string' ? i.sku_id : '' }))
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

export function apply001BProposal(currentHall, proposal) {
  const hall = serializeHallScene(currentHall);
  if (!proposal || typeof proposal !== 'object' || hasUnsafeKeys(proposal)) {
    return { ok: false, errors: [{ code: 'bad_proposal', message: 'Invalid proposal object.' }] };
  }
  if (proposal.base_revision !== hall.revision) {
    return { ok: false, stale: true, errors: [{ code: 'revision_mismatch', message: `Expected rev ${hall.revision}, got ${proposal.base_revision}.` }] };
  }
  const actions = proposal.actions;
  if (!Array.isArray(actions) || !actions.length || actions.length > 200) {
    return { ok: false, errors: [{ code: 'bad_actions', message: 'Expected 1..200 actions.' }] };
  }
  const racks = new Map(hall.racks.map(r => [r.id, { ...r, items: new Map(r.items.map(i => [i.id, { ...i }])) }]));
  const links = new Map(hall.links.map(l => [l.link_id, { ...l }]));
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i];
    if (!a || typeof a !== 'object' || hasUnsafeKeys(a) || !HALL_ACTIONS.has(a.action)) {
      return { ok: false, errors: [{ code: 'unknown_action', message: `Rejected action ${String(a?.action)} at index ${i}.` }] };
    }
    if (a.action === 'create_rack') {
      if (!HALL_ID_RE.test(String(a.rack_id || '')) || racks.has(a.rack_id) || ![42, 48].includes(a.units)) {
        return { ok: false, errors: [{ code: 'bad_rack', message: `Invalid rack '${a.rack_id}'.` }] };
      }
      racks.set(a.rack_id, { id: a.rack_id, units: a.units, row: a.row, bay: a.bay, sku_id: a.sku_id || '', items: new Map() });
    } else if (a.action === 'place_item') {
      const r = racks.get(a.rack_id);
      if (!r || !HALL_ID_RE.test(String(a.item_id || '')) || r.items.has(a.item_id) || !Object.hasOwn(PROFILE_H, a.type)) {
        return { ok: false, errors: [{ code: 'bad_item', message: `Invalid item '${a.item_id}' in '${a.rack_id}'.` }] };
      }
      r.items.set(a.item_id, { id: a.item_id, type: a.type, u: a.u, sku_id: a.sku_id || '' });
    } else if (a.action === 'move_item') {
      const it = racks.get(a.rack_id)?.items.get(a.item_id);
      if (!it) return { ok: false, errors: [{ code: 'unknown_item', message: `Missing '${a.item_id}'.` }] };
      it.u = a.u;
    } else if (a.action === 'remove_item') {
      const r = racks.get(a.rack_id);
      if (!r || !r.items.has(a.item_id)) return { ok: false, errors: [{ code: 'unknown_item', message: `Missing '${a.item_id}'.` }] };
      r.items.delete(a.item_id);
      for (const [lid, l] of links.entries()) {
        if ((l.a_rack === a.rack_id && l.a_item === a.item_id) || (l.b_rack === a.rack_id && l.b_item === a.item_id)) links.delete(lid);
      }
    } else if (a.action === 'remove_rack') {
      if (!racks.has(a.rack_id)) return { ok: false, errors: [{ code: 'unknown_rack', message: `Missing '${a.rack_id}'.` }] };
      racks.delete(a.rack_id);
      for (const [lid, l] of links.entries()) {
        if (l.a_rack === a.rack_id || l.b_rack === a.rack_id) links.delete(lid);
      }
    } else if (a.action === 'connect') {
      if (!HALL_ID_RE.test(String(a.link_id || '')) || !HALL_MEDIA.has(a.medium)) {
        return { ok: false, errors: [{ code: 'bad_link', message: `Invalid link '${a.link_id}'.` }] };
      }
      links.set(a.link_id, { link_id: a.link_id, medium: a.medium, a_rack: a.a_rack, a_item: a.a_item, b_rack: a.b_rack, b_item: a.b_item });
    } else if (a.action === 'disconnect') {
      links.delete(a.link_id);
    }
  }
  return {
    ok: true,
    hall: serializeHallScene({
      revision: proposal.base_revision + 1,
      racks: [...racks.values()].map(r => ({ ...r, items: [...r.items.values()] })),
      links: [...links.values()]
    })
  };
}

function build8RackPodProposal(currentHall) {
  const actions = [];
  for (const r of (currentHall.racks || [])) {
    actions.push({ action: 'remove_rack', rack_id: r.id });
  }
  for (let row = 1; row <= 2; row++) {
    for (let bay = 1; bay <= 4; bay++) {
      const rid = `r${row}-${bay}`;
      actions.push(
        { action: 'create_rack', rack_id: rid, units: 48, row, bay, sku_id: '' },
        { action: 'place_item', rack_id: rid, item_id: 'sw1', type: 'switch', u: 46, sku_id: 'cisco-n9k-c93180yc-ex', h: 1 },
        { action: 'place_item', rack_id: rid, item_id: 'srv1', type: 'server', u: 42, sku_id: 'cisco-ucs-c220-m6', h: 1 },
        { action: 'place_item', rack_id: rid, item_id: 'gpu1', type: 'gpu', u: 30, sku_id: '', h: 8 },
        { action: 'place_item', rack_id: rid, item_id: 'gpu2', type: 'gpu', u: 20, sku_id: '', h: 8 },
        { action: 'place_item', rack_id: rid, item_id: 'gpu3', type: 'gpu', u: 10, sku_id: '', h: 8 },
        { action: 'place_item', rack_id: rid, item_id: 'nvme', type: 'storage', u: 5, sku_id: '', h: 4 },
        { action: 'place_item', rack_id: rid, item_id: 'cdu', type: 'cdu', u: 1, sku_id: 'coolit-chx200', h: 4 },
        { action: 'connect', link_id: `${rid}-f1`, medium: 'fiber', a_rack: rid, a_item: 'gpu1', b_rack: rid, b_item: 'sw1' },
        { action: 'connect', link_id: `${rid}-w1`, medium: 'coolant', a_rack: rid, a_item: 'cdu', b_rack: rid, b_item: 'gpu1' }
      );
    }
  }
  return {
    proposal_id: 'campus-local-8pod',
    base_revision: currentHall.revision,
    actions,
    preview_totals: { racks: 8, items: 56, links: 16, it_kw_profile: 285.6, basis: 'Local guided preview using DOT-ARCHITECT-001B v1 schema.' }
  };
}

function speakLocalOnly(text, captionEl) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  captionEl.textContent = clean.slice(0, 220);
  captionEl.hidden = false;
  const synth = window.speechSynthesis;
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return;
  const local = Array.from(synth.getVoices?.() || []).filter(v => v && v.localService === true);
  const voice = local.find(v => /^en/i.test(v.lang)) || local[0] || null;
  if (!voice) return; // Strictly block remote/cloud voices
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean.slice(0, 1200));
    u.voice = voice;
    u.lang = voice.lang || 'en-US';
    u.onend = () => { captionEl.hidden = true; };
    synth.speak(u);
  } catch {}
}

export function mountCampusDotArchitect({ host, campus }) {
  if (!host || !campus) return null;
  if (!document.querySelector('link[href*="dot-campus-bridge.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/static/rack/dot-campus-bridge.css';
    document.head.append(link);
  }

  let open = false;
  let voiceOn = false;
  let hallScene = { revision: 0, racks: [], links: [] };
  let pendingProposal = null;
  let lastResult = null;

  const getSceneRev = () => (typeof campus.getRevision === 'function' ? campus.getRevision() : 0);

  const toggleBtn = el('button', {
    type: 'button',
    id: 'dca-toggle',
    class: 'dca-fab',
    'aria-expanded': 'false',
    'aria-controls': 'dca-panel',
    title: 'Open Dot Campus Architect inside the Campus Studio sidebar'
  }, '✦ Dot Architect');

  const pill = el('span', { id: 'dca-pill', class: 'dca-pill' }, 'LOCAL DEMO');
  const closeBtn = el('button', { type: 'button', id: 'dca-close', class: 'dca-close', 'aria-label': 'Close Dot Architect' }, '×');
  const voiceBtn = el('button', { type: 'button', id: 'dca-voice', class: 'dca-muted', 'aria-pressed': 'false' }, 'Voice: Off');
  const undoBtn = el('button', { type: 'button', id: 'dca-undo', class: 'dca-muted', onClick: () => doUndo() }, '↶ Undo');
  const redoBtn = el('button', { type: 'button', id: 'dca-redo', class: 'dca-muted', onClick: () => doRedo() }, '↷ Redo');
  const captionBar = el('p', { id: 'dca-captions', class: 'dca-captions', hidden: true, 'aria-live': 'polite' }, '');
  const thread = el('div', { id: 'dca-thread', class: 'dca-thread', role: 'log', 'aria-live': 'polite' });
  const input = el('input', { id: 'dca-input', type: 'text', maxlength: '900', placeholder: 'Build an 8-rack AI hall pod, switch thermal, or undo…' });
  const form = el('form', { id: 'dca-form', class: 'dca-form' },
    input,
    el('button', { type: 'submit', id: 'dca-send', class: 'dca-primary' }, 'Send')
  );

  const quick = el('div', { class: 'dca-quick' },
    el('button', { type: 'button', class: 'dca-chip', onClick: () => runPrompt('Build an 8-rack liquid-cooled AI hall pod') }, 'Build 8-Rack AI Pod'),
    el('button', { type: 'button', class: 'dca-chip', onClick: () => runPrompt('Switch to thermal airflow overlay') }, 'Thermal Airflow'),
    el('button', { type: 'button', class: 'dca-chip', onClick: () => runPrompt('Configure 250 MW 4-hall liquid campus overview') }, '250 MW Campus'),
    el('button', { type: 'button', class: 'dca-chip', onClick: () => doUndo() }, 'Undo')
  );

  const panel = el('aside', { id: 'dca-panel', class: 'dca-panel', hidden: true, 'aria-label': 'Dot Campus 3D Architect' },
    el('header', { class: 'dca-head' }, el('strong', {}, 'Dot Campus Architect'), pill, closeBtn),
    el('div', { class: 'dca-tools' }, voiceBtn, undoBtn, redoBtn, el('span', { class: 'dca-note' }, 'Local Guided · Browser Only')),
    captionBar,
    thread,
    quick,
    form
  );

  // Mount inline inside Campus Studio controls so neither Ask Dot nor the mobile bottom nav is obstructed.
  const filesBar = typeof host.querySelector === 'function' ? host.querySelector('.studio-head .files') : null;
  const sidePanel = typeof host.querySelector === 'function' ? host.querySelector('.panel') : null;
  const bodyPanel = sidePanel && typeof sidePanel.querySelector === 'function' ? sidePanel.querySelector('.body-panel') : null;
  if (filesBar) {
    filesBar.append(toggleBtn);
  } else {
    host.append(toggleBtn);
  }
  if (sidePanel && bodyPanel && typeof sidePanel.insertBefore === 'function') {
    sidePanel.insertBefore(panel, bodyPanel);
  } else if (sidePanel) {
    sidePanel.append(panel);
  } else {
    host.append(panel);
  }

  function addMsg(role, text) {
    const node = el('div', { class: `dca-msg dca-${role}` }, text);
    thread.append(node);
    thread.scrollTop = thread.scrollHeight;
    return node;
  }

  function syncHistoryButtons() {
    const st = campus.getState?.();
    undoBtn.disabled = !st?.canUndo;
    redoBtn.disabled = !st?.canRedo;
  }

  function invalidatePending(reason = 'cancelled', notice = null) {
    if (!pendingProposal) return false;
    const prev = pendingProposal;
    pendingProposal = null;
    prev.confirmBtn.disabled = true;
    prev.cancelBtn.disabled = true;
    const isStale = reason === 'stale' || reason === 'design' || reason === 'scene' || reason === 'hall_switch' || reason === 'undo' || reason === 'redo' || reason === 'restore';
    if (isStale) {
      prev.card.classList.add('is-stale');
      prev.statusBadge.textContent = 'STALE · REVISED';
      prev.statusBadge.className = 'dca-badge dca-badge-stale';
    } else {
      prev.statusBadge.textContent = reason === 'superseded' ? 'REPLACED' : 'CANCELLED';
      prev.statusBadge.className = 'dca-badge dca-badge-muted';
    }
    if (notice) addMsg('bot', notice);
    lastResult = { ok: false, status: isStale ? 'stale' : 'cancelled', mutated: false, reason, revision: getSceneRev() };
    return true;
  }

  // Register unified transactional undo/redo hooks so Campus Studio undo/redo & Dot undo/redo
  // always restore BOTH 3D white-space layout AND Dot's hallScene revision together.
  campus.setTransactionHooks?.({
    capture: () => serializeHallScene(hallScene),
    restore(savedHall) {
      if (savedHall) hallScene = serializeHallScene(savedHall);
      syncHistoryButtons();
    }
  });

  // Auto-cancel / revise any open preview immediately on ANY manual design or scene change.
  campus.subscribeChange?.(ev => {
    syncHistoryButtons();
    if (!pendingProposal) return;
    if (ev.reason === 'apply_proposal') return;
    const reasonLabel =
      ev.reason === 'design' ? 'campus design settings changed' :
      ev.reason === 'hall_switch' ? 'active data hall changed' :
      ev.reason === 'undo' || ev.reason === 'redo' ? 'hall history changed' :
      ev.reason === 'restore' ? 'project was restored' :
      '3D hall scene was manually edited';
    invalidatePending(
      ev.reason,
      `Pending proposal cancelled because ${reasonLabel} (rev ${ev.revision}). Request a fresh preview to build on the current scene.`
    );
  });

  function setOpen(next) {
    open = Boolean(next);
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    syncHistoryButtons();
    if (open && typeof window !== 'undefined' && window.innerWidth <= 940 && typeof panel.scrollIntoView === 'function') {
      try {
        panel.scrollIntoView({ block: 'start', behavior: 'instant' });
      } catch {
        panel.scrollIntoView();
      }
    }
  }

  toggleBtn.addEventListener('click', () => setOpen(!open));
  closeBtn.addEventListener('click', () => setOpen(false));
  voiceBtn.addEventListener('click', () => {
    voiceOn = !voiceOn;
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    voiceBtn.textContent = voiceOn ? 'Voice: Local On' : 'Voice: Off';
    if (!voiceOn) { try { window.speechSynthesis?.cancel(); } catch {} captionBar.hidden = true; }
  });
  form.addEventListener('submit', e => { e.preventDefault(); runPrompt(input.value); });

  function doUndo() {
    invalidatePending('undo');
    if (campus.undo()) {
      syncHistoryButtons();
      addMsg('bot', `Undid last 3D Hall layout change (hall rev ${hallScene.revision} · scene rev ${getSceneRev()}).`);
      lastResult = { ok: true, status: 'undone', mutated: true, revision: getSceneRev() };
      return true;
    }
    syncHistoryButtons();
    addMsg('bot', 'Nothing to undo in active hall history.');
    return false;
  }

  function doRedo() {
    invalidatePending('redo');
    if (campus.redo()) {
      syncHistoryButtons();
      addMsg('bot', `Redid 3D Hall layout change (hall rev ${hallScene.revision} · scene rev ${getSceneRev()}).`);
      lastResult = { ok: true, status: 'redone', mutated: true, revision: getSceneRev() };
      return true;
    }
    syncHistoryButtons();
    addMsg('bot', 'Nothing to redo in active hall history.');
    return false;
  }

  function confirmProposalEntry(entry) {
    if (!entry) return { ok: false, stale: false, mutated: false, reason: 'no_pending' };
    const currentSceneRev = getSceneRev();
    const isActive = pendingProposal === entry;
    const isStale = !isActive || entry.baseSceneRevision !== currentSceneRev || entry.proposal.base_revision !== hallScene.revision;
    if (isStale) {
      entry.confirmBtn.disabled = true;
      entry.cancelBtn.disabled = true;
      entry.card.classList.add('is-stale');
      entry.statusBadge.textContent = 'STALE · REJECTED';
      entry.statusBadge.className = 'dca-badge dca-badge-stale';
      if (pendingProposal === entry) pendingProposal = null;
      addMsg('bot', `Rejected stale proposal (${entry.proposal.proposal_id}): scene moved from rev ${entry.baseSceneRevision} to rev ${currentSceneRev}. No changes applied.`);
      lastResult = { ok: false, stale: true, mutated: false, expectedRevision: entry.baseSceneRevision, revision: currentSceneRev };
      return lastResult;
    }

    const sim = apply001BProposal(hallScene, entry.proposal);
    if (!sim.ok) {
      entry.confirmBtn.disabled = true;
      entry.cancelBtn.disabled = true;
      entry.statusBadge.textContent = sim.stale ? 'STALE · REJECTED' : 'BLOCKED';
      entry.statusBadge.className = 'dca-badge dca-badge-stale';
      pendingProposal = null;
      addMsg('bot', `Rejected proposal (${entry.proposal.proposal_id}): ${sim.errors?.[0]?.message || 'validation failed'}. No changes applied.`);
      lastResult = { ok: false, stale: Boolean(sim.stale), mutated: false, errors: sim.errors, revision: currentSceneRev };
      return lastResult;
    }

    const res = campus.apply001BHallScene(sim.hall, {
      expectedRevision: entry.baseSceneRevision,
      afterTrack() {
        hallScene = sim.hall;
      }
    });
    pendingProposal = null;
    entry.confirmBtn.disabled = true;
    entry.cancelBtn.disabled = true;

    if (res && res.ok === false) {
      entry.card.classList.add('is-stale');
      entry.statusBadge.textContent = res.stale ? 'STALE · REJECTED' : 'FAILED';
      entry.statusBadge.className = 'dca-badge dca-badge-stale';
      addMsg('bot', `Rejected stale proposal (${entry.proposal.proposal_id}): scene changed before confirm. No changes applied.`);
      lastResult = { ok: false, stale: Boolean(res.stale), mutated: false, revision: getSceneRev() };
      return lastResult;
    }

    entry.statusBadge.textContent = `APPLIED · REV ${getSceneRev()}`;
    entry.statusBadge.className = 'dca-badge dca-badge-ok';
    syncHistoryButtons();
    campus.explain(`Dot Campus Architect applied ${hallScene.racks.length} racks (${hallScene.links.length} links · hall rev ${hallScene.revision}).`);
    addMsg('bot', `Applied ${hallScene.racks.length} racks inside the 3D Data Hall (hall rev ${hallScene.revision} · scene rev ${getSceneRev()}).`);
    lastResult = { ok: true, stale: false, mutated: true, revision: getSceneRev(), hallRevision: hallScene.revision };
    return lastResult;
  }

  function presentProposal(proposal) {
    if (pendingProposal) invalidatePending('superseded');
    const baseSceneRevision = getSceneRev();
    const baseHallRevision = hallScene.revision;
    const sim = apply001BProposal(hallScene, proposal);
    const pt = proposal.preview_totals || {};

    const statusBadge = el('span', {
      class: sim.ok ? 'dca-badge' : 'dca-badge dca-badge-stale'
    }, sim.ok ? `PREVIEW · REV ${baseSceneRevision}` : 'BLOCKED');

    const confirmBtn = el('button', {
      type: 'button',
      class: 'dca-primary',
      disabled: !sim.ok
    }, sim.ok ? 'Confirm & Build in 3D Hall' : 'Blocked');

    const cancelBtn = el('button', {
      type: 'button',
      class: 'dca-muted'
    }, 'Cancel');

    const card = el('div', { class: 'dca-card' },
      el('div', { class: 'dca-card-head' },
        el('strong', {}, `Hall Proposal · ${proposal.proposal_id}`),
        statusBadge
      ),
      el('p', {}, `Base rev ${baseSceneRevision} (hall ${baseHallRevision}→${baseHallRevision + 1}) · Racks: ${pt.racks ?? sim.hall?.racks.length ?? 0} · Items: ${pt.items ?? 0} · Links: ${pt.links ?? 0}`),
      el('div', { class: 'dca-row' }, confirmBtn, cancelBtn)
    );

    const entry = {
      proposal,
      baseSceneRevision,
      baseHallRevision,
      card,
      statusBadge,
      confirmBtn,
      cancelBtn
    };

    confirmBtn.addEventListener('click', () => confirmProposalEntry(entry));
    cancelBtn.addEventListener('click', () => {
      if (pendingProposal === entry) {
        invalidatePending('cancelled', 'Preview cancelled; 3D hall unchanged.');
      }
    });

    if (sim.ok) pendingProposal = entry;
    thread.append(card);
    thread.scrollTop = thread.scrollHeight;
    return entry;
  }

  function runPrompt(raw) {
    const q = String(raw || '').trim();
    if (!q) return null;
    if (!open) setOpen(true);
    addMsg('user', q);
    input.value = '';

    if (/^\s*undo\b/i.test(q)) return doUndo();
    if (/^\s*redo\b/i.test(q)) return doRedo();

    if (/\bthermal|airflow|heat\b/i.test(q)) {
      campus.enterHall(0);
      campus.setOverlay('thermal');
      const msg = 'Entered Data Hall 1 and activated live 3D thermal airflow visualization.';
      addMsg('bot', msg);
      if (voiceOn) speakLocalOnly(msg, captionBar);
      return { ok: true };
    }
    if (/\b250\s*mw|campus|overview\b/i.test(q)) {
      campus.visit('overview');
      campus.setDesign({ mw: 250, halls: 4, cooling: 'liquid' });
      const msg = 'Configured 250 MW 4-hall liquid-cooled AI campus overview. Click "Build 8-Rack AI Pod" to zoom inside Hall 1.';
      addMsg('bot', msg);
      if (voiceOn) speakLocalOnly(msg, captionBar);
      return { ok: true };
    }
    const prop = build8RackPodProposal(hallScene);
    const msg = 'Proposed an 8-rack (2×4) 48U direct-liquid AI pod with 24 GPU trays, NVMe storage, Cisco fabric switches, and CoolIT CDUs. Click Confirm to build inside the 3D Data Hall.';
    addMsg('bot', msg);
    if (voiceOn) speakLocalOnly(msg, captionBar);
    const entry = presentProposal(prop);
    return { ok: true, proposal: prop, baseSceneRevision: entry.baseSceneRevision, baseHallRevision: entry.baseHallRevision };
  }

  syncHistoryButtons();
  addMsg('bot', 'Preview multi-rack AI pods inside the 3D Data Hall using the local catalog. Confirm to assemble, or cancel to keep your current layout.');
  return {
    open: () => setOpen(true),
    close: () => setOpen(false),
    runPrompt,
    confirmPending: () => confirmProposalEntry(pendingProposal),
    confirmProposalEntry,
    cancelPending: () => invalidatePending('cancelled', 'Preview cancelled; 3D hall unchanged.'),
    undo: doUndo,
    redo: doRedo,
    hasPendingProposal: () => Boolean(pendingProposal),
    getPendingProposal: () => pendingProposal ? {
      proposalId: pendingProposal.proposal.proposal_id,
      baseSceneRevision: pendingProposal.baseSceneRevision,
      baseHallRevision: pendingProposal.baseHallRevision
    } : null,
    getLastResult: () => lastResult,
    getSceneRevision: getSceneRev,
    getHallScene: () => serializeHallScene(hallScene)
  };
}
