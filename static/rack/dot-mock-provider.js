// Deterministic Local Mock Provider + Wire-Compatible DOT-ARCHITECT-001B Server Client.
// Zero paid API calls, zero committed secrets/tokens, zero external traffic in default mock mode.

import {
  PROTOCOL_VERSION,
  SERVER_CONTRACT_VERSION,
  ALLOWED_ACTIONS,
  BUDGETS,
  serializeHallScene
} from './dot-protocol.js';
import { CATALOG_VERSION } from './dot-assets.js';

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function chooseScenario(prompt, sceneContext) {
  const q = String(prompt || '').trim().toLowerCase();

  if (/\bundo\b/.test(q)) {
    return {
      planId: 'mock-undo',
      title: 'Undo last rack modification',
      requireConfirm: false,
      text: 'Reverting the previous rack change through Rack Studio history so your layout, power draw, cooling margin, and BOM return to the prior state.',
      actions: [{ type: 'undo' }]
    };
  }
  if (/\bredo\b/.test(q)) {
    return {
      planId: 'mock-redo',
      title: 'Redo rack modification',
      requireConfirm: false,
      text: 'Re-applying the undone rack modification and restoring its equipment layout and BOM.',
      actions: [{ type: 'redo' }]
    };
  }

  if (/\b(overload|invalid|4th gpu|fourth gpu|collision|exceed|stress|test validation)\b/.test(q)) {
    return {
      planId: 'mock-validation-test',
      title: 'Validation test: add conflicting 4th 8U GPU node at U27',
      requireConfirm: true,
      text: 'Testing the engineering validator by proposing an 8U Accelerator Node (10.2 kW) into occupied slot U27. The client bridge will reject the slot collision before mutating the 3D scene.',
      actions: [
        { type: 'add_device', params: { skuId: 'odc-gpu-8u-hgx', u: 27 } }
      ]
    };
  }

  if (/\b(search|list|catalog|assets|bom|bill of materials|inventory)\b/.test(q) && !/\b(build|create|assemble|populate)\b/.test(q)) {
    const query = /cool|cdu|liquid/.test(q) ? 'cooling' : /gpu|ai/.test(q) ? 'gpu' : /net|switch|fiber/.test(q) ? 'network' : '';
    return {
      planId: 'mock-catalog-bom',
      title: 'Search ODC real GLB catalog & compute live BOM',
      requireConfirm: false,
      text: 'Querying the verified ODC Matrix 3D asset registry and compiling the current live Bill of Materials, power load, cooling margin, and equipment mass from the active scene.',
      actions: [
        { type: 'search_assets', params: { query, rackMountableOnly: true, limit: 12 } },
        { type: 'get_bom' }
      ]
    };
  }

  if (/\b(modify|move|add host|add backup|ups|rotate|focus|follow-up|upgrade|reconfigure|rear|cdu)\b/.test(q)) {
    const objs = sceneContext?.objects || [];
    const srv = objs.find(o => o.type === 'server');
    const cdu = objs.find(o => o.type === 'cdu');
    const actions = [];
    let summary;

    if (srv && srv.u === 35 && !objs.some(o => o.u === 37 || o.u === 38)) {
      actions.push(
        { type: 'move_object', params: { id: srv.id, to_u: 37 } },
        { type: 'add_device', params: { skuId: 'odc-srv-2u-epyc', u: 35 } }
      );
      if (cdu) {
        actions.push(
          { type: 'select_object', params: { id: cdu.id } },
          { type: 'rotate_object', params: { target: 'rack', degrees: -32 } },
          { type: 'focus_camera', params: { id: cdu.id, view: 'angle', zoom: 1.45 } }
        );
      } else {
        actions.push({ type: 'rotate_object', params: { target: 'rack', degrees: -32 } });
      }
      summary = 'Proposed follow-up modification: relocate the primary 2U CPU host server from U35–36 up to U37–38, install a redundant 2U CPU host server at U35–36 (+0.96 kW modeled at 80%), orbit the cabinet -32°, and focus the camera on the 4U Coolant Distribution Unit to inspect thermal headroom. Review the diff and click Confirm to animate.';
    } else if (!objs.some(o => o.type === 'ups') && (sceneContext?.rack?.freeU ?? 0) >= 3) {
      actions.push(
        { type: 'add_device', params: { skuId: 'odc-pwr-3u-ups', u: 'auto' } },
        { type: 'rotate_object', params: { target: 'rack', degrees: 28 } },
        { type: 'focus_camera', params: { type: 'ups', view: 'angle', zoom: 1.35 } }
      );
      summary = 'Proposed follow-up modification: install a 3U Battery Backup UPS in the lowest open 3U bay (+0.15 kW standby, +72 kg) and focus the camera on the new power bay. Review and click Confirm to animate placement.';
    } else {
      const target = cdu || objs[0];
      if (target) {
        actions.push(
          { type: 'select_object', params: { id: target.id } },
          { type: 'rotate_object', params: { target: 'rack', degrees: 155 } },
          { type: 'focus_camera', params: { id: target.id, view: 'rear', zoom: 1.35 } }
        );
      } else {
        actions.push({ type: 'set_view_mode', params: { view: 'rear', mode: 'real' } });
      }
      summary = 'Focusing the 3D camera on the rear service aisle and selecting the active cooling/infrastructure unit for cabling and manifold inspection.';
    }

    return {
      planId: 'mock-followup-modify',
      title: 'Follow-up modification: Dual-host HA + CDU focus',
      requireConfirm: actions.some(a => ['move_object', 'add_device', 'remove_object'].includes(a.type)),
      text: summary,
      actions
    };
  }

  return {
    planId: 'mock-42u-ai-rack',
    title: '42U Liquid-Cooled AI Training Rack (Catalog Verified)',
    requireConfirm: true,
    text: 'I designed a catalog-compatible 42U AI training rack balanced for bottom-heavy structural mass, 50 kW electrical budget, and direct liquid cooling. Bottom slots anchor a 2U Metered PDU (U1–2) and a 4U Coolant Distribution Unit (U3–6, adding 35 kW liquid capacity for 53 kW total cooling). Above that sits a 4U NVMe All-Flash Array (U7–10), three 8U AI Accelerator Nodes (U11–18, U19–26, U27–34), a 2U CPU Host Server (U35–36), dual 1U 400G Fabric Switches (U39–40), a 1U Fiber Optical Panel (U41), and a 1U Blanking Panel (U42). Every slot uses a real ODC Matrix GLB mesh. Review the preview highlights and BOM below, then click Confirm & Assemble to animate installation.',
    actions: [
      { type: 'search_assets', params: { query: 'gpu storage switch cdu', rackMountableOnly: true, limit: 9 } },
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
      },
      { type: 'select_object', params: { type: 'gpu', ordinal: 2 } },
      { type: 'focus_camera', params: { view: 'angle', zoom: 1.04 } }
    ]
  };
}

export async function* revealTextProgressively(text, { chunkDelayMs = 18, targetDurationMs = 380, signal } = {}) {
  const words = String(text || '').split(/(\s+)/);
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let idx = 0;
  const minStep = 10;
  while (idx < words.length) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
    const targetIdx = targetDurationMs > 0
      ? Math.ceil(((elapsed + chunkDelayMs) / targetDurationMs) * words.length)
      : words.length;
    const end = Math.min(words.length, Math.max(idx + minStep, targetIdx));
    yield words.slice(idx, end).join('');
    idx = end;
    if (idx < words.length && chunkDelayMs > 0) await delay(chunkDelayMs, signal);
  }
}

export function createMockClaudeProvider({ chunkDelayMs = 20, targetDurationMs = 420 } = {}) {
  return {
    id: 'mock-claude-v1',
    kind: 'local_mock',
    label: 'Local Mock · Offline',
    isRemote: false,
    async *streamTurn({ prompt, sceneContext, signal }) {
      const scenario = chooseScenario(prompt, sceneContext);
      for await (const chunk of revealTextProgressively(scenario.text, { chunkDelayMs, targetDurationMs, signal })) {
        yield { event: 'text_delta', text: chunk };
      }
      yield {
        event: 'plan',
        planId: scenario.planId,
        title: scenario.title,
        requireConfirm: scenario.requireConfirm,
        actions: scenario.actions
      };
      yield {
        event: 'done',
        usage: { inputTokens: 0, outputTokens: 0, model: 'deterministic-mock-v1' }
      };
    }
  };
}

// =============================================================================
// Exact DOT-ARCHITECT-001B Server Wire Payload Builders & HTTP Client
// Matches intelligence/architect/asgi.py + service.py + scene.py v1 verbatim:
//   GET  /api/dot/architect/capabilities
//   POST /api/dot/architect  (type: "message" | "action_result", exact keys)
// =============================================================================

export function build001BMessagePayload({ session = null, message, scene, maxChars = 900 }) {
  return {
    v: SERVER_CONTRACT_VERSION,
    type: 'message',
    session: session || null,
    message: String(message || '').replace(/\x00/g, '').trim().slice(0, maxChars),
    scene: serializeHallScene(scene),
    consent: { cloud: true }
  };
}

export function build001BActionResultPayload({ session, proposalId, outcome, scene }) {
  return {
    v: SERVER_CONTRACT_VERSION,
    type: 'action_result',
    session,
    proposal_id: proposalId,
    outcome,
    scene: serializeHallScene(scene)
  };
}

// Back-compat helper exposing full combined contract metadata
export function buildBackendRequestPayload({ session = null, prompt, hallScene }) {
  return build001BMessagePayload({ session, message: prompt, scene: hallScene });
}

function normalizeEndpointBase(baseUrl) {
  const clean = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!clean || clean === '/api/dot/architect') return '';
  if (clean.endsWith('/api/dot/architect')) return clean.slice(0, -'/api/dot/architect'.length);
  return clean;
}

export function createArchitect001BProvider({ baseUrl = '', getToken, getConsent, fetchImpl = null } = {}) {
  const base = normalizeEndpointBase(baseUrl);
  const doFetch = fetchImpl || ((...args) => globalThis.fetch(...args));
  let capabilities = null;

  function authHeader() {
    const token = typeof getToken === 'function' ? String(getToken() || '').trim() : '';
    if (!token) throw new Error('Private preview token is required before connecting to /api/dot/architect.');
    return 'Bearer ' + token;
  }

  async function parseJsonSafe(res) {
    const text = await res.text();
    if (text.length > BUDGETS.maxResponseBytes) {
      throw new Error('Architect response exceeded client byte budget.');
    }
    try {
      return JSON.parse(text);
    } catch {
      return { v: 1, status: 'unavailable', message: `Unexpected non-JSON response (HTTP ${res.status}).`, fallback: 'guided' };
    }
  }

  async function fetchCapabilities({ signal } = {}) {
    const res = await doFetch(`${base}/api/dot/architect/capabilities`, {
      method: 'GET',
      credentials: 'omit',
      headers: { Authorization: authHeader() },
      signal
    });
    const data = await parseJsonSafe(res);
    if (res.ok && data?.status === 'ok') {
      capabilities = data;
    }
    return { httpStatus: res.status, data };
  }

  async function sendMessage({ session = null, message, scene, signal } = {}) {
    if (typeof getConsent !== 'function' || !getConsent()) {
      throw new Error('Explicit cloud consent is required before sending messages to /api/dot/architect.');
    }
    const maxChars = capabilities?.limits?.message_chars || BUDGETS.maxPromptChars;
    const payload = build001BMessagePayload({ session, message, scene, maxChars });
    const body = JSON.stringify(payload);
    if (new TextEncoder().encode(body).byteLength > BUDGETS.maxRequestBytes) {
      throw new Error('Request exceeds 128 KiB contract body limit.');
    }
    const res = await doFetch(`${base}/api/dot/architect`, {
      method: 'POST',
      credentials: 'omit',
      headers: {
        Authorization: authHeader(),
        'Content-Type': 'application/json'
      },
      body,
      signal
    });
    const reply = await parseJsonSafe(res);
    return { httpStatus: res.status, reply };
  }

  async function sendActionResult({ session, proposalId, outcome, scene, signal } = {}) {
    const payload = build001BActionResultPayload({ session, proposalId, outcome, scene });
    const body = JSON.stringify(payload);
    if (new TextEncoder().encode(body).byteLength > BUDGETS.maxRequestBytes) {
      throw new Error('Action result exceeds 128 KiB contract body limit.');
    }
    const res = await doFetch(`${base}/api/dot/architect`, {
      method: 'POST',
      credentials: 'omit',
      headers: {
        Authorization: authHeader(),
        'Content-Type': 'application/json'
      },
      body,
      signal
    });
    const reply = await parseJsonSafe(res);
    return { httpStatus: res.status, reply };
  }

  return {
    id: 'dot-architect-001b',
    kind: 'architect_001b',
    label: capabilities?.model ? `001B · ${capabilities.model}` : '001B · /api/dot/architect',
    isRemote: true,
    getCapabilities: () => capabilities,
    fetchCapabilities,
    sendMessage,
    sendActionResult,
    // Expose same progressive streaming generator interface for UI parity
    async *streamTurn({ session, prompt, hallScene, signal }) {
      const { httpStatus, reply } = await sendMessage({ session, message: prompt, scene: hallScene, signal });
      if (reply?.message) {
        for await (const chunk of revealTextProgressively(reply.message, { chunkDelayMs: 14, targetDurationMs: 280, signal })) {
          yield { event: 'text_delta', text: chunk };
        }
      }
      yield { event: 'server_reply', httpStatus, reply };
      yield { event: 'done', usage: null };
    }
  };
}

export const CONTRACT_METADATA = Object.freeze({
  clientProtocol: PROTOCOL_VERSION,
  serverContractVersion: SERVER_CONTRACT_VERSION,
  catalogVersion: CATALOG_VERSION,
  allowedClientActions: [...ALLOWED_ACTIONS]
});
