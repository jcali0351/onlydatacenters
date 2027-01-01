// Dot Architect 3D Client Bridge UI & Controller (DOT-ARCHITECT-001A)
// Wire-compatible with DOT-ARCHITECT-001B (/api/dot/architect + /capabilities)
// and zero-network Offline Local Mock mode by default.
// Strictly uses allowlisted JSON actions, zero arbitrary code execution,
// zero committed tokens/secrets, and opt-in browser-local-only speech + live captions.

import {
  PROTOCOL_VERSION,
  SERVER_CONTRACT_VERSION,
  ALLOWED_ACTIONS,
  HALL_ACTIONS,
  BUDGETS,
  emptyHallScene,
  cloneHallScene,
  serializeHallScene,
  syncRackProjectToHall,
  rackProjectFromHall,
  applyHallProposal,
  buildBOM,
  buildSceneContext,
  simulatePlan
} from './dot-protocol.js';
import { CATALOG_VERSION } from './dot-assets.js';
import {
  createMockClaudeProvider,
  createArchitect001BProvider,
  build001BMessagePayload,
  revealTextProgressively
} from './dot-mock-provider.js';

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = String(v);
    else if (k === 'dataset' && typeof v === 'object') {
      for (const [dk, dv] of Object.entries(v)) node.dataset[dk] = String(dv);
    } else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v === true) {
      node.setAttribute(k, '');
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function fmtNum(n, d = 2) {
  return Number((Number.isFinite(n) ? n : 0).toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d });
}

function fmtSigned(n, unit = '') {
  const sign = n > 0 ? '+' : '';
  return `${sign}${fmtNum(n)}${unit ? ' ' + unit : ''}`;
}

function isSafeHttpsUrl(url) {
  return typeof url === 'string' && /^https:\/\/[^\s<>"']{4,500}$/.test(url);
}

function splitCaptionChunks(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const raw = clean.match(/[^.!?]+[.!?]*/g) || [clean];
  const chunks = [];
  for (const s of raw) {
    const t = s.trim();
    if (!t) continue;
    if (t.length <= 140) {
      chunks.push(t);
    } else {
      const words = t.split(' ');
      const parts = Math.ceil(t.length / 115);
      const target = Math.ceil(t.length / parts);
      let cur = '';
      for (const w of words) {
        if (cur && (cur.length + 1 + w.length) > target && chunks.length < parts * 4) {
          chunks.push(cur);
          cur = w;
        } else {
          cur = cur ? cur + ' ' + w : w;
        }
      }
      if (cur) chunks.push(cur);
    }
  }
  return chunks;
}

// Opt-in strictly browser-local speech engine with Pause / Resume / Stop & Live Captions.
// NEVER uses remote/cloud TTS voices; filters strictly to voice.localService === true.
function createLocalVoiceController({ onStateChange }) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const supported = Boolean(
    synth &&
    typeof globalThis.SpeechSynthesisUtterance === 'function' &&
    typeof synth.speak === 'function' &&
    typeof synth.getVoices === 'function' &&
    typeof synth.cancel === 'function'
  );

  let enabled = false;
  let speaking = false;
  let paused = false;
  let utterance = null;
  let captions = [];
  let captionIdx = 0;
  let captionTimer = 0;
  let activeVoiceName = '';
  let statusNote = 'Voice off (opt-in local device speech only; no audio sent externally).';

  function getLocalVoices() {
    if (!supported) return [];
    try {
      return Array.from(synth.getVoices() || []).filter(v => v && v.localService === true);
    } catch {
      return [];
    }
  }

  function pickLocalVoice(preferredLang = null) {
    const local = getLocalVoices();
    const langPrefix = preferredLang || (typeof document !== 'undefined' && document.documentElement.lang) || 'en';
    const re = new RegExp('^' + String(langPrefix).split('-')[0].replace(/[^a-z]/gi, ''), 'i');
    return (
      local.find(v => v.default && re.test(v.lang)) ||
      local.find(v => re.test(v.lang)) ||
      local.find(v => v.default) ||
      local[0] ||
      null
    );
  }

  function emit() {
    onStateChange({
      supported,
      enabled,
      speaking,
      paused,
      activeVoiceName,
      captionText: speaking && captions.length ? captions[Math.min(captionIdx, captions.length - 1)] : '',
      captionIndex: captionIdx,
      captionTotal: captions.length,
      statusNote
    });
  }

  function clearCaptionTimer() {
    clearTimeout(captionTimer);
    captionTimer = 0;
  }

  function scheduleNextCaption() {
    clearCaptionTimer();
    if (!speaking || paused) return;
    if (captionIdx >= captions.length - 1) {
      if (!utterance) {
        captionTimer = setTimeout(() => {
          speaking = false;
          paused = false;
          statusNote = 'Local captions complete. Voice stays enabled for new replies.';
          emit();
        }, 2400);
      }
      return;
    }
    const words = captions[captionIdx].split(/\s+/).length;
    const ms = Math.max(1200, Math.min(4200, words * 230));
    captionTimer = setTimeout(() => {
      if (!speaking || paused) return;
      captionIdx = Math.min(captions.length - 1, captionIdx + 1);
      emit();
      scheduleNextCaption();
    }, ms);
  }

  function stop(note = null) {
    clearCaptionTimer();
    if (utterance) {
      const prev = utterance;
      utterance = null;
      prev.onstart = prev.onend = prev.onerror = prev.onboundary = null;
      try { synth.cancel(); } catch {}
    }
    speaking = false;
    paused = false;
    captions = [];
    captionIdx = 0;
    if (typeof note === 'string') statusNote = note;
    else statusNote = enabled
      ? 'Local voice ready for new replies (audio never leaves your browser).'
      : 'Voice off (opt-in local device speech only; no audio sent externally).';
    emit();
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (!enabled) {
      stop('Voice muted.');
      return;
    }
    const localVoice = pickLocalVoice();
    activeVoiceName = localVoice?.name || '';
    statusNote = localVoice
      ? `Local device voice enabled (${localVoice.name}). New replies will speak locally with live captions.`
      : 'Local voice enabled with live captions (no local OS voice exposed; remote cloud voices remain blocked).';
    emit();
  }

  function speakReply(text, lang = null) {
    if (!enabled) return;
    stop();
    const chunks = splitCaptionChunks(text);
    if (!chunks.length) return;
    captions = chunks;
    captionIdx = 0;
    speaking = true;
    paused = false;
    const localVoice = pickLocalVoice(lang);
    activeVoiceName = localVoice?.name || '';

    if (supported && localVoice) {
      try {
        const u = new SpeechSynthesisUtterance(chunks.join(' ').slice(0, 1800));
        utterance = u;
        u.voice = localVoice;
        u.lang = lang || localVoice.lang || (document.documentElement.lang || 'en-US');
        u.rate = 1.02;
        u.pitch = 1.04;
        statusNote = `Speaking locally via ${localVoice.name} (no audio sent externally).`;
        const offsets = [];
        let cursor = 0;
        for (const c of chunks) {
          offsets.push(cursor);
          cursor += c.length + 1;
        }
        u.onboundary = ev => {
          if (utterance !== u || !Number.isFinite(ev?.charIndex)) return;
          let idx = 0;
          for (let i = 0; i < offsets.length; i++) {
            if (ev.charIndex >= offsets[i]) idx = i;
          }
          if (idx !== captionIdx) {
            captionIdx = idx;
            emit();
          }
        };
        u.onend = () => {
          if (utterance !== u) return;
          utterance = null;
          clearCaptionTimer();
          speaking = false;
          paused = false;
          statusNote = 'Local voice finished. Ready for next reply.';
          emit();
        };
        u.onerror = () => {
          if (utterance !== u) return;
          utterance = null;
          statusNote = 'Local speech unavailable; continuing with synchronized local captions.';
          emit();
          scheduleNextCaption();
        };
        synth.speak(u);
        emit();
        scheduleNextCaption();
        return;
      } catch {
        utterance = null;
      }
    }
    statusNote = 'Synchronized local captions active (strict local-only mode; remote voices blocked).';
    emit();
    scheduleNextCaption();
  }

  function togglePause() {
    if (!speaking) return;
    if (paused) {
      paused = false;
      if (utterance && supported && typeof synth.resume === 'function') {
        try { synth.resume(); } catch {}
      }
      statusNote = activeVoiceName ? `Resumed local voice (${activeVoiceName}).` : 'Resumed local captions.';
      emit();
      scheduleNextCaption();
    } else {
      paused = true;
      clearCaptionTimer();
      if (utterance && supported && typeof synth.pause === 'function') {
        try { synth.pause(); } catch {}
      }
      statusNote = 'Playback paused.';
      emit();
    }
  }

  if (supported && typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', () => {
      const localVoice = pickLocalVoice();
      activeVoiceName = localVoice?.name || '';
      if (enabled && !speaking) {
        statusNote = localVoice
          ? `Local device voice ready (${localVoice.name}).`
          : 'Local captions active (no local OS voice exposed; remote cloud voices blocked).';
        emit();
      }
    });
  }

  emit();
  return {
    setEnabled,
    speakReply,
    togglePause,
    stop,
    isEnabled: () => enabled,
    isSpeaking: () => speaking,
    isPaused: () => paused,
    getLocalVoiceCount: () => getLocalVoices().length
  };
}

export function mountDotArchitect({ container, studio, buildSection, toggleButtons = [] }) {
  const sessionId = 'da-' + Math.random().toString(36).slice(2, 10);
  let provider = createMockClaudeProvider();
  let serverSession = null;
  let runtimeToken = ''; // Held strictly in memory; never written to storage or committed
  let cloudConsent = false;
  let turnCounter = 0;
  let openState = window.innerWidth >= 1120;
  let streaming = false;
  let streamAbort = null;
  let pendingPlan = null;
  let lastActionResult = null;
  let lastAppliedBom = null;

  // Canonical DOT-ARCHITECT-001B Hall Scene State (synced with Rack Studio & Undo/Redo)
  let hallScene = emptyHallScene(0);
  let activeRackId = 'r1';
  let heightsByKey = {};
  const hallUndoStack = [];
  const hallRedoStack = [];

  container.replaceChildren();

  const orb = el('span', { class: 'da-orb', 'aria-hidden': 'true' });
  const providerPill = el('button', {
    type: 'button',
    class: 'da-pill da-pill-btn',
    id: 'da-provider-pill',
    'aria-expanded': 'false',
    'aria-controls': 'da-conn-drawer',
    title: 'Configure private DOT-ARCHITECT-001B preview endpoint'
  }, 'LOCAL MOCK · 001B');
  const undoBtn = el('button', { type: 'button', class: 'da-icon-btn', id: 'da-undo', title: 'Undo last change', 'aria-label': 'Undo last change' }, '↶ Undo');
  const redoBtn = el('button', { type: 'button', class: 'da-icon-btn', id: 'da-redo', title: 'Redo change', 'aria-label': 'Redo change' }, '↷ Redo');
  const closeBtn = el('button', { type: 'button', class: 'da-icon-btn da-close', id: 'da-close', title: 'Hide Dot Architect', 'aria-label': 'Hide Dot Architect' }, '×');

  const header = el('header', { class: 'da-head' },
    el('div', { class: 'da-brand' },
      orb,
      el('div', {},
        el('div', { class: 'da-title-row' },
          el('h2', { id: 'da-heading' }, 'Dot Architect'),
          providerPill
        ),
        el('p', { class: 'da-sub' }, 'Live 3D Rack Builder Bridge · Real ODC GLBs')
      )
    ),
    el('div', { class: 'da-head-actions' }, undoBtn, redoBtn, closeBtn)
  );

  // Private Preview Backend Connection Drawer (collapsed by default; zero auto-requests)
  const endpointInput = el('input', {
    id: 'da-endpoint',
    type: 'text',
    value: '/api/dot/architect',
    autocomplete: 'off',
    placeholder: '/api/dot/architect',
    'aria-label': 'Architect 001B endpoint URL'
  });
  const tokenInput = el('input', {
    id: 'da-token',
    type: 'password',
    autocomplete: 'off',
    placeholder: 'Private preview bearer token (memory only)',
    'aria-label': 'Private preview bearer token'
  });
  const consentCheckbox = el('input', {
    id: 'da-consent',
    type: 'checkbox'
  });
  const consentLabel = el('label', { class: 'da-consent-label' },
    consentCheckbox,
    el('span', {}, 'Consent: send my message, a text description of the current hall, the last 3 exchanges, and public catalog records to Anthropic via /api/dot/architect (IP & token are not sent to Anthropic).')
  );
  const connStatus = el('p', { id: 'da-conn-status', class: 'da-conn-status', role: 'status' }, 'Offline Local Mock active — zero requests sent.');
  const connectBtn = el('button', { type: 'button', id: 'da-connect-btn', class: 'da-btn-confirm' }, 'Connect 001B');
  const disconnectBtn = el('button', { type: 'button', id: 'da-disconnect-btn', class: 'da-btn-cancel' }, 'Use Local Mock');
  const connDrawer = el('section', { id: 'da-conn-drawer', class: 'da-conn-drawer', 'aria-label': 'DOT-ARCHITECT-001B Private Preview Connection', hidden: true },
    el('label', { class: 'da-field' }, el('span', {}, 'Endpoint'), endpointInput),
    el('label', { class: 'da-field' }, el('span', {}, 'Private Preview Token'), tokenInput),
    consentLabel,
    el('div', { class: 'da-plan-actions' }, connectBtn, disconnectBtn),
    connStatus
  );

  // Privacy & Disclosure bar
  const privacyText = el('span', { id: 'da-privacy-text' }, 'Local mock active: no prompts, rack layouts, or audio leave your browser. Click the mode pill above to connect /api/dot/architect with explicit consent.');
  const privacyBadge = el('span', { class: 'da-dot-badge', id: 'da-privacy-badge' }, 'PRIVATE');
  const privacyBar = el('div', { class: 'da-privacy', id: 'da-privacy' }, privacyBadge, privacyText);

  // Multi-rack Hall Switcher & 3D Cable Legend
  const hallBar = el('div', { id: 'da-hall-bar', class: 'da-hall-bar', role: 'group', 'aria-label': 'Hall racks', hidden: true });
  const linkLegend = el('div', { id: 'da-link-legend', class: 'da-link-legend', role: 'status', 'aria-label': 'Active 3D interconnect cables', hidden: true });

  // Live Telemetry Strip
  const statU = el('strong', { id: 'da-stat-u' }, '0/42U');
  const statKW = el('strong', { id: 'da-stat-kw' }, '0 kW');
  const statCool = el('strong', { id: 'da-stat-cool' }, '18 kW');
  const statGlb = el('strong', { id: 'da-stat-glb' }, '0 GLBs');
  const telemetry = el('div', { class: 'da-telemetry', 'aria-label': 'Live 3D scene telemetry' },
    el('div', {}, el('span', {}, 'Space'), statU),
    el('div', {}, el('span', {}, 'Load'), statKW),
    el('div', {}, el('span', {}, 'Cooling'), statCool),
    el('div', {}, el('span', {}, '3D Assets'), statGlb)
  );

  // Opt-in Local Speech Toolbar + Live Captions Bar
  const voiceToggleBtn = el('button', {
    type: 'button',
    id: 'da-voice-toggle',
    class: 'da-voice-btn',
    'aria-pressed': 'false',
    title: 'Opt-in browser-local speech for new Dot replies only (no external audio)'
  }, 'Voice: Off');
  const voicePauseBtn = el('button', { type: 'button', id: 'da-voice-pause', class: 'da-voice-btn', hidden: true }, 'Pause');
  const voiceStopBtn = el('button', { type: 'button', id: 'da-voice-stop', class: 'da-voice-btn', hidden: true }, 'Stop');
  const voiceStatusEl = el('span', { id: 'da-voice-status', class: 'da-voice-status' }, '');
  const voiceBar = el('div', { class: 'da-voice-bar', role: 'group', 'aria-label': 'Local browser voice controls' },
    voiceToggleBtn, voicePauseBtn, voiceStopBtn, voiceStatusEl
  );

  const captionBadge = el('span', { class: 'da-cap-tag' }, 'LOCAL CAPTIONS');
  const captionProgress = el('span', { class: 'da-cap-step' }, '');
  const captionBody = el('p', { id: 'da-caption-text', class: 'da-cap-text' }, '');
  const captionBox = el('div', {
    id: 'da-captions',
    class: 'da-captions',
    role: 'region',
    'aria-label': 'Live speech captions',
    'aria-live': 'polite',
    hidden: true
  },
    el('div', { class: 'da-cap-head' }, captionBadge, captionProgress),
    captionBody
  );

  // Streaming Conversation Thread
  const thread = el('div', {
    id: 'da-thread',
    class: 'da-thread',
    role: 'log',
    'aria-live': 'polite',
    'aria-relevant': 'additions text'
  });

  // Quick Prompt Chips
  const quickPrompts = [
    { label: 'Build 42U AI Rack', prompt: 'Build a 42U AI rack with catalog-compatible GPUs, storage, network and cooling' },
    { label: 'Replicate 4-Rack Row', prompt: 'Replicate a 4-rack AI pod row with fiber, copper, coolant, and power links' },
    { label: 'Modify: Dual Host + Focus CDU', prompt: 'Modify the rack: move the host server, add a redundant 2U host server, rotate view and focus the CDU' },
    { label: 'Cooling CDU Lookup', prompt: 'Which cooling CDU is in the catalog?' },
    { label: 'Test Validation Guard', prompt: 'Test validation: add a conflicting 4th GPU at U27' },
    { label: 'Undo Last Change', prompt: 'Undo the last rack change' }
  ];
  const quickRow = el('div', { class: 'da-quick', 'aria-label': 'Quick build prompts' },
    quickPrompts.map(q => el('button', {
      type: 'button',
      class: 'da-chip',
      dataset: { prompt: q.prompt },
      onClick: () => runPrompt(q.prompt)
    }, q.label))
  );

  // Composer Form
  const input = el('input', {
    id: 'da-input',
    type: 'text',
    autocomplete: 'off',
    maxlength: String(BUDGETS.maxPromptChars),
    placeholder: 'Ask Dot to build, modify, inspect, or undo…',
    'aria-label': 'Instruction for Dot 3D Architect'
  });
  const stopStreamBtn = el('button', { type: 'button', id: 'da-stop-stream', class: 'da-stop-btn', hidden: true }, 'Stop');
  const sendBtn = el('button', { type: 'submit', id: 'da-send', class: 'da-send-btn' }, 'Send');
  const form = el('form', { id: 'da-form', class: 'da-form' }, input, stopStreamBtn, sendBtn);

  container.append(header, connDrawer, privacyBar, hallBar, linkLegend, telemetry, voiceBar, captionBox, thread, quickRow, form);

  // Voice controller wiring
  const voice = createLocalVoiceController({
    onStateChange(vs) {
      voiceToggleBtn.setAttribute('aria-pressed', String(vs.enabled));
      voiceToggleBtn.textContent = vs.enabled ? 'Voice: Local On' : 'Voice: Off';
      voicePauseBtn.hidden = !vs.speaking;
      voicePauseBtn.textContent = vs.paused ? 'Resume' : 'Pause';
      voiceStopBtn.hidden = !vs.speaking;
      voiceStatusEl.textContent = vs.statusNote;
      captionBox.hidden = !vs.speaking || !vs.captionText;
      if (vs.speaking && vs.captionText) {
        captionBody.textContent = vs.captionText;
        captionProgress.textContent = `${vs.captionIndex + 1} / ${vs.captionTotal}${vs.paused ? ' · Paused' : ''}`;
      }
      container.dataset.voiceState = vs.speaking ? (vs.paused ? 'paused' : 'speaking') : vs.enabled ? 'armed' : 'off';
    }
  });

  voiceToggleBtn.addEventListener('click', () => voice.setEnabled(!voice.isEnabled()));
  voicePauseBtn.addEventListener('click', () => voice.togglePause());
  voiceStopBtn.addEventListener('click', () => voice.stop('Playback stopped. Voice stays enabled for new replies.'));

  function renderLinkLegend() {
    linkLegend.replaceChildren();
    const activeLinks = (hallScene.links || []).filter(l => l.a_rack === activeRackId || l.b_rack === activeRackId);
    if (!activeLinks.length) {
      linkLegend.hidden = true;
      return;
    }
    linkLegend.hidden = false;
    const counts = { fiber: 0, copper: 0, coolant: 0, power: 0 };
    for (const l of activeLinks) {
      if (Object.hasOwn(counts, l.medium)) counts[l.medium]++;
    }
    linkLegend.append(el('span', { class: 'da-hall-label' }, `3D Cables (${activeLinks.length}):`));
    for (const [medium, qty] of Object.entries(counts)) {
      if (!qty) continue;
      linkLegend.append(el('span', { class: `da-link-pill da-link-${medium}` },
        el('i', { class: 'da-link-dot', 'aria-hidden': 'true' }),
        `${qty} ${medium}`
      ));
    }
  }

  function renderHallSwitcher() {
    hallBar.replaceChildren();
    if (!hallScene.racks || hallScene.racks.length <= 1) {
      hallBar.hidden = true;
    } else {
      hallBar.hidden = false;
      hallBar.append(el('span', { class: 'da-hall-label' }, `Hall (${hallScene.racks.length} racks · rev ${hallScene.revision}):`));
      for (const r of hallScene.racks) {
        const btn = el('button', {
          type: 'button',
          class: 'da-hall-btn',
          'aria-pressed': String(r.id === activeRackId),
          onClick: () => selectHallRack(r.id)
        }, `${r.id.toUpperCase()} (R${r.row}B${r.bay})`);
        hallBar.append(btn);
      }
    }
    renderLinkLegend();
    studio.setHallVisuals?.({ links: hallScene.links || [], racks: hallScene.racks || [], activeRackId });
  }

  function selectHallRack(rackId) {
    if (!hallScene.racks.some(r => r.id === rackId)) return false;
    activeRackId = rackId;
    const snap = studio.getSnapshot();
    const nextProj = rackProjectFromHall(hallScene, snap.project, { rackId, heightsByKey });
    studio.commitDraft(nextProj, { animatedIds: [] });
    renderHallSwitcher();
    return true;
  }

  function syncTelemetry(snapshot) {
    if (!snapshot?.project) return;
    const bom = buildBOM(snapshot.project, hallScene);
    lastAppliedBom = bom;
    statU.textContent = `${bom.totalU}/${bom.rackUnits}U`;
    statKW.textContent = `${fmtNum(bom.modeledKW, 1)}/${bom.powerLimitKW}kW`;
    statCool.textContent = `${fmtNum(bom.coolingKW, 1)} kW`;
    const m = snapshot.metrics;
    statGlb.textContent = m ? `${m.realGlbCount}/${m.totalItems} GLB` : `${bom.totalItems} units`;
    undoBtn.disabled = !snapshot.canUndo;
    redoBtn.disabled = !snapshot.canRedo;
  }

  studio.subscribe(syncTelemetry);
  syncTelemetry(studio.getSnapshot());
  const glbPoll = setInterval(() => {
    const snap = studio.getSnapshot();
    syncTelemetry(snap);
    if (snap.metrics && snap.metrics.realGlbCount >= snap.metrics.totalItems && snap.metrics.totalItems > 0) {
      clearInterval(glbPoll);
    }
  }, 400);

  function setOpen(next) {
    openState = Boolean(next);
    container.hidden = !openState;
    buildSection?.classList.toggle('rs-dot-open', openState);
    toggleButtons.forEach(btn => btn.setAttribute('aria-pressed', String(openState)));
    if (!openState) cancelPending(false);
  }

  function scrollThread() {
    thread.scrollTop = thread.scrollHeight;
  }

  function appendMessage(role, initialText = '') {
    const body = el('div', { class: 'da-msg-text' }, initialText);
    const meta = el('div', { class: 'da-msg-meta' }, role === 'user' ? 'YOU' : 'DOT ARCHITECT');
    const card = el('article', { class: `da-msg da-msg-${role}` }, meta, body);
    thread.append(card);
    scrollThread();
    return { card, body };
  }

  function renderCitationsCard(citations) {
    if (!Array.isArray(citations) || !citations.length) return;
    const list = el('ul', { class: 'da-cite-list' },
      citations.map(c => {
        const titleEl = isSafeHttpsUrl(c.url)
          ? el('a', { href: c.url, target: '_blank', rel: 'noopener noreferrer', class: 'da-cite-link' }, c.title || c.id)
          : el('span', { class: 'da-cite-title' }, c.title || c.id);
        const prov = c.provenance === 'teaching_profile' ? 'teaching profile' : 'public record';
        return el('li', {},
          el('span', { class: 'da-cite-num' }, `[${c.n}]`),
          el('div', { class: 'da-cite-meta' },
            titleEl,
            el('small', {}, `${c.id} · ${prov}${c.as_of ? ' · ' + c.as_of : ''}`)
          )
        );
      })
    );
    const box = el('section', { class: 'da-card da-cite-card', 'aria-label': 'Verified ODC source citations' },
      el('div', { class: 'da-card-head' },
        el('strong', {}, `Sources (${citations.length})`),
        el('span', { class: 'da-badge da-badge-info' }, 'GROUNDED')
      ),
      list
    );
    thread.append(box);
    scrollThread();
  }

  function renderBomCard(bom, sceneResult, title = 'Live Scene Result & BOM') {
    const summaryGrid = el('div', { class: 'da-bom-grid' },
      el('div', {}, el('span', {}, 'Occupancy'), el('strong', {}, `${bom.totalU} / ${bom.rackUnits}U (${bom.totalItems} items)`)),
      el('div', {}, el('span', {}, 'Modeled / Peak'), el('strong', {}, `${fmtNum(bom.modeledKW)} / ${fmtNum(bom.peakKW)} kW`)),
      el('div', {}, el('span', {}, 'Cooling Margin'), el('strong', {}, `${fmtSigned(bom.coolingMarginKW, 'kW')} (${fmtNum(bom.coolingKW)} kW cap)`)),
      el('div', {}, el('span', {}, bom.hallLinks ? 'Mass · Links' : 'Equipment Mass'), el('strong', {}, bom.hallLinks ? `${fmtNum(bom.totalKg)} kg · ${bom.hallLinks} links` : `${fmtNum(bom.totalKg)} kg`))
    );

    const catList = el('ul', { class: 'da-bom-list' },
      bom.categories.map(cat =>
        el('li', {},
          el('span', { class: 'da-bom-cat' }, `${cat.category} ×${cat.qty}`),
          el('span', { class: 'da-bom-spec' }, `${cat.totalU}U · ${fmtNum(cat.modeledKW)} kW · ${fmtNum(cat.massKg)} kg`)
        )
      )
    );

    const csvBtn = el('button', {
      type: 'button',
      class: 'da-bom-export',
      onClick: () => {
        const hdr = ['ID', 'Type', 'SKU', 'Name', 'Category', 'U', 'HeightU', 'PeakKW', 'ModeledKW', 'MassKg', 'GLB'];
        const csvLines = [hdr.join(',')].concat(
          (bom.lines || []).map(l => [l.id, l.type, l.skuId, `"${String(l.name || '').replace(/"/g, '""')}"`, l.category, l.u, l.h, l.peakKW, l.modeledKW, l.massKg, l.glbUrl || ''].join(','))
        );
        const blob = new Blob([csvLines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `odc-dot-architect-bom-rev${bom.hallRevision || 0}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }, 'Export BOM CSV');

    const jsonDetails = el('details', { class: 'da-json-details' },
      el('summary', {}, 'Inspect returned protocol JSON (001A / 001B)'),
      el('pre', { class: 'da-json-pre' }, JSON.stringify(sceneResult, null, 2))
    );

    const box = el('section', { class: 'da-card da-bom-card', 'aria-label': title },
      el('div', { class: 'da-card-head' },
        el('strong', {}, title),
        el('span', { class: 'da-badge da-badge-ok' }, `${sceneResult?.scene?.assetsLoaded?.realGlbCount ?? bom.totalItems} REAL GLBs`)
      ),
      summaryGrid,
      catList,
      csvBtn,
      jsonDetails
    );
    thread.append(box);
    scrollThread();
    return box;
  }

  function renderCatalogResults(assets) {
    if (!assets?.length) return;
    const list = el('ul', { class: 'da-cat-list' },
      assets.slice(0, 9).map(a =>
        el('li', {},
          el('div', {},
            el('strong', {}, a.shortName || a.name),
            el('small', {}, `${a.skuId} · ${a.h}U · ${fmtNum(a.kw)} kW · ${a.coolingClass}`)
          ),
          el('code', { class: 'da-glb-tag' }, a.glbUrl.split('/').pop())
        )
      )
    );
    const box = el('section', { class: 'da-card da-catalog-card', 'aria-label': 'Verified ODC asset catalog matches' },
      el('div', { class: 'da-card-head' },
        el('strong', {}, `Verified Asset Registry (${assets.length} matches)`),
        el('span', { class: 'da-badge da-badge-info' }, CATALOG_VERSION)
      ),
      list
    );
    thread.append(box);
    scrollThread();
  }

  function renderFallbackNotice(status, reply, httpStatus) {
    const label = status ? status.toUpperCase() : `HTTP ${httpStatus}`;
    const retryNote = Number.isInteger(reply?.retry_after) ? ` Retry after ${reply.retry_after}s.` : '';
    const detail = reply?.message || (
      status === 'unauthorized' ? 'Private preview token or origin rejected.' :
      status === 'disabled' ? 'Dot Architect server route is disabled by default.' :
      status === 'budget' ? 'Daily or monthly spend ceiling reached.' :
      status === 'limit' || status === 'busy' ? 'Turn rate or concurrency ceiling reached.' :
      status === 'stale' ? 'Proposal already used, replaced, or expired.' :
      'Server unavailable; guided/local mode remains ready.'
    );
    const switchBtn = el('button', {
      type: 'button',
      class: 'da-btn-cancel',
      onClick: () => disconnect001B('Switched to Local Guided/Mock mode.')
    }, 'Switch to Guided Local Mode');

    const box = el('section', { class: 'da-card da-plan-card is-blocked', role: 'alert', dataset: { fallbackStatus: status || 'error' } },
      el('div', { class: 'da-card-head' },
        el('strong', {}, `Architect Server: ${label}`),
        el('span', { class: 'da-badge da-badge-err' }, reply?.fallback === 'guided' ? 'FALLBACK · GUIDED' : label)
      ),
      el('p', { class: 'da-diag da-diag-warn' }, detail + retryNote),
      reply?.fallback === 'guided' ? el('div', { class: 'da-plan-actions' }, switchBtn) : null
    );
    thread.append(box);
    scrollThread();
  }

  function makeActionResult({ planId, status, sim, snapshot, serverReply = null }) {
    const sceneCtx = buildSceneContext(snapshot.project, {
      hall: hallScene,
      view: snapshot.view,
      mode: snapshot.mode,
      selectedId: snapshot.selected,
      rotations: snapshot.rotations,
      canUndo: snapshot.canUndo,
      canRedo: snapshot.canRedo,
      undoDepth: snapshot.undoDepth,
      redoDepth: snapshot.redoDepth,
      assetsLoaded: snapshot.metrics
        ? { realGlbCount: snapshot.metrics.realGlbCount, uniqueGlbUrls: snapshot.metrics.uniqueGlbUrls }
        : { realGlbCount: 0, uniqueGlbUrls: [] }
    });
    return {
      protocol: PROTOCOL_VERSION,
      serverContractVersion: SERVER_CONTRACT_VERSION,
      planId,
      status,
      ok: sim ? sim.ok : true,
      applied: status === 'applied' || status === 'undone' || status === 'redone',
      validation: sim ? (sim.validation || { ok: sim.ok, errors: sim.errors || [], warnings: [] }) : { ok: true, errors: [], warnings: [] },
      actionResults: sim ? (sim.actionResults || []) : [],
      diff: sim ? sim.diff : null,
      hall: serializeHallScene(hallScene),
      serverReply,
      scene: sceneCtx,
      bom: buildBOM(snapshot.project, hallScene)
    };
  }

  function pushHallUndoSnapshot() {
    hallUndoStack.push({
      hall: cloneHallScene(hallScene),
      activeRackId,
      heightsByKey: { ...heightsByKey }
    });
    if (hallUndoStack.length > 80) hallUndoStack.shift();
    hallRedoStack.length = 0;
  }

  function restoreHallUndo() {
    if (!hallUndoStack.length) return;
    hallRedoStack.push({
      hall: cloneHallScene(hallScene),
      activeRackId,
      heightsByKey: { ...heightsByKey }
    });
    const prev = hallUndoStack.pop();
    hallScene = prev.hall;
    activeRackId = prev.activeRackId;
    heightsByKey = prev.heightsByKey;
    renderHallSwitcher();
  }

  function restoreHallRedo() {
    if (!hallRedoStack.length) return;
    hallUndoStack.push({
      hall: cloneHallScene(hallScene),
      activeRackId,
      heightsByKey: { ...heightsByKey }
    });
    const next = hallRedoStack.pop();
    hallScene = next.hall;
    activeRackId = next.activeRackId;
    heightsByKey = next.heightsByKey;
    renderHallSwitcher();
  }

  // Send mandatory DOT-ARCHITECT-001B action_result follow-up
  async function send001BActionResult(proposalId, outcome, sceneAfter) {
    if (provider.kind !== 'architect_001b' || !serverSession || !proposalId) return null;
    try {
      const { httpStatus, reply } = await provider.sendActionResult({
        session: serverSession,
        proposalId,
        outcome,
        scene: sceneAfter
      });
      if (reply?.session) serverSession = reply.session;
      if (httpStatus >= 400 || reply?.fallback === 'guided') {
        renderFallbackNotice(reply?.status, reply, httpStatus);
        return reply;
      }
      if (reply?.message) {
        const msg = appendMessage('assistant', '');
        msg.card.classList.add('is-streaming');
        let acc = '';
        for await (const chunk of revealTextProgressively(reply.message, { chunkDelayMs: 12, targetDurationMs: 240 })) {
          acc += chunk;
          msg.body.textContent = acc;
          scrollThread();
        }
        msg.card.classList.remove('is-streaming');
        if (reply.citations?.length) renderCitationsCard(reply.citations);
        if (voice.isEnabled()) {
          voice.speakReply(reply.speech?.text || reply.message, reply.speech?.lang || null);
        }
      }
      if (reply?.status === 'proposed' && reply.proposal) {
        present001BProposal(reply);
      }
      return reply;
    } catch (err) {
      appendMessage('assistant', `Could not deliver action_result to /api/dot/architect: ${err?.message || 'network error'}.`);
      return null;
    }
  }

  async function cancelPending(logMessage = true) {
    if (!pendingPlan) return false;
    const prev = pendingPlan;
    pendingPlan = null;
    studio.setPreviewList(null);
    if (prev.confirmBtn) prev.confirmBtn.disabled = true;
    if (prev.cancelBtn) prev.cancelBtn.disabled = true;
    if (prev.statusBadge) {
      prev.statusBadge.textContent = 'CANCELLED';
      prev.statusBadge.className = 'da-badge da-badge-muted';
    }
    const snap = studio.getSnapshot();
    let followUp = null;
    if (prev.is001B && logMessage) {
      followUp = await send001BActionResult(prev.planId, 'rejected', hallScene);
    } else if (logMessage) {
      appendMessage('assistant', 'Preview cancelled. Your 3D rack remains unchanged.');
    }
    lastActionResult = makeActionResult({ planId: prev.planId, status: 'cancelled', sim: prev.simulation, snapshot: snap, serverReply: followUp });
    return true;
  }

  async function confirmPending() {
    if (!pendingPlan) return null;
    const current = pendingPlan;

    // 001B Server Proposal Confirmation (strict revision guard + atomic apply + action_result round-trip)
    if (current.is001B) {
      const snapBefore = studio.getSnapshot();
      const applied = applyHallProposal(hallScene, current.proposal, {
        baseProject: snapBefore.project,
        activeRackId,
        heightsByKey
      });
      pendingPlan = null;
      if (current.confirmBtn) current.confirmBtn.disabled = true;
      if (current.cancelBtn) current.cancelBtn.disabled = true;
      if (!applied.ok) {
        studio.setPreviewList(null);
        if (current.statusBadge) {
          current.statusBadge.textContent = applied.stale ? 'STALE REV' : 'FAILED';
          current.statusBadge.className = 'da-badge da-badge-err';
        }
        const followUp = await send001BActionResult(current.planId, 'failed', hallScene);
        const res = makeActionResult({ planId: current.planId, status: applied.stale ? 'stale' : 'rejected', sim: applied, snapshot: snapBefore, serverReply: followUp });
        lastActionResult = res;
        return res;
      }

      pushHallUndoSnapshot();
      hallScene = applied.hall;
      activeRackId = applied.activeRackId || 'r1';
      heightsByKey = applied.heightsByKey;
      renderHallSwitcher();

      if (current.statusBadge) {
        current.statusBadge.textContent = `APPLIED · REV ${hallScene.revision}`;
        current.statusBadge.className = 'da-badge da-badge-ok';
      }

      const snap = studio.commitDraft(applied.draft, {
        animatedIds: applied.animatedIds,
        viewportOps: [{ op: 'focus', id: null, view: 'angle', zoom: 1.04 }]
      });
      syncTelemetry(snap);

      const followUp = await send001BActionResult(current.planId, 'applied', hallScene);
      const snapAfter = studio.getSnapshot();
      syncTelemetry(snapAfter);
      const res = makeActionResult({ planId: current.planId, status: 'applied', sim: applied, snapshot: snapAfter, serverReply: followUp });
      lastActionResult = res;
      renderBomCard(res.bom, res, `Applied 001B Proposal (Rev ${hallScene.revision})`);
      studio.notify(`Dot Architect applied ${res.bom.totalItems} items (${res.bom.totalU}/${res.bom.rackUnits}U · ${res.bom.hallLinks} links)`);
      window.dispatchEvent(new CustomEvent('odc:dot-architect-result', { detail: res }));
      return res;
    }

    // Local 001A Proposal Confirmation
    if (!current.simulation.ok) {
      studio.notify('Cannot confirm a plan with validation errors.');
      return null;
    }
    pendingPlan = null;
    if (current.confirmBtn) current.confirmBtn.disabled = true;
    if (current.cancelBtn) current.cancelBtn.disabled = true;
    if (current.statusBadge) {
      current.statusBadge.textContent = 'APPLIED';
      current.statusBadge.className = 'da-badge da-badge-ok';
    }

    pushHallUndoSnapshot();
    const snap = studio.commitDraft(current.simulation.draft, {
      animatedIds: current.simulation.animatedIds,
      rotations: current.simulation.rotations,
      viewportOps: current.simulation.viewportOps
    });
    hallScene = syncRackProjectToHall(snap.project, hallScene, activeRackId);
    hallScene.revision += 1;
    renderHallSwitcher();
    syncTelemetry(snap);

    const result = makeActionResult({ planId: current.planId, status: 'applied', sim: current.simulation, snapshot: snap });
    lastActionResult = result;
    const bom = result.bom;
    renderBomCard(bom, result, `Applied: ${current.title}`);
    studio.notify(`Dot Architect applied ${current.title} (${bom.totalU}/${bom.rackUnits}U · ${fmtNum(bom.modeledKW)} kW)`);
    window.dispatchEvent(new CustomEvent('odc:dot-architect-result', { detail: result }));
    return result;
  }

  function present001BProposal(reply) {
    if (pendingPlan) cancelPending(false);
    const proposal = reply.proposal;
    const snap = studio.getSnapshot();
    const sim = applyHallProposal(hallScene, proposal, {
      baseProject: snap.project,
      activeRackId,
      heightsByKey
    });

    if (sim.previewSlots?.length) {
      studio.setPreviewList(sim.previewSlots);
    }

    const pt = proposal.preview_totals || {};
    const actionCounts = new Map();
    for (const a of proposal.actions || []) {
      actionCounts.set(a.action, (actionCounts.get(a.action) || 0) + 1);
    }

    const statusBadge = el('span', {
      class: sim.ok ? 'da-badge da-badge-preview' : 'da-badge da-badge-err'
    }, sim.ok ? `PREVIEW · REV ${proposal.base_revision}→${proposal.base_revision + 1}` : 'BLOCKED');

    const actionChips = el('div', { class: 'da-action-list' },
      [...actionCounts.entries()].map(([name, count]) =>
        el('code', { class: 'da-act-chip' }, count > 1 ? `${name} ×${count}` : name)
      )
    );

    const diffRow = el('div', { class: 'da-diff-strip' },
      el('span', {}, `Racks: ${pt.racks ?? sim.hall?.racks.length ?? 0} · Items: ${pt.items ?? 0}`),
      el('span', {}, `Space: ${pt.u_used ?? 0}/${pt.u_total ?? 42}U`),
      el('span', {}, `IT Profile: ${fmtNum(pt.it_kw_profile ?? 0)} kW`),
      el('span', {}, `Links: ${pt.links ?? 0} · SKUs: ${pt.verified_sku_items ?? 0}`)
    );

    const diagNodes = [];
    if (!sim.ok && sim.errors?.length) {
      diagNodes.push(el('ul', { class: 'da-diag da-diag-err', role: 'alert' },
        sim.errors.map(err => el('li', {}, el('strong', {}, err.code + ': '), err.message))
      ));
    } else {
      const cduNote = pt.cdu_capacity_kw_known ? ` · Known CDU rating: ${pt.cdu_capacity_kw_known} kW` : '';
      diagNodes.push(el('p', { class: 'da-diag-ok' },
        `Verified 001B proposal (${proposal.proposal_id})${cduNote}. ${pt.basis || 'Preview only until confirmed.'}`
      ));
    }

    const confirmBtn = el('button', {
      type: 'button',
      class: 'da-btn-confirm',
      disabled: !sim.ok,
      dataset: { planAction: 'confirm' },
      onClick: () => confirmPending()
    }, sim.ok ? 'Confirm & Assemble' : 'Blocked by Validation');

    const cancelBtn = el('button', {
      type: 'button',
      class: 'da-btn-cancel',
      dataset: { planAction: 'cancel' },
      onClick: () => cancelPending(true)
    }, 'Cancel');

    const cardEl = el('section', {
      class: `da-card da-plan-card ${sim.ok ? 'is-valid' : 'is-blocked'}`,
      'aria-label': `Proposed 001B plan ${proposal.proposal_id}`,
      dataset: { planId: proposal.proposal_id, contract: '001b', valid: String(sim.ok) }
    },
      el('div', { class: 'da-card-head' }, el('strong', {}, `001B Hall Proposal · ${proposal.proposal_id}`), statusBadge),
      actionChips,
      diffRow,
      ...diagNodes,
      el('div', { class: 'da-plan-actions' }, confirmBtn, cancelBtn)
    );

    thread.append(cardEl);
    scrollThread();

    pendingPlan = {
      is001B: true,
      planId: proposal.proposal_id,
      title: `001B Proposal ${proposal.proposal_id}`,
      proposal,
      simulation: sim,
      cardEl,
      confirmBtn,
      cancelBtn,
      statusBadge
    };
    lastActionResult = makeActionResult({ planId: proposal.proposal_id, status: sim.ok ? 'previewed' : 'rejected', sim, snapshot: snap, serverReply: reply });
    return lastActionResult;
  }

  function presentLocalPlan(plan) {
    if (pendingPlan) cancelPending(false);

    const snap = studio.getSnapshot();
    const sim = simulatePlan(snap.project, plan.actions, {
      view: snap.view,
      mode: snap.mode,
      selectedId: snap.selected,
      rotations: snap.rotations
    });

    if (plan.actions.length === 1 && plan.actions[0]?.type === 'undo') {
      const ok = studio.undo();
      if (ok) restoreHallUndo();
      const after = studio.getSnapshot();
      syncTelemetry(after);
      const res = makeActionResult({ planId: plan.planId, status: ok ? 'undone' : 'rejected', sim, snapshot: after });
      lastActionResult = res;
      if (ok) renderBomCard(res.bom, res, 'Undo Complete · Restored Rack BOM');
      else appendMessage('assistant', 'Nothing to undo in Rack Studio history yet.');
      return res;
    }
    if (plan.actions.length === 1 && plan.actions[0]?.type === 'redo') {
      const ok = studio.redo();
      if (ok) restoreHallRedo();
      const after = studio.getSnapshot();
      syncTelemetry(after);
      const res = makeActionResult({ planId: plan.planId, status: ok ? 'redone' : 'rejected', sim, snapshot: after });
      lastActionResult = res;
      if (ok) renderBomCard(res.bom, res, 'Redo Complete · Restored Rack BOM');
      else appendMessage('assistant', 'Nothing to redo in Rack Studio history yet.');
      return res;
    }

    const searchHits = sim.actionResults.find(r => r.type === 'search_assets' || r.type === 'list_assets');
    if (searchHits?.assets?.length) renderCatalogResults(searchHits.assets);

    const needsConfirm = plan.requireConfirm !== false && (sim.mutatesScene || !sim.ok);
    if (!needsConfirm && sim.ok) {
      if (sim.viewportOps.length) studio.applyViewportOps(sim.viewportOps);
      const after = studio.getSnapshot();
      syncTelemetry(after);
      const res = makeActionResult({ planId: plan.planId, status: 'applied', sim, snapshot: after });
      lastActionResult = res;
      renderBomCard(res.bom, res, plan.title || 'Live Scene Result & BOM');
      return res;
    }

    if (sim.previewSlots.length) studio.setPreviewList(sim.previewSlots);

    const statusBadge = el('span', {
      class: sim.ok ? 'da-badge da-badge-preview' : 'da-badge da-badge-err'
    }, sim.ok ? 'PREVIEW · READY' : `BLOCKED · ${sim.validation.errors.length} ERROR${sim.validation.errors.length === 1 ? '' : 'S'}`);

    const actionChips = el('div', { class: 'da-action-list' },
      plan.actions.map(a => el('code', { class: 'da-act-chip' }, a.type))
    );

    const diffRow = el('div', { class: 'da-diff-strip' },
      el('span', {}, `Space ${fmtSigned(sim.diff.deltaU, 'U')}`),
      el('span', {}, `Power ${fmtSigned(sim.diff.deltaKW, 'kW')}`),
      el('span', {}, `Cooling ${fmtSigned(sim.diff.deltaCoolingKW, 'kW')}`),
      el('span', {}, `Mass ${fmtSigned(sim.diff.deltaKg, 'kg')}`)
    );

    const diagNodes = [];
    if (sim.validation.errors.length) {
      diagNodes.push(el('ul', { class: 'da-diag da-diag-err', role: 'alert' },
        sim.validation.errors.map(err => el('li', {}, el('strong', {}, err.code + ': '), err.message))
      ));
    }
    if (sim.validation.warnings.length) {
      diagNodes.push(el('ul', { class: 'da-diag da-diag-warn' },
        sim.validation.warnings.map(w => el('li', {}, el('strong', {}, w.code + ': '), w.message))
      ));
    }
    if (sim.ok && !sim.validation.warnings.length) {
      diagNodes.push(el('p', { class: 'da-diag-ok' },
        `Validated: U-slots, 19″ dimensions, power budget (${fmtNum(sim.bom.modeledKW)}/${sim.bom.powerLimitKW} kW), cooling (${fmtNum(sim.bom.coolingKW)} kW), and catalog compatibility passed.`
      ));
    }

    const confirmBtn = el('button', {
      type: 'button',
      class: 'da-btn-confirm',
      disabled: !sim.ok,
      dataset: { planAction: 'confirm' },
      onClick: () => confirmPending()
    }, sim.ok ? 'Confirm & Assemble' : 'Blocked by Validation');

    const cancelBtn = el('button', {
      type: 'button',
      class: 'da-btn-cancel',
      dataset: { planAction: 'cancel' },
      onClick: () => cancelPending(true)
    }, 'Cancel');

    const cardEl = el('section', {
      class: `da-card da-plan-card ${sim.ok ? 'is-valid' : 'is-blocked'}`,
      'aria-label': `Proposed plan: ${plan.title}`,
      dataset: { planId: plan.planId, contract: '001a-mock', valid: String(sim.ok) }
    },
      el('div', { class: 'da-card-head' }, el('strong', {}, plan.title), statusBadge),
      actionChips,
      diffRow,
      ...diagNodes,
      el('div', { class: 'da-plan-actions' }, confirmBtn, cancelBtn)
    );

    thread.append(cardEl);
    scrollThread();

    pendingPlan = { is001B: false, planId: plan.planId, title: plan.title, actions: plan.actions, simulation: sim, cardEl, confirmBtn, cancelBtn, statusBadge };
    lastActionResult = makeActionResult({ planId: plan.planId, status: sim.ok ? 'previewed' : 'rejected', sim, snapshot: snap });
    return lastActionResult;
  }

  async function runPrompt(rawPrompt) {
    const prompt = String(rawPrompt || '').trim();
    if (!prompt) return null;
    if (streaming) streamAbort?.abort();
    if (!openState) setOpen(true);

    // Sync any manual Rack Studio changes into hallScene before sending
    const snap = studio.getSnapshot();
    hallScene = syncRackProjectToHall(snap.project, hallScene, activeRackId);
    if (!snap.project.items.length && hallScene.racks.length === 1 && !hallScene.racks[0].items.length) {
      // Allow 001B to cleanly create_rack at row 1 bay 1 on an empty cabinet
      hallScene = emptyHallScene(hallScene.revision);
    }

    turnCounter++;
    appendMessage('user', prompt);
    input.value = '';
    voice.stop();

    // Client-side undo/redo works cleanly in BOTH local mock and 001B modes!
    if (provider.kind === 'architect_001b' && /^\s*undo\b/i.test(prompt)) {
      return presentLocalPlan({ planId: 'client-undo', title: 'Undo', requireConfirm: false, actions: [{ type: 'undo' }] });
    }
    if (provider.kind === 'architect_001b' && /^\s*redo\b/i.test(prompt)) {
      return presentLocalPlan({ planId: 'client-redo', title: 'Redo', requireConfirm: false, actions: [{ type: 'redo' }] });
    }

    // Offline multi-rack row + 3D interconnect showcase using exact 001B proposal schema
    if (provider.kind !== 'architect_001b' && /\b(replicate|4-rack|four rack|pod row|multi-rack)\b/i.test(prompt)) {
      const baseRev = hallScene.revision;
      const actions = [];
      for (const existing of hallScene.racks) {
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
      const reply = {
        v: 1,
        status: 'proposed',
        request_id: 'mock-row-4',
        message: 'Proposed a 4-rack liquid-cooled AI training row (R1–R4 in Row 1, Bays 1–4) with 27 color-coded fiber, copper, coolant, and power links including inter-rack overhead fabric trunks. Confirm to render the full 3D row and switch between racks.',
        proposal: {
          proposal_id: 'mock-4rack-row',
          base_revision: baseRev,
          actions,
          preview_totals: { racks: 4, items: 44, u_used: 156, u_total: 168, it_kw_profile: 142.8, links: 27, verified_sku_items: 12, cdu_capacity_kw_known: 800, basis: 'Local mock preview using 001B multi-rack primitive schema.' }
        }
      };
      appendMessage('assistant', reply.message);
      if (voice.isEnabled()) voice.speakReply(reply.message);
      return present001BProposal(reply);
    }

    // A new message abandons any unanswered proposal cleanly (per 001B spec)
    if (pendingPlan) cancelPending(false);

    const sceneContext = buildSceneContext(snap.project, {
      hall: hallScene,
      view: snap.view,
      mode: snap.mode,
      selectedId: snap.selected,
      rotations: snap.rotations,
      canUndo: snap.canUndo,
      canRedo: snap.canRedo,
      undoDepth: snap.undoDepth,
      redoDepth: snap.redoDepth,
      assetsLoaded: snap.metrics
        ? { realGlbCount: snap.metrics.realGlbCount, uniqueGlbUrls: snap.metrics.uniqueGlbUrls }
        : { realGlbCount: 0, uniqueGlbUrls: [] }
    });

    streaming = true;
    streamAbort = new AbortController();
    container.dataset.streamState = 'streaming';
    sendBtn.disabled = true;
    stopStreamBtn.hidden = false;

    const msg = appendMessage('assistant', '');
    msg.card.classList.add('is-streaming');
    let fullText = '';
    let proposedPlan = null;
    let serverEnvelope = null;

    try {
      const stream = provider.streamTurn({
        sessionId,
        session: serverSession,
        turn: turnCounter,
        prompt,
        sceneContext,
        hallScene,
        lastActionResult,
        signal: streamAbort.signal
      });
      for await (const ev of stream) {
        if (ev.event === 'text_delta' && typeof ev.text === 'string') {
          fullText += ev.text;
          msg.body.textContent = fullText;
          scrollThread();
        } else if (ev.event === 'plan' && Array.isArray(ev.actions)) {
          proposedPlan = ev;
        } else if (ev.event === 'server_reply') {
          serverEnvelope = ev;
        } else if (ev.event === 'error') {
          throw new Error(ev.message || 'Architect stream error.');
        }
      }
      msg.card.classList.remove('is-streaming');

      // Handle DOT-ARCHITECT-001B JSON reply
      if (serverEnvelope) {
        const { httpStatus, reply } = serverEnvelope;
        if (reply?.session) serverSession = reply.session;
        if (!fullText && !reply?.message) {
          msg.card.remove();
        }
        if (reply?.citations?.length) {
          renderCitationsCard(reply.citations);
        }
        if (reply?.validation_errors?.length) {
          thread.append(el('ul', { class: 'da-diag da-diag-warn' },
            reply.validation_errors.map(e => el('li', {}, el('strong', {}, `${e.code}: `), e.message))
          ));
          scrollThread();
        }
        if (voice.isEnabled() && (reply?.speech?.text || fullText)) {
          voice.speakReply(reply?.speech?.text || fullText, reply?.speech?.lang || null);
        }
        if (httpStatus >= 400 || reply?.fallback === 'guided' || ['refused', 'unauthorized', 'disabled', 'unavailable', 'busy', 'limit', 'budget', 'stale', 'invalid'].includes(reply?.status)) {
          renderFallbackNotice(reply?.status, reply, httpStatus);
          lastActionResult = makeActionResult({ planId: reply?.request_id || `http-${httpStatus}`, status: reply?.status || 'error', sim: null, snapshot: snap, serverReply: reply });
          return lastActionResult;
        }
        if (reply?.status === 'proposed' && reply.proposal) {
          return present001BProposal(reply);
        }
        lastActionResult = makeActionResult({ planId: reply?.request_id || `turn-${turnCounter}`, status: reply?.status || 'ok', sim: null, snapshot: snap, serverReply: reply });
        return lastActionResult;
      }

      // Handle local mock plan
      if (fullText && voice.isEnabled()) {
        voice.speakReply(fullText);
      }
      if (proposedPlan) {
        return presentLocalPlan(proposedPlan);
      }
      return lastActionResult;
    } catch (err) {
      msg.card.classList.remove('is-streaming');
      if (err?.name === 'AbortError') {
        msg.body.textContent = (fullText || 'Response') + ' [stopped]';
      } else {
        msg.body.textContent = `Could not complete request: ${err?.message || 'Unknown error'}. Your 3D rack is unchanged.`;
      }
      return null;
    } finally {
      streaming = false;
      streamAbort = null;
      container.dataset.streamState = 'idle';
      sendBtn.disabled = false;
      stopStreamBtn.hidden = true;
    }
  }

  async function connect001B({ baseUrl = '', token = '', consent = false } = {}) {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) {
      connStatus.textContent = 'Enter a private preview bearer token first.';
      return { ok: false, status: 'missing_token' };
    }
    if (!consent) {
      connStatus.textContent = 'Check the cloud disclosure consent box before connecting.';
      return { ok: false, status: 'missing_consent' };
    }
    runtimeToken = cleanToken;
    cloudConsent = true;
    const nextProvider = createArchitect001BProvider({
      baseUrl,
      getToken: () => runtimeToken,
      getConsent: () => cloudConsent
    });
    connStatus.textContent = 'Checking /api/dot/architect/capabilities…';
    try {
      const { httpStatus, data } = await nextProvider.fetchCapabilities();
      if (httpStatus !== 200 || data?.status !== 'ok') {
        runtimeToken = '';
        cloudConsent = false;
        connStatus.textContent = `Connection rejected (HTTP ${httpStatus}: ${data?.status || 'error'}). Remaining in offline local mock mode.`;
        renderFallbackNotice(data?.status, data, httpStatus);
        return { ok: false, httpStatus, data };
      }
      provider = nextProvider;
      serverSession = null;
      const snap = studio.getSnapshot();
      hallScene = snap.project.items.length ? syncRackProjectToHall(snap.project, emptyHallScene(0), activeRackId) : emptyHallScene(0);
      renderHallSwitcher();
      if (data.limits?.message_chars) input.maxLength = data.limits.message_chars;
      providerPill.textContent = `001B · ${data.model || 'CONNECTED'}`;
      privacyBadge.textContent = '001B LIVE';
      privacyText.textContent = `Connected to ${data.model || 'DOT-ARCHITECT-001B'} (consented private preview). Message, hall summary, and last 3 exchanges are sent; audio remains local-only.`;
      connStatus.textContent = `Connected (${data.model}; max ${data.limits?.message_chars || 900} chars, ${data.limits?.racks || 128} racks, ${data.limits?.links || 1000} links).`;
      connDrawer.hidden = true;
      providerPill.setAttribute('aria-expanded', 'false');
      appendMessage('assistant', `Connected to DOT-ARCHITECT-001B (${data.model}). Proposals require preview and confirmation; audio stays browser-local.`);
      return { ok: true, httpStatus, capabilities: data };
    } catch (err) {
      runtimeToken = '';
      cloudConsent = false;
      connStatus.textContent = `Could not reach endpoint: ${err?.message || 'network error'}. Remaining in local mock mode.`;
      return { ok: false, error: err?.message || 'network error' };
    }
  }

  function disconnect001B(note = 'Switched back to Offline Local Mock mode.') {
    runtimeToken = '';
    cloudConsent = false;
    serverSession = null;
    tokenInput.value = '';
    consentCheckbox.checked = false;
    provider = createMockClaudeProvider();
    input.maxLength = BUDGETS.maxPromptChars;
    providerPill.textContent = 'LOCAL MOCK · 001B';
    privacyBadge.textContent = 'PRIVATE';
    privacyText.textContent = 'Local mock active: no prompts, rack layouts, or audio leave your browser. Click the mode pill above to connect /api/dot/architect with explicit consent.';
    connStatus.textContent = note;
    connDrawer.hidden = true;
    providerPill.setAttribute('aria-expanded', 'false');
  }

  // Event bindings
  providerPill.addEventListener('click', () => {
    const show = connDrawer.hidden;
    connDrawer.hidden = !show;
    providerPill.setAttribute('aria-expanded', String(show));
  });
  connectBtn.addEventListener('click', () => {
    connect001B({
      baseUrl: endpointInput.value,
      token: tokenInput.value,
      consent: consentCheckbox.checked
    });
  });
  disconnectBtn.addEventListener('click', () => disconnect001B());
  form.addEventListener('submit', e => {
    e.preventDefault();
    runPrompt(input.value);
  });
  stopStreamBtn.addEventListener('click', () => streamAbort?.abort());
  closeBtn.addEventListener('click', () => setOpen(false));
  undoBtn.addEventListener('click', () => {
    if (studio.undo()) {
      restoreHallUndo();
      const snap = studio.getSnapshot();
      syncTelemetry(snap);
      const res = makeActionResult({ planId: 'ui-undo', status: 'undone', sim: null, snapshot: snap });
      lastActionResult = res;
      appendMessage('assistant', `Undid last rack change (${res.bom.totalU}/${res.bom.rackUnits}U · ${fmtNum(res.bom.modeledKW)} kW).`);
    }
  });
  redoBtn.addEventListener('click', () => {
    if (studio.redo()) {
      restoreHallRedo();
      const snap = studio.getSnapshot();
      syncTelemetry(snap);
      const res = makeActionResult({ planId: 'ui-redo', status: 'redone', sim: null, snapshot: snap });
      lastActionResult = res;
      appendMessage('assistant', `Redid rack change (${res.bom.totalU}/${res.bom.rackUnits}U · ${fmtNum(res.bom.modeledKW)} kW).`);
    }
  });

  appendMessage(
    'assistant',
    'Ready to build live in 3D using real ODC Matrix GLB assets. Works offline with Local Mock or connects to DOT-ARCHITECT-001B (/api/dot/architect) with preview/confirm, verified citations, Undo/Redo, and local-only voice.'
  );

  setOpen(openState);

  return {
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!openState),
    isOpen: () => openState,
    runPrompt,
    confirmPending,
    cancelPending,
    connect001B,
    disconnect001B,
    selectHallRack,
    getHallScene: () => serializeHallScene(hallScene),
    getServerSession: () => serverSession,
    hasPendingPlan: () => Boolean(pendingPlan),
    getLastActionResult: () => lastActionResult,
    getLastBOM: () => lastAppliedBom,
    getVoiceController: () => voice,
    setProvider(nextProvider) {
      if (!nextProvider || typeof nextProvider.streamTurn !== 'function') {
        throw new Error('Provider must implement async generator streamTurn().');
      }
      provider = nextProvider;
      providerPill.textContent = nextProvider.label || nextProvider.id || 'CUSTOM PROVIDER';
    },
    getProtocolContract: () => ({
      protocol: PROTOCOL_VERSION,
      serverContractVersion: SERVER_CONTRACT_VERSION,
      catalogVersion: CATALOG_VERSION,
      allowedClientActions: [...ALLOWED_ACTIONS],
      allowed001BActions: [...HALL_ACTIONS],
      budgets: { ...BUDGETS },
      sample001BRequest: build001BMessagePayload({
        session: serverSession,
        message: 'Build a 42U AI rack with catalog-compatible GPUs, storage, network and cooling',
        scene: hallScene
      })
    })
  };
}
