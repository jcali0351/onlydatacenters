// GAME-TECH-RACE-005 — Isolated Component-by-Component Assembly Workbench UI & Measured EIA-310 Kit Bridge
// Ownership: Antigravity (isolated new module only; zero edits to rampage.js, hero.js, panel.js, saves.js, or rules).
// Strict Dependency Injection:
//   - Zero duplicated game rules, economy math, credit balances, thermal/power formulas, or contract logic.
//   - Renders strictly from injected `engine.getState()` and real engine result events (`engine.subscribe`).
//   - Uses Fable KIT-001 measured 1:1 physical GLBs via cast/kit.js snap anchors with graceful legacy GLB fallback.

import {
  EIA_PROFILE,
  cloneKitPart,
  setKitCutawayVisible,
  validateKitNodeMount,
  mountKitChassisIntoRack,
  seatKitGpuInChassis,
  gpuSlotIndexToKitAnchorNumber
} from './tech-race-kit-bridge.js';
import {
  buildProgressionDashboard,
  derivePartBenefitSummary
} from './tech-race-progression.js';
import {
  createWorkbenchGamepad
} from './tech-race-gamepad.js';
import {
  buildInspectionCatalog,
  deriveCategoryOptions,
  filterCatalogRecords,
  buildPartComparison,
  CATALOG_TRUTH_NOTICE
} from './tech-race-inspect.js';
import {
  buildChallengeBoard,
  filterChallengeContracts,
  UNAVAILABLE_TEXT
} from './tech-race-contracts.js';
import {
  buildClusterWorkspace
} from './tech-race-cluster.js';

export const TECH_RACE_UI_VERSION = 'game-tech-race-010.v1';

// Verified existing repository GLB registry under cms/cast/ (origin/main 4e16762).
// Fable or the game host may inject an updated registry via options.assets without changing UI code.
export const DEFAULT_VERIFIED_ASSET_REGISTRY = Object.freeze({
  mainboard: Object.freeze({
    assetKey: 'mainboard',
    glbUrl: 'cast/mainboard.glb',
    label: 'Server Mainboard',
    fitBox: [0.42, 0.045, 0.56],
    rotY: 0,
    source: 'cms/cast/mainboard.glb'
  }),
  gpu: Object.freeze({
    assetKey: 'gpu',
    glbUrl: 'cast/gpu.glb',
    label: 'GPU Accelerator Module',
    fitBox: [0.068, 0.125, 0.29],
    rotY: Math.PI / 2,
    source: 'cms/cast/gpu.glb'
  }),
  dimm: Object.freeze({
    assetKey: 'dimm',
    glbUrl: 'cast/dimm.glb',
    label: 'DDR5 / HBM DIMM Module',
    fitBox: [0.018, 0.045, 0.145],
    rotY: 0,
    source: 'cms/cast/dimm.glb'
  }),
  psu: Object.freeze({
    assetKey: 'psu',
    glbUrl: 'cast/psu.glb',
    label: 'Redundant PSU Module',
    fitBox: [0.11, 0.088, 0.24],
    rotY: 0,
    source: 'cms/cast/psu.glb'
  }),
  ai_server: Object.freeze({
    assetKey: 'ai_server',
    glbUrl: 'cast/ai_server.glb',
    label: 'AI GPU Server Node',
    fitBox: [0.455, 0.174, 0.84],
    rotY: 0,
    source: 'cms/cast/ai_server.glb'
  }),
  server: Object.freeze({
    assetKey: 'server',
    glbUrl: 'cast/server.glb',
    label: 'Rackmount Compute Server',
    fitBox: [0.455, 0.086, 0.78],
    rotY: 0,
    source: 'cms/cast/server.glb'
  }),
  switch: Object.freeze({
    assetKey: 'switch',
    glbUrl: 'cast/switch.glb',
    label: 'Top-of-Rack Fabric Switch',
    fitBox: [0.455, 0.042, 0.56],
    rotY: 0,
    source: 'cms/cast/switch.glb'
  }),
  cdu: Object.freeze({
    assetKey: 'cdu',
    glbUrl: 'cast/cdu.glb',
    label: 'Coolant Distribution Unit',
    fitBox: [0.455, 0.174, 0.84],
    rotY: 0,
    source: 'cms/cast/cdu.glb'
  }),
  rack: Object.freeze({
    assetKey: 'rack',
    glbUrl: 'cast/rack.glb',
    label: '42U Data Center Rack',
    fitBox: [0.62, 2.02, 1.05],
    rotY: 0,
    source: 'cms/cast/rack.glb'
  }),
  site_rack: Object.freeze({
    assetKey: 'site_rack',
    glbUrl: 'cast/site-rack.glb',
    label: 'Cluster Bay Rack',
    fitBox: [0.62, 2.02, 1.05],
    rotY: 0,
    source: 'cms/cast/site-rack.glb'
  }),
  site_cdu: Object.freeze({
    assetKey: 'site_cdu',
    glbUrl: 'cast/site-cdu.glb',
    label: 'Row Coolant Distribution Unit',
    fitBox: [0.85, 2.04, 1.12],
    rotY: 0,
    source: 'cms/cast/site-cdu.glb'
  }),
  switchgear: Object.freeze({
    assetKey: 'switchgear',
    glbUrl: 'cast/dc-switchgear.glb',
    label: 'Electrical Switchgear',
    fitBox: [1.45, 2.1, 1.05],
    rotY: 0,
    source: 'cms/cast/dc-switchgear.glb'
  }),
  ups: Object.freeze({
    assetKey: 'ups',
    glbUrl: 'cast/dc-ups.glb',
    label: 'Backup UPS Cabinet',
    fitBox: [1.05, 2.02, 1.05],
    rotY: 0,
    source: 'cms/cast/dc-ups.glb'
  }),
  generator: Object.freeze({
    assetKey: 'generator',
    glbUrl: 'cast/site-generator.glb',
    label: 'Backup Generator Skid',
    fitBox: [1.9, 1.65, 1.1],
    rotY: 0,
    source: 'cms/cast/site-generator.glb'
  }),
  chiller: Object.freeze({
    assetKey: 'chiller',
    glbUrl: 'cast/dc-chiller.glb',
    label: 'Facility Chiller Unit',
    fitBox: [1.65, 1.75, 1.15],
    rotY: 0,
    source: 'cms/cast/dc-chiller.glb'
  })
});

export const TECH_RACE_UI_CONTRACT = Object.freeze({
  version: TECH_RACE_UI_VERSION,
  requiredEngineMethods: Object.freeze([
    'getState',
    'subscribe',
    'selectStage',
    'selectAssembly',
    'procurePart',
    'installPart',
    'removePart',
    'commitAssembly'
  ]),
  optionalEngineMethods: Object.freeze([
    'acceptContract',
    'setClusterConnected',
    'resetAssembly'
  ]),
  emittedEventTypes: Object.freeze([
    'state',
    'part_procured',
    'part_installed',
    'part_removed',
    'assembly_committed',
    'contract_updated',
    'action_rejected'
  ]),
  stages: Object.freeze(['chassis_4u', 'rack_42u', 'cluster_row']),
  assetRegistryKeys: Object.freeze(Object.keys(DEFAULT_VERIFIED_ASSET_REGISTRY))
});

const STAGE_META = Object.freeze({
  chassis_4u: { label: '4U Chassis', short: '4U Server', subtitle: 'Component-by-component server assembly' },
  rack_42u: { label: '42U Rack', short: '42U Rack', subtitle: 'Unit-by-unit EIA-310 rack integration' },
  cluster_row: { label: 'Cluster Row', short: 'Cluster', subtitle: 'Multi-rack pod & facility plant layout' }
});

const U_HEIGHT_M = 0.04445; // Exact EIA-310 1U = 44.45 mm

export function validateEngineAdapter(engine) {
  const errors = [];
  if (!engine || typeof engine !== 'object') {
    return { ok: false, errors: ['Missing required `engine` adapter object.'] };
  }
  for (const method of TECH_RACE_UI_CONTRACT.requiredEngineMethods) {
    if (typeof engine[method] !== 'function') {
      errors.push(`Engine adapter missing required method: ${method}()`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function validateAssetRegistry(registry) {
  const errors = [];
  if (!registry || typeof registry !== 'object') {
    return { ok: false, errors: ['Asset registry must be a plain object keyed by assetKey.'] };
  }
  for (const [key, entry] of Object.entries(registry)) {
    if (!entry || typeof entry !== 'object') {
      errors.push(`Asset '${key}' must be an object.`);
      continue;
    }
    if (typeof entry.glbUrl !== 'string' || !entry.glbUrl.endsWith('.glb') || /^(javascript:|data:)/i.test(entry.glbUrl)) {
      errors.push(`Asset '${key}' has invalid glbUrl: ${String(entry.glbUrl)}`);
    }
    if (!Array.isArray(entry.fitBox) || entry.fitBox.length !== 3 || entry.fitBox.some(n => !Number.isFinite(n) || n <= 0)) {
      errors.push(`Asset '${key}' must specify positive numeric fitBox [w, h, d].`);
    }
  }
  return { ok: errors.length === 0, errors };
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = String(v);
    else if (k === 'dataset' && typeof v === 'object') {
      for (const [dk, dv] of Object.entries(v)) {
        if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
      }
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

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function resolveAssetUrl(glbUrl, assetBaseUrl = '') {
  if (!glbUrl) return '';
  if (/^(\/|https?:\/\/)/.test(glbUrl)) return glbUrl;
  const base = String(assetBaseUrl || '').replace(/\/+$/, '');
  return base ? `${base}/${glbUrl.replace(/^\/+/, '')}` : glbUrl;
}

function defaultSlotPose(stageKind, slot, index, total) {
  if (Array.isArray(slot.position3d) && slot.position3d.length === 3) {
    return {
      pos: slot.position3d,
      rot: Array.isArray(slot.rotation3d) && slot.rotation3d.length === 3 ? slot.rotation3d : [0, 0, 0],
      box: Array.isArray(slot.fitBox) && slot.fitBox.length === 3 ? slot.fitBox : null,
      kit2Seat: Array.isArray(slot.kit2Seat) && slot.kit2Seat.length === 3 ? slot.kit2Seat : null
    };
  }
  if (stageKind === 'chassis_4u') {
    const kind = slot.slotKind;
    if (kind === 'mainboard') {
      return { pos: [0, 0.036, 0.01], rot: [0, 0, 0], box: [0.43, 0.044, 0.57], alignBottom: true };
    }
    if (kind === 'gpu') {
      const m = /(\d+)$/.exec(slot.slotId);
      const gi = m ? Number(m[1]) : index;
      const x = -0.142 + (gi % 4) * 0.095;
      return { pos: [x, 0.112, 0.055], rot: [0, Math.PI / 2, 0], box: [0.066, 0.122, 0.275], alignBottom: true };
    }
    if (kind === 'dimm') {
      const m = /(\d+)$/.exec(slot.slotId);
      const di = m ? Number(m[1]) : index;
      const x = -0.13 + (di % 4) * 0.042;
      return { pos: [x, 0.072, -0.165], rot: [0, 0, 0], box: [0.022, 0.046, 0.15], alignBottom: true };
    }
    if (kind === 'psu') {
      const m = /(\d+)$/.exec(slot.slotId);
      const pi = m ? Number(m[1]) : index;
      const x = pi % 2 === 0 ? 0.095 : 0.188;
      return { pos: [x, 0.086, -0.185], rot: [0, 0, 0], box: [0.084, 0.084, 0.215], alignBottom: true };
    }
    return { pos: [-0.15 + (index % 4) * 0.1, 0.1, 0], rot: [0, 0, 0], box: [0.1, 0.1, 0.2], alignBottom: true };
  }
  if (stageKind === 'rack_42u') {
    const u = Number.isInteger(slot.u) ? slot.u : 1 + index * 4;
    const span = Number.isInteger(slot.uSpan) && slot.uSpan > 0 ? slot.uSpan : (slot.slotKind === 'ai_server' || slot.slotKind === 'cdu' ? 4 : slot.slotKind === 'switch' ? 1 : 2);
    const h = span * U_HEIGHT_M - 0.004;
    const y = 0.09 + (u - 1 + span / 2) * U_HEIGHT_M;
    const depth = slot.slotKind === 'switch' ? 0.56 : 0.82;
    return { pos: [0, y, 0.46 - depth / 2], rot: [0, 0, 0], box: [0.46, h, depth], alignBottom: false };
  }
  // cluster_row — compute row on north side (z = -0.85), electrical/cooling plant cleanly framed on south gallery (z = +1.05)
  const isPlant = ['site_cdu', 'switchgear', 'ups', 'generator', 'chiller'].includes(slot.slotKind);
  if (!isPlant) {
    const m = /(\d+)$/.exec(slot.slotId);
    const bi = m ? Math.max(0, Number(m[1]) - 1) : index;
    const x = -1.35 + (bi % 4) * 0.82;
    return {
      pos: [x, 1.01, -0.85],
      rot: [0, 0, 0],
      box: [0.64, 2.02, 1.05],
      alignBottom: true
    };
  }
  if (slot.slotKind === 'site_cdu') {
    return { pos: [1.98, 1.02, -0.85], rot: [0, 0, 0], box: [0.88, 2.04, 1.12], alignBottom: true };
  }
  if (slot.slotKind === 'switchgear') {
    return { pos: [0.72, 0.92, 1.05], rot: [0, Math.PI, 0], box: [1.55, 1.84, 1.05], alignBottom: true };
  }
  if (slot.slotKind === 'ups') {
    return { pos: [-1.05, 0.86, 1.05], rot: [0, Math.PI, 0], box: [1.15, 1.72, 1.05], alignBottom: true };
  }
  return {
    pos: [(index % 4 - 1.5) * 1.35, 0.95, 1.05],
    rot: [0, Math.PI, 0],
    box: [1.1, 1.9, 1.05],
    alignBottom: true
  };
}

// =============================================================================
// 3D Assembly Viewport Controller (Real Existing GLBs, On-Demand Render, Clean Dispose)
// =============================================================================

function createAssemblyViewport({ canvas, THREE, gltfLoader, kit = null, assets, assetBaseUrl, reducedMotion, onPickSlot, onMetrics }) {
  if (!canvas || !THREE) {
    return {
      renderAssembly() {},
      triggerEvent() {},
      setCameraPreset() {},
      zoom() {},
      toggleRackShell() { return false; },
      getMetrics: () => ({
        webgl: false,
        realGlbCount: 0,
        occupiedSlots: 0,
        loadedUrls: [],
        failedUrls: [],
        animating: false,
        drawCalls: 0,
        triangles: 0,
        programs: 0,
        renderCount: 0,
        kitActive: false,
        kitVersion: kit?.KIT_VERSION || null,
        kitStageLoaded: false,
        kitMountedCount: 0,
        fallbackCount: 0,
        maxSnapErrorM: 0,
        maxMountedHalfWidthM: 0,
        activeStandard: EIA_PROFILE.standard
      }),
      dispose() {}
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  } catch {
    return {
      renderAssembly() {},
      triggerEvent() {},
      setCameraPreset() {},
      zoom() {},
      toggleRackShell() { return false; },
      getMetrics: () => ({
        webgl: false,
        realGlbCount: 0,
        occupiedSlots: 0,
        loadedUrls: [],
        failedUrls: [],
        animating: false,
        drawCalls: 0,
        triangles: 0,
        programs: 0,
        renderCount: 0,
        kitActive: false,
        kitVersion: kit?.KIT_VERSION || null,
        kitStageLoaded: false,
        kitMountedCount: 0,
        fallbackCount: 0,
        maxSnapErrorM: 0,
        maxMountedHalfWidthM: 0,
        activeStandard: EIA_PROFILE.standard
      }),
      dispose() {}
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.04, 60);

  // Multi-point studio lighting (zero procedural textures; preserves Fable TEXTURES.json ledger cleanly)
  scene.add(new THREE.HemisphereLight(0xe4f7ff, 0x1a3450, 2.0));
  const keyLight = new THREE.DirectionalLight(0xfff7ee, 2.4);
  keyLight.position.set(-4, 7, 5);
  const rimLight = new THREE.DirectionalLight(0x52dcff, 1.9);
  rimLight.position.set(5, 3, -4);
  const fillLight = new THREE.DirectionalLight(0x88d2ff, 1.5);
  fillLight.position.set(3, 4, 5);
  const topLight = new THREE.DirectionalLight(0xdff8ff, 1.1);
  topLight.position.set(0, 8, -1);
  scene.add(keyLight, rimLight, fillLight, topLight);

  const stageGroup = new THREE.Group();
  const kitStageGroup = new THREE.Group();
  const socketsGroup = new THREE.Group();
  const partsGroup = new THREE.Group();
  const shellGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(stageGroup, kitStageGroup, socketsGroup, partsGroup, shellGroup, fxGroup);

  const protoCache = new Map(); // resolvedUrl -> Promise<THREE.Object3D | null>
  const loadedUrls = new Set();
  const failedUrls = new Set();
  const mountedParts = new Map(); // slotId -> { group, sig, targetPos, anim, assetKey, url, loaded, isKit, usedFallback, snapChecks }
  const socketMeshes = new Map(); // slotId -> { mesh, wire, mat, wireMat, slot, pose }
  const activePulses = []; // { mesh, mat, start, dur }

  let disposed = false;
  let rafId = 0;
  let lastTime = 0;
  let renderCount = 0;
  let activeStageKind = '';
  let activeHostStateKey = '';
  let enclosure = null;
  let activeKitHostRoot = null;
  let activeKitHostKind = ''; // 'chassis' | 'rack' | ''
  let kitHostPromise = Promise.resolve(null);
  let kitHostToken = 0;
  let fallbackHostActive = false;
  let lastAssembly = null;
  let showRackShell = false;
  let w = 0, h = 0;

  // Spherical orbit camera state
  const camTarget = new THREE.Vector3(0, 0.12, 0);
  const camGoalTarget = new THREE.Vector3(0, 0.12, 0);
  const camSph = { yaw: 0.62, pitch: 0.44, radius: 1.18 };
  const camGoal = { yaw: 0.62, pitch: 0.44, radius: 1.18 };

  // Camera presets tuned for true 1:1 physical EIA-310 geometry (438x174x800mm chassis, 600x2000x1200mm rack)
  const PRESETS = {
    chassis_4u: {
      angle: { yaw: 0.64, pitch: 0.48, radius: 1.18, target: [0, 0.08, 0] },
      front: { yaw: 0.0, pitch: 0.22, radius: 1.04, target: [0, 0.09, 0] },
      top: { yaw: 0.0, pitch: 1.38, radius: 1.12, target: [0, 0.05, 0] },
      rear: { yaw: Math.PI, pitch: 0.30, radius: 1.10, target: [0, 0.09, -0.05] }
    },
    rack_42u: {
      angle: { yaw: 0.52, pitch: 0.20, radius: 3.45, target: [0, 1.00, 0] },
      front: { yaw: 0.0, pitch: 0.06, radius: 3.15, target: [0, 1.00, 0] },
      top: { yaw: 0.0, pitch: 1.18, radius: 3.60, target: [0, 1.00, 0] },
      rear: { yaw: Math.PI, pitch: 0.14, radius: 3.25, target: [0, 1.00, 0] }
    },
    cluster_row: {
      angle: { yaw: 0.62, pitch: 0.40, radius: 6.4, target: [0.0, 0.92, -0.3] },
      front: { yaw: 0.0, pitch: 0.18, radius: 5.8, target: [0.0, 0.92, -0.3] },
      top: { yaw: 0.0, pitch: 1.28, radius: 6.8, target: [0.0, 0.5, -0.2] },
      rear: { yaw: Math.PI, pitch: 0.24, radius: 6.2, target: [0.0, 0.92, -0.3] }
    }
  };

  function disposeTree(obj, keepSharedGeometry = false) {
    const geos = new Set();
    const mats = new Set();
    obj.traverse(n => {
      if (!keepSharedGeometry && n.geometry) geos.add(n.geometry);
      if (n.material) {
        const arr = Array.isArray(n.material) ? n.material : [n.material];
        for (const m of arr) mats.add(m);
      }
    });
    geos.forEach(g => { try { g.dispose(); } catch {} });
    mats.forEach(m => {
      if (!keepSharedGeometry) {
        try {
          if (m.map) m.map.dispose();
          if (m.normalMap) m.normalMap.dispose();
          if (m.roughnessMap) m.roughnessMap.dispose();
          if (m.metalnessMap) m.metalnessMap.dispose();
          m.dispose();
        } catch {}
      }
    });
  }

  function clearGroup(group, keepShared = false) {
    if (group === kitStageGroup && enclosure) {
      enclosure.removeFromParent();
      disposeTree(enclosure);
      enclosure = null;
    }
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeTree(c, keepShared);
    }
  }

  function invalidate() {
    if (disposed || rafId) return;
    rafId = requestAnimationFrame(tick);
  }

  function loadRawUrl(url) {
    if (!url || !gltfLoader) return Promise.resolve(null);
    if (protoCache.has(url)) return protoCache.get(url);
    const p = gltfLoader.loadAsync(url).then(gltf => {
      if (disposed) return null;
      const root = gltf.scene || gltf.scenes?.[0];
      if (!root) {
        failedUrls.add(url);
        return null;
      }
      root.updateMatrixWorld(true);
      loadedUrls.add(url);
      return root;
    }).catch(() => {
      failedUrls.add(url);
      return null;
    });
    protoCache.set(url, p);
    return p;
  }

  // Loads an asset with KIT-001 native preference and graceful fallback to legacy cms/cast/*.glb when a kit GLB fails.
  // Only the 4U close view uses the detailed card. Preserve lightweight rack rows and touch.
  async function loadBenchCard() {
    if (kit && assets.gpu?.useNativeKitScale && typeof matchMedia === 'function' &&
        matchMedia('(min-width: 1024px) and (pointer: fine)').matches &&
        !navigator.connection?.saveData && localStorageQuality() !== 'low') {
      const url = resolveAssetUrl('cast/kit2-gpu-fhfl.glb', assetBaseUrl);
      const root = await loadRawUrl(url);
      if (root && !disposed) {
        try {
          const part = kit.partOf(root);
          if (part?.name === 'kit2_gpu_fhfl' && kit.anchors(part)?.mount)
            return {root, isKit:true, usedFallback:false, url, spec:assets.gpu};
        } catch { /* use the original measured card */ }
      }
    }
    return disposed ? null : loadAsset('gpu');
  }
  // Other KIT-002 parts (GAME-ASSET-FIDELITY-003), named by cast/kit2.js: the close level on a desktop, the light middle
  // level on touch, low quality or a data saver. Anything wrong gives null and the caller draws the older model.
  let kit2Manifest = null;
  async function loadKit2Part(key) {
    if (!kit || !gltfLoader) return null;
    try {
      kit2Manifest ||= import(new URL(`${assetBaseUrl || './'}cast/kit2.js`, import.meta.url).href);
      const entry = (await kit2Manifest).KIT2.parts[key];
      const close = typeof matchMedia === 'function' && matchMedia('(min-width: 1024px) and (pointer: fine)').matches
        && !navigator.connection?.saveData && localStorageQuality() !== 'low';
      const url = resolveAssetUrl(`cast/${entry.files[close ? 0 : 1]}`, assetBaseUrl);
      const root = await loadRawUrl(url);
      if (!root || disposed) return null;
      const part = kit.partOf(root);
      return part?.name === entry.root && kit.anchors(part)?.mount ? { root, url } : null;
    } catch { return null; }
  }
  function localStorageQuality() {
    try {
      return /[?&]q=(low|medium|high|ultra)\b/.exec(location.search)?.[1]
        || localStorage.getItem('td-quality') || localStorage.getItem('td-quality-auto');
    } catch { return 'low'; }
  }
  function loadAsset(assetKey) {
    const spec = assets[assetKey];
    if (!spec || !gltfLoader) return Promise.resolve(null);
    const primaryUrl = resolveAssetUrl(spec.glbUrl, assetBaseUrl);
    const fallbackUrl = spec.fallbackGlbUrl ? resolveAssetUrl(spec.fallbackGlbUrl, assetBaseUrl) : '';
    const wantsKit = Boolean(spec.useNativeKitScale && kit);

    if (spec.useNativeKitScale && !kit && fallbackUrl) {
      return loadRawUrl(fallbackUrl).then(root => root
        ? { root, isKit: false, usedFallback: true, url: fallbackUrl, spec }
        : null);
    }

    return loadRawUrl(primaryUrl).then(root => {
      if (root) {
        if (wantsKit) {
          try {
            kit.partOf(root);
            return { root, isKit: true, usedFallback: false, url: primaryUrl, spec };
          } catch {
            // Asset was not a kit GLB; continue to fallback if present or use fitted legacy mode
          }
        }
        return { root, isKit: false, usedFallback: false, url: primaryUrl, spec };
      }
      if (fallbackUrl && fallbackUrl !== primaryUrl) {
        return loadRawUrl(fallbackUrl).then(fbRoot => fbRoot
          ? { root: fbRoot, isKit: false, usedFallback: true, url: fallbackUrl, spec }
          : null);
      }
      return null;
    });
  }

  // Used ONLY for non-kit legacy models (switches, PDUs, CPU, DIMM, SSD, NIC, PSU, cooling, rails)
  // or legacy fallback GLBs when a kit GLB fails to load. NEVER applied to native 1:1 KIT-001 GLBs!
  function cloneFitted(proto, fitBox, rotY = 0, alignBottom = false) {
    const clone = proto.clone(true);
    clone.rotation.set(0, rotY, 0);
    // Apply rotation BEFORE scaling so fitBox axes always match post-rotation world X/Y/Z bounds
    const rotWrap = new THREE.Group();
    rotWrap.add(clone);
    rotWrap.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rotWrap);
    const size = new THREE.Vector3();
    box.getSize(size);
    const sx = size.x > 1e-5 ? fitBox[0] / size.x : 1;
    const sy = size.y > 1e-5 ? fitBox[1] / size.y : 1;
    const sz = size.z > 1e-5 ? fitBox[2] / size.z : 1;
    const uni = Math.min(sx, sy, sz);
    const blend = (a, b) => a * 0.72 + b * 0.28;
    rotWrap.scale.set(
      Math.min(sx, blend(uni, sx)),
      Math.min(sy, blend(uni, sy)),
      Math.min(sz, blend(uni, sz))
    );
    rotWrap.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(rotWrap);
    const c2 = new THREE.Vector3();
    b2.getCenter(c2);
    rotWrap.position.x -= c2.x;
    rotWrap.position.z -= c2.z;
    if (alignBottom) {
      rotWrap.position.y += -fitBox[1] / 2 - b2.min.y;
    } else {
      rotWrap.position.y -= c2.y;
    }
    const wrap = new THREE.Group();
    wrap.add(rotWrap);
    return wrap;
  }

  function buildStageGridAndFallbackFrame(kind, { showFallbackFrame = true } = {}) {
    clearGroup(stageGroup);
    const gridColor1 = 0x164a70;
    const gridColor2 = 0x0b253d;
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1b3048, metalness: 0.75, roughness: 0.36 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x7fa4c2, metalness: 0.82, roughness: 0.28 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x071525, metalness: 0.3, roughness: 0.82 });

    if (kind === 'chassis_4u') {
      const grid = new THREE.GridHelper(2.4, 24, gridColor1, gridColor2);
      grid.position.y = -0.002;
      stageGroup.add(grid);
      if (showFallbackFrame) {
        // Measured EIA-310 4U outline (438 x 174 x 800 mm) used before chassis is seated or on GLB fallback
        const [bw, bh, bd] = EIA_PROFILE.chassis.bodyMeters;
        const pan = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.008, bd), metalMat);
        pan.position.set(0, 0.004, 0);
        const wire = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(bw + 0.004, bh + 0.004, bd + 0.004)),
          new THREE.LineBasicMaterial({ color: 0x2ec8f2, transparent: true, opacity: 0.38 })
        );
        wire.position.set(0, bh / 2 + 0.002, 0);
        stageGroup.add(pan, wire);
      }
    } else if (kind === 'rack_42u') {
      const grid = new THREE.GridHelper(6.0, 24, gridColor1, gridColor2);
      grid.position.y = 0;
      stageGroup.add(grid);
      if (showFallbackFrame) {
        const [rw, rh, rd] = EIA_PROFILE.rack.outerMeters; // exact 0.600 x 2.000 x 1.200 m
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.066, rd), metalMat);
        plinth.position.set(0, 0.033, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.060, rd), metalMat);
        cap.position.set(0, rh - 0.030, 0);
        stageGroup.add(plinth, cap);
        const postGeo = new THREE.BoxGeometry(0.034, rh, 0.034);
        for (const sx of [-rw / 2 + 0.02, rw / 2 - 0.02]) {
          for (const sz of [-rd / 2 + 0.02, rd / 2 - 0.02]) {
            const post = new THREE.Mesh(postGeo, sx < 0 ? railMat : metalMat);
            post.position.set(sx, rh / 2, sz);
            stageGroup.add(post);
          }
        }
        const frameWire = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(rw, rh, rd)),
          new THREE.LineBasicMaterial({ color: 0x25b7e0, transparent: true, opacity: 0.32 })
        );
        frameWire.position.set(0, rh / 2, 0);
        stageGroup.add(frameWire);
      }
    } else {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.004;
      const grid = new THREE.GridHelper(12, 24, gridColor1, gridColor2);
      stageGroup.add(floor, grid);
      const busMat = new THREE.MeshStandardMaterial({ color: 0x22a6d4, emissive: 0x09354a, metalness: 0.7, roughness: 0.35 });
      for (const z of [-1.0, 1.0]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 0.09), busMat);
        rail.position.set(0, 2.38, z);
        stageGroup.add(rail);
      }
    }
  }

  function updateCutawayShell() {
    // 1. If a real Fable KIT-001 host is active, toggle its native part_sides (rack) or part_cover (chassis)!
    if (activeKitHostRoot && activeKitHostKind === 'rack') {
      setKitCutawayVisible(activeKitHostRoot, EIA_PROFILE.rack.cutawayPart, showRackShell);
      if (enclosure) enclosure.getObjectByName('Cabinet door').visible = showRackShell;
      clearGroup(shellGroup, true);
      invalidate();
      emitMetrics();
      return;
    }
    if (activeKitHostRoot && activeKitHostKind === 'chassis') {
      setKitCutawayVisible(activeKitHostRoot, EIA_PROFILE.chassis.cutawayPart, showRackShell);
      clearGroup(shellGroup, true);
      invalidate();
      emitMetrics();
      return;
    }

    // 2. Fallback path (when kit-rack-eia.glb failed or kit.js is absent): translucent legacy rack shell
    clearGroup(shellGroup, true);
    if (activeStageKind !== 'rack_42u' || !showRackShell) return;
    loadAsset('rack').then(res => {
      if (disposed || activeStageKind !== 'rack_42u' || !showRackShell || !res || activeKitHostRoot) return;
      clearGroup(shellGroup, true);
      const fitted = cloneFitted(res.root, EIA_PROFILE.rack.outerMeters, res.spec?.rotY || 0);
      fitted.traverse(n => {
        if (n.isMesh && n.material) {
          const mat = n.material.clone();
          mat.transparent = true;
          mat.opacity = 0.24;
          mat.depthWrite = false;
          n.material = mat;
        }
      });
      fitted.position.set(0, 1.0, 0);
      shellGroup.add(fitted);
      invalidate();
      emitMetrics();
    });
  }

  function setupStageHost(assembly) {
    const kind = assembly.kind;
    const hasChassis = kind === 'chassis_4u' ? assembly.hasChassis !== false : false;
    const hasFrame = kind === 'rack_42u' ? assembly.hasFrame !== false : false;
    const nextHostKey = `${kind}:${hasChassis ? 1 : 0}:${hasFrame ? 1 : 0}`;
    if (nextHostKey === activeHostStateKey) return;

    const stageChanged = kind !== activeStageKind;
    activeStageKind = kind;
    activeHostStateKey = nextHostKey;
    kitHostToken++;
    const myToken = kitHostToken;

    // Clear all mounted parts and prior host cleanly so zero stale occupancy ever remains
    for (const rec of mountedParts.values()) {
      rec.group.removeFromParent();
      disposeTree(rec.group, true);
    }
    mountedParts.clear();
    clearGroup(partsGroup, true);
    clearGroup(kitStageGroup, true);
    clearGroup(shellGroup, true);
    activeKitHostRoot = null;
    activeKitHostKind = '';
    fallbackHostActive = false;

    buildStageGridAndFallbackFrame(kind, { showFallbackFrame: true });
    if (stageChanged) setCameraPreset('angle', true);

    if (kind === 'chassis_4u' && hasChassis) {
      kitHostPromise = loadAsset('ai_server').then(res => {
        if (disposed || myToken !== kitHostToken) return null;
        if (res && res.isKit && kit) {
          const chassisRoot = cloneKitPart(kit, res.root);
          const [ox, oy, oz] = EIA_PROFILE.chassis.benchStageOffsetM;
          chassisRoot.position.set(ox, oy, oz);
          chassisRoot.updateMatrixWorld(true);
          setKitCutawayVisible(chassisRoot, EIA_PROFILE.chassis.cutawayPart, showRackShell);
          clearGroup(kitStageGroup, true);
          kitStageGroup.add(chassisRoot);
          activeKitHostRoot = chassisRoot;
          activeKitHostKind = 'chassis';
          fallbackHostActive = false;
          // Hide procedural fallback box now that real 1:1 kit-chassis-4u-eia.glb is on stage
          buildStageGridAndFallbackFrame('chassis_4u', { showFallbackFrame: false });
          invalidate();
          emitMetrics();
          return chassisRoot;
        }
        fallbackHostActive = true;
        emitMetrics();
        return null;
      });
    } else if (kind === 'rack_42u' && hasFrame) {
      kitHostPromise = loadAsset('rack').then(res => {
        if (disposed || myToken !== kitHostToken) return null;
        if (res && res.isKit && kit) {
          const rackRoot = cloneKitPart(kit, res.root);
          rackRoot.position.set(0, 0, 0);
          rackRoot.updateMatrixWorld(true);
          setKitCutawayVisible(rackRoot, EIA_PROFILE.rack.cutawayPart, showRackShell);
          clearGroup(kitStageGroup, true);
          kitStageGroup.add(rackRoot);
          activeKitHostRoot = rackRoot;
          import('./rack-finish.js').then(({cabinet}) => {
            if (disposed || myToken !== kitHostToken || activeKitHostRoot !== rackRoot) return;
            enclosure = cabinet(THREE, false, matchMedia('(pointer: coarse)').matches);
            enclosure.getObjectByName('Cabinet door').visible = showRackShell;
            kitStageGroup.add(enclosure);
            for (const part of mountedParts.values()) part.bladeView?.();
            invalidate();
          }).catch(() => {});
          activeKitHostKind = 'rack';
          fallbackHostActive = false;
          // Hide procedural fallback posts now that real 1:1 kit-rack-eia.glb is on stage
          buildStageGridAndFallbackFrame('rack_42u', { showFallbackFrame: false });
          invalidate();
          emitMetrics();
          return rackRoot;
        }
        fallbackHostActive = true;
        updateCutawayShell();
        emitMetrics();
        return null;
      });
    } else {
      kitHostPromise = Promise.resolve(null);
      updateCutawayShell();
    }
  }

  function spawnPulse(pos, colorHex) {
    const ringGeo = new THREE.RingGeometry(0.05, 0.085, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos[0], pos[1], pos[2]);
    fxGroup.add(mesh);
    activePulses.push({ mesh, mat: ringMat, start: performance.now(), dur: 520 });
    invalidate();
  }

  function setCameraPreset(presetName = 'angle', immediate = false) {
    const stagePresets = PRESETS[activeStageKind] || PRESETS.chassis_4u;
    const p = stagePresets[presetName] || stagePresets.angle;
    camGoal.yaw = p.yaw;
    camGoal.pitch = p.pitch;
    camGoal.radius = p.radius;
    camGoalTarget.set(p.target[0], p.target[1], p.target[2]);
    if (immediate || reducedMotion()) {
      Object.assign(camSph, camGoal);
      camTarget.copy(camGoalTarget);
    }
    invalidate();
  }

  function emitMetrics() {
    if (typeof onMetrics === 'function') onMetrics(getMetrics());
  }

  function slotSignature(assembly, slot) {
    const p = slot.installedPart;
    if (!p) return '';
    if (assembly.kind === 'rack_42u' && slot.slotKind === 'server') {
      return `${p.assetKey}:${p.partId}:u${slot.u}:g${(p.installedGpuAnchors || []).join(',')}`;
    }
    if (assembly.kind === 'cluster_row' && slot.slotKind === 'commissioned_rack') {
      const sSig = (p.mountedServers || []).map(s => `${s.u}[${(s.gpuAnchors || []).join('.')}]`).join('|');
      const lSig = (p.mountedLegacy || []).map(l => `${l.u}:${l.assetKey}`).join('|');
      return `${p.assetKey}:${p.partId}:${sSig}:${lSig}`;
    }
    return `${p.assetKey}:${p.uid || p.partId}:${slot.kitGpuAnchorNumber ?? ''}`;
  }

  function renderAssembly(assembly, { selectedSlotId = null, selectedPartKind = null, animateSlotId = null } = {}) {
    lastAssembly = assembly;
    if (!assembly) return;

    setupStageHost(assembly);

    clearGroup(socketsGroup);
    socketMeshes.clear();

    const slots = assembly.slots || [];
    const wantedSlotIds = new Set();

    slots.forEach((slot, idx) => {
      const pose = defaultSlotPose(assembly.kind, slot, idx, slots.length);
      const spec = slot.installedPart ? assets[slot.installedPart.assetKey] : null;
      const boxDims = pose.box || spec?.fitBox || [0.16, 0.12, 0.24];
      const isSelected = slot.slotId === selectedSlotId;
      const isCompat = !slot.occupied && selectedPartKind && slot.slotKind === selectedPartKind;

      // Translucent socket indicator aligned directly to measured kit anchor / interior box
      const geo = new THREE.BoxGeometry(boxDims[0], boxDims[1], boxDims[2]);
      const color = isSelected ? 0xffd166 : isCompat ? 0x58ffd0 : slot.occupied ? 0x1e6f99 : 0x1c7ea8;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isSelected ? 0.24 : isCompat ? 0.18 : slot.occupied ? 0.0 : 0.08,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      mesh.userData.slotId = slot.slotId;

      const wireMat = new THREE.LineBasicMaterial({
        color: isSelected ? 0xffe082 : isCompat ? 0x6bffd8 : 0x2ea5d4,
        transparent: true,
        opacity: isSelected ? 0.95 : isCompat ? 0.72 : slot.occupied ? 0.10 : 0.36
      });
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat);
      wire.position.copy(mesh.position);
      socketsGroup.add(mesh, wire);
      socketMeshes.set(slot.slotId, { mesh, wire, mat, wireMat, slot, pose });

      if (slot.occupied && slot.installedPart) {
        wantedSlotIds.add(slot.slotId);
        const assetKey = slot.installedPart.assetKey;
        const sig = slotSignature(assembly, slot);
        const existing = mountedParts.get(slot.slotId);

        if (!existing || existing.sig !== sig) {
          if (existing) {
            existing.group.removeFromParent();
            disposeTree(existing.group, true);
            mountedParts.delete(slot.slotId);
          }

          const holder = new THREE.Group();
          const shouldAnimate = animateSlotId === slot.slotId && !reducedMotion();
          const rec = {
            group: holder,
            sig,
            assetKey,
            url: resolveAssetUrl(spec?.glbUrl || '', assetBaseUrl),
            targetPos: [...pose.pos],
            anim: null,
            loaded: false,
            isKit: false,
            usedFallback: false,
            snapChecks: []
          };
          mountedParts.set(slot.slotId, rec);

          // Case A: 4U Bench GPU -> snap real 1:1 kit-gpu-fhfl.glb onto kit-chassis-4u-eia.glb snap_gpu{k}
          if (assembly.kind === 'chassis_4u' && slot.slotKind === 'gpu') {
            Promise.all([kitHostPromise, loadBenchCard()]).then(([hostChassis, gpuRes]) => {
              if (disposed || mountedParts.get(slot.slotId) !== rec || !gpuRes) return;
              rec.url = gpuRes.url;
              rec.usedFallback = gpuRes.usedFallback;

              if (hostChassis && gpuRes.isKit && kit) {
                const anchorNum = slot.kitGpuAnchorNumber ?? gpuSlotIndexToKitAnchorNumber(slot.slotIndex ?? idx, 4) ?? 1;
                const gpuNode = cloneKitPart(kit, gpuRes.root);
                seatKitGpuInChassis(THREE, kit, hostChassis, gpuNode, anchorNum);
                const settled = gpuNode.position.toArray();
                rec.group = gpuNode;
                rec.targetPos = settled;
                rec.isKit = true;
                rec.loaded = true;
                const parentAnchor = kit.anchors(hostChassis)[`gpu${anchorNum}`];
                if (parentAnchor) rec.snapChecks.push({ parentAnchor, childNode: gpuNode });
                if (shouldAnimate) {
                  const from = [settled[0], settled[1] + 0.16, settled[2]];
                  gpuNode.position.set(from[0], from[1], from[2]);
                  rec.anim = { start: performance.now(), dur: 420, from };
                }
                invalidate();
                emitMetrics();
                return;
              }

              // Graceful legacy fallback when kit-gpu-fhfl.glb or kit-chassis-4u-eia.glb failed
              const fitted = cloneFitted(gpuRes.root, boxDims, gpuRes.spec?.fallbackRotY ?? Math.PI / 2, false);
              holder.add(fitted);
              holder.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
              partsGroup.add(holder);
              rec.usedFallback = true;
              rec.loaded = true;
              if (shouldAnimate) {
                const from = [pose.pos[0], pose.pos[1] + 0.25, pose.pos[2]];
                holder.position.set(from[0], from[1], from[2]);
                rec.anim = { start: performance.now(), dur: 420, from };
              }
              invalidate();
              emitMetrics();
            });
            return;
          }

          // Case B: 42U EIA Rack 4U Server -> snap real 1:1 kit-chassis-4u-eia.glb onto kit-rack-eia.glb snap_u{u} + seat its GPUs!
          if (assembly.kind === 'rack_42u' && slot.slotKind === 'server') {
            const gpuAnchors = Array.isArray(slot.installedPart.installedGpuAnchors)
              ? slot.installedPart.installedGpuAnchors
              : [];
            const gpuPromise = gpuAnchors.length ? loadAsset('gpu') : Promise.resolve(null);
            Promise.all([kitHostPromise, loadAsset('ai_server'), gpuPromise]).then(([hostRack, chRes, gpuRes]) => {
              if (disposed || mountedParts.get(slot.slotId) !== rec || !chRes) return;
              rec.url = chRes.url;
              rec.usedFallback = chRes.usedFallback;

              if (hostRack && chRes.isKit && kit) {
                const chNode = cloneKitPart(kit, chRes.root);
                const check = validateKitNodeMount(kit, hostRack, chNode, slot.u);
                if (check.ok) {
                  mountKitChassisIntoRack(THREE, kit, hostRack, chNode, slot.u);
                  const settled = chNode.position.toArray();
                  rec.group = chNode;
                  rec.targetPos = settled;
                  rec.isKit = true;
                  rec.loaded = true;
                  const unitKey = `u${String(slot.u).padStart(2, '0')}`;
                  const parentAnchor = kit.anchors(hostRack)[unitKey];
                  if (parentAnchor) rec.snapChecks.push({ parentAnchor, childNode: chNode });

                  // Seat engine-authoritative GPUs inside this mounted chassis via kit.seat()
                  if (gpuRes && gpuRes.isKit) {
                    for (const anchorNum of gpuAnchors) {
                      const gpuNode = cloneKitPart(kit, gpuRes.root);
                      seatKitGpuInChassis(THREE, kit, chNode, gpuNode, anchorNum);
                      const ga = kit.anchors(chNode)[`gpu${anchorNum}`];
                      if (ga) rec.snapChecks.push({ parentAnchor: ga, childNode: gpuNode });
                    }
                  }
                  // Decorative rack faces retain measured mounts and the discrete card anchors.
                  // Resolve from the installed build. Retain the original bank models on load failure.
                  const full = Math.floor((slot.u - 1) / 4) % 2 === 1;
                  if (gpuAnchors.length) (async () => {
                    const cooled = slot.installedPart.liquidGpu && await loadRawUrl(resolveAssetUrl('cast/hall-liquid.glb', assetBaseUrl));
                    if (disposed || mountedParts.get(slot.slotId) !== rec) return;
                    const liquid = cooled?.children[0]?.isMesh;
                    const root = liquid ? cooled : await loadRawUrl(resolveAssetUrl(full ? 'cast/hall-four.glb' : 'cast/gpu-blade.glb', assetBaseUrl));
                    if (disposed || mountedParts.get(slot.slotId) !== rec || !root?.children[0]?.isMesh || !chNode.parent) return;
                    const blade = root.children[0].clone();
                    if (liquid) {
                      // 436 x 172 x 547 mm inside the rails, front aligned with the chassis.
                      blade.name = 'Liquid GPU 4U';
                      blade.scale.set(.2605, .324, .32);
                      blade.position.set(0, .088, -.25);
                    } else if (full) {
                      // Built-in ears outside rails. Body < 438 mm, height < 174 mm.
                      blade.name = 'GPU 4U';
                      blade.scale.set(.3105, .252, .32);
                      blade.position.set(0, .08738, -.276);
                    } else {
                    blade.name = 'GPU server blade';
                    blade.rotation.y = Math.PI / 2;
                    blade.scale.set(.394, .394, .4206); // Match the 438 mm inner rail span.
                    blade.position.set(0, .08669, -.37284);
                    }
                    const originals = [];
                    chNode.traverse(o => { if (o.isMesh && o.visible && (liquid || full || !['part_mount','part_bolts'].includes(o.name))) originals.push(o); });
                    chNode.add(blade);
                    rec.bladeView = () => {
                      // Keep the installed faceplate behind the mesh. Original shell on loader fallback.
                      const plain = showRackShell && !enclosure;
                      for (const o of originals) o.visible = plain;
                      blade.visible = !plain;
                    };
                    rec.bladeView();
                    invalidate();
                  })();
                  if (shouldAnimate) {
                    const from = [settled[0], settled[1], settled[2] + 0.52];
                    chNode.position.set(from[0], from[1], from[2]);
                    rec.anim = { start: performance.now(), dur: 460, from };
                  }
                  invalidate();
                  emitMetrics();
                  return;
                }
              }

              // Graceful legacy fallback when kit-rack-eia.glb or kit-chassis-4u-eia.glb failed
              const fitted = cloneFitted(chRes.root, boxDims, chRes.spec?.rotY || 0, false);
              holder.add(fitted);
              holder.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
              partsGroup.add(holder);
              rec.usedFallback = true;
              rec.loaded = true;
              if (shouldAnimate) {
                const from = [pose.pos[0], pose.pos[1], pose.pos[2] + 0.52];
                holder.position.set(from[0], from[1], from[2]);
                rec.anim = { start: performance.now(), dur: 460, from };
              }
              invalidate();
              emitMetrics();
            });
            return;
          }

          // Case C: Cluster Row Commissioned 42U Rack -> real 1:1 kit-rack-eia.glb + mounted servers & legacy gear
          if (assembly.kind === 'cluster_row' && slot.slotKind === 'commissioned_rack') {
            const mountedServers = slot.installedPart.mountedServers || [];
            const mountedLegacy = slot.installedPart.mountedLegacy || [];
            Promise.all([
              loadAsset('site_rack'),
              mountedServers.length ? loadAsset('ai_server') : Promise.resolve(null),
              mountedServers.some(s => (s.gpuAnchors || []).length) ? loadAsset('gpu') : Promise.resolve(null)
            ]).then(([rackRes, chRes, gpuRes]) => {
              if (disposed || mountedParts.get(slot.slotId) !== rec || !rackRes) return;
              rec.url = rackRes.url;
              rec.usedFallback = rackRes.usedFallback;

              if (rackRes.isKit && kit) {
                const rackNode = cloneKitPart(kit, rackRes.root);
                rackNode.position.set(pose.pos[0], 0, pose.pos[2]);
                partsGroup.add(rackNode);
                rec.group = rackNode;
                rec.targetPos = [pose.pos[0], 0, pose.pos[2]];
                rec.isKit = true;
                rec.loaded = true;
                if (chRes && chRes.isKit) {
                  for (const ms of mountedServers) {
                    const chNode = cloneKitPart(kit, chRes.root);
                    if (validateKitNodeMount(kit, rackNode, chNode, ms.u).ok) {
                      mountKitChassisIntoRack(THREE, kit, rackNode, chNode, ms.u);
                      if (gpuRes && gpuRes.isKit) {
                        for (const gk of ms.gpuAnchors || []) {
                          seatKitGpuInChassis(THREE, kit, chNode, cloneKitPart(kit, gpuRes.root), gk);
                        }
                      }
                    }
                  }
                }
                for (const leg of mountedLegacy) {
                  loadAsset(leg.assetKey).then(lRes => {
                    if (disposed || mountedParts.get(slot.slotId) !== rec || !lRes) return;
                    const fitted = cloneFitted(lRes.root, leg.pose.fitBox, lRes.spec?.rotY || 0, false);
                    fitted.position.set(leg.pose.position3d[0], leg.pose.position3d[1], leg.pose.position3d[2]);
                    rackNode.add(fitted);
                    invalidate();
                  });
                }
                if (shouldAnimate) {
                  const from = [pose.pos[0], 0.35, pose.pos[2]];
                  rackNode.position.set(from[0], from[1], from[2]);
                  rec.anim = { start: performance.now(), dur: 460, from };
                }
                invalidate();
                emitMetrics();
                return;
              }

              // Fallback to legacy rack.glb
              const fitted = cloneFitted(rackRes.root, boxDims, rackRes.spec?.rotY || 0, true);
              holder.add(fitted);
              holder.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
              partsGroup.add(holder);
              rec.usedFallback = true;
              rec.loaded = true;
              invalidate();
              emitMetrics();
            });
            return;
          }

          // Case D: Existing verified legacy component models where kit geometry is absent (CPU, DIMM, SSD, NIC, PSU, cooling, rails, switch, PDU)
          const dropOffset = shouldAnimate
            ? (assembly.kind === 'rack_42u' ? [0, 0, 0.50] : [0, 0.28, 0])
            : [0, 0, 0];
          holder.position.set(pose.pos[0] + dropOffset[0], pose.pos[1] + dropOffset[1], pose.pos[2] + dropOffset[2]);
          partsGroup.add(holder);
          if (shouldAnimate) {
            rec.anim = { start: performance.now(), dur: 440, from: holder.position.toArray() };
          }
          const kit2Seat = assembly.kind === 'chassis_4u' && slot.slotKind === 'dimm' ? pose.kit2Seat : null;
          (kit2Seat ? loadKit2Part('dimm-ddr5') : Promise.resolve(null)).then(part => {
            if (disposed || mountedParts.get(slot.slotId) !== rec) return null;
            if (!part) return loadAsset(assetKey);
            const node = cloneKitPart(kit, part.root); // true size, never rescaled
            node.position.set(kit2Seat[0] - pose.pos[0], kit2Seat[1] - pose.pos[1], kit2Seat[2] - pose.pos[2]);
            node.rotation.y = Math.PI / 2;
            holder.add(node);
            rec.url = part.url;
            rec.loaded = true;
            invalidate();
            emitMetrics();
            return null;
          }).then(res => {
            if (disposed || mountedParts.get(slot.slotId) !== rec) return;
            if (res && res.root) {
              const fitted = cloneFitted(res.root, boxDims, pose.rot?.[1] || res.spec?.rotY || 0, Boolean(pose.alignBottom));
              holder.add(fitted);
              rec.url = res.url;
              rec.usedFallback = res.usedFallback;
              rec.loaded = true;
              invalidate();
              emitMetrics();
            }
          });
        } else if (animateSlotId === slot.slotId && !reducedMotion()) {
          const offset = assembly.kind === 'rack_42u' ? [0, 0, 0.45] : [0, 0.22, 0];
          existing.anim = {
            start: performance.now(),
            dur: 420,
            from: [existing.targetPos[0] + offset[0], existing.targetPos[1] + offset[1], existing.targetPos[2] + offset[2]]
          };
        }
      }
    });

    // Remove parts from slots no longer occupied in engine state (zero stale occupancy!)
    for (const [slotId, rec] of [...mountedParts.entries()]) {
      if (!wantedSlotIds.has(slotId)) {
        rec.group.removeFromParent();
        disposeTree(rec.group, true);
        mountedParts.delete(slotId);
      }
    }

    invalidate();
    emitMetrics();
  }

  function triggerEvent(ev) {
    if (!ev || !lastAssembly) return;
    const slotId = ev.payload?.slotId;
    const entry = slotId ? socketMeshes.get(slotId) : null;
    if (ev.type === 'part_installed' && entry) {
      spawnPulse(entry.pose.pos, 0x58ffd0);
    } else if (ev.type === 'action_rejected' && entry) {
      spawnPulse(entry.pose.pos, 0xff5a5a);
    } else if (ev.type === 'assembly_committed') {
      spawnPulse([camGoalTarget.x, 0.04, camGoalTarget.z], 0x38e2ff);
    }
  }

  function size() {
    const nextW = Math.max(1, canvas.clientWidth);
    const nextH = Math.max(1, canvas.clientHeight);
    if (nextW === w && nextH === h) return;
    w = nextW;
    h = nextH;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }

  function tick(now) {
    rafId = 0;
    if (disposed) return;
    const dt = lastTime ? Math.min(45, now - lastTime) : 16;
    lastTime = now;
    const smooth = !reducedMotion();
    const k = smooth ? 1 - Math.exp(-0.014 * dt) : 1;
    let active = false;

    for (const key of ['yaw', 'pitch', 'radius']) {
      const diff = camGoal[key] - camSph[key];
      if (Math.abs(diff) > 0.0008) {
        camSph[key] += diff * k;
        active = true;
      } else {
        camSph[key] = camGoal[key];
      }
    }
    if (camTarget.distanceTo(camGoalTarget) > 0.001) {
      camTarget.lerp(camGoalTarget, k);
      active = true;
    } else {
      camTarget.copy(camGoalTarget);
    }

    // Step component placement animations (settles to exact snapped targetPos on completion)
    for (const rec of mountedParts.values()) {
      if (rec.anim) {
        const t = clamp((now - rec.anim.start) / rec.anim.dur, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        rec.group.position.set(
          rec.anim.from[0] + (rec.targetPos[0] - rec.anim.from[0]) * ease,
          rec.anim.from[1] + (rec.targetPos[1] - rec.anim.from[1]) * ease,
          rec.anim.from[2] + (rec.targetPos[2] - rec.anim.from[2]) * ease
        );
        if (t >= 1) {
          rec.group.position.set(rec.targetPos[0], rec.targetPos[1], rec.targetPos[2]);
          rec.anim = null;
        } else {
          active = true;
        }
      }
    }

    // Step ring pulse feedback FX
    for (let i = activePulses.length - 1; i >= 0; i--) {
      const p = activePulses[i];
      const t = clamp((now - p.start) / p.dur, 0, 1);
      p.mesh.scale.setScalar(1 + t * 3.2);
      p.mat.opacity = (1 - t) * 0.85;
      if (t >= 1) {
        fxGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mat.dispose();
        activePulses.splice(i, 1);
      } else {
        active = true;
      }
    }

    const r = camSph.radius;
    const cp = Math.cos(camSph.pitch);
    camera.position.set(
      camTarget.x + r * Math.sin(camSph.yaw) * cp,
      camTarget.y + r * Math.sin(camSph.pitch),
      camTarget.z + r * Math.cos(camSph.yaw) * cp
    );
    camera.lookAt(camTarget);
    renderer.render(scene, camera);
    renderCount++;
    if (active) invalidate();
  }

  // Pointer orbit, touch pinch-zoom, and 3D raycast slot picking
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const pointers = new Map();
  let pinchDist = 0;

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }
  function onPointerMove(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > 5) p.moved = true;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 4 && d > 4) {
        camGoal.radius = clamp(camGoal.radius * (pinchDist / d), 0.45, 14);
        pinchDist = d;
        invalidate();
      }
      return;
    }
    if (p.moved) {
      camGoal.yaw -= dx * 0.009;
      camGoal.pitch = clamp(camGoal.pitch + dy * 0.007, 0.04, 1.42);
      invalidate();
    }
  }
  function onPointerUp(e) {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (!p || p.moved || e.type === 'pointercancel') return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
    raycaster.setFromCamera(pointerNdc, camera);
    const targets = [...socketMeshes.values()].map(s => s.mesh);
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length && hits[0].object.userData.slotId) {
      onPickSlot?.(hits[0].object.userData.slotId);
    }
  }
  function onWheel(e) {
    e.preventDefault();
    camGoal.radius = clamp(camGoal.radius * (e.deltaY > 0 ? 1.12 : 0.89), 0.45, 14);
    invalidate();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null;
  ro?.observe(canvas);
  size();

  const tmpV1 = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpBox = new THREE.Box3();

  function getMetrics() {
    let realGlbCount = 0;
    let kitMountedCount = 0;
    let fallbackCount = fallbackHostActive ? 1 : 0;
    let animating = activePulses.length > 0;
    let maxSnapErrorM = 0;
    let maxMountedHalfWidthM = 0;
    if (activeKitHostRoot || mountedParts.size) scene.updateMatrixWorld(true);
    for (const rec of mountedParts.values()) {
      if (rec.loaded) {
        realGlbCount++;
        tmpBox.setFromObject(rec.group);
        if (!tmpBox.isEmpty()) {
          maxMountedHalfWidthM = Math.max(maxMountedHalfWidthM, Math.abs(tmpBox.min.x), Math.abs(tmpBox.max.x));
        }
      }
      if (rec.isKit) kitMountedCount++;
      if (rec.usedFallback) fallbackCount++;
      if (rec.anim) {
        animating = true;
      } else if (kit && rec.snapChecks && rec.snapChecks.length) {
        for (const sc of rec.snapChecks) {
          const ma = kit.anchors(sc.childNode)?.mount;
          if (ma && sc.parentAnchor) {
            const err = ma.getWorldPosition(tmpV1).distanceTo(sc.parentAnchor.getWorldPosition(tmpV2));
            if (err > maxSnapErrorM) maxSnapErrorM = err;
          }
        }
      }
    }
    return {
      webgl: true,
      realGlbCount,
      occupiedSlots: mountedParts.size,
      loadedUrls: [...loadedUrls],
      failedUrls: [...failedUrls],
      animating,
      drawCalls: renderer.info?.render?.calls ?? 0,
      triangles: renderer.info?.render?.triangles ?? 0,
      programs: renderer.info?.programs?.length ?? 0,
      renderCount,
      rackShellVisible: showRackShell,
      kitActive: Boolean(kit && (activeKitHostRoot || kitMountedCount > 0)),
      kitVersion: kit?.KIT_VERSION || null,
      kitStageLoaded: Boolean(activeKitHostRoot),
      kitStageKind: activeKitHostKind,
      kitMountedCount,
      fallbackCount,
      maxSnapErrorM: Number(maxSnapErrorM.toExponential(3)),
      maxMountedHalfWidthM: Number(maxMountedHalfWidthM.toFixed(4)),
      activeStandard: lastAssembly?.standard || EIA_PROFILE.standard
    };
  }

  return {
    renderAssembly,
    triggerEvent,
    setCameraPreset,
    orbitBy(dYaw, dPitch) {
      if (!dYaw && !dPitch) return;
      camGoal.yaw -= dYaw;
      camGoal.pitch = clamp(camGoal.pitch + dPitch, 0.08, 1.48);
      invalidate();
    },
    zoom(factor) {
      camGoal.radius = clamp(camGoal.radius * factor, 0.45, 14);
      invalidate();
    },
    toggleRackShell() {
      showRackShell = !showRackShell;
      for (const part of mountedParts.values()) part.bladeView?.();
      updateCutawayShell();
      return showRackShell;
    },
    getMetrics,
    dispose() {
      if (disposed) return;
      disposed = true;
      kitHostToken++;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      for (const rec of mountedParts.values()) {
        rec.group.removeFromParent();
        disposeTree(rec.group, true);
      }
      mountedParts.clear();
      clearGroup(stageGroup);
      clearGroup(kitStageGroup, true);
      clearGroup(socketsGroup);
      clearGroup(partsGroup, true);
      clearGroup(shellGroup, true);
      clearGroup(fxGroup);
      for (const p of protoCache.values()) {
        p.then(root => { if (root) disposeTree(root, false); }).catch(() => {});
      }
      protoCache.clear();
      renderer.dispose();
    }
  };
}

// =============================================================================
// Public Mount / Unmount API
// =============================================================================

const ACTIVE_HANDLES = new WeakMap();

export function mount(container, options = {}) {
  if (!container || typeof container.append !== 'function') {
    throw new Error('tech-race-ui mount(): valid DOM container element is required.');
  }
  if (ACTIVE_HANDLES.has(container)) {
    unmount(container);
  }

  const engine = options.engine;
  const engCheck = validateEngineAdapter(engine);
  if (!engCheck.ok) {
    throw new Error(`Invalid engine adapter:\n- ${engCheck.errors.join('\n- ')}`);
  }

  const assets = options.assets || DEFAULT_VERIFIED_ASSET_REGISTRY;
  const assetCheck = validateAssetRegistry(assets);
  if (!assetCheck.ok) {
    throw new Error(`Invalid asset registry:\n- ${assetCheck.errors.join('\n- ')}`);
  }

  const assetBaseUrl = options.assetBaseUrl ?? '';
  const reducedMotion = () => {
    if (typeof options.reducedMotion === 'function') return Boolean(options.reducedMotion());
    return Boolean(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  let state = engine.getState();
  let leftTab = 'inventory'; // 'inventory' | 'procurement' | 'contracts'
  let searchQuery = '';
  let filterCategory = 'All';
  let filterFitsOnly = false;
  let filterOwnedOnly = false;
  let selectedSlotId = null;
  let selectedPartId = null;
  let compareOpen = false;
  let inspectOpen = false;
  let inspectPartKey = null;
  let comparePartKey = null;
  let contractsBoardOpen = false;
  let selectedContractId = null;
  let contractFilterTier = 'All';
  let contractFilterStatus = 'All';
  let pendingClaimContractId = null;
  let pendingClaimNonce = 0;
  let pendingPilotClaim = false;
  let pendingPilotNonce = 0;
  let pendingStarterReturn = null; // null | { mode: 'optional_batch' | 'single', partUid?: string, label?: string, refund?: number, count?: number }
  let pendingStarterReturnNonce = 0;
  let clusterPanelOpen = false;
  let pendingClusterAction = null; // null | { kind: 'interconnect_enable' | 'interconnect_disable' | 'commission', clusterId: string }
  let pendingClusterNonce = 0;
  let lastCatalogIndex = [];
  let lastFilteredCount = 0;
  let lastFilteredContractsCount = 0;
  let lastProgression = null;
  let lastChallengeBoard = null;
  let lastClusterWorkspace = null;
  let lastFeedback = { tone: 'info', code: 'READY', message: 'Follow the Guided Build strip or select any slot to assemble EIA-310 servers and 42U racks.' };
  let busy = false;
  let destroyed = false;

  // Build Accessible Semantic Workbench Shell (Matrix Navy/Cyan)
  const root = el('section', { class: 'trw-root', 'aria-label': 'ODC Matrix Hardware Assembly Workbench' });
  const fixtureBanner = el('div', { class: 'trw-fixture-banner', role: 'note', hidden: true });

  const titleEl = el('h1', { class: 'trw-title' }, 'Hardware Assembly Workbench');
  const tierBadge = el('span', { class: 'trw-pill trw-pill-tier', id: 'trw-tier' }, '—');
  const creditsLabel = el('span', { class: 'trw-credits-label' }, 'Balance');
  const creditsValue = el('strong', { class: 'trw-credits-val', id: 'trw-credits' }, '—');
  const stageTablist = el('div', { class: 'trw-tablist', role: 'tablist', 'aria-label': 'Assembly tier' });
  const closeBtn = typeof options.onClose === 'function'
    ? el('button', { type: 'button', class: 'trw-btn trw-btn-ghost', id: 'trw-close', onClick: () => options.onClose() }, 'Close')
    : null;

  const header = el('header', { class: 'trw-header' },
    el('div', { class: 'trw-brand' },
      el('span', { class: 'trw-mark', 'aria-hidden': 'true' }, '◈'),
      el('div', {}, titleEl, tierBadge)
    ),
    stageTablist,
    el('div', { class: 'trw-wallet', 'aria-label': 'Authoritative engine balance' }, creditsLabel, creditsValue),
    closeBtn
  );

  // Guided Mission & Progression Dashboard Bar (strictly derived from existing engine/catalog state)
  const objTitleEl = el('strong', { class: 'trw-obj-title', id: 'trw-objective-title' }, '—');
  const objMetaEl = el('span', { class: 'trw-obj-meta', id: 'trw-objective-meta' }, '');
  const objRewardEl = el('span', { class: 'trw-pill trw-pill-reward', id: 'trw-objective-reward', hidden: true }, '');
  const pipelineList = el('ol', { class: 'trw-pipeline', id: 'trw-pipeline', 'aria-label': 'Hardware progression stages' });

  const assemblySelectId = 'trw-assembly-select';
  const assemblySelect = el('select', {
    id: assemblySelectId,
    class: 'trw-select',
    onChange: () => {
      const targetId = assemblySelect.value;
      if (targetId && typeof engine.selectAssembly === 'function') {
        runAction(() => engine.selectAssembly(targetId), 'state');
      }
    }
  });
  const newAssemblyBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-accent',
    id: 'trw-new-assembly',
    onClick: () => {
      const newId = lastProgression?.selector?.newAssemblyId;
      if (newId && typeof engine.selectAssembly === 'function') {
        runAction(() => engine.selectAssembly(newId), 'state');
      }
    }
  }, '+ New Server');
  const occupancyPill = el('span', { class: 'trw-pill trw-pill-occ', id: 'trw-occupancy-pill' }, '0/1');

  const nextHeadlineEl = el('strong', { class: 'trw-next-head', id: 'trw-next-headline' }, '—');
  const nextDetailEl = el('span', { class: 'trw-next-detail', id: 'trw-next-detail' }, '');
  const nextStepBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-primary trw-next-btn',
    id: 'trw-next-step-btn',
    onClick: () => {
      const act = lastProgression?.nextStep?.action;
      if (act) executeGuidedAction(act);
    }
  }, 'Next Step');
  const compareToggleBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-compare-toggle',
    id: 'trw-compare-toggle',
    'aria-expanded': 'false',
    'aria-controls': 'trw-compare-panel',
    onClick: () => {
      compareOpen = !compareOpen;
      renderComparePanel();
    }
  }, 'Compare Racks (0)');
  const contractsToggleBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-contracts-toggle',
    id: 'trw-contracts-toggle',
    'aria-expanded': 'false',
    'aria-controls': 'trw-contracts-panel',
    onClick: () => {
      if (contractsBoardOpen) closeChallengeBoard({ restoreFocus: false });
      else openChallengeBoard(selectedContractId || lastChallengeBoard?.activeContractId || null);
    }
  }, 'Challenges (0/12)');

  const missionBar = el('section', { class: 'trw-mission-bar', id: 'trw-mission-bar', 'aria-label': 'Guided build progression dashboard' },
    el('div', { class: 'trw-mission-obj' },
      el('div', { class: 'trw-obj-row' },
        el('span', { class: 'trw-obj-kicker' }, 'Objective'),
        objTitleEl,
        objMetaEl,
        objRewardEl
      ),
      pipelineList
    ),
    el('div', { class: 'trw-mission-sel' },
      el('label', { for: assemblySelectId, class: 'trw-sel-label' }, 'Selected Rack / Server'),
      el('div', { class: 'trw-sel-controls' }, assemblySelect, newAssemblyBtn, occupancyPill)
    ),
    el('div', { class: 'trw-mission-cta' },
      el('div', { class: 'trw-next-copy' }, nextHeadlineEl, nextDetailEl),
      el('div', { class: 'trw-next-actions' }, nextStepBtn, compareToggleBtn, contractsToggleBtn)
    )
  );

  // Left Column: Inventory / Procurement / Contracts
  const leftTablist = el('div', { class: 'trw-subtabs', role: 'tablist', 'aria-label': 'Parts and contracts' });
  const searchId = 'trw-search-' + Math.random().toString(36).slice(2, 7);
  const searchInput = el('input', {
    id: searchId,
    class: 'trw-search',
    type: 'search',
    autocomplete: 'off',
    placeholder: 'Filter components or SKUs…'
  });
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderLeftPane();
  });
  const filterCatSelect = el('select', {
    id: 'trw-cat-filter',
    class: 'trw-select trw-filter-select',
    'aria-label': 'Filter parts by category',
    onChange: () => {
      filterCategory = filterCatSelect.value || 'All';
      renderLeftPane();
    }
  });
  const filterFitsBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-filter-chip',
    id: 'trw-filter-fits',
    'aria-pressed': 'false',
    onClick: () => {
      filterFitsOnly = !filterFitsOnly;
      filterFitsBtn.setAttribute('aria-pressed', String(filterFitsOnly));
      filterFitsBtn.classList.toggle('is-active', filterFitsOnly);
      renderLeftPane();
    }
  }, 'Fits Bench');
  const filterOwnedBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-filter-chip',
    id: 'trw-filter-owned',
    'aria-pressed': 'false',
    hidden: true,
    onClick: () => {
      filterOwnedOnly = !filterOwnedOnly;
      filterOwnedBtn.setAttribute('aria-pressed', String(filterOwnedOnly));
      filterOwnedBtn.classList.toggle('is-active', filterOwnedOnly);
      renderLeftPane();
    }
  }, 'Owned');
  const filterResetBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-ghost trw-filter-reset',
    id: 'trw-filter-reset',
    hidden: true,
    onClick: () => {
      searchQuery = '';
      searchInput.value = '';
      filterCategory = 'All';
      filterFitsOnly = false;
      filterOwnedOnly = false;
      filterFitsBtn.setAttribute('aria-pressed', 'false');
      filterFitsBtn.classList.remove('is-active');
      filterOwnedBtn.setAttribute('aria-pressed', 'false');
      filterOwnedBtn.classList.remove('is-active');
      renderLeftPane();
    }
  }, 'Clear');
  const filterCountEl = el('span', { class: 'trw-filter-count', id: 'trw-filter-count' }, '');
  const filterBar = el('div', { class: 'trw-filter-bar', id: 'trw-filter-bar', role: 'group', 'aria-label': 'Catalog filters' },
    el('div', { class: 'trw-filter-row' }, filterCatSelect, filterCountEl),
    el('div', { class: 'trw-filter-row' }, filterFitsBtn, filterOwnedBtn, filterResetBtn)
  );
  const contractTierSelect = el('select', {
    id: 'trw-contract-tier-filter',
    class: 'trw-select trw-filter-select',
    'aria-label': 'Filter contracts by tier',
    onChange: () => {
      contractFilterTier = contractTierSelect.value || 'All';
      renderLeftPane();
    }
  });
  const contractStatusSelect = el('select', {
    id: 'trw-contract-status-filter',
    class: 'trw-select trw-filter-select',
    'aria-label': 'Filter contracts by status',
    onChange: () => {
      contractFilterStatus = contractStatusSelect.value || 'All';
      renderLeftPane();
    }
  },
    el('option', { value: 'All' }, 'All Status'),
    el('option', { value: 'ready' }, 'Ready to Claim'),
    el('option', { value: 'available' }, 'Available'),
    el('option', { value: 'locked' }, 'Locked'),
    el('option', { value: 'completed' }, 'Completed')
  );
  const contractFilterCountEl = el('span', { class: 'trw-filter-count', id: 'trw-contract-filter-count' }, '');
  const contractFilterResetBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-ghost trw-filter-reset',
    id: 'trw-contract-filter-reset',
    hidden: true,
    onClick: () => {
      searchQuery = '';
      searchInput.value = '';
      contractFilterTier = 'All';
      contractFilterStatus = 'All';
      contractTierSelect.value = 'All';
      contractStatusSelect.value = 'All';
      renderLeftPane();
    }
  }, 'Clear');
  const contractFilterBar = el('div', { class: 'trw-filter-bar', id: 'trw-contract-filter-bar', role: 'group', 'aria-label': 'Contract filters', hidden: true },
    el('div', { class: 'trw-filter-row' }, contractTierSelect, contractFilterCountEl),
    el('div', { class: 'trw-filter-row' }, contractStatusSelect, contractFilterResetBtn)
  );
  const leftList = el('div', { class: 'trw-list', id: 'trw-left-list', role: 'tabpanel' });
  const leftPane = el('aside', { class: 'trw-pane trw-left', 'aria-label': 'Inventory, procurement and contracts' },
    leftTablist,
    el('div', { class: 'trw-search-wrap' },
      el('label', { for: searchId, class: 'trw-sr-only' }, 'Filter parts, SKUs and contracts'),
      searchInput
    ),
    filterBar,
    contractFilterBar,
    leftList
  );

  // Center Column: 3D Assembly Stage + Collapsible Commissioned Racks Comparison & Component Inspector Panels
  const assemblyTitle = el('h2', { class: 'trw-stage-title', id: 'trw-assembly-title' }, '—');
  const glbBadge = el('span', { class: 'trw-pill trw-pill-glb', id: 'trw-glb-badge' }, '0 Real GLBs');
  let cutawayOn = false;
  function syncCutawayButton(assembly) {
    if (!assembly) {
      shellToggleBtn.hidden = true;
      return;
    }
    if (assembly.kind === 'rack_42u') {
      shellToggleBtn.hidden = false;
      shellToggleBtn.setAttribute('aria-pressed', String(cutawayOn));
      shellToggleBtn.textContent = cutawayOn ? 'Shell: On' : 'Shell: Off';
    } else if (assembly.kind === 'chassis_4u' && assembly.hasChassis !== false) {
      shellToggleBtn.hidden = false;
      shellToggleBtn.setAttribute('aria-pressed', String(cutawayOn));
      shellToggleBtn.textContent = cutawayOn ? 'Cover: On' : 'Cover: Off';
    } else {
      shellToggleBtn.hidden = true;
    }
  }
  const shellToggleBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip',
    id: 'trw-shell-toggle',
    'aria-pressed': 'false',
    hidden: true,
    onClick: () => {
      cutawayOn = viewport.toggleRackShell();
      syncCutawayButton(getActiveAssembly());
    }
  }, 'Shell: Off');

  const clusterToggleBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-cluster-toggle',
    id: 'trw-cluster-toggle',
    'aria-expanded': 'false',
    'aria-controls': 'trw-cluster-panel',
    onClick: () => {
      if (clusterPanelOpen) closeClusterPanel({ restoreFocus: false });
      else openClusterPanel({ focusPanel: true });
    }
  }, 'Topology (0/2)');

  const camBar = el('div', { class: 'trw-cam-bar', role: 'group', 'aria-label': '3D viewport camera controls' },
    ['angle', 'front', 'top', 'rear'].map(p => el('button', {
      type: 'button',
      class: 'trw-btn trw-btn-chip',
      dataset: { cam: p },
      onClick: () => viewport.setCameraPreset(p)
    }, p === 'angle' ? '3/4' : p[0].toUpperCase() + p.slice(1))),
    el('button', { type: 'button', class: 'trw-btn trw-btn-chip', 'aria-label': 'Zoom in', onClick: () => viewport.zoom(0.84) }, '+'),
    el('button', { type: 'button', class: 'trw-btn trw-btn-chip', 'aria-label': 'Zoom out', onClick: () => viewport.zoom(1.18) }, '−'),
    shellToggleBtn,
    clusterToggleBtn
  );

  const compareSummaryEl = el('div', { class: 'trw-compare-summary', id: 'trw-compare-summary' });
  const compareTableHost = el('div', {
    class: 'trw-table-wrap',
    tabindex: '0',
    role: 'region',
    'aria-labelledby': 'trw-compare-caption'
  });
  const compareCloseBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-ghost',
    id: 'trw-compare-close',
    'aria-label': 'Hide commissioned racks comparison',
    onClick: () => {
      compareOpen = false;
      renderComparePanel();
      compareToggleBtn.focus?.();
    }
  }, 'Hide');
  const comparePanel = el('section', {
    class: 'trw-compare-panel',
    id: 'trw-compare-panel',
    'aria-labelledby': 'trw-compare-heading',
    hidden: true
  },
    el('div', { class: 'trw-compare-head' },
      el('div', {},
        el('h3', { class: 'trw-compare-title', id: 'trw-compare-heading' }, 'Commissioned Racks Comparison'),
        compareSummaryEl
      ),
      compareCloseBtn
    ),
    compareTableHost
  );

  // Component Inspector & Read-Only Two-Part Comparison Drawer (zero auto-mutation or hidden purchase)
  const inspectHeadingEl = el('h3', { class: 'trw-compare-title', id: 'trw-inspect-heading' }, 'Component Inspector');
  const inspectSubtitleEl = el('div', { class: 'trw-compare-summary', id: 'trw-inspect-subtitle' }, '');
  const partCompareSelect = el('select', {
    id: 'trw-part-compare-select',
    class: 'trw-select trw-inspect-select',
    'aria-label': 'Compare with another owned or catalog part',
    onChange: () => {
      comparePartKey = partCompareSelect.value || null;
      renderInspectPanel();
    }
  });
  const inspectCloseBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-ghost',
    id: 'trw-inspect-close',
    'aria-label': 'Close component inspector',
    onClick: () => closeInspector()
  }, 'Close');
  const inspectBody = el('div', { class: 'trw-inspect-body', id: 'trw-inspect-body' });
  const inspectActions = el('div', { class: 'trw-inspect-actions', id: 'trw-inspect-actions' });
  const inspectPanel = el('section', {
    class: 'trw-inspect-panel',
    id: 'trw-inspect-panel',
    'aria-labelledby': 'trw-inspect-heading',
    hidden: true
  },
    el('div', { class: 'trw-inspect-head' },
      el('div', { class: 'trw-inspect-titles' }, inspectHeadingEl, inspectSubtitleEl),
      el('div', { class: 'trw-inspect-head-ops' },
        el('label', { for: 'trw-part-compare-select', class: 'trw-sr-only' }, 'Compare against second part'),
        partCompareSelect,
        inspectCloseBtn
      )
    ),
    inspectBody,
    inspectActions
  );

  // Challenge Board & Performance Scoreboard Drawer (anchored inside .trw-stage-body -> ZERO WebGL renders on open/browse/cancel)
  const contractsHeadingEl = el('h3', { class: 'trw-compare-title', id: 'trw-contracts-heading' }, 'Engineering Challenge Board & Performance Scoreboard');
  const contractsSubtitleEl = el('div', { class: 'trw-compare-summary', id: 'trw-contracts-subtitle' }, '');
  const contractSelect = el('select', {
    id: 'trw-contract-select',
    class: 'trw-select trw-inspect-select',
    'aria-label': 'Select engineering contract to review',
    onChange: () => {
      selectedContractId = contractSelect.value || null;
      pendingClaimContractId = null;
      pendingClaimNonce++;
      pendingPilotClaim = false;
      pendingPilotNonce++;
      pendingStarterReturn = null;
      pendingStarterReturnNonce++;
      renderLeftPane();
      renderContractsPanel();
    }
  });
  const contractsCloseBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-ghost',
    id: 'trw-contracts-close',
    'aria-label': 'Close challenge board',
    onClick: () => closeChallengeBoard()
  }, 'Close');
  const contractsBody = el('div', { class: 'trw-contracts-body', id: 'trw-contracts-body' });
  const contractsActions = el('div', { class: 'trw-inspect-actions', id: 'trw-contract-actions' });
  const contractsPanel = el('section', {
    class: 'trw-inspect-panel trw-contracts-panel',
    id: 'trw-contracts-panel',
    'aria-labelledby': 'trw-contracts-heading',
    hidden: true
  },
    el('div', { class: 'trw-inspect-head' },
      el('div', { class: 'trw-inspect-titles' }, contractsHeadingEl, contractsSubtitleEl),
      el('div', { class: 'trw-inspect-head-ops' },
        el('label', { for: 'trw-contract-select', class: 'trw-sr-only' }, 'Choose contract to review'),
        contractSelect,
        contractsCloseBtn
      )
    ),
    contractsBody,
    contractsActions
  );

  // Cluster Row Topology, Readiness & Connectivity Workspace Drawer (anchored inside .trw-stage-body -> ZERO WebGL renders on open/browse/cancel)
  const clusterHeadingEl = el('h3', { class: 'trw-compare-title', id: 'trw-cluster-heading' }, 'Cluster Row Topology & Connectivity');
  const clusterSubtitleEl = el('div', { class: 'trw-compare-summary', id: 'trw-cluster-subtitle' }, '');
  const clusterGotoStageBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-accent',
    id: 'trw-cluster-goto-stage',
    hidden: true,
    onClick: () => runAction(() => engine.selectStage('cluster_row'), 'state')
  }, 'Switch to Cluster Row');
  const clusterCloseBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip trw-btn-ghost',
    id: 'trw-cluster-close',
    'aria-label': 'Close cluster topology workspace',
    onClick: () => closeClusterPanel()
  }, 'Close');
  const clusterBody = el('div', { class: 'trw-cluster-body', id: 'trw-cluster-body' });
  const clusterActions = el('div', { class: 'trw-inspect-actions', id: 'trw-cluster-actions' });
  const clusterPanel = el('section', {
    class: 'trw-inspect-panel trw-cluster-panel',
    id: 'trw-cluster-panel',
    'aria-labelledby': 'trw-cluster-heading',
    hidden: true
  },
    el('div', { class: 'trw-inspect-head' },
      el('div', { class: 'trw-inspect-titles' }, clusterHeadingEl, clusterSubtitleEl),
      el('div', { class: 'trw-inspect-head-ops' },
        clusterGotoStageBtn,
        clusterCloseBtn
      )
    ),
    clusterBody,
    clusterActions
  );

  const canvas = el('canvas', {
    class: 'trw-canvas',
    id: 'trw-canvas',
    tabindex: '0',
    role: 'img',
    'aria-label': 'Interactive 3D component assembly stage. Drag to orbit, scroll to zoom, click a socket to select.'
  });
  const gpBar = el('div', {
    class: 'trw-gp-bar',
    id: 'trw-gp-bar',
    role: 'region',
    'aria-label': 'Controller hints',
    hidden: true
  });
  const feedbackBar = el('div', { class: 'trw-feedback', id: 'trw-feedback', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });

  const centerStage = el('main', { class: 'trw-stage', 'aria-label': '3D assembly bench' },
    el('div', { class: 'trw-stage-head' },
      el('div', { class: 'trw-stage-meta' }, assemblyTitle, glbBadge),
      camBar
    ),
    comparePanel,
    el('div', { class: 'trw-stage-body' },
      inspectPanel,
      contractsPanel,
      clusterPanel,
      el('div', { class: 'trw-canvas-wrap' }, canvas)
    ),
    gpBar,
    feedbackBar
  );

  // Right Column: Guided Build Checklist, Slots, Engine Telemetry, Diagnostics, Commit
  const checklistCountPill = el('span', { class: 'trw-pill trw-pill-check', id: 'trw-checklist-pill' }, '0/1');
  const checklistList = el('ul', { class: 'trw-checklist', id: 'trw-checklist', role: 'list' });
  const upgradeRow = el('div', { class: 'trw-upgrades', id: 'trw-upgrades', hidden: true });
  const checklistSection = el('div', { class: 'trw-pane-section trw-checklist-section' },
    el('div', { class: 'trw-section-head' },
      el('h2', { class: 'trw-pane-title' }, 'Build Checklist'),
      checklistCountPill
    ),
    checklistList,
    upgradeRow
  );

  const slotHeading = el('h2', { class: 'trw-pane-title' }, 'Component Slots');
  const slotList = el('ul', { class: 'trw-slots', id: 'trw-slots', role: 'list' });
  const telemetryGrid = el('div', { class: 'trw-telemetry', id: 'trw-telemetry', 'aria-label': 'Engine assembly telemetry' });
  const diagBox = el('ul', { class: 'trw-diags', id: 'trw-diags', 'aria-label': 'Engine validation diagnostics' });
  const commitBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-primary trw-commit-btn',
    id: 'trw-commit',
    onClick: () => {
      const asm = getActiveAssembly();
      if (asm?.kind === 'cluster_row') {
        requestClusterActionReview('commission', asm.id, { focusPanel: true });
        return;
      }
      runAction(() => engine.commitAssembly({ assemblyId: asm?.id }), 'assembly_committed');
    }
  }, 'Commit Assembly');
  const resetBtn = typeof engine.resetAssembly === 'function'
    ? el('button', {
      type: 'button',
      class: 'trw-btn trw-btn-ghost',
      id: 'trw-reset',
      onClick: () => runAction(() => engine.resetAssembly({ assemblyId: getActiveAssembly()?.id }), 'state')
    }, 'Clear Bench')
    : null;

  const rightPane = el('aside', { class: 'trw-pane trw-right', 'aria-label': 'Guided checklist, slots and engineering telemetry' },
    checklistSection,
    el('div', { class: 'trw-pane-section trw-slots-section' }, slotHeading, slotList),
    el('div', { class: 'trw-pane-section' }, el('h3', { class: 'trw-sub-title' }, 'Engine Telemetry'), telemetryGrid),
    el('div', { class: 'trw-pane-section' }, el('h3', { class: 'trw-sub-title' }, 'Diagnostics'), diagBox),
    el('div', { class: 'trw-commit-bar' }, commitBtn, resetBtn)
  );

  const grid = el('div', { class: 'trw-grid' }, leftPane, centerStage, rightPane);
  root.append(fixtureBanner, header, missionBar, grid);
  container.replaceChildren(root);

  // Initialize 3D Viewport (strictly injected THREE + GLTFLoader + optional Fable cast/kit.js, zero hidden global coupling)
  const viewport = createAssemblyViewport({
    canvas,
    THREE: options.three || null,
    gltfLoader: options.gltfLoader || null,
    kit: options.kit || null,
    assets,
    assetBaseUrl,
    reducedMotion,
    onPickSlot(slotId) {
      selectedSlotId = slotId;
      setFeedback('info', 'SLOT_SELECTED', `Selected socket ${slotId}. Choose a compatible component from Inventory to install.`);
      renderAll();
    },
    onMetrics(m) {
      if (!m.webgl) {
        glbBadge.textContent = '2D Slot Mode (No WebGL)';
      } else if (m.kitActive) {
        const fb = m.fallbackCount > 0 ? ` · ${m.fallbackCount} Fallback` : '';
        glbBadge.textContent = `${m.realGlbCount}/${m.occupiedSlots} Real GLBs · EIA Kit${fb}`;
      } else if (m.fallbackCount > 0) {
        glbBadge.textContent = `${m.realGlbCount}/${m.occupiedSlots} Real GLBs · Fallback`;
      } else {
        glbBadge.textContent = `${m.realGlbCount}/${m.occupiedSlots} Real GLBs`;
      }
    }
  });

  function getActiveAssembly() {
    const list = state?.assemblies || [];
    return list.find(a => a.id === state.activeAssemblyId)
      || list.find(a => a.kind === state.activeStage)
      || list[0]
      || null;
  }

  function setFeedback(tone, code, message) {
    lastFeedback = { tone, code, message };
    feedbackBar.replaceChildren(
      el('span', { class: `trw-fb-code trw-tone-${tone}` }, code),
      el('span', { class: 'trw-fb-msg' }, message)
    );
  }

  async function runAction(fn, fallbackEventType, extra = {}) {
    if (busy || destroyed) return null;
    busy = true;
    root.dataset.busy = 'true';
    try {
      const res = await fn();
      if (destroyed) return res;
      if (res && res.state) state = res.state;
      else state = engine.getState();

      if (res && res.ok === false) {
        const code = res.code || 'REJECTED';
        const msg = res.message || 'Action rejected by game engine.';
        setFeedback('err', code, msg);
        viewport.triggerEvent({ type: 'action_rejected', payload: { slotId: extra.slotId || selectedSlotId, code } });
      } else {
        const code = res?.code || (fallbackEventType || 'OK').toUpperCase();
        const msg = res?.message || 'Engine updated assembly state.';
        setFeedback('ok', code, msg);
        if (fallbackEventType) {
          viewport.triggerEvent({ type: fallbackEventType, payload: extra });
        }
      }
      renderAll({ animateSlotId: res?.ok !== false ? extra.animateSlotId || null : null });
      return res;
    } catch (err) {
      if (!destroyed) {
        setFeedback('err', 'ENGINE_ERROR', err?.message || 'Unexpected engine error.');
      }
      return { ok: false, code: 'ENGINE_ERROR', message: err?.message || 'Unexpected engine error.' };
    } finally {
      busy = false;
      delete root.dataset.busy;
    }
  }

  function wireTablistKeys(tablistEl, selector, onActivate) {
    tablistEl.addEventListener('keydown', e => {
      const tabs = [...tablistEl.querySelectorAll(selector)];
      if (!tabs.length) return;
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      let next = idx;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      else return;
      e.preventDefault();
      tabs[next].focus();
      onActivate(tabs[next]);
    });
  }

  wireTablistKeys(stageTablist, '[role="tab"]', tabBtn => {
    const stageId = tabBtn.dataset.stage;
    if (stageId) runAction(() => engine.selectStage(stageId), 'state');
  });
  wireTablistKeys(leftTablist, '[role="tab"]', tabBtn => {
    leftTab = tabBtn.dataset.subtab || 'inventory';
    renderLeftTabs();
    renderLeftPane();
  });

  function renderHeader() {
    const keepFocus = typeof document !== 'undefined' && document.activeElement && stageTablist.contains?.(document.activeElement);
    const isSynthetic = state?.authoritative === false;
    fixtureBanner.hidden = !isSynthetic;
    if (isSynthetic) {
      fixtureBanner.textContent = state.fixtureLabel || 'SYNTHETIC VISUAL DEV FIXTURE — NON-AUTHORITATIVE RULES (AWAITING GEMINI 001B/001C/002 HANDOFF)';
    }

    tierBadge.textContent = state?.tierLabel || 'Assembly Stage';
    creditsLabel.textContent = state?.currencyLabel || 'Credits';
    creditsValue.textContent = state?.credits === null || state?.credits === undefined
      ? '—'
      : (typeof state.credits === 'string' ? state.credits : Number(state.credits).toLocaleString('en-US'));

    stageTablist.replaceChildren();
    const availableStages = [...new Set((state?.assemblies || []).map(a => a.kind))];
    const stages = availableStages.length ? availableStages : TECH_RACE_UI_CONTRACT.stages;
    let activeTabNode = null;
    for (const stageId of stages) {
      const meta = STAGE_META[stageId] || { label: stageId, short: stageId };
      const selected = state?.activeStage === stageId;
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        class: 'trw-tab',
        'aria-selected': String(selected),
        tabindex: selected ? '0' : '-1',
        dataset: { stage: stageId },
        onClick: () => runAction(() => engine.selectStage(stageId), 'state')
      }, meta.label);
      if (selected) activeTabNode = btn;
      stageTablist.append(btn);
    }
    if (keepFocus && activeTabNode) activeTabNode.focus?.();
  }

  function renderLeftTabs() {
    const keepFocus = typeof document !== 'undefined' && document.activeElement && leftTablist.contains?.(document.activeElement);
    leftTablist.replaceChildren();
    const invQty = (state?.inventory || []).reduce((s, i) => s + (Number(i.qty) || 0), 0);
    const procCount = (state?.procurement || []).length;
    const contractCount = (state?.contracts || []).length;
    const defs = [
      { id: 'inventory', label: `Inventory (${invQty})` },
      { id: 'procurement', label: `Procure (${procCount})` },
      { id: 'contracts', label: `Contracts (${contractCount})` }
    ];
    let activeTabNode = null;
    for (const d of defs) {
      const active = leftTab === d.id;
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        class: 'trw-subtab',
        'aria-selected': String(active),
        tabindex: active ? '0' : '-1',
        dataset: { subtab: d.id },
        onClick: () => {
          leftTab = d.id;
          renderLeftTabs();
          renderLeftPane();
        }
      }, d.label);
      if (active) activeTabNode = btn;
      leftTablist.append(btn);
    }
    if (keepFocus && activeTabNode) activeTabNode.focus?.();
  }

  function getCatalogRecordByKey(key) {
    if (!key) return null;
    const direct = lastCatalogIndex.find(r => r.key === key);
    if (direct) return direct;
    // Fallback cleanly if an inventory item was consumed and its catalog SKU still exists
    if (key.startsWith('inv::')) {
      const partId = key.split('::')[1];
      return lastCatalogIndex.find(r => r.source === 'inventory' && r.partId === partId)
        || lastCatalogIndex.find(r => r.source === 'catalog' && r.skuId === partId)
        || null;
    }
    return null;
  }

  function openInspector(partKey, { focusPanel = true } = {}) {
    if (!partKey) return;
    if (compareOpen) {
      compareOpen = false;
      renderComparePanel();
    }
    if (contractsBoardOpen) {
      contractsBoardOpen = false;
      pendingClaimContractId = null;
      pendingClaimNonce++;
      pendingPilotClaim = false;
      pendingPilotNonce++;
      pendingStarterReturn = null;
      pendingStarterReturnNonce++;
      renderContractsPanel();
    }
    if (clusterPanelOpen) {
      clusterPanelOpen = false;
      pendingClusterAction = null;
      pendingClusterNonce++;
      renderClusterPanel();
    }
    inspectPartKey = partKey;
    if (comparePartKey === partKey) comparePartKey = null;
    inspectOpen = true;
    renderLeftPane();
    renderInspectPanel();
    if (focusPanel) {
      const focusTarget = inspectPanel.querySelector('#trw-inspect-install:not(:disabled), #trw-inspect-select:not(:disabled), #trw-part-compare-select, #trw-inspect-close');
      if (focusTarget) {
        if (gamepadCtrl?.getState()?.active) gamepadCtrl.focusElement(focusTarget, { markGamepad: true });
        else try { focusTarget.focus({ preventScroll: true }); } catch {}
      }
    }
  }

  function closeInspector({ restoreFocus = true } = {}) {
    if (!inspectOpen) return false;
    const lastKey = inspectPartKey;
    inspectOpen = false;
    renderLeftPane();
    renderInspectPanel();
    if (restoreFocus && lastKey) {
      const esc = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(lastKey) : lastKey;
      const trigger = leftList.querySelector(`button[data-inspect-part="${esc}"]`);
      if (trigger) {
        if (gamepadCtrl?.getState()?.active) gamepadCtrl.focusElement(trigger, { markGamepad: true });
        else try { trigger.focus({ preventScroll: true }); } catch {}
      }
    }
    return true;
  }

  function renderInspectPanel() {
    inspectPanel.hidden = !inspectOpen;
    if (!inspectOpen) {
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }
    const assembly = getActiveAssembly();
    lastCatalogIndex = buildInspectionCatalog(state, assembly, assets);
    const recA = getCatalogRecordByKey(inspectPartKey);
    if (!recA) {
      inspectOpen = false;
      inspectPanel.hidden = true;
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }
    inspectPartKey = recA.key;
    let recB = comparePartKey ? getCatalogRecordByKey(comparePartKey) : null;
    if (recB && recB.key === recA.key) recB = null;
    comparePartKey = recB ? recB.key : null;

    inspectHeadingEl.textContent = recB ? `Compare Parts · ${recA.name} vs ${recB.name}` : `Inspect · ${recA.name}`;
    const srcLabel = recA.source === 'inventory'
      ? `Owned ×${recA.ownedQty}${recA.rarity ? ` (${recA.rarity})` : ''}`
      : `Catalog SKU · ${recA.ownedQty} owned`;
    inspectSubtitleEl.textContent = `${recA.skuId || recA.partId} · ${recA.category} · Slot: ${recA.slotKind} · ${srcLabel}${recA.seatedOnBench ? ` · ${recA.seatedOnBench} seated on bench` : ''}`;

    // Populate Compare-With <select> grouped into Owned Inventory and Hardware Catalog
    partCompareSelect.replaceChildren();
    const noneOpt = el('option', { value: '' }, 'Compare with… (Single View)');
    noneOpt.value = '';
    noneOpt.selected = !recB;
    partCompareSelect.append(noneOpt);

    const ownedChoices = lastCatalogIndex.filter(r => r.source === 'inventory' && r.key !== recA.key);
    const catalogChoices = lastCatalogIndex.filter(r => r.source === 'catalog' && r.key !== recA.key);
    if (ownedChoices.length) {
      const og = el('optgroup', { label: 'Owned Inventory' });
      for (const r of ownedChoices) {
        const opt = el('option', { value: r.key }, `${r.name} (×${r.ownedQty})`);
        opt.value = r.key;
        opt.selected = recB?.key === r.key;
        og.append(opt);
      }
      partCompareSelect.append(og);
    }
    if (catalogChoices.length) {
      const cg = el('optgroup', { label: 'Hardware Catalog' });
      for (const r of catalogChoices) {
        const opt = el('option', { value: r.key }, `${r.name} (${r.fields.cost.display})`);
        opt.value = r.key;
        opt.selected = recB?.key === r.key;
        cg.append(opt);
      }
      partCompareSelect.append(cg);
    }
    partCompareSelect.value = recB?.key || '';

    inspectBody.replaceChildren();
    inspectActions.replaceChildren();

    if (recB) {
      const cmp = buildPartComparison(recA, recB);
      const tbody = el('tbody');
      for (const row of cmp.rows) {
        tbody.append(el('tr', { dataset: { inspectMetric: row.key } },
          el('th', { scope: 'row' }, row.label),
          el('td', { class: row.aAvailable ? 'trw-num' : 'trw-unavail' }, row.aDisplay),
          el('td', { class: row.bAvailable ? 'trw-num' : 'trw-unavail' }, row.bDisplay),
          el('td', { class: 'trw-num' },
            row.deltaDisplay
              ? el('span', { class: `trw-delta ${row.deltaTone === 'pos' ? 'is-pos' : row.deltaTone === 'warn' ? 'is-warn' : ''}` }, row.deltaDisplay)
              : el('span', { class: 'trw-unavail' }, '—')
          )
        ));
      }
      const cmpTable = el('table', {
        class: 'trw-compare-table trw-part-compare-table',
        id: 'trw-part-compare-table',
        style: `--col-2:${JSON.stringify(recA.name)};--col-3:${JSON.stringify(recB.name)};--col-4:"Delta (B vs A)"`
      },
        el('caption', { id: 'trw-part-compare-caption', class: 'trw-sr-only' }, `Side-by-side read-only comparison of ${recA.name} and ${recB.name} using engine catalog metrics.`),
        el('thead', {},
          el('tr', {},
            el('th', { scope: 'col' }, 'Attribute'),
            el('th', { scope: 'col' }, recA.name),
            el('th', { scope: 'col' }, recB.name),
            el('th', { scope: 'col' }, 'Delta (B vs A)')
          )
        ),
        tbody
      );
      inspectBody.append(
        el('div', { class: 'trw-table-wrap trw-inspect-table-wrap', tabindex: '0', role: 'region', 'aria-labelledby': 'trw-part-compare-caption' }, cmpTable),
        el('p', { class: 'trw-inspect-note' }, cmp.unavailableNotice)
      );
    } else {
      const f = recA.fields;
      const statEntries = [
        ['Catalog Cost', f.cost],
        ['Compute Output', f.computePts],
        ['Compute / 1k cr', f.ptsPer1kCr],
        ['Power Draw', f.powerW],
        ['Power Supply', f.powerSupplyW],
        ['Heat Output', f.heatW],
        ['Cooling Capacity', f.coolingCapW],
        ['Efficiency', f.efficiency],
        ['Rack Height', f.uHeight],
        ['Socket Support', f.socket],
        ['3D GLB Asset', recA.assetFile ? { available: true, display: recA.assetFile } : { available: false, display: 'Unavailable' }],
        ['Additional Specs', f.extraSpecs]
      ];
      const grid = el('dl', { class: 'trw-inspect-grid', id: 'trw-inspect-grid' },
        statEntries.map(([label, item]) => el('div', { class: `trw-inspect-stat ${item.available ? '' : 'is-unavail'}` },
          el('dt', {}, label),
          el('dd', {}, item.display)
        ))
      );
      const compatBox = el('div', {
        class: `trw-inspect-compat trw-tone-${recA.compat.tone}`,
        id: 'trw-inspect-compat'
      },
        el('strong', {}, `Compatibility (${recA.compat.requiredStageLabel}): `),
        recA.compat.summary
      );
      const tipBox = el('p', { class: 'trw-inspect-tip' },
        recA.tooltip.available ? recA.tooltip.display : 'Engineering note: Unavailable (not in catalog).'
      );
      inspectBody.append(compatBox, grid, tipBox, el('p', { class: 'trw-inspect-note' }, CATALOG_TRUTH_NOTICE));
    }

    // Actionable footer — strictly explicit clicks only (ZERO auto-mutation or hidden purchase)
    const targetSlotId = recA.compat.firstOpenSlotId;
    if (recA.ownedQty > 0 && recA.partId) {
      const isPicked = selectedPartId === recA.partId;
      inspectActions.append(el('button', {
        type: 'button',
        class: `trw-btn trw-btn-chip ${isPicked ? 'trw-btn-accent' : 'trw-btn-ghost'}`,
        id: 'trw-inspect-select',
        onClick: () => {
          selectedPartId = isPicked ? null : recA.partId;
          setFeedback('info', selectedPartId ? 'PART_SELECTED' : 'SELECTION_CLEARED',
            selectedPartId
              ? `Selected ${recA.name} (${recA.slotKind}). Click a highlighted slot or Install to seat it.`
              : 'Cleared selected component.');
          renderLeftPane();
          renderInspectPanel();
          viewport.renderAssembly(assembly, { selectedSlotId, selectedPartKind: selectedPartId ? recA.slotKind : null });
        }
      }, isPicked ? 'Selected in Bench' : 'Select for Slot'));

      if (recA.compat.canInstallNow && targetSlotId) {
        inspectActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-primary',
          id: 'trw-inspect-install',
          dataset: { inspectInstallPart: recA.partId, targetSlot: targetSlotId },
          onClick: () => {
            selectedPartId = recA.partId;
            selectedSlotId = targetSlotId;
            runAction(
              () => engine.installPart({ assemblyId: assembly.id, slotId: targetSlotId, partId: recA.partId }),
              'part_installed',
              { slotId: targetSlotId, animateSlotId: targetSlotId }
            );
          }
        }, `Install → ${targetSlotId}`));
      } else if (recA.compat.canTestEngineReject && targetSlotId) {
        inspectActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-danger',
          id: 'trw-inspect-install',
          dataset: { inspectInstallPart: recA.partId, targetSlot: targetSlotId },
          onClick: () => {
            selectedSlotId = targetSlotId;
            runAction(
              () => engine.installPart({ assemblyId: assembly.id, slotId: targetSlotId, partId: recA.partId }),
              'part_installed',
              { slotId: targetSlotId }
            );
          }
        }, `Attempt Install → ${targetSlotId} (Socket Mismatch)`));
      } else {
        inspectActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-ghost',
          id: 'trw-inspect-install',
          disabled: true
        }, recA.compat.status === 'stage_mismatch' ? `Switch to ${recA.compat.requiredStageLabel}` : 'No Compatible Open Slot'));
      }
    } else if (recA.skuId) {
      inspectActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-primary',
        id: 'trw-inspect-order',
        disabled: !recA.affordable,
        dataset: { inspectOrderSku: recA.skuId },
        onClick: () => runAction(() => engine.procurePart({ skuId: recA.skuId, qty: 1 }), 'part_procured')
      }, recA.affordable ? `Order · ${recA.fields.cost.display}` : (recA.unavailableReason || `Unavailable · ${recA.fields.cost.display}`)));
    }

    if (recB) {
      inspectActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-ghost',
        id: 'trw-inspect-swap',
        onClick: () => {
          const prevA = inspectPartKey;
          inspectPartKey = comparePartKey;
          comparePartKey = prevA;
          renderLeftPane();
          renderInspectPanel();
          const nextSwap = inspectActions.querySelector('#trw-inspect-swap');
          if (nextSwap) {
            if (gamepadCtrl?.getState()?.active) gamepadCtrl.focusElement(nextSwap, { markGamepad: true });
            else try { nextSwap.focus({ preventScroll: true }); } catch {}
          }
        }
      }, 'Swap A ↔ B'));
    }

    inspectActions.append(el('button', {
      type: 'button',
      class: 'trw-btn trw-btn-chip trw-btn-ghost',
      id: 'trw-inspect-cancel',
      onClick: () => closeInspector()
    }, 'Cancel'));

    gamepadCtrl?.syncFocusAfterRender();
  }

  function refreshChallengeBoardSnapshot() {
    lastChallengeBoard = buildChallengeBoard(state, {
      contractsPack: engine.contractsPack || null,
      canSubmit: typeof engine.acceptContract === 'function',
      canClaimPilot: typeof engine.claimPilotObjective === 'function',
      canReturnStarter: typeof engine.returnUnusedStarterParts === 'function' || typeof engine.returnStarterPart === 'function'
    });
    return lastChallengeBoard;
  }

  function focusChallengeControl(elNode) {
    if (!elNode) return;
    if (gamepadCtrl?.getState()?.active) gamepadCtrl.focusElement(elNode, { markGamepad: true });
    else try { elNode.focus({ preventScroll: true }); } catch {}
  }

  function cancelPendingContractClaim({ restoreFocus = true, reasonMessage = null, rerender = true } = {}) {
    if (!pendingClaimContractId) return false;
    pendingClaimContractId = null;
    pendingClaimNonce++;
    if (reasonMessage) setFeedback('info', 'CLAIM_CANCELED', reasonMessage);
    if (rerender && contractsBoardOpen) {
      renderContractsPanel();
      if (restoreFocus) {
        focusChallengeControl(
          contractsActions.querySelector('#trw-contract-review-claim')
          || contractsPanel.querySelector('#trw-contract-select')
          || contractsPanel.querySelector('#trw-contracts-close')
        );
      }
    }
    return true;
  }

  function cancelPendingPilotClaim({ restoreFocus = true, reasonMessage = null, rerender = true } = {}) {
    if (!pendingPilotClaim) return false;
    pendingPilotClaim = false;
    pendingPilotNonce++;
    if (reasonMessage) setFeedback('info', 'PILOT_CLAIM_CANCELED', reasonMessage);
    if (rerender && contractsBoardOpen) {
      renderContractsPanel();
      if (restoreFocus) {
        focusChallengeControl(
          contractsBody.querySelector('#trw-pilot-review-claim')
          || contractsPanel.querySelector('#trw-contract-select')
          || contractsPanel.querySelector('#trw-contracts-close')
        );
      }
    }
    return true;
  }

  function isPendingStarterReturnValid(board, pending) {
    const sr = board?.starterReturns;
    if (!sr || !sr.available || sr.blockReason === 'STARTER_RETURN_CLOSED' || !pending) return false;
    if (pending.mode === 'single') {
      return Boolean(
        typeof engine.returnStarterPart === 'function'
        && pending.partUid
        && Array.isArray(sr.eligibleParts)
        && sr.eligibleParts.some(p => p.uid === pending.partUid)
      );
    }
    return Boolean(typeof engine.returnUnusedStarterParts === 'function' && sr.optionalCount > 0);
  }

  function cancelPendingStarterReturn({ restoreFocus = true, reasonMessage = null, rerender = true } = {}) {
    if (!pendingStarterReturn) return false;
    pendingStarterReturn = null;
    pendingStarterReturnNonce++;
    if (reasonMessage) setFeedback('info', 'STARTER_RETURN_CANCELED', reasonMessage);
    if (rerender && contractsBoardOpen) {
      renderContractsPanel();
      if (restoreFocus) {
        focusChallengeControl(
          contractsBody.querySelector('#trw-return-review-btn')
          || contractsBody.querySelector('#trw-pilot-review-claim')
          || contractsPanel.querySelector('#trw-contract-select')
          || contractsPanel.querySelector('#trw-contracts-close')
        );
      }
    }
    return true;
  }

  function requestStarterReturnReview({ mode = 'optional_batch', partUid = null, focusPanel = true } = {}) {
    if (destroyed) return { ok: false, mutated: false, pendingReview: false };
    const board = refreshChallengeBoardSnapshot();
    const candidate = mode === 'single'
      ? { mode: 'single', partUid: String(partUid || '') }
      : { mode: 'optional_batch', partUid: null };
    if (!isPendingStarterReturnValid(board, candidate)) {
      openChallengeBoard(selectedContractId || board.activeContractId || null, {
        focusPanel,
        startConfirm: false,
        startPilotConfirm: false,
        startReturnConfirm: null
      });
      const closed = board.starterReturns?.blockReason === 'STARTER_RETURN_CLOSED';
      const code = closed ? 'STARTER_RETURN_CLOSED' : 'NO_RETURNABLE_STARTER_PARTS';
      setFeedback('warn', code, closed
        ? 'Pre-C01 starter inventory return window is closed after C01 completion.'
        : 'No eligible unused starter parts with verified acquisition cost are available to return.');
      return { ok: false, mutated: false, pendingReview: false, code };
    }

    // Repeated review trigger (e.g. pressing Gamepad Y or clicking Next Step while pending review is ALREADY open)
    // MUST NEVER confirm or mutate — keep explicit review open until deliberate Confirm activation.
    if (
      contractsBoardOpen
      && pendingStarterReturn
      && pendingStarterReturn.mode === candidate.mode
      && pendingStarterReturn.partUid === candidate.partUid
    ) {
      setFeedback('info', 'CONFIRM_REQUIRED', 'Review pre-C01 starter inventory return above — press Confirm Return to execute, or Cancel.');
      if (focusPanel) {
        focusChallengeControl(contractsBody.querySelector('#trw-return-confirm-btn'));
      }
      return { ok: true, mutated: false, pendingReview: true, ...candidate };
    }

    openChallengeBoard(selectedContractId || board.activeContractId || null, {
      focusPanel,
      startConfirm: false,
      startPilotConfirm: false,
      startReturnConfirm: candidate
    });
    const sr = board.starterReturns;
    const refundSummary = candidate.mode === 'single'
      ? (() => {
        const entry = sr.eligibleParts.find(p => p.uid === candidate.partUid);
        return entry ? `${entry.name} (+${entry.verifiedCost.toLocaleString('en-US')} cr)` : 'unused starter part';
      })()
      : `${sr.optionalCount} unused optional spare${sr.optionalCount === 1 ? '' : 's'} (${sr.optionalRefundDisplay})`;
    setFeedback('info', 'REVIEW_STARTER_RETURN', `Review returning ${refundSummary} at verified acquisition cost — press Confirm Return, or Cancel.`);
    return { ok: true, mutated: false, pendingReview: true, ...candidate };
  }

  function confirmPendingStarterReturn(expectedNonce) {
    if (destroyed || busy) return { ok: false, mutated: false, code: 'BUSY' };
    if (!contractsBoardOpen || !pendingStarterReturn || expectedNonce !== pendingStarterReturnNonce) {
      return { ok: false, mutated: false, code: 'CONFIRM_REQUIRED' };
    }
    const board = refreshChallengeBoardSnapshot();
    const target = { ...pendingStarterReturn };
    const stillValid = isPendingStarterReturnValid(board, target);
    pendingStarterReturn = null;
    pendingStarterReturnNonce++;
    if (!stillValid) {
      renderContractsPanel();
      return { ok: false, mutated: false, code: 'NO_RETURNABLE_STARTER_PARTS' };
    }
    if (target.mode === 'single') {
      return runAction(() => engine.returnStarterPart({ partUid: target.partUid }), 'state');
    }
    return runAction(() => engine.returnUnusedStarterParts({ optionalOnly: true }), 'state');
  }

  function requestPilotClaimReview({ focusPanel = true } = {}) {
    if (destroyed) return { ok: false, mutated: false, pendingReview: false };
    const board = refreshChallengeBoardSnapshot();
    const po = board.pilotObjective;
    if (!po) return { ok: false, mutated: false, pendingReview: false, code: 'UNAVAILABLE' };

    if (!po.canClaimNow) {
      openChallengeBoard(selectedContractId || board.activeContractId || null, { focusPanel, startConfirm: false, startPilotConfirm: false, startReturnConfirm: null });
      return { ok: false, mutated: false, pendingReview: false, code: po.blockReason || 'NOT_ELIGIBLE' };
    }

    // Repeated review trigger (e.g. pressing Gamepad Y or clicking Next Step while pending review is ALREADY open)
    // MUST NEVER confirm or claim — keep explicit review open until deliberate Confirm Pilot Sign-Off activation.
    if (contractsBoardOpen && pendingPilotClaim) {
      setFeedback('info', 'CONFIRM_REQUIRED', `Review Pilot Rack Sign-Off (+${Number(po.credits || 10000).toLocaleString('en-US')} cr) — press Confirm Pilot Sign-Off, or Cancel.`);
      if (focusPanel) {
        focusChallengeControl(contractsBody.querySelector('#trw-pilot-confirm-claim'));
      }
      return { ok: true, mutated: false, pendingReview: true, objectiveId: po.id };
    }

    openChallengeBoard(selectedContractId || board.activeContractId || null, { focusPanel, startConfirm: false, startPilotConfirm: true, startReturnConfirm: null });
    setFeedback('info', 'REVIEW_PILOT_SIGNOFF', `Review Pilot Rack Sign-Off (${po.rewardDisplay}) — press Confirm Pilot Sign-Off to claim, or Cancel.`);
    return { ok: true, mutated: false, pendingReview: true, objectiveId: po.id };
  }

  function confirmPendingPilotClaim(expectedNonce) {
    if (destroyed || busy) return { ok: false, mutated: false, code: 'BUSY' };
    if (!contractsBoardOpen || !pendingPilotClaim || expectedNonce !== pendingPilotNonce) {
      return { ok: false, mutated: false, code: 'CONFIRM_REQUIRED' };
    }
    const board = refreshChallengeBoardSnapshot();
    const po = board.pilotObjective;
    pendingPilotClaim = false;
    pendingPilotNonce++;
    if (!po || !po.canClaimNow || typeof engine.claimPilotObjective !== 'function') {
      renderContractsPanel();
      return { ok: false, mutated: false, code: po?.blockReason || 'NOT_ELIGIBLE' };
    }
    return runAction(() => engine.claimPilotObjective(), 'contract_updated');
  }

  function requestContractClaimReview(contractId, { focusPanel = true } = {}) {
    if (destroyed) return { ok: false, mutated: false, pendingReview: false };
    const board = refreshChallengeBoardSnapshot();
    const chosen = (contractId && board.contracts.find(c => c.contractId === contractId))
      || board.contracts.find(c => c.contractId === board.activeContractId)
      || null;
    if (!chosen) return { ok: false, mutated: false, pendingReview: false, code: 'UNKNOWN_CONTRACT_ID' };

    if (!chosen.actionSupport?.canClaimNow) {
      openChallengeBoard(chosen.contractId, { focusPanel, startConfirm: false, startPilotConfirm: false, startReturnConfirm: null });
      return { ok: false, mutated: false, pendingReview: false, contractId: chosen.contractId, code: chosen.blockReason || 'NOT_ELIGIBLE' };
    }

    // Repeated review trigger (e.g. pressing Gamepad Y or clicking Next Step while pending review is ALREADY open)
    // MUST NEVER confirm or claim — keep explicit review open until deliberate Confirm & Claim activation.
    if (contractsBoardOpen && selectedContractId === chosen.contractId && pendingClaimContractId === chosen.contractId) {
      setFeedback('info', 'CONFIRM_REQUIRED', `Review ${chosen.contractId} above — press Confirm & Claim to submit, or Cancel.`);
      if (focusPanel) {
        focusChallengeControl(contractsActions.querySelector('#trw-contract-confirm-claim'));
      }
      return { ok: true, mutated: false, pendingReview: true, contractId: chosen.contractId };
    }

    openChallengeBoard(chosen.contractId, { focusPanel, startConfirm: true, startPilotConfirm: false, startReturnConfirm: null });
    setFeedback('info', 'REVIEW_CONTRACT', `Review ${chosen.contractId} (${chosen.rewardDisplay}) — press Confirm & Claim to submit, or Cancel.`);
    return { ok: true, mutated: false, pendingReview: true, contractId: chosen.contractId };
  }

  function confirmPendingContractClaim(contractId, expectedNonce) {
    if (destroyed || busy) return { ok: false, mutated: false, code: 'BUSY' };
    if (!contractsBoardOpen || selectedContractId !== contractId || pendingClaimContractId !== contractId || expectedNonce !== pendingClaimNonce) {
      return { ok: false, mutated: false, code: 'CONFIRM_REQUIRED' };
    }
    const board = refreshChallengeBoardSnapshot();
    const chosen = board.contracts.find(c => c.contractId === contractId) || null;
    pendingClaimContractId = null;
    pendingClaimNonce++;
    if (!chosen || !chosen.actionSupport?.canClaimNow || typeof engine.acceptContract !== 'function') {
      renderContractsPanel();
      return { ok: false, mutated: false, code: chosen?.blockReason || 'NOT_ELIGIBLE' };
    }
    return runAction(() => engine.acceptContract({ contractId }), 'contract_updated');
  }

  function openChallengeBoard(contractId = null, { focusPanel = true, startConfirm = false, startPilotConfirm = false, startReturnConfirm = null } = {}) {
    if (compareOpen) {
      compareOpen = false;
      renderComparePanel();
    }
    if (inspectOpen) {
      inspectOpen = false;
      inspectPanel.hidden = true;
    }
    if (clusterPanelOpen) {
      clusterPanelOpen = false;
      pendingClusterAction = null;
      pendingClusterNonce++;
      renderClusterPanel();
    }
    const board = refreshChallengeBoardSnapshot();
    const chosen = (contractId && board.contracts.find(c => c.contractId === contractId))
      || (selectedContractId && board.contracts.find(c => c.contractId === selectedContractId))
      || board.contracts.find(c => c.contractId === board.activeContractId)
      || board.contracts[0]
      || null;
    selectedContractId = chosen ? chosen.contractId : null;
    const armReturn = Boolean(startReturnConfirm && isPendingStarterReturnValid(board, startReturnConfirm));
    const armPilot = Boolean(!armReturn && startPilotConfirm && board.pilotObjective?.canClaimNow);
    const armConfirm = Boolean(!armReturn && !armPilot && startConfirm && chosen?.actionSupport?.canClaimNow);
    pendingClaimContractId = armConfirm ? chosen.contractId : null;
    pendingClaimNonce++;
    pendingPilotClaim = armPilot;
    pendingPilotNonce++;
    pendingStarterReturn = armReturn ? { mode: startReturnConfirm.mode, partUid: startReturnConfirm.partUid || null } : null;
    pendingStarterReturnNonce++;
    contractsBoardOpen = true;
    renderLeftPane();
    renderContractsPanel();
    if (focusPanel) {
      const focusTarget = (armReturn ? contractsBody.querySelector('#trw-return-confirm-btn') : null)
        || (armPilot ? contractsBody.querySelector('#trw-pilot-confirm-claim') : null)
        || (armConfirm ? contractsActions.querySelector('#trw-contract-confirm-claim') : null)
        || contractsBody.querySelector('#trw-pilot-review-claim')
        || contractsBody.querySelector('#trw-return-review-btn')
        || contractsActions.querySelector('#trw-contract-review-claim')
        || contractsPanel.querySelector('#trw-contract-select')
        || contractsPanel.querySelector('#trw-contracts-close');
      focusChallengeControl(focusTarget);
    }
  }

  function closeChallengeBoard({ restoreFocus = true } = {}) {
    if (!contractsBoardOpen) return false;
    const lastCid = selectedContractId;
    contractsBoardOpen = false;
    pendingClaimContractId = null;
    pendingClaimNonce++;
    pendingPilotClaim = false;
    pendingPilotNonce++;
    pendingStarterReturn = null;
    pendingStarterReturnNonce++;
    renderLeftPane();
    renderContractsPanel();
    if (restoreFocus) {
      const trigger = (leftTab === 'contracts' && lastCid)
        ? leftList.querySelector(`button[data-review-contract="${lastCid}"]`)
        : null;
      focusChallengeControl(trigger || contractsToggleBtn);
    }
    return true;
  }

  function renderContractsPanel() {
    const board = lastChallengeBoard || refreshChallengeBoardSnapshot();
    const sb = board.scoreboard;
    contractsToggleBtn.textContent = `Challenges (${sb.completedCount}/${sb.totalContracts})`;
    contractsToggleBtn.setAttribute('aria-expanded', String(contractsBoardOpen));
    contractsToggleBtn.classList.toggle('is-active', contractsBoardOpen);
    contractsToggleBtn.classList.toggle(
      'has-ready',
      sb.readyCount > 0
      || Boolean(board.pilotObjective?.eligible)
      || Boolean(board.starterBudget?.applies && board.starterBudget.belowReserve && board.starterReturns?.canReturnOptionalNow)
    );
    contractsPanel.hidden = !contractsBoardOpen;
    if (!contractsBoardOpen) {
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }

    const chosen = board.contracts.find(c => c.contractId === selectedContractId)
      || board.contracts.find(c => c.contractId === board.activeContractId)
      || board.contracts[0]
      || null;
    selectedContractId = chosen ? chosen.contractId : null;
    if (pendingClaimContractId && (!chosen || chosen.contractId !== pendingClaimContractId || !chosen.actionSupport.canClaimNow)) {
      pendingClaimContractId = null;
      pendingClaimNonce++;
    }
    if (pendingPilotClaim && !board.pilotObjective?.canClaimNow) {
      pendingPilotClaim = false;
      pendingPilotNonce++;
    }
    if (pendingStarterReturn && !isPendingStarterReturnValid(board, pendingStarterReturn)) {
      pendingStarterReturn = null;
      pendingStarterReturnNonce++;
    }

    contractsHeadingEl.textContent = chosen
      ? `Challenge Board · ${chosen.title}`
      : 'Engineering Challenge Board & Performance Scoreboard';
    contractsSubtitleEl.textContent = `${sb.tierLabel} · Scope: ${sb.evaluatedScopeLabel}`;

    // Populate Contract selector grouped by Tier
    contractSelect.replaceChildren();
    const tiers = [...new Set(board.contracts.map(c => c.tier))].sort((a, b) => a - b);
    for (const tierNum of tiers) {
      const grp = el('optgroup', { label: `Tier ${tierNum} Contracts` });
      for (const c of board.contracts.filter(x => x.tier === tierNum)) {
        const tag = c.status === 'completed' ? 'CLAIMED' : c.eligible ? 'READY' : c.status === 'available' ? 'OPEN' : 'LOCKED';
        const opt = el('option', { value: c.contractId }, `${c.title} [${tag}]`);
        opt.value = c.contractId;
        opt.selected = c.contractId === selectedContractId;
        grp.append(opt);
      }
      contractSelect.append(grp);
    }
    if (selectedContractId) contractSelect.value = selectedContractId;

    contractsBody.replaceChildren();
    contractsActions.replaceChildren();

    // 1. Performance Scoreboard Strip (strictly engine state: contracts, credits, Rival Score, cluster 8-channel summary)
    const clearedProg = el('progress', {
      class: 'trw-prog',
      value: String(sb.completedCount),
      max: String(Math.max(1, sb.totalContracts)),
      'aria-label': `Contracts completed: ${sb.completedCount} of ${sb.totalContracts}`
    });
    const scoreStrip = el('div', { class: 'trw-score-strip', id: 'trw-scoreboard-strip', role: 'region', 'aria-label': 'Performance scoreboard' },
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Contracts Cleared'),
        el('strong', { class: 'trw-score-val' }, `${sb.completedCount} / ${sb.totalContracts}`),
        clearedProg,
        el('span', { class: 'trw-score-sub' }, `${sb.readyCount} ready · ${sb.availableCount} available · ${sb.lockedCount} locked`)
      ),
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Contract Rewards'),
        el('strong', { class: 'trw-score-val' }, sb.creditsClaimedDisplay),
        el('span', { class: 'trw-score-sub' }, `${sb.creditsRemainingDisplay} remaining pool · Balance ${sb.currentCreditsDisplay}`)
      ),
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Cluster Rival Score'),
        el('strong', { class: `trw-score-val ${sb.hasCommissionedCluster ? 'is-ok' : ''}` }, sb.rivalScoreDisplay),
        el('span', { class: 'trw-score-sub' }, sb.nextTier
          ? `Next Tier: ${sb.nextTier.name} (${sb.clusterMetrics.commissioned_racks}/${sb.nextTier.racksRequired} racks)`
          : 'Top Hall Race Tier reached')
      ),
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Live Cluster Metrics'),
        el('strong', { class: 'trw-score-val' }, `${sb.clusterMetricsDisplay.computePts} · ${sb.clusterMetricsDisplay.avgEfficiency}`),
        el('span', { class: 'trw-score-sub' }, `${sb.clusterMetricsDisplay.commissionedRacks} racks · ${sb.clusterMetricsDisplay.interconnected} · Heat ${sb.clusterMetricsDisplay.thermalRatio}`)
      )
    );
    contractsBody.append(scoreStrip);

    // Compact Hall Race Tier Ladder (from state.hallRaceTiers)
    if (sb.hallTiers.length) {
      const ladder = el('ol', { class: 'trw-tier-ladder', id: 'trw-tier-ladder', 'aria-label': 'Hall Race tiers' },
        sb.hallTiers.map(t => el('li', {
          class: `trw-tier-chip ${t.isCurrent ? 'is-current' : ''} ${t.racksMet ? 'is-met' : ''}`,
          'aria-current': t.isCurrent ? 'step' : undefined
        },
          el('strong', {}, `T${t.tier} · ${t.name}`),
          el('span', {}, `${t.racksRequired} racks · Target ${t.targetScore.toLocaleString('en-US')}`)
        ))
      );
      contractsBody.append(ladder);
    }

    // Starter Milestone: Pilot Rack Sign-Off (one-time pre-C01 engineering objective; explicit two-step review/confirm)
    const po = board.pilotObjective;
    if (po) {
      const pilotBadgeClass = po.eligible
        ? 'trw-badge-ready'
        : po.status === 'completed'
          ? 'trw-badge-completed'
          : po.status === 'superseded'
            ? 'trw-badge-superseded'
            : 'trw-badge-available';
      const pilotBadgeLabel = po.eligible
        ? 'READY'
        : po.status === 'completed'
          ? 'CLAIMED ✓'
          : po.status === 'superseded'
            ? 'CLOSED'
            : `${po.metCount}/${po.totalCount} CHECKS`;
      const pilotGates = el('div', { class: 'trw-pilot-gates' },
        (po.gates || []).map(g => el('span', {
          class: `trw-gate-pill ${g.met ? 'is-met' : 'is-miss'}`,
          title: `${g.label}: ${g.actualDisplay} (need ${g.targetDisplay})`
        }, `${g.met ? '✓' : '○'} ${g.label}`))
      );
      const pilotActions = el('div', { class: 'trw-pilot-actions', id: 'trw-pilot-actions' });
      if (po.canClaimNow) {
        if (pendingPilotClaim) {
          const armedPilotNonce = pendingPilotNonce;
          pilotActions.append(
            el('span', { class: 'trw-confirm-prompt', id: 'trw-pilot-confirm-prompt' },
              `Confirm one-time Pilot Rack Sign-Off (${po.qualifyingRackId || 'pilot rack'}) for ${po.rewardDisplay}?`),
            el('button', {
              type: 'button',
              class: 'trw-btn trw-btn-chip trw-btn-primary',
              id: 'trw-pilot-confirm-claim',
              'aria-describedby': 'trw-pilot-confirm-prompt',
              onKeydown: e => {
                if (e.repeat) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              },
              onClick: () => confirmPendingPilotClaim(armedPilotNonce)
            }, `Confirm Pilot Sign-Off (${po.rewardDisplay})`),
            el('button', {
              type: 'button',
              class: 'trw-btn trw-btn-chip trw-btn-ghost',
              id: 'trw-pilot-cancel-claim',
              onClick: () => cancelPendingPilotClaim({
                restoreFocus: true,
                reasonMessage: 'Canceled Pilot Rack Sign-Off review — no credits changed.'
              })
            }, 'Cancel')
          );
        } else {
          pilotActions.append(el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-primary',
            id: 'trw-pilot-review-claim',
            onClick: () => requestPilotClaimReview({ focusPanel: true })
          }, `Review & Claim Pilot Sign-Off · ${po.rewardDisplay}`));
        }
      } else if (po.status === 'completed') {
        pilotActions.append(el('span', { class: 'trw-compat-pill trw-tone-ok', id: 'trw-pilot-status-done' }, `Claimed ✓ (${po.claimKey})`));
      } else if (po.status === 'superseded') {
        pilotActions.append(el('span', { class: 'trw-compat-pill', id: 'trw-pilot-status-closed' }, 'Closed · C01 already completed (no retroactive grant)'));
      } else {
        pilotActions.append(el('span', { class: 'trw-compat-pill trw-tone-warn', id: 'trw-pilot-status-open' }, `Commission 1st 42U rack (${po.metCount}/${po.totalCount} checks)`));
      }

      contractsBody.append(el('section', {
        class: `trw-pilot-card ${po.eligible ? 'is-ready' : `is-${po.status}`}`,
        id: 'trw-pilot-card',
        'aria-label': 'Starter Milestone: Pilot Rack Sign-Off'
      },
        el('div', { class: 'trw-pilot-head' },
          el('strong', { class: 'trw-pilot-title' }, `${po.title} · One-Time Pre-C01 Starter Milestone`),
          el('div', { class: 'trw-contract-meta-row' },
            el('span', { class: `trw-badge ${pilotBadgeClass}`, id: 'trw-pilot-badge' }, pilotBadgeLabel),
            el('span', { class: 'trw-pill trw-pill-reward' }, po.rewardDisplay)
          )
        ),
        el('p', { class: 'trw-contract-sum', id: 'trw-pilot-reason' }, po.reasonText),
        pilotGates,
        pilotActions
      ));
    }

    // Pre-C01 Next-Rack Budget Reserve & Verified Acquisition Return (explicit two-step confirmation; zero unbounded mint)
    const sr = board.starterReturns;
    const sbud = board.starterBudget;
    if ((sbud?.applies && (sbud.belowReserve || (sr && sr.eligibleCount > 0))) || pendingStarterReturn) {
      const returnActions = el('div', { class: 'trw-pilot-actions', id: 'trw-return-actions' });
      if (pendingStarterReturn && sr) {
        const armedReturnNonce = pendingStarterReturnNonce;
        const singleEntry = pendingStarterReturn.mode === 'single'
          ? (sr.eligibleParts || []).find(p => p.uid === pendingStarterReturn.partUid) || null
          : null;
        const promptText = singleEntry
          ? `Confirm returning unused ${singleEntry.name} (${singleEntry.uid}) at verified acquisition cost (+${singleEntry.verifiedCost.toLocaleString('en-US')} cr)?`
          : `Confirm returning ${sr.optionalCount} unused optional starter spare${sr.optionalCount === 1 ? '' : 's'} at verified acquisition cost (${sr.optionalRefundDisplay})?`;
        const confirmLabel = singleEntry
          ? `Confirm Return (+${singleEntry.verifiedCost.toLocaleString('en-US')} cr)`
          : `Confirm Return Spares (${sr.optionalRefundDisplay})`;
        returnActions.append(
          el('span', { class: 'trw-confirm-prompt', id: 'trw-return-confirm-prompt' }, promptText),
          el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-primary',
            id: 'trw-return-confirm-btn',
            'aria-describedby': 'trw-return-confirm-prompt',
            onKeydown: e => {
              if (e.repeat) {
                e.preventDefault();
                e.stopPropagation();
              }
            },
            onClick: () => confirmPendingStarterReturn(armedReturnNonce)
          }, confirmLabel),
          el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-ghost',
            id: 'trw-return-cancel-btn',
            onClick: () => cancelPendingStarterReturn({
              restoreFocus: true,
              reasonMessage: 'Canceled pre-C01 starter inventory return — no parts or credits changed.'
            })
          }, 'Cancel')
        );
      } else if (sr?.canReturnOptionalNow) {
        returnActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-primary',
          id: 'trw-return-review-btn',
          onClick: () => requestStarterReturnReview({ mode: 'optional_batch', focusPanel: true })
        }, `Review Return ${sr.optionalCount} Optional Spare${sr.optionalCount === 1 ? '' : 's'} · ${sr.optionalRefundDisplay}`));
      } else if (sr && sr.eligibleCount > 0) {
        returnActions.append(el('span', { class: 'trw-compat-pill' }, `${sr.eligibleCount} unused part${sr.eligibleCount === 1 ? '' : 's'} eligible for verified return in Inventory (${sr.totalRefundDisplay})`));
      }

      const summaryLine = sbud?.belowReserve
        ? `C01 next-rack reserve requires ${Number(sbud.minRemainingRequiredSpend || 0).toLocaleString('en-US')} cr remaining (available w/ pilot bonus: ${Number(sbud.availableRunway || 0).toLocaleString('en-US')} cr; short ${Number(sbud.shortfallCredits || 0).toLocaleString('en-US')} cr). Return unused procured starter parts at 100% verified acquisition cost before C01 (no loot, no minting).`
        : `C01 next-rack reserve healthy (${Number(sbud?.discretionaryHeadroom || 0).toLocaleString('en-US')} cr discretionary headroom). Unused procured common starter parts remain 100% returnable at verified acquisition cost before C01.`;

      contractsBody.append(el('section', {
        class: `trw-pilot-card ${sbud?.belowReserve ? 'is-warn' : 'is-available'}`,
        id: 'trw-starter-return-card',
        'aria-label': 'Pre-C01 Budget Reserve & Verified Starter Inventory Return'
      },
        el('div', { class: 'trw-pilot-head' },
          el('strong', { class: 'trw-pilot-title' }, 'Pre-C01 Budget Reserve & Verified Acquisition Return'),
          el('div', { class: 'trw-contract-meta-row' },
            el('span', { class: `trw-badge ${sbud?.belowReserve ? 'trw-badge-locked' : 'trw-badge-available'}`, id: 'trw-return-badge' },
              sbud?.belowReserve ? `SHORT ${sbud.shortfallCredits.toLocaleString('en-US')} CR` : 'RESERVE OK'),
            sr && sr.optionalCount > 0
              ? el('span', { class: 'trw-pill trw-pill-reward' }, `${sr.optionalCount} spares · ${sr.optionalRefundDisplay}`)
              : null
          )
        ),
        el('p', { class: 'trw-contract-sum', id: 'trw-return-summary' }, summaryLine),
        returnActions
      ));
    }

    if (!chosen) {
      contractsBody.append(el('p', { class: 'trw-empty' }, 'No engineering contracts provided by the game engine.'));
      contractsActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-ghost',
        id: 'trw-contract-footer-close',
        onClick: () => closeChallengeBoard()
      }, 'Close'));
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }

    // 2. Selected Contract Challenge Detail & Status Banner
    const statusTone = chosen.status === 'completed'
      ? 'ok'
      : chosen.eligible
        ? 'ok'
        : chosen.status === 'locked'
          ? 'warn'
          : 'err';
    const statusBannerText = chosen.status === 'completed'
      ? `Completed & Claimed ✓${chosen.claimKey ? ` (${chosen.claimKey})` : ''}`
      : chosen.eligible
        ? `All ${chosen.gateEval.metCount}/${chosen.gateEval.totalCount} authoritative engine gates passed — ready for explicit review & claim.`
        : chosen.status === 'locked'
          ? `Locked (${chosen.blockReason}) — Prerequisites: ${chosen.prereqSummary}.`
          : `Not Yet Eligible (${chosen.blockReason || 'UNMET_GATES'}) — ${chosen.blockReasonText || 'Meet all 8 gates below.'}`;

    const detailHeader = el('div', { class: 'trw-contract-detail-head' },
      el('div', { class: 'trw-contract-meta-row' },
        el('span', { class: `trw-badge trw-badge-${chosen.eligible ? 'ready' : chosen.status}` },
          chosen.eligible ? 'READY' : String(chosen.status || '').toUpperCase()),
        el('span', { class: 'trw-compat-pill' }, `Tier ${chosen.tier}`),
        el('span', { class: 'trw-compat-pill' }, `Prereq: ${chosen.prereqSummary}`),
        el('span', { class: 'trw-pill trw-pill-reward' }, chosen.rewardDisplay)
      ),
      el('p', { class: 'trw-contract-sum' }, chosen.summary),
      chosen.successCriteria ? el('p', { class: 'trw-inspect-tip' }, `Success Criteria: ${chosen.successCriteria}`) : null
    );
    const statusBanner = el('div', {
      class: `trw-inspect-compat trw-tone-${statusTone}`,
      id: 'trw-contract-status-banner'
    }, statusBannerText);
    contractsBody.append(detailHeader, statusBanner);

    // 3. All 8 Authoritative Engine Gates Table (zero hidden gates!)
    const gateTbody = el('tbody');
    for (const g of chosen.gateEval.gates) {
      gateTbody.append(el('tr', { class: g.met ? 'is-gate-met' : 'is-gate-miss', dataset: { gateKey: g.key } },
        el('th', { scope: 'row' }, g.label),
        el('td', { class: 'trw-num' }, g.targetDisplay),
        el('td', { class: 'trw-num' }, g.actualDisplay),
        el('td', {}, el('span', { class: `trw-delta ${g.met ? 'is-pos' : 'is-warn'}` }, g.gapText)),
        el('td', {}, el('span', { class: `trw-gate-pill ${g.met ? 'is-met' : 'is-miss'}` }, g.met ? 'PASS' : 'FAIL'))
      ));
    }
    const gatesTable = el('table', {
      class: 'trw-compare-table trw-contract-gates-table',
      id: 'trw-contract-gates-table',
      style: '--col-2:"Requirement";--col-3:"Live Metric";--col-4:"Margin / Gap";--col-5:"Status"'
    },
      el('caption', { id: 'trw-contract-gates-caption', class: 'trw-sr-only' }, `All ${chosen.gateEval.totalCount} authoritative engine gates for ${chosen.title}`),
      el('thead', {},
        el('tr', {},
          el('th', { scope: 'col' }, 'Engine Gate (8/8)'),
          el('th', { scope: 'col' }, 'Requirement'),
          el('th', { scope: 'col' }, 'Live Metric'),
          el('th', { scope: 'col' }, 'Margin / Gap'),
          el('th', { scope: 'col' }, 'Status')
        )
      ),
      gateTbody
    );
    contractsBody.append(
      el('div', { class: 'trw-table-wrap trw-contract-table-wrap', tabindex: '0', role: 'region', 'aria-labelledby': 'trw-contract-gates-caption' }, gatesTable)
    );

    // 4. Commissioned Racks & Clusters Readiness Breakdown (strictly from state.fleet)
    const rackSection = el('div', { class: 'trw-contract-racks-box', id: 'trw-contract-racks-section' });
    const clusterChips = sb.clusters.length
      ? el('div', { class: 'trw-cluster-chips' },
        sb.clusters.map(cl => el('span', { class: `trw-compat-pill ${cl.connected ? 'trw-tone-ok' : 'trw-tone-warn'}` },
          `${cl.id}: ${cl.rackCount} racks · ${cl.connected ? 'Linked' : 'Unlinked'} · ${cl.commissioned ? `Score ${cl.score.toLocaleString('en-US')}` : 'Uncommissioned'}`
        ))
      )
      : null;
    rackSection.append(
      el('div', { class: 'trw-section-head' },
        el('h4', { class: 'trw-sub-title' }, `Commissioned Racks Readiness (${chosen.rackReadiness.length})`),
        clusterChips
      )
    );
    if (!chosen.rackReadiness.length) {
      rackSection.append(el('p', { class: 'trw-inspect-note' }, 'No commissioned 42U racks yet. Commission racks and seat them in the Cluster Row to satisfy contract gates.'));
    } else {
      const rTbody = el('tbody');
      for (const r of chosen.rackReadiness) {
        const viewBtn = typeof engine.selectAssembly === 'function'
          ? el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-ghost',
            dataset: { viewContractRack: r.id },
            'aria-label': `View ${r.id} on 3D bench`,
            onClick: () => runAction(() => engine.selectAssembly(r.id), 'state')
          }, 'View')
          : null;
        rTbody.append(el('tr', { dataset: { readinessRack: r.id } },
          el('th', { scope: 'row' }, r.id),
          el('td', {}, r.clusterId || 'Unclustered'),
          el('td', { class: 'trw-num' }, `${r.serverCount} srv · ${r.switchCount} sw · ${r.pduCount} pdu`),
          el('td', { class: 'trw-num' }, `${r.computePts.toLocaleString('en-US')} pts`),
          el('td', { class: 'trw-num' }, `${r.avgEfficiencyDisplay} / ${r.thermalDisplay}`),
          el('td', {}, r.readyForContract
            ? el('span', { class: 'trw-gate-pill is-met' }, 'READY')
            : el('span', { class: 'trw-delta is-warn' }, r.blockers.join(' · '))),
          el('td', {}, viewBtn || '—')
        ));
      }
      const racksTable = el('table', {
        class: 'trw-compare-table trw-contract-racks-table',
        id: 'trw-contract-racks-table',
        style: '--col-2:"Cluster";--col-3:"Srv / Sw / PDU";--col-4:"Compute";--col-5:"Eff / Heat";--col-6:"Contract Fit";--col-7:"Bench"'
      },
        el('caption', { id: 'trw-contract-racks-caption', class: 'trw-sr-only' }, `Commissioned rack readiness against ${chosen.title} per-rack requirements`),
        el('thead', {},
          el('tr', {},
            el('th', { scope: 'col' }, 'Rack'),
            el('th', { scope: 'col' }, 'Cluster'),
            el('th', { scope: 'col' }, 'Srv / Sw / PDU'),
            el('th', { scope: 'col' }, 'Compute'),
            el('th', { scope: 'col' }, 'Eff / Heat'),
            el('th', { scope: 'col' }, 'Contract Fit'),
            el('th', { scope: 'col' }, 'Bench')
          )
        ),
        rTbody
      );
      rackSection.append(
        el('div', { class: 'trw-table-wrap trw-contract-racks-wrap', tabindex: '0', role: 'region', 'aria-labelledby': 'trw-contract-racks-caption' }, racksTable)
      );
    }
    contractsBody.append(rackSection);

    // 5. Secondary Details Disclosure (<details> per content-first noise reduction)
    const moreDetails = el('details', { class: 'trw-contract-more' },
      el('summary', {}, 'Recommended Hardware, Reward Pool & Failure Criteria'),
      el('div', { class: 'trw-contract-more-body' },
        el('p', { class: 'trw-inspect-note' }, `Failure Criteria: ${chosen.failureCriteria || UNAVAILABLE_TEXT}`),
        el('p', { class: 'trw-inspect-note' },
          `Guaranteed Reward: +${chosen.rewardCredits.toLocaleString('en-US')} cr + 1× ${(chosen.guaranteedRarity || UNAVAILABLE_TEXT).toUpperCase()} part` +
          (chosen.lootPool ? ` (Pool: ${chosen.lootPool.map(p => p.name).join(', ')})` : ' (Loot pool: Unavailable)')
        ),
        chosen.recommendedItems.length
          ? el('div', { class: 'trw-rec-items' },
            chosen.recommendedItems.map(item => el('button', {
              type: 'button',
              class: 'trw-btn trw-btn-chip trw-btn-ghost',
              disabled: !item.recordKey,
              dataset: { inspectRecSku: item.skuId },
              onClick: () => { if (item.recordKey) openInspector(item.recordKey); }
            }, `${item.name} · Owned ×${item.ownedQty}`))
          )
          : null
      )
    );
    contractsBody.append(
      moreDetails,
      el('p', { class: 'trw-inspect-note' }, `${board.truthNotice} ${board.actionNotice}`)
    );

    // 6. Explicit Review & Submit Action Footer (ZERO automatic claims, ZERO invented pre-accept mutation)
    const mode = chosen.actionSupport.mode;
    if (mode === 'claim_ready') {
      if (pendingClaimContractId === chosen.contractId) {
        const armedNonce = pendingClaimNonce;
        contractsActions.append(
          el('span', { class: 'trw-confirm-prompt', id: 'trw-contract-confirm-prompt' },
            `Confirm submit ${chosen.contractId} to claim ${chosen.rewardDisplay}?`),
          el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-primary',
            id: 'trw-contract-confirm-claim',
            dataset: { confirmContract: chosen.contractId },
            onKeydown: e => {
              if (e.repeat) {
                e.preventDefault();
                e.stopPropagation();
              }
            },
            onClick: () => confirmPendingContractClaim(chosen.contractId, armedNonce)
          }, `Confirm & Claim ${chosen.contractId}`),
          el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-ghost',
            id: 'trw-contract-cancel-claim',
            onClick: () => cancelPendingContractClaim({
              restoreFocus: true,
              reasonMessage: `Canceled ${chosen.contractId} claim review — no credits or rewards changed.`
            })
          }, 'Cancel Claim')
        );
      } else {
        contractsActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-primary',
          id: 'trw-contract-review-claim',
          dataset: { reviewClaimContract: chosen.contractId },
          onClick: () => requestContractClaimReview(chosen.contractId, { focusPanel: true })
        }, `Review & Claim Reward · ${chosen.contractId}`));
      }
    } else if (mode === 'gate_blocked') {
      contractsActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-danger',
        id: 'trw-contract-check-gates',
        dataset: { checkContractGates: chosen.contractId },
        onClick: () => {
          const fresh = refreshChallengeBoardSnapshot().contracts.find(c => c.contractId === chosen.contractId);
          if (fresh?.actionSupport?.canClaimNow) {
            requestContractClaimReview(chosen.contractId, { focusPanel: true });
            return;
          }
          runAction(() => engine.acceptContract({ contractId: chosen.contractId }), 'contract_updated');
        }
      }, `Verify Gates via Engine (${chosen.blockReason || 'UNMET'})`));
    } else if (mode === 'completed') {
      contractsActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-ghost',
        id: 'trw-contract-submit-disabled',
        disabled: true
      }, 'Completed · Reward Claimed ✓'));
    } else if (mode === 'locked') {
      contractsActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-ghost',
        id: 'trw-contract-submit-disabled',
        disabled: true
      }, `Locked · Prereq Required (${chosen.prereqSummary})`));
    } else {
      contractsActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-ghost',
        id: 'trw-contract-submit-disabled',
        disabled: true
      }, 'Read-Only (Engine Submit Unavailable)'));
    }

    if (state?.activeStage !== 'cluster_row') {
      contractsActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-accent',
        id: 'trw-contract-goto-cluster',
        onClick: () => runAction(() => engine.selectStage('cluster_row'), 'state')
      }, 'Open Cluster Row'));
    }

    contractsActions.append(el('button', {
      type: 'button',
      class: 'trw-btn trw-btn-chip trw-btn-ghost',
      id: 'trw-contract-footer-close',
      onClick: () => closeChallengeBoard()
    }, 'Close'));

    gamepadCtrl?.syncFocusAfterRender();
  }

  function refreshClusterWorkspaceSnapshot() {
    lastClusterWorkspace = buildClusterWorkspace(state, {
      clusterId: state?.activeClusterId || null,
      catalog: engine.catalog || null,
      canSetConnected: typeof engine.setClusterConnected === 'function',
      canCommitCluster: typeof engine.commitAssembly === 'function',
      canExpandCluster: typeof engine.expandCluster === 'function',
      canRepairLegacy: typeof engine.repairLegacyCluster === 'function',
      canInstallRack: typeof engine.installPart === 'function',
      canRemoveRack: typeof engine.removePart === 'function',
      canNavigate: typeof engine.selectAssembly === 'function'
    });
    return lastClusterWorkspace;
  }

  function focusClusterControl(elNode) {
    if (!elNode) return;
    if (gamepadCtrl?.getState()?.active) gamepadCtrl.focusElement(elNode, { markGamepad: true });
    else try { elNode.focus({ preventScroll: true }); } catch {}
  }

  function isPendingClusterActionStillValid(ws, pending) {
    if (!ws || !pending || ws.cluster.id !== pending.clusterId) return false;
    if (pending.kind === 'interconnect_enable') return Boolean(ws.interconnectControl?.canEnable);
    if (pending.kind === 'interconnect_disable') return Boolean(ws.interconnectControl?.canDisable);
    if (pending.kind === 'commission') return Boolean(ws.commissionControl?.canCommission);
    if (pending.kind === 'legacy_repair') return Boolean(ws.legacyRepairControl?.canDecommissionForRepair);
    if (pending.kind === 'expand') {
      return Boolean(
        pending.rackId
        && ws.expansionControl?.canExpand
        && ws.expansionControl.eligibleRackIds.includes(pending.rackId)
      );
    }
    return false;
  }

  function cancelPendingClusterAction({ restoreFocus = true, reasonMessage = null, rerender = true } = {}) {
    if (!pendingClusterAction) return false;
    pendingClusterAction = null;
    pendingClusterNonce++;
    if (reasonMessage) setFeedback('info', 'CLUSTER_ACTION_CANCELED', reasonMessage);
    if (rerender && clusterPanelOpen) {
      renderClusterPanel();
      if (restoreFocus) {
        focusClusterControl(
          clusterActions.querySelector('#trw-cluster-review-legacy-repair')
          || clusterActions.querySelector('#trw-cluster-review-expand')
          || clusterActions.querySelector('#trw-cluster-review-commission')
          || clusterActions.querySelector('#trw-cluster-review-link')
          || clusterPanel.querySelector('#trw-cluster-close')
        );
      }
    }
    return true;
  }

  function requestClusterActionReview(kind, clusterId = null, { focusPanel = true, rackId = null } = {}) {
    if (destroyed) return { ok: false, mutated: false, pendingReview: false };
    const ws = refreshClusterWorkspaceSnapshot();
    const targetId = clusterId || ws.cluster.id;
    const targetRackId = kind === 'expand' ? (rackId || ws.expansionControl?.nextRack?.rackId || null) : null;
    const candidate = { kind, clusterId: targetId, rackId: targetRackId };

    if (!isPendingClusterActionStillValid(ws, candidate)) {
      openClusterPanel({ focusPanel, pendingAction: null });
      const code = kind === 'commission'
        ? (ws.commissionControl.blockReason || 'NOT_ELIGIBLE')
        : kind === 'legacy_repair'
          ? (!ws.cluster.commissioned ? 'CLUSTER_NOT_COMMISSIONED' : 'NO_LEGACY_INCOMPLETE_MEMBER')
          : kind === 'expand'
            ? (!ws.cluster.commissioned ? 'CLUSTER_NOT_COMMISSIONED' : 'NOT_ELIGIBLE')
            : (ws.interconnectControl.blockReason || 'NOT_ELIGIBLE');
      const msg = kind === 'commission'
        ? (ws.commissionControl.blockMessage || 'Cluster is not ready to commission yet.')
        : kind === 'legacy_repair'
          ? 'No legacy uncommissioned member server is locked inside this commissioned cluster.'
          : kind === 'expand'
            ? 'No cluster-ready commissioned 42U rack is available to expand this cluster.'
            : (ws.interconnectControl.blockMessage || 'Optical interconnect cannot be toggled right now.');
      setFeedback('warn', code, msg);
      return { ok: false, mutated: false, pendingReview: false, clusterId: targetId, rackId: targetRackId, code };
    }

    // Repeated trigger while pending review is ALREADY armed (e.g. pressing Gamepad Y or CTA again)
    // MUST NEVER auto-confirm — keep explicit review open until fresh deliberate Confirm activation.
    if (
      clusterPanelOpen
      && pendingClusterAction?.kind === kind
      && pendingClusterAction?.clusterId === targetId
      && (kind !== 'expand' || pendingClusterAction?.rackId === targetRackId)
    ) {
      setFeedback('info', 'CONFIRM_REQUIRED', 'Review cluster action below — press Confirm to execute, or Cancel.');
      if (focusPanel) {
        focusClusterControl(clusterActions.querySelector('#trw-cluster-confirm-action'));
      }
      return { ok: true, mutated: false, pendingReview: true, kind, clusterId: targetId, rackId: targetRackId };
    }

    openClusterPanel({ focusPanel, pendingAction: candidate });
    const legacyTarget = ws.legacyRepairControl?.members?.[0] || null;
    const desc = kind === 'commission'
      ? `Review commissioning ${targetId} (${ws.totals.rackCount} racks · ${ws.totals.computeDisplay}) — press Confirm to lock & score, or Cancel.`
      : kind === 'legacy_repair'
        ? `Review opening reversible legacy maintenance on ${targetId} (${legacyTarget ? `${legacyTarget.serverId} in ${legacyTarget.rackId}` : 'incomplete legacy member'}) — preserves all IDs, claims & rewards; press Confirm or Cancel.`
        : kind === 'expand'
          ? `Review expanding ${targetId} with ${targetRackId} (${ws.totals.rackCount} → ${ws.totals.rackCount + 1} racks) — press Confirm to lock rack into cluster, or Cancel.`
          : kind === 'interconnect_enable'
            ? `Review enabling optical ToR interconnect on ${targetId} (${ws.totals.switchCount} switches) — press Confirm or Cancel.`
            : `Review disabling optical ToR interconnect on ${targetId} — press Confirm or Cancel.`;
    setFeedback('info', 'REVIEW_CLUSTER_ACTION', desc);
    return { ok: true, mutated: false, pendingReview: true, kind, clusterId: targetId, rackId: targetRackId };
  }

  function confirmPendingClusterAction(expectedKind, expectedClusterId, expectedNonce, expectedRackId = null) {
    if (destroyed || busy) return { ok: false, mutated: false, code: 'BUSY' };
    if (
      !clusterPanelOpen
      || !pendingClusterAction
      || pendingClusterAction.kind !== expectedKind
      || pendingClusterAction.clusterId !== expectedClusterId
      || (expectedKind === 'expand' && pendingClusterAction.rackId !== expectedRackId)
      || expectedNonce !== pendingClusterNonce
    ) {
      return { ok: false, mutated: false, code: 'CONFIRM_REQUIRED' };
    }
    const ws = refreshClusterWorkspaceSnapshot();
    const stillValid = isPendingClusterActionStillValid(ws, pendingClusterAction);
    const rackToExpand = pendingClusterAction.rackId || expectedRackId || null;
    pendingClusterAction = null;
    pendingClusterNonce++;
    if (!stillValid) {
      renderClusterPanel();
      return { ok: false, mutated: false, code: 'NOT_ELIGIBLE' };
    }
    if (expectedKind === 'commission') {
      if (typeof engine.commitAssembly !== 'function') {
        renderClusterPanel();
        return { ok: false, mutated: false, code: 'UNSUPPORTED' };
      }
      return runAction(() => engine.commitAssembly({ assemblyId: expectedClusterId }), 'assembly_committed');
    }
    if (expectedKind === 'legacy_repair') {
      if (typeof engine.repairLegacyCluster !== 'function') {
        renderClusterPanel();
        return { ok: false, mutated: false, code: 'UNSUPPORTED' };
      }
      return runAction(() => engine.repairLegacyCluster({ clusterId: expectedClusterId }), 'state');
    }
    if (expectedKind === 'expand') {
      if (typeof engine.expandCluster !== 'function' || !rackToExpand) {
        renderClusterPanel();
        return { ok: false, mutated: false, code: 'UNSUPPORTED' };
      }
      const nextBayId = ws.cluster.nextOpenBayId || null;
      if (nextBayId) selectedSlotId = nextBayId;
      return runAction(
        () => engine.expandCluster({ clusterId: expectedClusterId, rackId: rackToExpand }),
        'assembly_committed',
        nextBayId ? { slotId: nextBayId, animateSlotId: nextBayId } : {}
      );
    }
    if (expectedKind === 'interconnect_enable' || expectedKind === 'interconnect_disable') {
      if (typeof engine.setClusterConnected !== 'function') {
        renderClusterPanel();
        return { ok: false, mutated: false, code: 'UNSUPPORTED' };
      }
      const nextConnected = expectedKind === 'interconnect_enable';
      return runAction(
        () => engine.setClusterConnected({ clusterId: expectedClusterId, connected: nextConnected }),
        'state'
      );
    }
    renderClusterPanel();
    return { ok: false, mutated: false, code: 'INVALID_ACTION' };
  }

  function openClusterPanel({ focusPanel = true, pendingAction = null } = {}) {
    if (compareOpen) {
      compareOpen = false;
      renderComparePanel();
    }
    if (inspectOpen) {
      inspectOpen = false;
      inspectPanel.hidden = true;
    }
    if (contractsBoardOpen) {
      contractsBoardOpen = false;
      pendingClaimContractId = null;
      pendingClaimNonce++;
      pendingPilotClaim = false;
      pendingPilotNonce++;
      pendingStarterReturn = null;
      pendingStarterReturnNonce++;
      renderContractsPanel();
    }
    const ws = refreshClusterWorkspaceSnapshot();
    pendingClusterAction = (pendingAction && isPendingClusterActionStillValid(ws, pendingAction))
      ? { kind: pendingAction.kind, clusterId: pendingAction.clusterId, rackId: pendingAction.rackId || null }
      : null;
    pendingClusterNonce++;
    clusterPanelOpen = true;
    renderClusterPanel();
    if (focusPanel) {
      const focusTarget = (pendingClusterAction ? clusterActions.querySelector('#trw-cluster-confirm-action') : null)
        || clusterActions.querySelector('#trw-cluster-review-legacy-repair')
        || clusterActions.querySelector('#trw-cluster-review-expand')
        || clusterActions.querySelector('#trw-cluster-review-commission')
        || clusterActions.querySelector('#trw-cluster-review-link')
        || clusterPanel.querySelector('#trw-cluster-close');
      focusClusterControl(focusTarget);
    }
  }

  function closeClusterPanel({ restoreFocus = true } = {}) {
    if (!clusterPanelOpen) return false;
    clusterPanelOpen = false;
    pendingClusterAction = null;
    pendingClusterNonce++;
    renderClusterPanel();
    if (restoreFocus) {
      focusClusterControl(clusterToggleBtn);
    }
    return true;
  }

  function renderClusterPanel() {
    const ws = lastClusterWorkspace || refreshClusterWorkspaceSnapshot();
    const cl = ws.cluster;
    const tot = ws.totals;
    const isReadyAction = (!cl.commissioned && (ws.commissionControl.canCommission || ws.interconnectControl.canEnable))
      || (cl.commissioned && (Boolean(ws.expansionControl?.canExpand) || Boolean(ws.legacyRepairControl?.canDecommissionForRepair)));
    clusterToggleBtn.textContent = `Topology (${tot.rackCount}/${tot.minRacks})`;
    clusterToggleBtn.setAttribute('aria-expanded', String(clusterPanelOpen));
    clusterToggleBtn.classList.toggle('is-active', clusterPanelOpen);
    clusterToggleBtn.classList.toggle('has-ready', isReadyAction);
    clusterPanel.hidden = !clusterPanelOpen;
    if (!clusterPanelOpen) {
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }

    if (pendingClusterAction && !isPendingClusterActionStillValid(ws, pendingClusterAction)) {
      pendingClusterAction = null;
      pendingClusterNonce++;
    }

    const stateTag = cl.commissioned
      ? (ws.legacyRepairControl?.canDecommissionForRepair
        ? `COMMISSIONED · TIER ${cl.hallTier} · LEGACY REPAIR`
        : ws.expansionControl?.canExpand
          ? `COMMISSIONED · TIER ${cl.hallTier} · EXPANDABLE`
          : `COMMISSIONED · TIER ${cl.hallTier}`)
      : ws.commissionControl.canCommission
        ? 'READY TO COMMISSION'
        : 'BUILDING';
    clusterHeadingEl.textContent = `Cluster Topology · ${cl.id} [${stateTag}]`;
    clusterSubtitleEl.textContent =
      `Optical ToR Fabric: ${cl.connected ? 'LINKED' : 'UNLINKED'} · ${ws.gateEval.metCount}/${ws.gateEval.totalCount} cluster gates met · ` +
      `${tot.rackCount} seated / ${ws.rackPool.readyToSeat.length} pool / ${ws.rackPool.inProgress.length} building`;
    clusterGotoStageBtn.hidden = state?.activeStage === 'cluster_row';

    clusterBody.replaceChildren();
    clusterActions.replaceChildren();

    // 1. 4-Tile Cluster Engineering Totals Strip (authoritative engine totals only)
    const rackProg = el('progress', {
      class: 'trw-prog',
      max: String(Math.max(1, tot.minRacks)),
      value: String(Math.min(tot.minRacks, tot.rackCount)),
      'aria-label': `Seated cluster racks: ${tot.rackCount} of ${tot.minRacks} minimum`
    });
    const powerProg = el('progress', {
      class: 'trw-prog',
      max: '100',
      value: String(Math.round(tot.powerLoadRatio * 100)),
      'aria-label': `Cluster power utilization: ${Math.round(tot.powerLoadRatio * 100)} percent`
    });
    const heatProg = el('progress', {
      class: 'trw-prog',
      max: '100',
      value: String(Math.round(tot.heatRatio * 100)),
      'aria-label': `Cluster thermal utilization: ${Math.round(tot.heatRatio * 100)} percent`
    });

    clusterBody.append(el('div', { class: 'trw-score-strip', id: 'trw-cluster-totals', role: 'region', 'aria-label': 'Cluster engineering totals' },
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Rack Membership'),
        el('strong', { class: `trw-score-val ${tot.rackCount >= tot.minRacks ? 'is-ok' : ''}` }, `${tot.rackCount} / ${tot.minRacks} min`),
        rackProg,
        el('span', { class: 'trw-score-sub' }, `${tot.serverCount} servers · ${tot.switchCount} sw · ${tot.pduCount} pdu`)
      ),
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Power Draw / Supply'),
        el('strong', { class: `trw-score-val ${tot.powerSupplyW > 0 && tot.powerDrawW <= tot.powerSupplyW ? 'is-ok' : ''}` }, tot.powerDisplay),
        powerProg,
        el('span', { class: 'trw-score-sub' }, tot.powerSupplyW > 0
          ? `${Math.round(tot.powerLoadRatio * 100)}% load · +${Math.round(tot.powerHeadroomW).toLocaleString('en-US')} W margin`
          : 'Seat powered 42U racks')
      ),
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Heat / Cooling'),
        el('strong', { class: `trw-score-val ${tot.coolingCapW > 0 && tot.heatW <= tot.coolingCapW ? 'is-ok' : ''}` }, tot.coolingDisplay),
        heatProg,
        el('span', { class: 'trw-score-sub' }, tot.coolingCapW > 0
          ? `${tot.heatPctDisplay} ratio · +${Math.round(tot.coolingHeadroomW).toLocaleString('en-US')} W margin`
          : 'Seat cooled 42U racks')
      ),
      el('div', { class: 'trw-score-tile' },
        el('span', { class: 'trw-score-lbl' }, 'Compute & Rival Score'),
        el('strong', { class: `trw-score-val ${cl.commissioned ? 'is-ok' : ''}` }, `${tot.computeDisplay} · ${tot.avgEfficiencyDisplay}`),
        el('span', { class: 'trw-score-sub' }, cl.commissioned
          ? `Rival Score: ${tot.rivalScoreDisplay} (Locked)`
          : 'Commission cluster to lock Rival Score')
      )
    ));

    // 2. Visual Rack-to-Cluster Topology Schematic (Optical Fabric Bus + Bay Cards)
    const fabricBus = el('div', {
      class: `trw-fabric-bus ${cl.connected ? 'is-linked' : 'is-unlinked'}`,
      id: 'trw-fabric-bus'
    },
      el('div', { class: 'trw-fabric-title' },
        el('span', { class: `trw-gate-pill ${cl.connected ? 'is-met' : 'is-miss'}` }, cl.connected ? 'LINKED' : 'UNLINKED'),
        el('span', {}, `Optical ToR Fabric (${cl.id})`)
      ),
      el('div', { class: 'trw-fabric-specs' },
        el('span', { class: 'trw-compat-pill' }, `${tot.switchCount} ToR Switch${tot.switchCount === 1 ? '' : 'es'}`),
        el('span', { class: 'trw-compat-pill' }, `Catalog Ports: ${tot.catalogSwitchPortsDisplay}`),
        el('span', { class: 'trw-compat-pill' }, `Catalog Fabric: ${tot.catalogSwitchBandwidthDisplay}`),
        el('span', { class: 'trw-compat-pill' }, 'Per-Port Cables: Unavailable')
      )
    );

    const baysGrid = el('div', { class: 'trw-topology-bays', id: 'trw-topology-bays' });
    const nextReadyRack = ws.rackPool.readyToSeat.find(r => r.readyForCluster) || ws.rackPool.readyToSeat[0] || null;

    for (const bay of ws.bays) {
      const stemCls = !bay.occupied
        ? 'trw-bay-stem is-empty'
        : bay.rack.interconnectActive
          ? 'trw-bay-stem is-linked'
          : 'trw-bay-stem is-unlinked';

      if (bay.occupied && bay.rack) {
        const r = bay.rack;
        const isSel = state?.activeStage === 'cluster_row' && selectedSlotId === bay.slotId;
        const statusLabel = cl.commissioned
          ? 'LOCKED ✓'
          : r.readyForCluster
            ? 'READY'
            : 'NEEDS FIX';
        const statusCls = r.readyForCluster ? 'is-met' : 'is-miss';

        const cardOps = el('div', { class: 'trw-bay-ops' },
          el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-ghost',
            dataset: { topologySelectBay: bay.slotId },
            'aria-label': `Focus ${bay.slotId} holding ${r.rackId} in 3D view`,
            onClick: () => {
              selectedSlotId = bay.slotId;
              if (state?.activeStage !== 'cluster_row') {
                runAction(() => engine.selectStage('cluster_row'), 'state');
              } else {
                setFeedback('info', 'BAY_SELECTED', `Selected ${bay.slotId} (${r.rackId} · ${r.computePts} pts).`);
                renderAll();
              }
            }
          }, 'Focus Bay'),
          r.canInspectRack
            ? el('button', {
              type: 'button',
              class: `trw-btn trw-btn-chip ${r.readyForCluster ? 'trw-btn-ghost' : 'trw-btn-accent'}`,
              dataset: { topologyOpenRack: r.rackId },
              'aria-label': `Open ${r.rackId} in 42U Rack stage`,
              onClick: () => {
                closeClusterPanel({ restoreFocus: false });
                runAction(() => engine.selectAssembly(r.rackId), 'state');
              }
            }, r.readyForCluster ? `Inspect ${r.rackId}` : `Fix ${r.rackId}`)
            : null,
          r.canRemove
            ? el('button', {
              type: 'button',
              class: 'trw-btn trw-btn-chip trw-btn-danger',
              dataset: { topologyRemoveBay: bay.slotId },
              'aria-label': `Remove ${r.rackId} from ${bay.slotId}`,
              onClick: () => runAction(() => engine.removePart({ assemblyId: cl.id, slotId: bay.slotId }), 'part_removed', { slotId: bay.slotId })
            }, 'Remove')
            : null
        );

        baysGrid.append(el('div', { class: 'trw-bay-col' },
          el('div', { class: stemCls, 'aria-hidden': 'true' }),
          el('article', {
            class: `trw-bay-card ${r.readyForCluster ? 'is-ready' : 'is-blocked'} ${isSel ? 'is-selected' : ''}`,
            dataset: { topologyBay: bay.slotId, rackId: r.rackId }
          },
            el('div', { class: 'trw-bay-head' },
              el('span', { class: 'trw-bay-id' }, bay.slotId),
              el('span', { class: `trw-gate-pill ${statusCls}` }, statusLabel)
            ),
            el('h4', { class: 'trw-bay-name' }, `${r.rackId} · ${r.uUsed}/${r.uTotal}U`),
            el('ul', { class: 'trw-bay-metrics', role: 'list' },
              el('li', {}, `Srv ${r.serverCount}/${ws.requirements.min_servers_per_rack} · Sw ${r.switchCount}`),
              el('li', {}, `PDU ${r.pduCount} · ${r.computePts.toLocaleString('en-US')} pts`),
              el('li', {}, `Pwr ${Math.round(r.powerDrawW)}/${Math.round(r.powerSupplyW)} W`),
              el('li', {}, `Heat ${Math.round(r.heatW)}/${Math.round(r.coolingCapW)} W (${r.heatRatioDisplay})`)
            ),
            !r.readyForCluster && r.clusterBlockers.length
              ? el('p', { class: 'trw-bay-blocker' }, r.clusterBlockers[0])
              : null,
            cardOps
          )
        ));
      } else {
        const canSeatHere = Boolean(nextReadyRack && nextReadyRack.canSeat && !cl.commissioned);
        const expandRack = cl.commissioned ? (ws.expansionControl?.nextRack || null) : null;
        const canExpandHere = Boolean(expandRack && expandRack.canExpand && bay.slotId === cl.nextOpenBayId);
        baysGrid.append(el('div', { class: 'trw-bay-col' },
          el('div', { class: stemCls, 'aria-hidden': 'true' }),
          el('article', {
            class: 'trw-bay-card is-open',
            dataset: { topologyBay: bay.slotId }
          },
            el('div', { class: 'trw-bay-head' },
              el('span', { class: 'trw-bay-id' }, bay.slotId),
              el('span', { class: 'trw-compat-pill' }, canExpandHere ? 'EXPAND' : 'OPEN')
            ),
            el('p', { class: 'trw-bay-empty-note' },
              cl.commissioned
                ? (canExpandHere
                  ? `${expandRack.rackId} ready in Rack Pool (${expandRack.serverCount} srv · ${expandRack.computePts} pts). Review to expand ${cl.id}.`
                  : 'Expansion bay — build & commission a qualified 42U rack (2+ servers) to expand this cluster.')
                : canSeatHere
                  ? `${nextReadyRack.rackId} ready in Rack Pool (${nextReadyRack.serverCount} srv · ${nextReadyRack.computePts} pts).`
                  : 'Empty 42U bay — commission a 42U rack to seat here.'
            ),
            canSeatHere
              ? el('div', { class: 'trw-bay-ops' },
                el('button', {
                  type: 'button',
                  class: 'trw-btn trw-btn-chip trw-btn-accent',
                  dataset: { topologySeatBay: bay.slotId, topologySeatRack: nextReadyRack.rackId },
                  'aria-label': `Seat ${nextReadyRack.rackId} into ${bay.slotId}`,
                  onClick: () => {
                    selectedSlotId = bay.slotId;
                    runAction(
                      () => engine.installPart({ assemblyId: cl.id, slotId: bay.slotId, partId: nextReadyRack.rackId }),
                      'part_installed',
                      { slotId: bay.slotId, animateSlotId: bay.slotId }
                    );
                  }
                }, `+ Seat ${nextReadyRack.rackId}`)
              )
              : canExpandHere
                ? el('div', { class: 'trw-bay-ops' },
                  el('button', {
                    type: 'button',
                    class: 'trw-btn trw-btn-chip trw-btn-primary',
                    dataset: { topologyExpandBay: bay.slotId, topologyExpandRack: expandRack.rackId },
                    'aria-label': `Review expanding ${cl.id} with ${expandRack.rackId} into ${bay.slotId}`,
                    onClick: () => requestClusterActionReview('expand', cl.id, { rackId: expandRack.rackId, focusPanel: true })
                  }, `Review Expand +${expandRack.rackId}`)
                )
                : null
          )
        ));
      }
    }

    clusterBody.append(el('div', { class: 'trw-topology-wrap', id: 'trw-cluster-topology', role: 'region', 'aria-label': 'Visual rack-to-cluster topology' },
      fabricBus,
      baysGrid
    ));

    // 3. Actionable Fix Navigation Strip (resolves unmet requirements without auto-mutating!)
    if (ws.fixActions.length) {
      const fixBox = el('div', { class: 'trw-cluster-fixes', id: 'trw-cluster-fixes', role: 'region', 'aria-label': 'Actionable cluster next steps' });
      for (const fx of ws.fixActions.slice(0, 3)) {
        fixBox.append(el('div', { class: 'trw-cluster-fix-row' },
          el('span', {}, fx.detail),
          el('button', {
            type: 'button',
            class: `trw-btn trw-btn-chip ${fx.tone === 'ok' ? 'trw-btn-primary' : fx.tone === 'warn' ? 'trw-btn-accent' : 'trw-btn-ghost'}`,
            dataset: { clusterFixId: fx.id },
            onClick: () => {
              const act = fx.action;
              if (!act) return;
              if (act.type === 'select_assembly') {
                closeClusterPanel({ restoreFocus: false });
                runAction(() => engine.selectAssembly(act.assemblyId), 'state');
              } else if (act.type === 'install_rack') {
                selectedSlotId = act.slotId;
                runAction(
                  () => engine.installPart({ assemblyId: act.assemblyId, slotId: act.slotId, partId: act.partId }),
                  'part_installed',
                  { slotId: act.slotId, animateSlotId: act.slotId }
                );
              } else if (act.type === 'review_expand_cluster') {
                requestClusterActionReview('expand', act.clusterId, { rackId: act.rackId, focusPanel: true });
              } else if (act.type === 'review_legacy_repair') {
                requestClusterActionReview('legacy_repair', act.clusterId, { focusPanel: true });
              } else if (act.type === 'open_challenges') {
                openChallengeBoard(act.contractId, { focusPanel: true });
              }
            }
          }, fx.label)
        ));
      }
      clusterBody.append(fixBox);
    }

    // 4. Authoritative 8-Gate Cluster Commission Readiness Table (responsive @container stacked)
    const gatesTable = el('table', {
      class: 'trw-compare-table trw-contract-gates-table trw-cluster-gates-table',
      id: 'trw-cluster-gates-table',
      style: '--col-2:"Requirement";--col-3:"Live Metric";--col-4:"Margin / Blocker";--col-5:"Status"'
    },
      el('caption', { id: 'trw-cluster-gates-caption', class: 'trw-sr-only' }, `Authoritative cluster readiness gates for ${cl.id}`),
      el('thead', {},
        el('tr', {},
          el('th', { scope: 'col' }, `Cluster Gate (${ws.gateEval.metCount}/${ws.gateEval.totalCount})`),
          el('th', { scope: 'col' }, 'Requirement'),
          el('th', { scope: 'col' }, 'Live Metric'),
          el('th', { scope: 'col' }, 'Margin / Blocker'),
          el('th', { scope: 'col' }, 'Status')
        )
      ),
      el('tbody', {},
        ws.gateEval.gates.map(g => el('tr', { dataset: { clusterGateKey: g.key } },
          el('th', { scope: 'row' }, g.label),
          el('td', {}, g.requirementText),
          el('td', {}, g.actualText),
          el('td', { class: g.met ? 'trw-delta-pos' : 'trw-delta-neg' }, g.marginText),
          el('td', {}, el('span', { class: `trw-gate-pill ${g.met ? 'is-met' : 'is-miss'}` }, g.met ? 'PASS' : 'FAIL'))
        ))
      )
    );
    clusterBody.append(el('div', {
      class: 'trw-table-wrap trw-cluster-gates-wrap',
      tabindex: '0',
      role: 'region',
      'aria-labelledby': 'trw-cluster-gates-caption'
    }, gatesTable));

    // 5. Rack Pool & Building Racks Table (when any unclustered racks exist)
    const poolRows = [
      ...ws.rackPool.readyToSeat.map(r => ({ ...r, poolState: r.readyForCluster ? 'Ready in Pool' : 'Commissioned (Needs 2nd Server)' })),
      ...ws.rackPool.inProgress.map(r => ({ ...r, poolState: 'Building (Uncommissioned)' }))
    ];
    if (poolRows.length) {
      const poolTable = el('table', {
        class: 'trw-compare-table trw-contract-racks-table trw-cluster-pool-table',
        id: 'trw-cluster-pool-table',
        style: '--col-2:"State";--col-3:"Hardware";--col-4:"Power / Heat";--col-5:"Action"'
      },
        el('caption', { id: 'trw-cluster-pool-caption', class: 'trw-sr-only' }, 'Unclustered racks in Rack Pool and in-progress builds'),
        el('thead', {},
          el('tr', {},
            el('th', { scope: 'col' }, 'Rack'),
            el('th', { scope: 'col' }, 'State'),
            el('th', { scope: 'col' }, 'Hardware'),
            el('th', { scope: 'col' }, 'Power / Heat'),
            el('th', { scope: 'col' }, 'Action')
          )
        ),
        el('tbody', {},
          poolRows.map(r => el('tr', {},
            el('th', { scope: 'row' }, r.rackId),
            el('td', {}, r.poolState),
            el('td', {}, `${r.serverCount} srv · ${r.switchCount} sw · ${r.pduCount} pdu · ${r.computePts} pts`),
            el('td', {}, `${Math.round(r.powerDrawW)}/${Math.round(r.powerSupplyW)} W · ${r.heatRatioDisplay}`),
            el('td', {},
              el('div', { class: 'trw-bay-ops' },
                r.canSeat && r.targetBayId
                  ? el('button', {
                    type: 'button',
                    class: 'trw-btn trw-btn-chip trw-btn-accent',
                    dataset: { poolSeatRack: r.rackId },
                    'aria-label': `Seat ${r.rackId} into ${r.targetBayId}`,
                    onClick: () => {
                      selectedSlotId = r.targetBayId;
                      runAction(
                        () => engine.installPart({ assemblyId: cl.id, slotId: r.targetBayId, partId: r.rackId }),
                        'part_installed',
                        { slotId: r.targetBayId, animateSlotId: r.targetBayId }
                      );
                    }
                  }, `Seat → ${r.targetBayId}`)
                  : r.canExpand && r.targetBayId
                    ? el('button', {
                      type: 'button',
                      class: 'trw-btn trw-btn-chip trw-btn-primary',
                      dataset: { poolExpandRack: r.rackId },
                      'aria-label': `Review expanding ${cl.id} with ${r.rackId} into ${r.targetBayId}`,
                      onClick: () => requestClusterActionReview('expand', cl.id, { rackId: r.rackId, focusPanel: true })
                    }, `Review Expand → ${r.targetBayId}`)
                    : null,
                r.canInspectRack
                  ? el('button', {
                    type: 'button',
                    class: 'trw-btn trw-btn-chip trw-btn-ghost',
                    dataset: { poolOpenRack: r.rackId },
                    'aria-label': `Open ${r.rackId} in 42U Rack stage`,
                    onClick: () => {
                      closeClusterPanel({ restoreFocus: false });
                      runAction(() => engine.selectAssembly(r.rackId), 'state');
                    }
                  }, `Open ${r.rackId}`)
                  : null
              )
            )
          ))
        )
      );
      clusterBody.append(el('div', { class: 'trw-contract-racks-box' },
        el('h4', { class: 'trw-sub-title' }, `Rack Pool & In-Progress Racks (${poolRows.length})`),
        el('div', {
          class: 'trw-table-wrap trw-cluster-pool-wrap',
          tabindex: '0',
          role: 'region',
          'aria-labelledby': 'trw-cluster-pool-caption'
        }, poolTable)
      ));
    }

    // 6. Native <details> Disclosure: Unavailable Engine Telemetry & Authoritative Scope
    clusterBody.append(el('details', { class: 'trw-contract-more trw-cluster-more' },
      el('summary', {}, `Engine Scope & Unavailable Telemetry (${ws.unavailableFields.length} fields)`),
      el('div', { class: 'trw-contract-more-body' },
        el('ul', { class: 'trw-unavail-list', role: 'list' },
          ws.unavailableFields.map(f => el('li', {},
            el('strong', {}, `${f.label}: `),
            el('span', { class: 'trw-unavail' }, `${f.value}`),
            ` — ${f.detail}`
          ))
        ),
        el('p', { class: 'trw-inspect-note' }, ws.dataSourceNote),
        el('p', { class: 'trw-inspect-note' }, ws.engineLimitsNote)
      )
    ));

    // 7. Pinned Action Footer: Explicit Two-Step Review -> Confirm / Cancel for Interconnect, Commission, Expansion & Legacy Repair!
    if (pendingClusterAction) {
      const armedNonce = pendingClusterNonce;
      const actKind = pendingClusterAction.kind;
      const actClusterId = pendingClusterAction.clusterId;
      const actRackId = pendingClusterAction.rackId || null;
      const expandRackInfo = actKind === 'expand'
        ? ws.rackPool.readyToSeat.find(r => r.rackId === actRackId) || null
        : null;
      const legacyTarget = actKind === 'legacy_repair'
        ? ws.legacyRepairControl?.members?.[0] || null
        : null;
      const promptText = actKind === 'commission'
        ? `Confirm permanently commissioning ${actClusterId} (${ws.commissionControl.summaryText})? Locks cluster & member racks.`
        : actKind === 'legacy_repair'
          ? `Confirm opening reversible legacy maintenance on ${actClusterId} (${legacyTarget ? `${legacyTarget.serverId} in ${legacyTarget.rackId}` : 'uncommissioned member'})? Unlocks ${actClusterId} for legal unmount/finish/remount while preserving all IDs, claims, rewards & other racks.`
          : actKind === 'expand'
            ? `Confirm permanently expanding ${actClusterId} with ${actRackId}${expandRackInfo ? ` (${expandRackInfo.serverCount} srv · +${expandRackInfo.computePts} pts)` : ''}? Locks ${actRackId} into ${actClusterId} (${tot.rackCount} → ${tot.rackCount + 1} racks) and updates Hall Tier.`
            : actKind === 'interconnect_enable'
              ? `Confirm enabling optical ToR interconnect on ${actClusterId} across ${tot.rackCount} racks (${tot.switchCount} ToR switches)?`
              : `Confirm disabling optical ToR interconnect on ${actClusterId}? Commissioning requires optical interconnect.`;
      const confirmLabel = actKind === 'commission'
        ? `Confirm & Commission ${actClusterId}`
        : actKind === 'legacy_repair'
          ? `Confirm Unlock ${actClusterId} for Legacy Repair`
          : actKind === 'expand'
            ? `Confirm Expand ${actClusterId} +${actRackId}`
            : actKind === 'interconnect_enable'
              ? `Confirm Enable Interconnect · ${actClusterId}`
              : `Confirm Disable Interconnect · ${actClusterId}`;

      clusterActions.append(
        el('span', { class: 'trw-confirm-prompt', id: 'trw-cluster-confirm-prompt' }, promptText),
        el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-primary',
          id: 'trw-cluster-confirm-action',
          'aria-describedby': 'trw-cluster-confirm-prompt',
          dataset: {
            confirmClusterAction: actKind,
            confirmClusterId: actClusterId,
            ...(actRackId ? { confirmRackId: actRackId } : {})
          },
          onKeydown: e => {
            if (e.repeat) {
              e.preventDefault();
              e.stopPropagation();
            }
          },
          onClick: () => confirmPendingClusterAction(actKind, actClusterId, armedNonce, actRackId)
        }, confirmLabel),
        el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-ghost',
          id: 'trw-cluster-cancel-action',
          onClick: () => cancelPendingClusterAction({
            restoreFocus: true,
            reasonMessage: `Canceled ${actClusterId} review — no cluster link, expansion, maintenance, or commission state changed.`
          })
        }, 'Cancel')
      );
    } else {
      // Interconnect button
      const ic = ws.interconnectControl;
      if (ic.mode === 'ready_enable') {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-accent',
          id: 'trw-cluster-review-link',
          dataset: { reviewClusterLink: 'enable' },
          onClick: () => requestClusterActionReview('interconnect_enable', cl.id, { focusPanel: true })
        }, 'Review & Enable Interconnect'));
      } else if (ic.mode === 'ready_disable') {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-ghost',
          id: 'trw-cluster-review-link',
          dataset: { reviewClusterLink: 'disable' },
          onClick: () => requestClusterActionReview('interconnect_disable', cl.id, { focusPanel: true })
        }, 'Review & Unlink Interconnect'));
      } else if (ic.mode === 'blocked_verify') {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-danger',
          id: 'trw-cluster-verify-link',
          onClick: () => {
            const fresh = refreshClusterWorkspaceSnapshot();
            if (fresh.interconnectControl.canEnable) {
              requestClusterActionReview('interconnect_enable', cl.id, { focusPanel: true });
              return;
            }
            runAction(() => engine.setClusterConnected({ clusterId: cl.id, connected: true }), 'state');
          }
        }, `Verify Interconnect (${ic.blockReason || 'UNMET'})`));
      } else {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-ghost',
          id: 'trw-cluster-link-disabled',
          disabled: true
        }, ic.mode === 'locked_commissioned'
          ? 'Optical Interconnect Locked ✓'
          : ic.mode === 'unavailable'
            ? 'Interconnect Read-Only'
            : 'Seat Racks to Enable Interconnect'));
      }

      // Commission or Expansion button
      const cc = ws.commissionControl;
      if (cc.mode === 'ready_review') {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-primary',
          id: 'trw-cluster-review-commission',
          dataset: { reviewClusterCommission: cl.id },
          onClick: () => requestClusterActionReview('commission', cl.id, { focusPanel: true })
        }, `Review & Commission · ${cl.id}`));
      } else if (cc.mode === 'blocked_verify') {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-danger',
          id: 'trw-cluster-verify-commission',
          onClick: () => {
            const fresh = refreshClusterWorkspaceSnapshot();
            if (fresh.commissionControl.canCommission) {
              requestClusterActionReview('commission', cl.id, { focusPanel: true });
              return;
            }
            runAction(() => engine.commitAssembly({ assemblyId: cl.id }), 'assembly_committed');
          }
        }, `Verify Commission via Engine (${cc.blockReason || 'UNMET'})`));
      } else if (cc.mode === 'completed') {
        if (ws.expansionControl?.canExpand && ws.expansionControl.nextRack) {
          const nextExpand = ws.expansionControl.nextRack;
          clusterActions.append(el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-primary',
            id: 'trw-cluster-review-expand',
            dataset: { reviewClusterExpand: cl.id, expandRackId: nextExpand.rackId },
            onClick: () => requestClusterActionReview('expand', cl.id, { rackId: nextExpand.rackId, focusPanel: true })
          }, `Review & Expand ${cl.id} +${nextExpand.rackId}`));
        } else {
          clusterActions.append(el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-chip trw-btn-ghost',
            id: 'trw-cluster-commission-disabled',
            disabled: true
          }, `Commissioned · Tier ${cl.hallTier} · Score ${tot.rivalScoreDisplay} ✓`));
        }
      } else {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-ghost',
          id: 'trw-cluster-commission-disabled',
          disabled: true
        }, cc.mode === 'unavailable' ? 'Commission Read-Only' : `Commission Locked (${cc.blockReason || 'NO_CLUSTER'})`));
      }

      if (ws.legacyRepairControl?.canDecommissionForRepair) {
        clusterActions.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-accent',
          id: 'trw-cluster-review-legacy-repair',
          dataset: { reviewLegacyRepair: cl.id },
          onClick: () => requestClusterActionReview('legacy_repair', cl.id, { focusPanel: true })
        }, `Review Legacy Repair · ${cl.id}`));
      }

      clusterActions.append(el('button', {
        type: 'button',
        class: 'trw-btn trw-btn-chip trw-btn-ghost',
        id: 'trw-cluster-footer-close',
        onClick: () => closeClusterPanel()
      }, 'Close'));
    }

    gamepadCtrl?.syncFocusAfterRender();
  }

  function renderLeftPane() {
    leftList.replaceChildren();
    const assembly = getActiveAssembly();
    const slots = assembly?.slots || [];
    const selectedSlot = slots.find(s => s.slotId === selectedSlotId) || null;
    const matchesSearch = text => !searchQuery || String(text || '').toLowerCase().includes(searchQuery);
    lastCatalogIndex = buildInspectionCatalog(state, assembly, assets);

    const isContracts = leftTab === 'contracts';
    filterBar.hidden = isContracts;
    contractFilterBar.hidden = !isContracts;
    if (!isContracts) {
      const source = leftTab === 'inventory' ? 'inventory' : 'catalog';
      const cats = deriveCategoryOptions(lastCatalogIndex, source);
      if (!cats.includes(filterCategory)) filterCategory = 'All';
      filterCatSelect.replaceChildren();
      for (const c of cats) {
        const opt = el('option', { value: c }, c === 'All' ? 'All Categories' : c);
        opt.value = c;
        opt.selected = c === filterCategory;
        filterCatSelect.append(opt);
      }
      filterCatSelect.value = filterCategory;
      filterOwnedBtn.hidden = source !== 'catalog';
      const hasActiveFilters = Boolean(searchQuery || filterCategory !== 'All' || filterFitsOnly || (source === 'catalog' && filterOwnedOnly));
      filterResetBtn.hidden = !hasActiveFilters;
    }

    if (leftTab === 'inventory') {
      const allInv = lastCatalogIndex.filter(r => r.source === 'inventory');
      const items = filterCatalogRecords(lastCatalogIndex, {
        source: 'inventory',
        query: searchQuery,
        category: filterCategory,
        fitsOnly: filterFitsOnly
      });
      lastFilteredCount = items.length;
      filterCountEl.textContent = `${items.length}/${allInv.length}`;
      if (!items.length) {
        leftList.append(el('p', { class: 'trw-empty' }, allInv.length
          ? 'No owned parts match the active filters. Clear filters to show all inventory.'
          : 'No matching parts in inventory. Switch to Procure to order verified components.'));
        return;
      }
      for (const rec of items) {
        const item = rec.raw;
        const asset = assets[item.assetKey];
        const targetSlot = (selectedSlot && !selectedSlot.occupied && selectedSlot.slotKind === item.slotKind)
          ? selectedSlot
          : slots.find(s => !s.occupied && s.slotKind === item.slotKind) || null;
        const isClusterExpandCandidate = Boolean(
          assembly?.kind === 'cluster_row'
          && assembly.commissioned
          && item.slotKind === 'commissioned_rack'
          && typeof engine.expandCluster === 'function'
          && targetSlot
        );
        const isUncommServerOnRack = Boolean(
          assembly?.kind === 'rack_42u'
          && item.slotKind === 'server'
          && item.commissioned === false
        );
        const canInstall = Number(item.qty) > 0 && Boolean(assembly && targetSlot) && !isUncommServerOnRack;
        const isPicked = selectedPartId === item.partId;
        const isInspected = inspectOpen && inspectPartKey === rec.key;
        const specs = (item.specs || []).map(sp => el('span', { class: 'trw-spec' }, `${sp.label}: ${sp.value}`));
        const compatTag = el('span', {
          class: `trw-compat-pill trw-tone-${isClusterExpandCandidate ? 'ok' : rec.compat.tone}`
        }, isClusterExpandCandidate
          ? `Expand → ${targetSlot.slotId}`
          : rec.compat.status === 'compatible'
            ? `Fits ${targetSlot?.slotId || rec.compat.firstOpenSlotId}`
            : rec.compat.status === 'uncommissioned_server'
              ? 'Commission Server First'
              : rec.compat.status === 'incompatible_socket'
                ? 'Socket Mismatch'
                : rec.compat.status === 'stage_mismatch'
                  ? rec.compat.requiredStageLabel
                  : 'Restricted');
        const installBtn = el('button', {
          type: 'button',
          class: `trw-btn ${isClusterExpandCandidate ? 'trw-btn-primary' : rec.compat.status === 'incompatible_socket' ? 'trw-btn-danger' : 'trw-btn-accent'}`,
          disabled: !canInstall,
          'aria-label': isClusterExpandCandidate
            ? `Review expanding ${assembly.id} with ${item.name} into ${targetSlot.label}`
            : `Install ${item.name}${targetSlot ? ' into ' + targetSlot.label : ''}`,
          dataset: { installPart: item.partId, targetSlot: targetSlot?.slotId || '' },
          onClick: () => {
            if (!assembly || !targetSlot || isUncommServerOnRack) return;
            if (isClusterExpandCandidate) {
              requestClusterActionReview('expand', assembly.id, { rackId: item.partId, focusPanel: true });
              return;
            }
            selectedPartId = item.partId;
            selectedSlotId = targetSlot.slotId;
            runAction(
              () => engine.installPart({ assemblyId: assembly.id, slotId: targetSlot.slotId, partId: item.partId }),
              'part_installed',
              { slotId: targetSlot.slotId, animateSlotId: targetSlot.slotId }
            );
          }
        }, isUncommServerOnRack
          ? 'Commission First'
          : isClusterExpandCandidate
            ? `Review Expand → ${targetSlot.slotId}`
            : targetSlot ? `Install → ${targetSlot.slotId}` : 'No Open Slot');

        const inspectBtn = el('button', {
          type: 'button',
          class: `trw-btn trw-btn-ghost trw-inspect-btn ${isInspected ? 'is-active' : ''}`,
          dataset: { inspectPart: rec.key },
          'aria-expanded': String(isInspected),
          'aria-label': `Inspect ${item.name}`,
          onClick: () => openInspector(rec.key)
        }, 'Inspect');

        const returnBtn = (item.returnableCount > 0 && Array.isArray(item.returnableUids) && item.returnableUids.length > 0 && typeof engine.returnStarterPart === 'function')
          ? el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-ghost',
            dataset: { returnPartUid: item.returnableUids[0], returnPartId: item.partId },
            'aria-label': `Review returning unused ${item.name} at verified acquisition cost (+${Number(item.returnRefundEach || 0).toLocaleString('en-US')} cr)`,
            onClick: () => requestStarterReturnReview({ mode: 'single', partUid: item.returnableUids[0], focusPanel: true })
          }, `Return · +${Number(item.returnRefundEach || 0).toLocaleString('en-US')} cr`)
          : null;

        const card = el('article', {
          class: `trw-card ${isPicked ? 'is-selected' : ''} ${isInspected ? 'is-inspected' : ''}`,
          dataset: { partId: item.partId, slotKind: item.slotKind, recordKey: rec.key },
          onClick: e => {
            if (e.target.closest('button')) return;
            selectedPartId = isPicked ? null : item.partId;
            renderLeftPane();
            viewport.renderAssembly(assembly, { selectedSlotId, selectedPartKind: selectedPartId ? item.slotKind : null });
          }
        },
          el('div', { class: 'trw-card-head' },
            el('strong', {}, item.name),
            el('span', { class: 'trw-qty' }, `×${item.qty}`)
          ),
          el('div', { class: 'trw-card-meta' },
            el('span', {}, `${item.category} · ${item.slotKind}`),
            compatTag,
            asset ? el('code', { class: 'trw-glb-tag' }, asset.glbUrl === 'cast/kit-gpu-fhfl.glb' ? 'PCIe FHFL' : asset.glbUrl.split('/').pop()) : el('span', { class: 'trw-warn-tag' }, 'Unmapped GLB')
          ),
          specs.length ? el('div', { class: 'trw-specs' }, specs) : null,
          el('div', { class: 'trw-card-actions' }, installBtn, inspectBtn, returnBtn)
        );
        leftList.append(card);
      }
      return;
    }

    if (leftTab === 'procurement') {
      const allCat = lastCatalogIndex.filter(r => r.source === 'catalog');
      const skus = filterCatalogRecords(lastCatalogIndex, {
        source: 'catalog',
        query: searchQuery,
        category: filterCategory,
        fitsOnly: filterFitsOnly,
        ownedOnly: filterOwnedOnly
      });
      lastFilteredCount = skus.length;
      filterCountEl.textContent = `${skus.length}/${allCat.length}`;
      const sbud = state?.starterBudget;
      const sret = state?.starterReturns;
      if (sbud?.applies) {
        const bannerText = sbud.belowReserve
          ? `C01 Next-Rack Reserve Warning: need ${Number(sbud.minRemainingRequiredSpend || 0).toLocaleString('en-US')} cr remaining (${Number(sbud.shortfallCredits || 0).toLocaleString('en-US')} cr short even with Pilot Sign-Off). Optional spares are 100% returnable before C01.`
          : `C01 Next-Rack Budget Reserve: ${Number(sbud.minRemainingRequiredSpend || 0).toLocaleString('en-US')} cr reserved for core 2-rack C01 build · ${Number(sbud.discretionaryHeadroom || 0).toLocaleString('en-US')} cr discretionary headroom.`;
        leftList.append(el('div', {
          class: `trw-budget-banner ${sbud.belowReserve ? 'is-warn' : ''}`,
          id: 'trw-starter-budget-banner',
          role: 'status'
        },
          el('span', {}, bannerText),
          (sbud.belowReserve && sret?.optionalCount > 0 && typeof engine.returnUnusedStarterParts === 'function')
            ? el('button', {
              type: 'button',
              class: 'trw-btn trw-btn-chip trw-btn-primary',
              id: 'trw-budget-review-return',
              onClick: () => requestStarterReturnReview({ mode: 'optional_batch', focusPanel: true })
            }, `Review Return Spares (+${sret.optionalRefund.toLocaleString('en-US')} cr)`)
            : null
        ));
      }
      if (!skus.length) {
        leftList.append(el('p', { class: 'trw-empty' }, allCat.length
          ? 'No catalog parts match the active search/filter criteria.'
          : 'No procurement SKUs provided by the engine.'));
        return;
      }
      for (const rec of skus) {
        const sku = rec.raw;
        const asset = assets[sku.assetKey];
        const specs = (sku.specs || []).map(sp => el('span', { class: 'trw-spec' }, `${sp.label}: ${sp.value}`));
        const benefitText = derivePartBenefitSummary(sku);
        const isInspected = inspectOpen && inspectPartKey === rec.key;
        const compatTag = el('span', {
          class: `trw-compat-pill trw-tone-${rec.compat.tone}`
        }, rec.compat.status === 'compatible'
          ? 'Fits Bench'
          : rec.compat.status === 'incompatible_socket'
            ? 'Socket Mismatch'
            : rec.compat.status === 'stage_mismatch'
              ? rec.compat.requiredStageLabel
              : 'Restricted');
        const reserveWarnPill = sku.exceedsStarterReserve
          ? el('span', {
            class: 'trw-compat-pill trw-tone-warn',
            dataset: { reserveWarn: sku.skuId },
            title: sku.reserveWarning || 'Exceeds C01 next-rack budget reserve.'
          }, 'Reserve Warning')
          : null;
        const orderBtn = el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-primary',
          'aria-disabled': String(!sku.affordable),
          dataset: { procureSku: sku.skuId },
          onClick: () => runAction(() => engine.procurePart({ skuId: sku.skuId, qty: 1 }), 'part_procured')
        }, sku.affordable ? `Order · ${sku.costDisplay}` : (sku.unavailableReason || `Unavailable · ${sku.costDisplay}`));

        const inspectBtn = el('button', {
          type: 'button',
          class: `trw-btn trw-btn-ghost trw-inspect-btn ${isInspected ? 'is-active' : ''}`,
          dataset: { inspectPart: rec.key },
          'aria-expanded': String(isInspected),
          'aria-label': `Inspect ${sku.name}`,
          onClick: () => openInspector(rec.key)
        }, 'Inspect');

        leftList.append(el('article', {
          class: `trw-card ${isInspected ? 'is-inspected' : ''}`,
          dataset: { skuId: sku.skuId, recordKey: rec.key }
        },
          el('div', { class: 'trw-card-head' },
            el('strong', {}, sku.name),
            el('span', { class: 'trw-price' }, sku.costDisplay)
          ),
          ...(sku.skuId === 'cool_manifold_1800' ? [el('p', {}, 'Liquid GPU 4U · Install this loop and a GPU in a modular chassis. Commission the server and mount it in a 42U rack to see the assembled unit.')] : []),
          el('div', { class: 'trw-card-meta' },
            el('span', {}, `${sku.category} · ${sku.slotKind}${rec.ownedQty > 0 ? ` · Owned ×${rec.ownedQty}` : ''}`),
            compatTag,
            reserveWarnPill,
            asset ? el('code', { class: 'trw-glb-tag' }, asset.glbUrl === 'cast/kit-gpu-fhfl.glb' ? 'PCIe FHFL' : asset.glbUrl.split('/').pop()) : null
          ),
          benefitText ? el('p', { class: 'trw-benefit-line' }, benefitText) : null,
          specs.length ? el('div', { class: 'trw-specs' }, specs) : null,
          el('div', { class: 'trw-card-actions' }, orderBtn, inspectBtn)
        ));
      }
      return;
    }

    // Contracts tab (rendered strictly from engine.getState().contracts via pure challenge-board projection)
    const board = lastChallengeBoard || refreshChallengeBoardSnapshot();
    const allContracts = board.contracts || [];
    contractTierSelect.replaceChildren();
    for (const t of (board.tiers || ['All'])) {
      const val = String(t);
      const opt = el('option', { value: val }, val === 'All' ? 'All Tiers' : `Tier ${val}`);
      opt.value = val;
      opt.selected = val === String(contractFilterTier);
      contractTierSelect.append(opt);
    }
    contractTierSelect.value = String(contractFilterTier);
    contractStatusSelect.value = contractFilterStatus;
    const contracts = filterChallengeContracts(allContracts, {
      tier: contractFilterTier,
      status: contractFilterStatus,
      query: searchQuery
    });
    lastFilteredCount = contracts.length;
    lastFilteredContractsCount = contracts.length;
    contractFilterCountEl.textContent = `${contracts.length}/${allContracts.length}`;
    contractFilterResetBtn.hidden = !Boolean(searchQuery || contractFilterTier !== 'All' || contractFilterStatus !== 'All');

    // Compact Starter Milestone card above the 12 contracts (opens two-step review; NEVER claims directly)
    const poTab = board.pilotObjective;
    if (poTab) {
      const pilotMatchesTier = contractFilterTier === 'All' || String(contractFilterTier) === '1';
      const pilotMatchesStatus = contractFilterStatus === 'All'
        || (contractFilterStatus === 'ready' && poTab.eligible)
        || (contractFilterStatus === 'available' && poTab.status === 'available')
        || (contractFilterStatus === 'completed' && poTab.status === 'completed');
      const pilotMatchesQuery = !searchQuery
        || `${poTab.id} ${poTab.title} ${poTab.reasonText} starter pilot`.toLowerCase().includes(searchQuery);
      if (pilotMatchesTier && pilotMatchesStatus && pilotMatchesQuery) {
        const pilotBtn = poTab.canClaimNow
          ? el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-primary',
            dataset: { reviewPilotObjective: poTab.id },
            onClick: () => requestPilotClaimReview({ focusPanel: true })
          }, `Review & Claim · ${poTab.rewardDisplay}`)
          : el('button', {
            type: 'button',
            class: 'trw-btn trw-btn-ghost',
            dataset: { reviewPilotObjective: poTab.id },
            onClick: () => openChallengeBoard(selectedContractId || board.activeContractId || null)
          }, 'Review Checks');
        leftList.append(el('article', {
          class: `trw-card trw-contract is-${poTab.status}${poTab.eligible ? ' is-eligible' : ''}`,
          dataset: { pilotObjective: poTab.id }
        },
          el('div', { class: 'trw-card-head' },
            el('strong', {}, `${poTab.title} (Pre-C01 Starter)`),
            el('span', { class: `trw-badge trw-badge-${poTab.eligible ? 'ready' : poTab.status}` },
              poTab.eligible ? 'READY' : poTab.status === 'completed' ? 'CLAIMED' : poTab.status === 'superseded' ? 'CLOSED' : 'OPEN')
          ),
          el('p', { class: 'trw-contract-sum' }, poTab.reasonText),
          el('div', { class: 'trw-card-meta' },
            el('span', { class: 'trw-contract-reward' }, poTab.rewardDisplay),
            el('span', {}, `${poTab.metCount}/${poTab.totalCount} pilot checks`)
          ),
          el('div', { class: 'trw-card-actions' }, pilotBtn)
        ));
      }
    }

    if (!contracts.length) {
      leftList.append(el('p', { class: 'trw-empty' }, allContracts.length
        ? 'No contracts match the active tier, status, or search filters.'
        : 'No contracts injected by game engine.'));
      return;
    }
    for (const c of contracts) {
      const isReviewed = contractsBoardOpen && selectedContractId === c.contractId;
      const gateProg = el('progress', {
        class: 'trw-prog',
        value: String(c.gateEval.metCount),
        max: String(Math.max(1, c.gateEval.totalCount)),
        'aria-label': `${c.contractId} gate progress: ${c.gateEval.metCount} of ${c.gateEval.totalCount} gates passed`
      });
      const reviewBtn = el('button', {
        type: 'button',
        class: `trw-btn ${isReviewed ? 'trw-btn-accent' : 'trw-btn-ghost'}`,
        dataset: { reviewContract: c.contractId },
        'aria-expanded': String(isReviewed),
        onClick: () => openChallengeBoard(c.contractId)
      }, isReviewed ? 'Reviewing' : 'Review 8 Gates');

      const claimBtn = c.actionSupport.canClaimNow
        ? el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-primary',
          dataset: { acceptContract: c.contractId },
          onClick: () => requestContractClaimReview(c.contractId, { focusPanel: true })
        }, `Review & Claim · ${c.contractId}`)
        : null;

      leftList.append(el('article', {
        class: `trw-card trw-contract is-${c.status}${c.eligible ? ' is-eligible' : ''}${isReviewed ? ' is-inspected' : ''}`,
        dataset: { contractId: c.contractId }
      },
        el('div', { class: 'trw-card-head' },
          el('strong', {}, c.title),
          el('span', { class: `trw-badge trw-badge-${c.eligible ? 'ready' : c.status}` }, c.eligible ? 'READY' : String(c.status || '').toUpperCase())
        ),
        el('div', { class: 'trw-card-meta' },
          el('span', {}, `Tier ${c.tier} · ${c.gateEval.metCount}/${c.gateEval.totalCount} gates`),
          c.blockReason
            ? el('span', { class: `trw-compat-pill trw-tone-${c.status === 'locked' ? 'warn' : 'err'}` }, c.blockReason)
            : (c.status === 'completed'
              ? el('span', { class: 'trw-compat-pill trw-tone-ok' }, 'Claimed ✓')
              : el('span', { class: 'trw-compat-pill trw-tone-ok' }, 'All 8 Gates Met'))
        ),
        gateProg,
        el('p', { class: 'trw-contract-sum' }, c.summary),
        el('div', { class: 'trw-card-meta' },
          el('span', { class: 'trw-contract-reward' }, c.rewardDisplay),
          el('span', {}, `Prereq: ${c.prereqSummary}`)
        ),
        el('div', { class: 'trw-card-actions' }, claimBtn, reviewBtn)
      ));
    }
  }

  function isClusterAssemblyId(assemblyId) {
    if (!assemblyId) return false;
    const asm = (state?.assemblies || []).find(a => a && a.id === assemblyId);
    if (asm) return asm.kind === 'cluster_row';
    return Boolean((state?.fleet?.clusters || []).some(c => c && c.id === assemblyId));
  }

  function executeGuidedAction(action) {
    if (!action || destroyed) return null;
    if (action.type === 'procure') {
      return runAction(() => engine.procurePart({ skuId: action.skuId, qty: 1 }), 'part_procured');
    }
    if (action.type === 'install') {
      selectedSlotId = action.slotId;
      return runAction(
        () => engine.installPart({ assemblyId: action.assemblyId, slotId: action.slotId, partId: action.partId }),
        'part_installed',
        { slotId: action.slotId, animateSlotId: action.slotId }
      );
    }
    if (action.type === 'commit') {
      // Cluster commissioning permanently locks the cluster and its member racks:
      // every cluster commit path (including mission-bar CTA and Gamepad Y shortcut)
      // MUST route through the explicit two-step Cluster Topology review confirmation.
      if (isClusterAssemblyId(action.assemblyId)) {
        return requestClusterActionReview('commission', action.assemblyId, { focusPanel: true });
      }
      return runAction(() => engine.commitAssembly({ assemblyId: action.assemblyId }), 'assembly_committed');
    }
    if (action.type === 'select_stage') {
      return runAction(() => engine.selectStage(action.stageId), 'state');
    }
    if (action.type === 'select_assembly') {
      if (typeof engine.selectAssembly === 'function') {
        return runAction(() => engine.selectAssembly(action.assemblyId), 'state');
      }
      return null;
    }
    if (action.type === 'expand_cluster') {
      // Expanding a commissioned cluster permanently locks the added rack into the cluster:
      // every expansion path (including mission-bar CTA and Gamepad Y shortcut)
      // MUST route through the explicit two-step Cluster Topology review confirmation.
      return requestClusterActionReview('expand', action.clusterId, { rackId: action.rackId, focusPanel: true });
    }
    if (action.type === 'claim_pilot_objective') {
      // Every starter milestone claim path (including mission-bar CTA and Gamepad Y shortcut)
      // MUST route through the explicit two-step Challenge Board review confirmation.
      return requestPilotClaimReview({ focusPanel: true });
    }
    if (action.type === 'return_starter_spares') {
      // Every pre-C01 starter inventory return path (including mission-bar CTA and Gamepad Y shortcut)
      // MUST route through the explicit two-step Challenge Board review confirmation.
      return requestStarterReturnReview({ mode: 'optional_batch', focusPanel: true });
    }
    if (action.type === 'accept_contract') {
      // Every contract claim path (including mission-bar CTA and Gamepad Y shortcut)
      // MUST route through the explicit two-step Challenge Board review confirmation.
      return requestContractClaimReview(action.contractId, { focusPanel: true });
    }
    return null;
  }

  function renderMissionBar(prog) {
    const obj = prog.objective;
    objTitleEl.textContent = obj.title;
    objMetaEl.textContent = obj.totalCount > 0
      ? `${obj.metCount}/${obj.totalCount} gates · ${obj.completedCount}/${obj.totalContracts} contracts`
      : `${obj.completedCount}/${obj.totalContracts} contracts`;
    if (obj.rewardDisplay) {
      objRewardEl.hidden = false;
      objRewardEl.textContent = obj.rewardDisplay;
    } else {
      objRewardEl.hidden = true;
    }

    const stageMap = { server: 'chassis_4u', rack: 'rack_42u', cluster: 'cluster_row' };
    pipelineList.replaceChildren();
    for (const step of prog.nextStep.pipeline) {
      const targetStage = stageMap[step.id];
      const stepBtn = el('button', {
        type: 'button',
        class: `trw-pipe-btn ${step.done ? 'is-done' : ''} ${step.active ? 'is-active' : ''}`,
        'aria-current': step.active ? 'step' : undefined,
        dataset: { pipeStage: targetStage },
        onClick: () => runAction(() => engine.selectStage(targetStage), 'state')
      },
        el('span', { class: 'trw-pipe-mark', 'aria-hidden': 'true' }, step.done ? '✓' : '●'),
        el('span', { class: 'trw-pipe-label' }, step.label),
        el('span', { class: 'trw-pipe-detail' }, step.detail)
      );
      pipelineList.append(el('li', { class: 'trw-pipe-item' }, stepBtn));
    }

    // Selected assembly dropdown + New Server / New Rack button
    const sel = prog.selector;
    assemblySelect.replaceChildren();
    for (const opt of sel.options) {
      const optNode = el('option', { value: opt.id, selected: opt.id === sel.activeId }, opt.label);
      optNode.value = opt.id;
      optNode.selected = opt.id === sel.activeId;
      assemblySelect.append(optNode);
    }
    assemblySelect.value = sel.activeId;
    newAssemblyBtn.hidden = !sel.canCreateNew;
    if (sel.newButtonLabel) newAssemblyBtn.textContent = sel.newButtonLabel;
    occupancyPill.textContent = prog.checklist.occupancyLabel;

    // Guided Next Step CTA
    const ns = prog.nextStep;
    nextHeadlineEl.textContent = ns.headline;
    nextDetailEl.textContent = ns.detail;
    if (ns.ctaLabel) {
      nextStepBtn.hidden = false;
      nextStepBtn.textContent = ns.action?.type === 'accept_contract'
        ? `Review & Claim ${ns.action.contractId}`
        : ns.action?.type === 'claim_pilot_objective'
          ? 'Review Pilot Sign-Off'
          : ns.action?.type === 'return_starter_spares'
            ? 'Review Return Spares'
            : ns.action?.type === 'commit' && isClusterAssemblyId(ns.action.assemblyId)
              ? 'Review & Commission'
              : ns.ctaLabel;
      nextStepBtn.disabled = !ns.action;
    } else {
      nextStepBtn.hidden = true;
    }

    // Commissioned Racks Comparison & Engineering Challenge Board toggle buttons
    const compCount = prog.comparison.rows.length;
    compareToggleBtn.textContent = `Compare Racks (${compCount})`;
    compareToggleBtn.setAttribute('aria-expanded', String(compareOpen));
    compareToggleBtn.classList.toggle('is-active', compareOpen);
    compareToggleBtn.classList.toggle('has-racks', compCount >= 2);

    const sb = lastChallengeBoard?.scoreboard;
    if (sb) {
      contractsToggleBtn.textContent = `Challenges (${sb.completedCount}/${sb.totalContracts})`;
      contractsToggleBtn.setAttribute('aria-expanded', String(contractsBoardOpen));
      contractsToggleBtn.classList.toggle('is-active', contractsBoardOpen);
      contractsToggleBtn.classList.toggle(
        'has-ready',
        sb.readyCount > 0
        || Boolean(lastChallengeBoard?.pilotObjective?.eligible)
        || Boolean(lastChallengeBoard?.starterBudget?.applies && lastChallengeBoard.starterBudget.belowReserve && lastChallengeBoard.starterReturns?.canReturnOptionalNow)
      );
    }
  }

  function renderComparePanel() {
    const comp = lastProgression?.comparison || { rows: [], totals: { rackCount: 0, serverCount: 0, computePts: 0, totalCost: 0 }, baselineRackId: null };
    if (compareOpen && inspectOpen) {
      inspectOpen = false;
      inspectPanel.hidden = true;
    }
    if (compareOpen && contractsBoardOpen) {
      contractsBoardOpen = false;
      pendingClaimContractId = null;
      pendingClaimNonce++;
      pendingPilotClaim = false;
      pendingPilotNonce++;
      pendingStarterReturn = null;
      pendingStarterReturnNonce++;
      contractsPanel.hidden = true;
      contractsToggleBtn.setAttribute('aria-expanded', 'false');
      contractsToggleBtn.classList.remove('is-active');
    }
    if (compareOpen && clusterPanelOpen) {
      clusterPanelOpen = false;
      pendingClusterAction = null;
      pendingClusterNonce++;
      clusterPanel.hidden = true;
      clusterToggleBtn.setAttribute('aria-expanded', 'false');
      clusterToggleBtn.classList.remove('is-active');
    }
    compareToggleBtn.setAttribute('aria-expanded', String(compareOpen));
    compareToggleBtn.classList.toggle('is-active', compareOpen);
    comparePanel.hidden = !compareOpen;
    if (!compareOpen) {
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }

    const { rows, totals, baselineRackId, topComputeRackId } = comp;
    if (!rows.length) {
      compareSummaryEl.textContent = 'Commission one or more 42U racks to compare actual engine compute, cost, power, thermal load, efficiency, and uptime.';
      compareTableHost.replaceChildren(
        el('p', { class: 'trw-empty', id: 'trw-compare-caption' }, 'No commissioned 42U racks yet. Complete and commission rack_01, then build rack_02 to compare performance side-by-side.')
      );
      gamepadCtrl?.syncFocusAfterRender();
      return;
    }

    compareSummaryEl.textContent =
      `Fleet Totals: ${totals.rackCount} commissioned rack${totals.rackCount > 1 ? 's' : ''} · ${totals.serverCount} servers · ${totals.computePts.toLocaleString('en-US')} compute pts · ${totals.totalCost.toLocaleString('en-US')} cr equip cost` +
      (rows.length >= 2 && baselineRackId ? ` · Deltas vs ${baselineRackId}` : '');

    const fmtDelta = (val, suffix) => {
      if (!val) return '';
      return ` (${val > 0 ? '+' : ''}${val.toLocaleString('en-US')}${suffix})`;
    };

    const tbody = el('tbody');
    for (const r of rows) {
      const badges = [];
      if (r.isBaseline && rows.length >= 2) badges.push(el('span', { class: 'trw-cmp-tag' }, 'Baseline'));
      if (r.id === topComputeRackId && rows.length >= 2) badges.push(el('span', { class: 'trw-cmp-tag trw-cmp-tag-hi' }, 'Top Compute'));

      const inspectBtn = el('button', {
        type: 'button',
        class: `trw-btn trw-btn-chip ${r.isSelected ? 'trw-btn-accent' : 'trw-btn-ghost'}`,
        dataset: { inspectRack: r.id },
        'aria-label': `Inspect ${r.id} on 3D stage`,
        onClick: () => {
          if (typeof engine.selectAssembly === 'function') {
            runAction(() => engine.selectAssembly(r.id), 'state');
          }
        }
      }, r.isSelected ? 'Viewing' : 'Inspect');

      tbody.append(el('tr', { class: r.isSelected ? 'is-selected' : '', dataset: { compareRack: r.id } },
        el('th', { scope: 'row' },
          el('div', { class: 'trw-cmp-rack' }, el('strong', {}, r.id), ...badges),
          el('div', { class: 'trw-sub-metric' }, r.statusLabel)
        ),
        el('td', { class: 'trw-num' },
          el('div', {}, `${r.uUsed}/${r.uTotal}U`),
          el('div', { class: 'trw-sub-metric' }, `${r.serverCount} srv`)
        ),
        el('td', { class: 'trw-num' },
          el('div', {}, `${r.computePts.toLocaleString('en-US')} pts`),
          r.deltaComputePts ? el('div', { class: `trw-delta ${r.deltaComputePts > 0 ? 'is-pos' : 'is-neg'}` }, fmtDelta(r.deltaComputePts, '').trim()) : null
        ),
        el('td', { class: 'trw-num' },
          el('div', {}, `${r.totalCost.toLocaleString('en-US')} cr`),
          r.ptsPer1kCr ? el('div', { class: 'trw-sub-metric' }, `${r.ptsPer1kCr} pts/1k`) : null
        ),
        el('td', { class: 'trw-num' },
          el('div', {}, `${r.powerDrawW.toLocaleString('en-US')} / ${r.powerSupplyW.toLocaleString('en-US')} W`),
          el('div', { class: 'trw-sub-metric' }, `${r.powerPct}% draw`)
        ),
        el('td', { class: 'trw-num' },
          el('div', {}, `${r.heatW.toLocaleString('en-US')} / ${r.coolingCapW.toLocaleString('en-US')} W`),
          el('div', { class: 'trw-sub-metric' },
            `${r.thermalPct}% load`,
            r.deltaThermalPct ? el('span', { class: `trw-delta ${r.deltaThermalPct < 0 ? 'is-pos' : 'is-warn'}` }, fmtDelta(r.deltaThermalPct, '%')) : null
          )
        ),
        el('td', { class: 'trw-num' },
          el('div', {}, `${r.avgEfficiencyPct}% eff`),
          el('div', { class: 'trw-sub-metric' }, `${r.uptimePct}% up`)
        ),
        el('td', {}, inspectBtn)
      ));
    }

    const table = el('table', { class: 'trw-compare-table', id: 'trw-compare-table' },
      el('caption', { id: 'trw-compare-caption', class: 'trw-sr-only' }, 'Commissioned 42U racks compared by actual engine compute points, equipment cost, power draw, thermal load, efficiency, and uptime.'),
      el('thead', {},
        el('tr', {},
          el('th', { scope: 'col' }, 'Rack'),
          el('th', { scope: 'col' }, 'Occ'),
          el('th', { scope: 'col' }, 'Compute'),
          el('th', { scope: 'col' }, 'Equip Cost'),
          el('th', { scope: 'col' }, 'Power'),
          el('th', { scope: 'col' }, 'Thermal'),
          el('th', { scope: 'col' }, 'Eff / Up'),
          el('th', { scope: 'col' }, 'Stage')
        )
      ),
      tbody
    );
    compareTableHost.replaceChildren(table);
    gamepadCtrl?.syncFocusAfterRender();
  }

  function renderChecklist(prog) {
    const cl = prog.checklist;
    checklistList.replaceChildren();
    upgradeRow.replaceChildren();
    const allMet = cl.requiredTotal > 0 && cl.requiredMet >= cl.requiredTotal;
    checklistCountPill.textContent = allMet
      ? `${cl.requiredMet}/${cl.requiredTotal} Ready`
      : `${cl.requiredMet}/${cl.requiredTotal} Required`;
    checklistCountPill.classList.toggle('is-ready', allMet);

    for (const item of cl.items) {
      const act = item.action;
      const isUnaffordable = act?.type === 'procure' && !act.affordable;
      const actBtn = act
        ? el('button', {
          type: 'button',
          class: `trw-btn trw-btn-chip ${act.type === 'install' ? 'trw-btn-primary' : 'trw-btn-accent'}`,
          disabled: isUnaffordable,
          dataset: { checklistAction: item.id, actionType: act.type },
          'aria-label': `${act.label} for ${item.label}`,
          onClick: () => executeGuidedAction(act)
        }, act.label)
        : null;

      checklistList.append(el('li', { class: `trw-check-row ${item.met ? 'is-met' : ''}`, dataset: { checkId: item.id } },
        el('div', { class: 'trw-check-info' },
          el('div', { class: 'trw-check-top' },
            el('span', { class: 'trw-check-mark', 'aria-hidden': 'true' }, item.met ? '✓' : '○'),
            el('strong', {}, item.label),
            el('span', { class: 'trw-check-ratio' }, `${item.seatedCount}/${item.minCount}`)
          ),
          item.benefit ? el('span', { class: 'trw-check-benefit' }, item.benefit) : null
        ),
        actBtn
      ));
    }

    if (allMet && cl.upgrades.length) {
      upgradeRow.hidden = false;
      upgradeRow.append(el('span', { class: 'trw-upgrades-label' }, 'Optional Upgrades (Catalog Impact):'));
      const chipBox = el('div', { class: 'trw-upgrades-grid' });
      for (const up of cl.upgrades.slice(0, 4)) {
        const isUnaff = up.action?.type === 'procure' && !up.action.affordable;
        chipBox.append(el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-chip trw-btn-ghost trw-up-chip',
          disabled: isUnaff,
          dataset: { upgradeId: up.id },
          'aria-label': `${up.label}: ${up.benefit || up.costDisplay}`,
          onClick: () => executeGuidedAction(up.action)
        },
          el('span', { class: 'trw-up-name' }, `${up.label} · ${up.action?.label || ''}`),
          up.benefit ? el('span', { class: 'trw-up-benefit' }, up.benefit) : null
        ));
      }
      upgradeRow.append(chipBox);
    } else {
      upgradeRow.hidden = true;
    }
  }

  function renderRightPane() {
    const assembly = getActiveAssembly();
    slotList.replaceChildren();
    telemetryGrid.replaceChildren();
    diagBox.replaceChildren();

    if (!assembly) {
      assemblyTitle.textContent = 'No Active Assembly';
      commitBtn.disabled = true;
      slotList.append(el('li', { class: 'trw-empty' }, 'Waiting for engine assembly snapshot…'));
      return;
    }

    assemblyTitle.textContent = assembly.name || STAGE_META[assembly.kind]?.label || assembly.id;
    syncCutawayButton(assembly);

    const slots = assembly.slots || [];
    if (!selectedSlotId || !slots.some(s => s.slotId === selectedSlotId)) {
      selectedSlotId = slots.find(s => !s.occupied)?.slotId || slots[0]?.slotId || null;
    }

    slots.forEach((slot, idx) => {
      const selected = slot.slotId === selectedSlotId;
      const part = slot.installedPart;
      const removeBtn = slot.occupied
        ? el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-danger',
          'aria-label': `Remove ${part?.name || 'component'} from ${slot.label}`,
          dataset: { removeSlot: slot.slotId },
          onClick: e => {
            e.stopPropagation();
            runAction(() => engine.removePart({ assemblyId: assembly.id, slotId: slot.slotId }), 'part_removed', { slotId: slot.slotId });
          }
        }, 'Remove')
        : null;

      const quickPart = !slot.occupied
        ? (state?.inventory || []).find(i => i.slotKind === slot.slotKind && Number(i.qty) > 0)
        : null;
      const quickInstallBtn = !slot.occupied && quickPart
        ? el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-accent',
          'aria-label': `Install ${quickPart.name} in ${slot.label}`,
          dataset: { quickInstallSlot: slot.slotId, quickInstallPart: quickPart.partId },
          onClick: e => {
            e.stopPropagation();
            selectedSlotId = slot.slotId;
            runAction(
              () => engine.installPart({ assemblyId: assembly.id, slotId: slot.slotId, partId: quickPart.partId }),
              'part_installed',
              { slotId: slot.slotId, animateSlotId: slot.slotId }
            );
          }
        }, '+ Seat')
        : null;

      const selectBtn = el('button', {
        type: 'button',
        class: 'trw-slot-main',
        'aria-pressed': String(selected),
        dataset: { slotId: slot.slotId },
        onClick: () => {
          selectedSlotId = slot.slotId;
          setFeedback('info', 'SLOT_SELECTED', `${slot.label} (${slot.slotKind}) ${slot.occupied ? `holds ${part?.name}` : 'is open'}.`);
          renderAll();
        },
        onKeydown: e => {
          const allBtns = [...slotList.querySelectorAll('.trw-slot-main')];
          if (e.key === 'ArrowDown' && idx + 1 < allBtns.length) {
            e.preventDefault();
            allBtns[idx + 1].focus();
          } else if (e.key === 'ArrowUp' && idx > 0) {
            e.preventDefault();
            allBtns[idx - 1].focus();
          } else if ((e.key === 'Delete' || e.key === 'Backspace') && slot.occupied) {
            e.preventDefault();
            runAction(() => engine.removePart({ assemblyId: assembly.id, slotId: slot.slotId }), 'part_removed', { slotId: slot.slotId });
          }
        }
      },
        el('div', { class: 'trw-slot-top' },
          el('code', { class: 'trw-slot-id' }, slot.slotId),
          el('strong', {}, slot.label),
          el('span', { class: `trw-slot-state ${slot.occupied ? 'is-occupied' : 'is-open'}` }, slot.occupied ? 'SEATED' : 'OPEN')
        ),
        el('div', { class: 'trw-slot-sub' },
          slot.occupied
            ? `${part.name}${part.metrics?.length ? ' · ' + part.metrics.map(m => `${m.label} ${m.value}`).join(' · ') : ''}`
            : `Accepts: ${slot.slotKind}${slot.u ? ` · U${slot.u}` : ''}`
        )
      );

      slotList.append(el('li', { class: `trw-slot-row ${selected ? 'is-selected' : ''} ${slot.occupied ? 'is-occupied' : ''}` },
        selectBtn,
        el('div', { class: 'trw-slot-ops' }, quickInstallBtn, removeBtn)
      ));
    });

    // Authoritative Telemetry (strictly rendered from engine snapshot)
    const telemetry = assembly.telemetry || [];
    if (!telemetry.length) {
      telemetryGrid.append(el('p', { class: 'trw-empty' }, 'Awaiting engine telemetry.'));
    } else {
      for (const t of telemetry) {
        const bar = Number.isFinite(t.ratio)
          ? el('div', { class: 'trw-meter', role: 'progressbar', 'aria-valuenow': String(Math.round(clamp(t.ratio, 0, 1) * 100)), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': t.label },
            el('span', { class: `trw-meter-fill trw-tone-${t.tone || 'info'}`, style: `width:${Math.round(clamp(t.ratio, 0, 1) * 100)}%` })
          )
          : null;
        telemetryGrid.append(el('div', { class: `trw-tel-card trw-tone-${t.tone || 'info'}`, dataset: { telemetryId: t.id } },
          el('span', { class: 'trw-tel-label' }, t.label),
          el('strong', { class: 'trw-tel-val' }, t.value),
          bar
        ));
      }
    }

    // Diagnostics (strictly rendered from engine snapshot)
    const diags = assembly.diagnostics || [];
    if (!diags.length) {
      diagBox.append(el('li', { class: 'trw-diag trw-diag-info' }, 'No active diagnostics reported by engine.'));
    } else {
      for (const d of diags) {
        diagBox.append(el('li', { class: `trw-diag trw-diag-${d.severity || 'info'}`, role: d.severity === 'error' ? 'alert' : undefined },
          el('strong', {}, `${d.code}: `),
          d.message
        ));
      }
    }

    commitBtn.disabled = !assembly.canCommit;
    commitBtn.textContent = (assembly.kind === 'cluster_row' && assembly.canCommit)
      ? `Review & Commission ${assembly.id}`
      : (assembly.commitLabel || 'Commit Assembly');
  }

  let gamepadCtrl = null;

  function renderGamepadHints({ connected, active, family, hints }) {
    gpBar.hidden = !connected;
    gpBar.classList.toggle('is-active', Boolean(active));
    if (!connected) {
      gpBar.replaceChildren();
      return;
    }
    const badge = el('span', { class: 'trw-gp-badge', id: 'trw-gp-badge' }, family === 'ps' ? 'PS Pad' : 'Gamepad');
    const items = (hints || []).map(h => el('span', { class: 'trw-gp-item' },
      el('kbd', { class: 'trw-gp-kbd' }, h.key),
      el('span', { class: 'trw-gp-lbl' }, h.label)
    ));
    gpBar.replaceChildren(badge, ...items);
  }

  function renderAll({ animateSlotId = null } = {}) {
    if (destroyed) return;
    const assembly = getActiveAssembly();
    if (selectedPartId) {
      const picked = (state?.inventory || []).find(i => i.partId === selectedPartId && Number(i.qty) > 0) || null;
      const fitsStage = picked && (assembly?.slots || []).some(s => s.slotKind === picked.slotKind);
      if (!picked || !fitsStage) selectedPartId = null;
    }
    lastProgression = buildProgressionDashboard(state, assembly);
    refreshChallengeBoardSnapshot();
    refreshClusterWorkspaceSnapshot();
    renderHeader();
    renderMissionBar(lastProgression);
    renderComparePanel();
    renderLeftTabs();
    renderLeftPane();
    if (inspectOpen) renderInspectPanel();
    if (contractsBoardOpen) renderContractsPanel();
    renderClusterPanel();
    renderChecklist(lastProgression);
    renderRightPane();
    const pickedPart = (state?.inventory || []).find(i => i.partId === selectedPartId) || null;
    viewport.renderAssembly(assembly, {
      selectedSlotId,
      selectedPartKind: pickedPart?.slotKind || null,
      animateSlotId
    });
    gamepadCtrl?.syncFocusAfterRender();
  }

  // Subscribe to real engine events
  const unsubscribe = engine.subscribe(ev => {
    if (destroyed) return;
    if (ev?.state) state = ev.state;
    else state = engine.getState();
    if (ev?.type === 'action_rejected') {
      setFeedback('err', ev.payload?.code || 'REJECTED', ev.payload?.message || 'Rejected by engine.');
    } else {
      if (pendingClusterAction) {
        pendingClusterAction = null;
        pendingClusterNonce++;
      }
      if (pendingPilotClaim) {
        pendingPilotClaim = false;
        pendingPilotNonce++;
      }
      if (pendingStarterReturn) {
        pendingStarterReturn = null;
        pendingStarterReturnNonce++;
      }
      if (ev?.payload?.message) {
        setFeedback('ok', (ev.type || 'EVENT').toUpperCase(), ev.payload.message);
      }
    }
    viewport.triggerEvent(ev);
    const animSlot = (ev?.type === 'part_installed' || ev?.type === 'assembly_committed')
      ? (ev.payload?.slotId || null)
      : null;
    renderAll({ animateSlotId: animSlot });
  });

  function handleEscape() {
    if (destroyed) return false;
    if (contractsBoardOpen && pendingStarterReturn) {
      cancelPendingStarterReturn({
        restoreFocus: true,
        reasonMessage: 'Canceled pre-C01 starter inventory return — no parts or credits changed.'
      });
      return true;
    }
    if (contractsBoardOpen && pendingPilotClaim) {
      cancelPendingPilotClaim({
        restoreFocus: true,
        reasonMessage: 'Canceled Pilot Rack Sign-Off review — no credits changed.'
      });
      return true;
    }
    if (contractsBoardOpen && pendingClaimContractId) {
      cancelPendingContractClaim({
        restoreFocus: true,
        reasonMessage: `Canceled ${pendingClaimContractId} claim review — no credits or rewards changed.`
      });
      return true;
    }
    if (contractsBoardOpen) {
      closeChallengeBoard({ restoreFocus: true });
      return true;
    }
    if (clusterPanelOpen && pendingClusterAction) {
      const cid = pendingClusterAction.clusterId;
      cancelPendingClusterAction({
        restoreFocus: true,
        reasonMessage: `Canceled ${cid} review — no cluster link, expansion, maintenance, or commission state changed.`
      });
      return true;
    }
    if (clusterPanelOpen) {
      closeClusterPanel({ restoreFocus: true });
      return true;
    }
    if (inspectOpen) {
      closeInspector({ restoreFocus: true });
      return true;
    }
    if (compareOpen) {
      compareOpen = false;
      renderComparePanel();
      compareToggleBtn.focus?.();
      return true;
    }
    if (selectedPartId) {
      selectedPartId = null;
      renderAll();
      return true;
    }
    return false;
  }

  // Global keyboard shortcuts scoped cleanly to workbench
  function onKeydown(e) {
    if (destroyed) return;
    if (e.key === 'Escape') {
      if (handleEscape()) {
        e.stopPropagation();
      } else if (typeof options.onClose === 'function') {
        options.onClose();
      }
    }
  }
  root.addEventListener('keydown', onKeydown);

  setFeedback(lastFeedback.tone, lastFeedback.code, lastFeedback.message);
  renderAll();

  gamepadCtrl = createWorkbenchGamepad({
    root,
    container,
    getGamepads: options.getGamepads || null,
    onStageStep(delta) {
      const availableStages = [...new Set((state?.assemblies || []).map(a => a.kind))];
      const stages = availableStages.length ? availableStages : TECH_RACE_UI_CONTRACT.stages;
      if (!stages.length) return;
      const curIdx = Math.max(0, stages.indexOf(state?.activeStage));
      const next = stages[(curIdx + delta + stages.length) % stages.length];
      if (next) runAction(() => engine.selectStage(next), 'state');
    },
    onNextStep() {
      const act = lastProgression?.nextStep?.action;
      if (act && !nextStepBtn.hidden && !nextStepBtn.disabled) {
        executeGuidedAction(act);
      }
    },
    onToggleCompare() {
      compareOpen = !compareOpen;
      renderComparePanel();
    },
    onToggleCutaway() {
      if (!shellToggleBtn.hidden && !shellToggleBtn.disabled) {
        shellToggleBtn.click();
      }
    },
    onBack: handleEscape,
    onClose: typeof options.onClose === 'function' ? options.onClose : null,
    onOrbit: (dYaw, dPitch) => viewport.orbitBy(dYaw, dPitch),
    onZoom: factor => viewport.zoom(factor),
    onHintsChange: renderGamepadHints,
    onConnectionChange({ connected, family }) {
      if (destroyed) return;
      const canceledReturn = cancelPendingStarterReturn({ restoreFocus: false, rerender: true });
      const canceledPilot = cancelPendingPilotClaim({ restoreFocus: false, rerender: true });
      const canceledClaim = cancelPendingContractClaim({ restoreFocus: false, rerender: true });
      const canceledCluster = cancelPendingClusterAction({ restoreFocus: false, rerender: true });
      const canceledPending = canceledReturn || canceledPilot || canceledClaim || canceledCluster;
      if (connected) {
        setFeedback('info', 'GAMEPAD_READY', canceledPending
          ? `${family === 'ps' ? 'PlayStation' : 'Standard'} controller connected — pending confirmation canceled safely; review again to confirm.`
          : `${family === 'ps' ? 'PlayStation' : 'Standard'} controller active — use D-Pad to move, Confirm to act, Back to close.`);
      } else {
        setFeedback('info', 'GAMEPAD_DISCONNECTED', canceledPending
          ? 'Controller disconnected — pending confirmation canceled safely; mouse, touch, and keyboard remain active.'
          : 'Controller disconnected — mouse, touch, and keyboard remain active.');
      }
    },
    getUiState: () => ({
      compareOpen: compareOpen || inspectOpen || contractsBoardOpen || clusterPanelOpen,
      hasPickedPart: Boolean(selectedPartId),
      hasNextStep: Boolean(!nextStepBtn.hidden && !nextStepBtn.disabled && lastProgression?.nextStep?.action),
      canCutaway: !shellToggleBtn.hidden
    })
  });

  const handle = {
    version: TECH_RACE_UI_VERSION,
    getState: () => state,
    getMetrics: () => viewport.getMetrics(),
    getProgression: () => lastProgression,
    getInspection: () => {
      const recA = inspectOpen ? getCatalogRecordByKey(inspectPartKey) : null;
      const recB = inspectOpen && comparePartKey ? getCatalogRecordByKey(comparePartKey) : null;
      return {
        open: inspectOpen,
        partA: recA,
        partB: recB,
        comparison: recA && recB ? buildPartComparison(recA, recB) : null,
        catalogCount: lastCatalogIndex.length,
        filteredCount: lastFilteredCount,
        filter: { tab: leftTab, query: searchQuery, category: filterCategory, fitsOnly: filterFitsOnly, ownedOnly: filterOwnedOnly }
      };
    },
    getChallengeBoard: () => ({
      open: contractsBoardOpen,
      selectedContractId,
      pendingClaimContractId,
      pendingPilotClaim,
      pendingStarterReturn: pendingStarterReturn ? { ...pendingStarterReturn } : null,
      filteredCount: lastFilteredContractsCount,
      filter: { tier: contractFilterTier, status: contractFilterStatus, query: searchQuery },
      board: lastChallengeBoard
    }),
    getClusterWorkspace: () => ({
      open: clusterPanelOpen,
      pendingAction: pendingClusterAction ? { ...pendingClusterAction } : null,
      workspace: lastClusterWorkspace
    }),
    getGamepadState: () => gamepadCtrl?.getState() || null,
    pollGamepadNow: dt => gamepadCtrl?.pollOnce(dt),
    handleEscape,
    setStage: stageId => runAction(() => engine.selectStage(stageId), 'state'),
    setCompareOpen(open) {
      compareOpen = Boolean(open);
      renderComparePanel();
    },
    focusSlot(slotId) {
      selectedSlotId = slotId;
      renderAll();
    },
    renderSnapshot(nextState) {
      state = nextState || engine.getState();
      renderAll();
    },
    unmount() {
      if (destroyed) return;
      destroyed = true;
      try { gamepadCtrl?.dispose(); } catch {}
      gamepadCtrl = null;
      try { unsubscribe?.(); } catch {}
      root.removeEventListener('keydown', onKeydown);
      viewport.dispose();
      root.remove();
      ACTIVE_HANDLES.delete(container);
    }
  };

  ACTIVE_HANDLES.set(container, handle);
  return handle;
}

export function unmount(handleOrContainer) {
  if (!handleOrContainer) return false;
  if (typeof handleOrContainer.unmount === 'function') {
    handleOrContainer.unmount();
    return true;
  }
  const existing = ACTIVE_HANDLES.get(handleOrContainer);
  if (existing) {
    existing.unmount();
    return true;
  }
  return false;
}
