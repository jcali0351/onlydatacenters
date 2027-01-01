// GAME-TECH-RACE-003 — Isolated Component-by-Component Assembly Workbench UI & 3D Visual Event Bridge
// Ownership: Antigravity (isolated new module only; zero edits to rampage.js, hero.js, panel.js, saves.js, or rules).
// Strict Dependency Injection:
//   - Zero duplicated game rules, economy math, credit balances, thermal/power formulas, or contract logic.
//   - Renders strictly from injected `engine.getState()` and real engine result events (`engine.subscribe`).
//   - Uses ONLY verified existing repository GLBs via `assets` registry (no invented Meshy rack or fused model).

export const TECH_RACE_UI_VERSION = 'game-tech-race-003.v1';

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
      box: Array.isArray(slot.fitBox) && slot.fitBox.length === 3 ? slot.fitBox : null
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

function createAssemblyViewport({ canvas, THREE, gltfLoader, assets, assetBaseUrl, reducedMotion, onPickSlot, onMetrics }) {
  if (!canvas || !THREE) {
    return {
      renderAssembly() {},
      triggerEvent() {},
      setCameraPreset() {},
      zoom() {},
      toggleRackShell() {},
      getMetrics: () => ({ webgl: false, realGlbCount: 0, loadedUrls: [], failedUrls: [], animating: false, drawCalls: 0 }),
      dispose() {}
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return {
      renderAssembly() {},
      triggerEvent() {},
      setCameraPreset() {},
      zoom() {},
      toggleRackShell() {},
      getMetrics: () => ({ webgl: false, realGlbCount: 0, loadedUrls: [], failedUrls: [], animating: false, drawCalls: 0 }),
      dispose() {}
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.04, 60);

  // Subtle PMREM studio reflection environment so metallic real GLBs read clearly
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c2138);
  const envPlanes = [
    [-4, 5, 4, 5, 3, 2.6, 0xfff5e8],
    [5, 2, 2, 2, 4, 2.4, 0x6ce3ff],
    [0, 3, -5, 6, 2, 2.8, 0x3ebfff],
    [0, 6, 0, 4, 4, 1.8, 0xd9f7ff]
  ];
  const envDisposables = [];
  for (const [x, y, z, pw, ph, intensity, tint] of envPlanes) {
    const g = new THREE.PlaneGeometry(pw, ph);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    envDisposables.push(g, m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  pmrem.dispose();
  envDisposables.forEach(d => d.dispose());

  // Studio Lights
  scene.add(new THREE.HemisphereLight(0xdff5ff, 0x162b42, 1.4));
  const keyLight = new THREE.DirectionalLight(0xfff6ec, 1.9);
  keyLight.position.set(-4, 7, 5);
  const rimLight = new THREE.DirectionalLight(0x4ad8ff, 1.5);
  rimLight.position.set(5, 3, -4);
  const fillLight = new THREE.DirectionalLight(0x7cc8ff, 1.1);
  fillLight.position.set(3, 4, 5);
  scene.add(keyLight, rimLight, fillLight);

  const stageGroup = new THREE.Group();
  const socketsGroup = new THREE.Group();
  const partsGroup = new THREE.Group();
  const shellGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(stageGroup, socketsGroup, partsGroup, shellGroup, fxGroup);

  const protoCache = new Map(); // resolvedUrl -> Promise<THREE.Object3D | null>
  const loadedUrls = new Set();
  const failedUrls = new Set();
  const mountedParts = new Map(); // slotId -> { group, targetPos, anim, assetKey, url }
  const socketMeshes = new Map(); // slotId -> { mesh, wire, mat, wireMat, slot }
  const activePulses = []; // { mesh, mat, start, dur }

  let disposed = false;
  let rafId = 0;
  let lastTime = 0;
  let activeStageKind = '';
  let lastAssembly = null;
  let lastSelectedSlotId = null;
  let lastSelectedPartKind = null;
  let showRackShell = false;
  let w = 1, h = 1;

  // Spherical orbit camera state
  const camTarget = new THREE.Vector3(0, 0.14, 0);
  const camGoalTarget = new THREE.Vector3(0, 0.14, 0);
  const camSph = { yaw: 0.56, pitch: 0.42, radius: 1.05 };
  const camGoal = { yaw: 0.56, pitch: 0.42, radius: 1.05 };

  const PRESETS = {
    chassis_4u: {
      angle: { yaw: 0.56, pitch: 0.44, radius: 0.96, target: [0, 0.08, 0] },
      front: { yaw: 0.0, pitch: 0.18, radius: 0.88, target: [0, 0.09, 0] },
      top: { yaw: 0.0, pitch: 1.34, radius: 0.92, target: [0, 0.05, 0] },
      rear: { yaw: Math.PI, pitch: 0.25, radius: 0.92, target: [0, 0.09, 0] }
    },
    rack_42u: {
      angle: { yaw: 0.46, pitch: 0.2, radius: 3.15, target: [0, 1.04, 0] },
      front: { yaw: 0.0, pitch: 0.05, radius: 2.95, target: [0, 1.04, 0] },
      top: { yaw: 0.0, pitch: 1.15, radius: 3.3, target: [0, 1.04, 0] },
      rear: { yaw: Math.PI, pitch: 0.12, radius: 3.05, target: [0, 1.04, 0] }
    },
    cluster_row: {
      angle: { yaw: 0.62, pitch: 0.42, radius: 7.4, target: [0.25, 0.88, 0.1] },
      front: { yaw: 0.0, pitch: 0.2, radius: 6.8, target: [0.25, 0.88, 0.1] },
      top: { yaw: 0.0, pitch: 1.28, radius: 7.6, target: [0.25, 0.5, 0.1] },
      rear: { yaw: Math.PI, pitch: 0.26, radius: 7.0, target: [0.25, 0.88, 0.1] }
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

  function loadPrototype(assetKey) {
    const spec = assets[assetKey];
    if (!spec || !gltfLoader) return Promise.resolve(null);
    const url = resolveAssetUrl(spec.glbUrl, assetBaseUrl);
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

  function cloneFitted(proto, fitBox, rotY = 0, alignBottom = false) {
    const clone = proto.clone(true);
    clone.rotation.set(0, rotY, 0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const sx = size.x > 1e-5 ? fitBox[0] / size.x : 1;
    const sy = size.y > 1e-5 ? fitBox[1] / size.y : 1;
    const sz = size.z > 1e-5 ? fitBox[2] / size.z : 1;
    // Uniform-biased fit keeps authentic industrial proportions while ensuring zero socket overflow
    const uni = Math.min(sx, sy, sz);
    const blend = (a, b) => a * 0.72 + b * 0.28;
    clone.scale.set(
      Math.min(sx, blend(uni, sx)),
      Math.min(sy, blend(uni, sy)),
      Math.min(sz, blend(uni, sz))
    );
    clone.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(clone);
    const c2 = new THREE.Vector3();
    b2.getCenter(c2);
    clone.position.x -= c2.x;
    clone.position.z -= c2.z;
    if (alignBottom) {
      // Rest base flush against bottom of socket / floor (y = -fitBox[1]/2)
      clone.position.y += -fitBox[1] / 2 - b2.min.y;
    } else {
      clone.position.y -= c2.y;
    }
    const wrap = new THREE.Group();
    wrap.add(clone);
    return wrap;
  }

  function buildStageFrame(kind) {
    clearGroup(stageGroup);
    clearGroup(shellGroup, true);
    const gridColor1 = 0x164a70;
    const gridColor2 = 0x0b253d;
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1b3048, metalness: 0.75, roughness: 0.36 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x7fa4c2, metalness: 0.82, roughness: 0.28 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x071525, metalness: 0.3, roughness: 0.82 });

    if (kind === 'chassis_4u') {
      const grid = new THREE.GridHelper(2.4, 24, gridColor1, gridColor2);
      grid.position.y = -0.002;
      stageGroup.add(grid);
      // Open precision 4U aluminum server chassis tray (side walls + rear I/O bracket + bottom pan — top 100% open!)
      const pan = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.012, 0.66), metalMat);
      pan.position.set(0, 0.006, 0);
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.178, 0.66), metalMat);
      wallL.position.set(-0.245, 0.089, 0);
      const wallR = wallL.clone();
      wallR.position.x = 0.245;
      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.178, 0.012), metalMat);
      wallBack.position.set(0, 0.089, -0.33);
      const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.022, 0.014), railMat);
      frontLip.position.set(0, 0.016, 0.33);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.495, 0.18, 0.665)),
        new THREE.LineBasicMaterial({ color: 0x2ec8f2, transparent: true, opacity: 0.4 })
      );
      wire.position.set(0, 0.09, 0);
      stageGroup.add(pan, wallL, wallR, wallBack, frontLip, wire);
    } else if (kind === 'rack_42u') {
      const grid = new THREE.GridHelper(6.0, 24, gridColor1, gridColor2);
      grid.position.y = 0;
      stageGroup.add(grid);
      const totalH = 0.09 + 42 * U_HEIGHT_M + 0.07;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 1.06), metalMat);
      plinth.position.set(0, 0.045, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 1.06), metalMat);
      cap.position.set(0, totalH - 0.03, 0);
      stageGroup.add(plinth, cap);
      // Four EIA-310 steel corner posts + mounting rails
      const postGeo = new THREE.BoxGeometry(0.036, totalH, 0.036);
      for (const sx of [-0.275, 0.275]) {
        for (const sz of [-0.47, 0.47]) {
          const post = new THREE.Mesh(postGeo, sx < 0 ? railMat : metalMat);
          post.position.set(sx, totalH / 2, sz);
          stageGroup.add(post);
        }
      }
      const frameWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.61, totalH, 1.04)),
        new THREE.LineBasicMaterial({ color: 0x25b7e0, transparent: true, opacity: 0.35 })
      );
      frameWire.position.set(0, totalH / 2, 0);
      stageGroup.add(frameWire);
    } else {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.004;
      const grid = new THREE.GridHelper(12, 24, gridColor1, gridColor2);
      stageGroup.add(floor, grid);
      // Overhead cold-aisle busway guide rails
      const busMat = new THREE.MeshStandardMaterial({ color: 0x22a6d4, emissive: 0x09354a, metalness: 0.7, roughness: 0.35 });
      for (const z of [-1.0, 1.0]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 0.09), busMat);
        rail.position.set(0, 2.38, z);
        stageGroup.add(rail);
      }
    }
  }

  function updateRackShell() {
    clearGroup(shellGroup, true);
    if (activeStageKind !== 'rack_42u' || !showRackShell) return;
    loadPrototype('rack').then(proto => {
      if (disposed || activeStageKind !== 'rack_42u' || !showRackShell || !proto) return;
      clearGroup(shellGroup, true);
      const spec = assets.rack;
      const fitted = cloneFitted(proto, spec.fitBox, spec.rotY || 0);
      fitted.traverse(n => {
        if (n.isMesh && n.material) {
          const mat = n.material.clone();
          mat.transparent = true;
          mat.opacity = 0.24;
          mat.depthWrite = false;
          n.material = mat;
        }
      });
      fitted.position.set(0, 1.01, 0);
      shellGroup.add(fitted);
      invalidate();
      emitMetrics();
    });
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

  function renderAssembly(assembly, { selectedSlotId = null, selectedPartKind = null, animateSlotId = null } = {}) {
    lastAssembly = assembly;
    lastSelectedSlotId = selectedSlotId;
    lastSelectedPartKind = selectedPartKind;
    if (!assembly) return;

    if (assembly.kind !== activeStageKind) {
      activeStageKind = assembly.kind;
      buildStageFrame(activeStageKind);
      updateRackShell();
      setCameraPreset('angle', true);
    }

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

      // Translucent socket indicator (hidden/faint when occupied unless selected)
      const geo = new THREE.BoxGeometry(boxDims[0], boxDims[1], boxDims[2]);
      const color = isSelected ? 0xffd166 : isCompat ? 0x58ffd0 : slot.occupied ? 0x1e6f99 : 0x1c7ea8;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isSelected ? 0.24 : isCompat ? 0.18 : slot.occupied ? 0.0 : 0.09,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      mesh.userData.slotId = slot.slotId;

      const wireMat = new THREE.LineBasicMaterial({
        color: isSelected ? 0xffe082 : isCompat ? 0x6bffd8 : 0x2ea5d4,
        transparent: true,
        opacity: isSelected ? 0.95 : isCompat ? 0.72 : slot.occupied ? 0.18 : 0.42
      });
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat);
      wire.position.copy(mesh.position);
      socketsGroup.add(mesh, wire);
      socketMeshes.set(slot.slotId, { mesh, wire, mat, wireMat, slot, pose });

      if (slot.occupied && slot.installedPart) {
        wantedSlotIds.add(slot.slotId);
        const assetKey = slot.installedPart.assetKey;
        const existing = mountedParts.get(slot.slotId);
        if (!existing || existing.assetKey !== assetKey) {
          if (existing) {
            partsGroup.remove(existing.group);
            disposeTree(existing.group, true);
            mountedParts.delete(slot.slotId);
          }
          const holder = new THREE.Group();
          const dropOffset = animateSlotId === slot.slotId && !reducedMotion()
            ? (assembly.kind === 'rack_42u' ? [0, 0, 0.55] : [0, 0.35, 0])
            : [0, 0, 0];
          holder.position.set(pose.pos[0] + dropOffset[0], pose.pos[1] + dropOffset[1], pose.pos[2] + dropOffset[2]);
          partsGroup.add(holder);
          const rec = {
            group: holder,
            assetKey,
            url: resolveAssetUrl(spec?.glbUrl || '', assetBaseUrl),
            targetPos: pose.pos,
            anim: animateSlotId === slot.slotId && !reducedMotion()
              ? { start: performance.now(), dur: 460, from: [pose.pos[0] + dropOffset[0], pose.pos[1] + dropOffset[1], pose.pos[2] + dropOffset[2]] }
              : null,
            loaded: false
          };
          mountedParts.set(slot.slotId, rec);
          loadPrototype(assetKey).then(proto => {
            if (disposed || mountedParts.get(slot.slotId) !== rec) return;
            if (proto) {
              const fitted = cloneFitted(proto, boxDims, pose.rot?.[1] || spec?.rotY || 0, Boolean(pose.alignBottom));
              holder.add(fitted);
              rec.loaded = true;
              invalidate();
              emitMetrics();
            }
          });
        } else if (animateSlotId === slot.slotId && !reducedMotion()) {
          const offset = assembly.kind === 'rack_42u' ? [0, 0, 0.45] : [0, 0.28, 0];
          existing.anim = { start: performance.now(), dur: 420, from: [pose.pos[0] + offset[0], pose.pos[1] + offset[1], pose.pos[2] + offset[2]] };
        }
      }
    });

    // Remove parts from slots no longer occupied
    for (const [slotId, rec] of [...mountedParts.entries()]) {
      if (!wantedSlotIds.has(slotId)) {
        partsGroup.remove(rec.group);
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
    w = Math.max(1, canvas.clientWidth);
    h = Math.max(1, canvas.clientHeight);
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

    // Step component placement animations
    for (const rec of mountedParts.values()) {
      if (rec.anim) {
        const t = clamp((now - rec.anim.start) / rec.anim.dur, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        rec.group.position.set(
          rec.anim.from[0] + (rec.targetPos[0] - rec.anim.from[0]) * ease,
          rec.anim.from[1] + (rec.targetPos[1] - rec.anim.from[1]) * ease,
          rec.anim.from[2] + (rec.targetPos[2] - rec.anim.from[2]) * ease
        );
        if (t >= 1) rec.anim = null;
        else active = true;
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

  function getMetrics() {
    let realGlbCount = 0;
    let animating = activePulses.length > 0;
    for (const rec of mountedParts.values()) {
      if (rec.loaded) realGlbCount++;
      if (rec.anim) animating = true;
    }
    return {
      webgl: true,
      realGlbCount,
      occupiedSlots: mountedParts.size,
      loadedUrls: [...loadedUrls],
      failedUrls: [...failedUrls],
      animating,
      drawCalls: renderer.info?.render?.calls ?? 0,
      rackShellVisible: showRackShell
    };
  }

  return {
    renderAssembly,
    triggerEvent,
    setCameraPreset,
    zoom(factor) {
      camGoal.radius = clamp(camGoal.radius * factor, 0.45, 14);
      invalidate();
    },
    toggleRackShell() {
      showRackShell = !showRackShell;
      updateRackShell();
      return showRackShell;
    },
    getMetrics,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      clearGroup(stageGroup);
      clearGroup(socketsGroup);
      clearGroup(partsGroup, true);
      clearGroup(shellGroup, true);
      clearGroup(fxGroup);
      for (const p of protoCache.values()) {
        p.then(root => { if (root) disposeTree(root, false); }).catch(() => {});
      }
      protoCache.clear();
      envTarget.dispose();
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
  let selectedSlotId = null;
  let selectedPartId = null;
  let lastFeedback = { tone: 'info', code: 'READY', message: 'Select a slot and install an inventoried component, or procure parts from the supply catalog.' };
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
  const leftList = el('div', { class: 'trw-list', id: 'trw-left-list', role: 'tabpanel' });
  const leftPane = el('aside', { class: 'trw-pane trw-left', 'aria-label': 'Inventory and procurement' },
    leftTablist,
    el('div', { class: 'trw-search-wrap' },
      el('label', { for: searchId, class: 'trw-sr-only' }, 'Filter parts and SKUs'),
      searchInput
    ),
    leftList
  );

  // Center Column: 3D Assembly Stage
  const assemblyTitle = el('h2', { class: 'trw-stage-title', id: 'trw-assembly-title' }, '—');
  const glbBadge = el('span', { class: 'trw-pill trw-pill-glb', id: 'trw-glb-badge' }, '0 Real GLBs');
  const shellToggleBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-chip',
    id: 'trw-shell-toggle',
    'aria-pressed': 'false',
    hidden: true,
    onClick: () => {
      const on = viewport.toggleRackShell();
      shellToggleBtn.setAttribute('aria-pressed', String(on));
      shellToggleBtn.textContent = on ? 'Shell: On' : 'Shell: Off';
    }
  }, 'Shell: Off');

  const camBar = el('div', { class: 'trw-cam-bar', role: 'group', 'aria-label': '3D viewport camera controls' },
    ['angle', 'front', 'top', 'rear'].map(p => el('button', {
      type: 'button',
      class: 'trw-btn trw-btn-chip',
      dataset: { cam: p },
      onClick: () => viewport.setCameraPreset(p)
    }, p === 'angle' ? '3/4' : p[0].toUpperCase() + p.slice(1))),
    el('button', { type: 'button', class: 'trw-btn trw-btn-chip', 'aria-label': 'Zoom in', onClick: () => viewport.zoom(0.84) }, '+'),
    el('button', { type: 'button', class: 'trw-btn trw-btn-chip', 'aria-label': 'Zoom out', onClick: () => viewport.zoom(1.18) }, '−'),
    shellToggleBtn
  );

  const canvas = el('canvas', {
    class: 'trw-canvas',
    id: 'trw-canvas',
    tabindex: '0',
    role: 'img',
    'aria-label': 'Interactive 3D component assembly stage. Drag to orbit, scroll to zoom, click a socket to select.'
  });
  const feedbackBar = el('div', { class: 'trw-feedback', id: 'trw-feedback', role: 'status', 'aria-live': 'polite' });

  const centerStage = el('main', { class: 'trw-stage', 'aria-label': '3D assembly bench' },
    el('div', { class: 'trw-stage-head' },
      el('div', { class: 'trw-stage-meta' }, assemblyTitle, glbBadge),
      camBar
    ),
    el('div', { class: 'trw-canvas-wrap' }, canvas),
    feedbackBar
  );

  // Right Column: Slots, Engine Telemetry, Diagnostics, Commit
  const slotHeading = el('h2', { class: 'trw-pane-title' }, 'Component Slots');
  const slotList = el('ul', { class: 'trw-slots', id: 'trw-slots', role: 'list' });
  const telemetryGrid = el('div', { class: 'trw-telemetry', id: 'trw-telemetry', 'aria-label': 'Engine assembly telemetry' });
  const diagBox = el('ul', { class: 'trw-diags', id: 'trw-diags', 'aria-label': 'Engine validation diagnostics' });
  const commitBtn = el('button', {
    type: 'button',
    class: 'trw-btn trw-btn-primary trw-commit-btn',
    id: 'trw-commit',
    onClick: () => runAction(() => engine.commitAssembly({ assemblyId: getActiveAssembly()?.id }), 'assembly_committed')
  }, 'Commit Assembly');
  const resetBtn = typeof engine.resetAssembly === 'function'
    ? el('button', {
      type: 'button',
      class: 'trw-btn trw-btn-ghost',
      id: 'trw-reset',
      onClick: () => runAction(() => engine.resetAssembly({ assemblyId: getActiveAssembly()?.id }), 'state')
    }, 'Clear Bench')
    : null;

  const rightPane = el('aside', { class: 'trw-pane trw-right', 'aria-label': 'Slots and engineering telemetry' },
    el('div', { class: 'trw-pane-section trw-slots-section' }, slotHeading, slotList),
    el('div', { class: 'trw-pane-section' }, el('h3', { class: 'trw-sub-title' }, 'Engine Telemetry'), telemetryGrid),
    el('div', { class: 'trw-pane-section' }, el('h3', { class: 'trw-sub-title' }, 'Diagnostics'), diagBox),
    el('div', { class: 'trw-commit-bar' }, commitBtn, resetBtn)
  );

  const grid = el('div', { class: 'trw-grid' }, leftPane, centerStage, rightPane);
  root.append(fixtureBanner, header, grid);
  container.replaceChildren(root);

  // Initialize 3D Viewport (strictly injected THREE + GLTFLoader, zero hidden global coupling)
  const viewport = createAssemblyViewport({
    canvas,
    THREE: options.three || null,
    gltfLoader: options.gltfLoader || null,
    assets,
    assetBaseUrl,
    reducedMotion,
    onPickSlot(slotId) {
      selectedSlotId = slotId;
      setFeedback('info', 'SLOT_SELECTED', `Selected socket ${slotId}. Choose a compatible component from Inventory to install.`);
      renderAll();
    },
    onMetrics(m) {
      glbBadge.textContent = m.webgl
        ? `${m.realGlbCount}/${m.occupiedSlots} Real GLBs`
        : '2D Slot Mode (No WebGL)';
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

  function renderLeftPane() {
    leftList.replaceChildren();
    const assembly = getActiveAssembly();
    const slots = assembly?.slots || [];
    const selectedSlot = slots.find(s => s.slotId === selectedSlotId) || null;
    const matchesSearch = text => !searchQuery || String(text || '').toLowerCase().includes(searchQuery);

    if (leftTab === 'inventory') {
      const items = (state?.inventory || []).filter(i => matchesSearch(`${i.name} ${i.category} ${i.slotKind} ${i.partId}`));
      if (!items.length) {
        leftList.append(el('p', { class: 'trw-empty' }, 'No matching parts in inventory. Switch to Procure to order verified components.'));
        return;
      }
      for (const item of items) {
        const asset = assets[item.assetKey];
        const targetSlot = (selectedSlot && !selectedSlot.occupied && selectedSlot.slotKind === item.slotKind)
          ? selectedSlot
          : slots.find(s => !s.occupied && s.slotKind === item.slotKind) || null;
        const canInstall = Number(item.qty) > 0 && Boolean(assembly && targetSlot);
        const isPicked = selectedPartId === item.partId;
        const specs = (item.specs || []).map(sp => el('span', { class: 'trw-spec' }, `${sp.label}: ${sp.value}`));
        const installBtn = el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-accent',
          disabled: !canInstall,
          'aria-label': `Install ${item.name}${targetSlot ? ' into ' + targetSlot.label : ''}`,
          dataset: { installPart: item.partId, targetSlot: targetSlot?.slotId || '' },
          onClick: () => {
            if (!assembly || !targetSlot) return;
            selectedPartId = item.partId;
            selectedSlotId = targetSlot.slotId;
            runAction(
              () => engine.installPart({ assemblyId: assembly.id, slotId: targetSlot.slotId, partId: item.partId }),
              'part_installed',
              { slotId: targetSlot.slotId, animateSlotId: targetSlot.slotId }
            );
          }
        }, targetSlot ? `Install → ${targetSlot.slotId}` : 'No Open Slot');

        const card = el('article', {
          class: `trw-card ${isPicked ? 'is-selected' : ''}`,
          dataset: { partId: item.partId, slotKind: item.slotKind },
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
            asset ? el('code', { class: 'trw-glb-tag' }, asset.glbUrl.split('/').pop()) : el('span', { class: 'trw-warn-tag' }, 'Unmapped GLB')
          ),
          specs.length ? el('div', { class: 'trw-specs' }, specs) : null,
          el('div', { class: 'trw-card-actions' }, installBtn)
        );
        leftList.append(card);
      }
      return;
    }

    if (leftTab === 'procurement') {
      const skus = (state?.procurement || []).filter(p => matchesSearch(`${p.name} ${p.category} ${p.slotKind} ${p.skuId}`));
      if (!skus.length) {
        leftList.append(el('p', { class: 'trw-empty' }, 'No procurement SKUs provided by the engine.'));
        return;
      }
      for (const sku of skus) {
        const asset = assets[sku.assetKey];
        const specs = (sku.specs || []).map(sp => el('span', { class: 'trw-spec' }, `${sp.label}: ${sp.value}`));
        const orderBtn = el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-primary',
          'aria-disabled': String(!sku.affordable),
          dataset: { procureSku: sku.skuId },
          onClick: () => runAction(() => engine.procurePart({ skuId: sku.skuId, qty: 1 }), 'part_procured')
        }, sku.affordable ? `Order · ${sku.costDisplay}` : (sku.unavailableReason || `Unavailable · ${sku.costDisplay}`));

        leftList.append(el('article', { class: 'trw-card', dataset: { skuId: sku.skuId } },
          el('div', { class: 'trw-card-head' },
            el('strong', {}, sku.name),
            el('span', { class: 'trw-price' }, sku.costDisplay)
          ),
          el('div', { class: 'trw-card-meta' },
            el('span', {}, `${sku.category} · ${sku.slotKind}${sku.stock != null ? ` · Stock ${sku.stock}` : ''}`),
            asset ? el('code', { class: 'trw-glb-tag' }, asset.glbUrl.split('/').pop()) : null
          ),
          specs.length ? el('div', { class: 'trw-specs' }, specs) : null,
          el('div', { class: 'trw-card-actions' }, orderBtn)
        ));
      }
      return;
    }

    // Contracts tab (rendered strictly from engine.getState().contracts)
    const contracts = (state?.contracts || []).filter(c => matchesSearch(`${c.title} ${c.summary} ${c.status}`));
    if (!contracts.length) {
      leftList.append(el('p', { class: 'trw-empty' }, 'No contracts injected by game engine.'));
      return;
    }
    for (const c of contracts) {
      const reqs = (c.requirements || []).map(r => el('li', { class: r.met ? 'is-met' : '' },
        el('span', { class: 'trw-req-mark', 'aria-hidden': 'true' }, r.met ? '✓' : '○'),
        el('span', {}, r.label),
        r.progressText ? el('strong', {}, r.progressText) : null
      ));
      const acceptBtn = typeof engine.acceptContract === 'function' && c.status === 'available'
        ? el('button', {
          type: 'button',
          class: 'trw-btn trw-btn-accent',
          dataset: { acceptContract: c.contractId },
          onClick: () => runAction(() => engine.acceptContract({ contractId: c.contractId }), 'contract_updated')
        }, 'Accept Contract')
        : null;

      leftList.append(el('article', { class: `trw-card trw-contract is-${c.status}`, dataset: { contractId: c.contractId } },
        el('div', { class: 'trw-card-head' },
          el('strong', {}, c.title),
          el('span', { class: `trw-badge trw-badge-${c.status}` }, String(c.status || '').toUpperCase())
        ),
        el('p', { class: 'trw-contract-sum' }, c.summary),
        c.rewardDisplay ? el('p', { class: 'trw-contract-reward' }, `Reward: ${c.rewardDisplay}`) : null,
        reqs.length ? el('ul', { class: 'trw-reqs' }, reqs) : null,
        acceptBtn ? el('div', { class: 'trw-card-actions' }, acceptBtn) : null
      ));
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
    shellToggleBtn.hidden = assembly.kind !== 'rack_42u';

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
    commitBtn.textContent = assembly.commitLabel || 'Commit Assembly';
  }

  function renderAll({ animateSlotId = null } = {}) {
    if (destroyed) return;
    renderHeader();
    renderLeftTabs();
    renderLeftPane();
    renderRightPane();
    const assembly = getActiveAssembly();
    const pickedPart = (state?.inventory || []).find(i => i.partId === selectedPartId) || null;
    viewport.renderAssembly(assembly, {
      selectedSlotId,
      selectedPartKind: pickedPart?.slotKind || null,
      animateSlotId
    });
  }

  // Subscribe to real engine events
  const unsubscribe = engine.subscribe(ev => {
    if (destroyed) return;
    if (ev?.state) state = ev.state;
    else state = engine.getState();
    if (ev?.type === 'action_rejected') {
      setFeedback('err', ev.payload?.code || 'REJECTED', ev.payload?.message || 'Rejected by engine.');
    } else if (ev?.payload?.message) {
      setFeedback('ok', (ev.type || 'EVENT').toUpperCase(), ev.payload.message);
    }
    viewport.triggerEvent(ev);
    renderAll({ animateSlotId: ev?.type === 'part_installed' ? ev.payload?.slotId || null : null });
  });

  // Global keyboard shortcuts scoped cleanly to workbench
  function onKeydown(e) {
    if (destroyed) return;
    if (e.key === 'Escape') {
      if (selectedPartId) {
        selectedPartId = null;
        renderAll();
      } else if (typeof options.onClose === 'function') {
        options.onClose();
      }
    }
  }
  root.addEventListener('keydown', onKeydown);

  setFeedback(lastFeedback.tone, lastFeedback.code, lastFeedback.message);
  renderAll();

  const handle = {
    version: TECH_RACE_UI_VERSION,
    getState: () => state,
    getMetrics: () => viewport.getMetrics(),
    setStage: stageId => runAction(() => engine.selectStage(stageId), 'state'),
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
