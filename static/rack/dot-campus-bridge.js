// DOT-ARCHITECT-CAMPUS-001A — Campus & Hall 3D Builder Client Bridge
// Speaks the exact DOT-ARCHITECT-001B v1 wire contract (GET /api/dot/architect/capabilities,
// POST /api/dot/architect message + action_result) with zero committed tokens/secrets,
// Offline Local Mock / Guided Preview by default, Preview/Confirm, Undo/Redo, grounded citations,
// and strictly browser-local speech (localService === true) + live captions.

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

function isSafeHttpsUrl(u) {
  return typeof u === 'string' && /^https:\/\/[^\s<>"']{4,500}$/.test(u);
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

function build8RackPodProposal(baseRev) {
  const actions = [];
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
    proposal_id: 'campus-mock-8pod',
    base_revision: baseRev,
    actions,
    preview_totals: { racks: 8, items: 56, links: 16, it_kw_profile: 285.6, basis: 'Local mock campus hall pod using DOT-ARCHITECT-001B v1 schema.' }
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
  let mode = 'local_mock';
  let endpointBase = '';
  let runtimeToken = ''; // Strictly memory only
  let cloudConsent = false;
  let serverSession = null;
  let hallScene = { revision: 0, racks: [], links: [] };
  let pending = null;
  const undoHalls = [];

  const toggleBtn = el('button', {
    type: 'button',
    id: 'dca-toggle',
    class: 'dca-fab',
    'aria-expanded': 'false'
  }, '✦ Dot Architect (Hall 3D)');

  const pill = el('button', { type: 'button', id: 'dca-pill', class: 'dca-pill' }, 'LOCAL MOCK · 001B');
  const closeBtn = el('button', { type: 'button', id: 'dca-close', class: 'dca-close', 'aria-label': 'Close Dot Architect' }, '×');
  const endpointInput = el('input', { id: 'dca-endpoint', type: 'text', value: '/api/dot/architect', placeholder: '/api/dot/architect' });
  const tokenInput = el('input', { id: 'dca-token', type: 'password', autocomplete: 'off', placeholder: 'Private preview token (memory only)' });
  const consentBox = el('input', { id: 'dca-consent', type: 'checkbox' });
  const connStatus = el('p', { id: 'dca-conn-status', class: 'dca-status' }, 'Offline Local Mock active — zero requests sent.');
  const connDrawer = el('div', { id: 'dca-conn', class: 'dca-conn', hidden: true },
    el('label', {}, 'Endpoint', endpointInput),
    el('label', {}, 'Private Preview Token', tokenInput),
    el('label', { class: 'dca-check' }, consentBox, el('span', {}, 'Consent: send message, hall summary & last 3 turns to /api/dot/architect (audio stays local).')),
    el('div', { class: 'dca-row' },
      el('button', { type: 'button', id: 'dca-connect', class: 'dca-primary', onClick: () => connect001B() }, 'Connect 001B'),
      el('button', { type: 'button', id: 'dca-disconnect', class: 'dca-muted', onClick: () => disconnect001B() }, 'Local Mock')
    ),
    connStatus
  );

  const voiceBtn = el('button', { type: 'button', id: 'dca-voice', class: 'dca-muted', 'aria-pressed': 'false' }, 'Voice: Off');
  const undoBtn = el('button', { type: 'button', id: 'dca-undo', class: 'dca-muted', onClick: () => doUndo() }, '↶ Undo');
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
    connDrawer,
    el('div', { class: 'dca-tools' }, voiceBtn, undoBtn, el('span', { class: 'dca-note' }, 'Mock / Guided Preview · Local audio only')),
    captionBar,
    thread,
    quick,
    form
  );

  host.append(toggleBtn, panel);

  function addMsg(role, text) {
    const node = el('div', { class: `dca-msg dca-${role}` }, text);
    thread.append(node);
    thread.scrollTop = thread.scrollHeight;
    return node;
  }

  function setOpen(next) {
    open = Boolean(next);
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
  }

  toggleBtn.addEventListener('click', () => setOpen(!open));
  closeBtn.addEventListener('click', () => setOpen(false));
  pill.addEventListener('click', () => { connDrawer.hidden = !connDrawer.hidden; });
  voiceBtn.addEventListener('click', () => {
    voiceOn = !voiceOn;
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    voiceBtn.textContent = voiceOn ? 'Voice: Local On' : 'Voice: Off';
    if (!voiceOn) { try { window.speechSynthesis?.cancel(); } catch {} captionBar.hidden = true; }
  });
  form.addEventListener('submit', e => { e.preventDefault(); runPrompt(input.value); });

  async function connect001B() {
    const tok = tokenInput.value.trim();
    if (!tok || !consentBox.checked) {
      connStatus.textContent = 'Enter private preview token and check cloud consent first.';
      return { ok: false };
    }
    const base = endpointInput.value.trim().replace(/\/+$/, '').replace(/\/api\/dot\/architect$/, '');
    try {
      const res = await fetch(`${base}/api/dot/architect/capabilities`, {
        method: 'GET',
        credentials: 'omit',
        headers: { Authorization: 'Bearer ' + tok }
      });
      const data = await res.json();
      if (res.status !== 200 || data?.status !== 'ok') {
        connStatus.textContent = `Rejected (HTTP ${res.status}: ${data?.status || 'unauthorized'}). Staying in Local Mock.`;
        return { ok: false, status: res.status };
      }
      mode = '001b';
      endpointBase = base;
      runtimeToken = tok;
      cloudConsent = true;
      serverSession = null;
      pill.textContent = `001B · ${data.model || 'LIVE'}`;
      connStatus.textContent = `Connected to ${data.model}.`;
      connDrawer.hidden = true;
      addMsg('bot', `Connected to DOT-ARCHITECT-001B (${data.model}). Proposals preview before modifying the 3D Data Hall.`);
      return { ok: true, capabilities: data };
    } catch (err) {
      connStatus.textContent = `Connection failed: ${err?.message || 'network error'}.`;
      return { ok: false };
    }
  }

  function disconnect001B() {
    mode = 'local_mock';
    runtimeToken = '';
    cloudConsent = false;
    serverSession = null;
    tokenInput.value = '';
    consentBox.checked = false;
    pill.textContent = 'LOCAL MOCK · 001B';
    connStatus.textContent = 'Offline Local Mock active — zero requests sent.';
    connDrawer.hidden = true;
  }

  function doUndo() {
    if (campus.undo()) {
      if (undoHalls.length) hallScene = undoHalls.pop();
      addMsg('bot', `Undid last 3D Hall layout change (rev ${hallScene.revision}).`);
      return true;
    }
    addMsg('bot', 'Nothing to undo in active hall history.');
    return false;
  }

  async function send001BActionResult(proposalId, outcome) {
    if (mode !== '001b' || !serverSession || !proposalId) return null;
    const res = await fetch(`${endpointBase}/api/dot/architect`, {
      method: 'POST',
      credentials: 'omit',
      headers: { Authorization: 'Bearer ' + runtimeToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ v: 1, type: 'action_result', session: serverSession, proposal_id: proposalId, outcome, scene: serializeHallScene(hallScene) })
    });
    const reply = await res.json();
    if (reply?.session) serverSession = reply.session;
    if (reply?.message) {
      addMsg('bot', reply.message);
      if (voiceOn) speakLocalOnly(reply.speech?.text || reply.message, captionBar);
    }
    return reply;
  }

  function presentProposal(proposal, is001B) {
    const sim = apply001BProposal(hallScene, proposal);
    const pt = proposal.preview_totals || {};
    const confirmBtn = el('button', {
      type: 'button',
      class: 'dca-primary',
      disabled: !sim.ok,
      onClick: async () => {
        confirmBtn.disabled = true;
        cancelBtn.disabled = true;
        if (!sim.ok) return;
        undoHalls.push(serializeHallScene(hallScene));
        hallScene = sim.hall;
        campus.apply001BHallScene(hallScene);
        campus.explain(`Dot Campus Architect applied ${hallScene.racks.length} racks (${hallScene.links.length} links · rev ${hallScene.revision}).`);
        addMsg('bot', `Applied ${hallScene.racks.length} racks inside the 3D Data Hall (rev ${hallScene.revision}).`);
        if (is001B) await send001BActionResult(proposal.proposal_id, 'applied');
      }
    }, sim.ok ? 'Confirm & Build in 3D Hall' : 'Blocked');
    const cancelBtn = el('button', {
      type: 'button',
      class: 'dca-muted',
      onClick: async () => {
        confirmBtn.disabled = true;
        cancelBtn.disabled = true;
        addMsg('bot', 'Preview cancelled; 3D hall unchanged.');
        if (is001B) await send001BActionResult(proposal.proposal_id, 'rejected');
      }
    }, 'Cancel');
    const card = el('div', { class: 'dca-card' },
      el('strong', {}, `Hall Proposal · ${proposal.proposal_id} (Rev ${proposal.base_revision}→${proposal.base_revision + 1})`),
      el('p', {}, `Racks: ${pt.racks ?? sim.hall?.racks.length ?? 0} · Items: ${pt.items ?? 0} · Links: ${pt.links ?? 0}`),
      el('div', { class: 'dca-row' }, confirmBtn, cancelBtn)
    );
    thread.append(card);
    thread.scrollTop = thread.scrollHeight;
    pending = { proposal, sim };
  }

  async function runPrompt(raw) {
    const q = String(raw || '').trim();
    if (!q) return null;
    if (!open) setOpen(true);
    addMsg('user', q);
    input.value = '';

    if (/^\s*undo\b/i.test(q)) return doUndo();

    if (mode === '001b' && cloudConsent && runtimeToken) {
      try {
        const res = await fetch(`${endpointBase}/api/dot/architect`, {
          method: 'POST',
          credentials: 'omit',
          headers: { Authorization: 'Bearer ' + runtimeToken, 'Content-Type': 'application/json' },
          body: JSON.stringify({ v: 1, type: 'message', session: serverSession, message: q.slice(0, 900), scene: serializeHallScene(hallScene), consent: { cloud: true } })
        });
        const reply = await res.json();
        if (reply?.session) serverSession = reply.session;
        if (reply?.message) {
          addMsg('bot', reply.message);
          if (voiceOn) speakLocalOnly(reply.speech?.text || reply.message, captionBar);
        }
        if (Array.isArray(reply?.citations) && reply.citations.length) {
          const list = el('div', { class: 'dca-cites' },
            reply.citations.map(c => isSafeHttpsUrl(c.url)
              ? el('a', { href: c.url, target: '_blank', rel: 'noopener noreferrer' }, `[${c.n}] ${c.title}`)
              : el('span', {}, `[${c.n}] ${c.title}`))
          );
          thread.append(list);
        }
        if (reply?.status === 'proposed' && reply.proposal) presentProposal(reply.proposal, true);
        return reply;
      } catch (err) {
        addMsg('bot', `001B unreachable (${err?.message || 'network error'}); local mock remains available.`);
        return null;
      }
    }

    // Offline Local Mock Campus/Hall scenarios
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
    // Default: propose an 8-rack liquid-cooled AI hall pod using exact 001B schema
    const prop = build8RackPodProposal(hallScene.revision);
    const msg = 'Proposed an 8-rack (2×4) 48U direct-liquid AI pod with 24 GPU trays, NVMe storage, Cisco fabric switches, and CoolIT CDUs. Click Confirm to build inside the 3D Data Hall.';
    addMsg('bot', msg);
    if (voiceOn) speakLocalOnly(msg, captionBar);
    presentProposal(prop, false);
    return { ok: true, proposal: prop };
  }

  addMsg('bot', 'Dot Campus 3D Architect ready (Offline Mock / 001B v1 compatible). Build multi-rack AI pods inside the live 3D Data Hall or switch to Thermal / Campus views.');
  return { open: () => setOpen(true), close: () => setOpen(false), runPrompt, connect001B, disconnect001B, getHallScene: () => serializeHallScene(hallScene) };
}
