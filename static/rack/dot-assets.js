// Real ODC Matrix 3D asset catalog & dual-pipeline GLB loader for Dot Architect.
// Reuses existing repo GLBs under /studio/cast/ (glTF 2.0 via /studio/cast/loader.js)
// and /static/models/glb/ (Draco-compressed via /static/js/odc-draco-worker.js).

export const CATALOG_VERSION = 'odc-rack-catalog-v1';

const RAW_CATALOG = [
  {
    skuId: 'odc-gpu-8u-hgx',
    type: 'gpu',
    name: 'Accelerator node (8U AI GPU)',
    shortName: '8U AI Accelerator',
    category: 'Compute',
    rackMountable: true,
    h: 8,
    kw: 10.2,
    kg: 130.45,
    widthMm: 482.6,
    depthMm: 895,
    coolingClass: 'dlc-liquid',
    compatibleRackUnits: [42, 48],
    glbUrl: '/studio/cast/ai_server.glb',
    loader: 'gltf',
    fallbackGlbUrl: '/static/models/glb/compute_rack.glb',
    fallbackLoader: 'draco',
    fitOrientation: [0, 0, 0],
    tags: ['gpu', 'ai', 'hgx', 'h100', 'h200', 'accelerator', 'training', 'compute', 'liquid'],
    reference: '8U HGX/DGX-class accelerator reference envelope (10.2 kW, 130.45 kg)'
  },
  {
    skuId: 'odc-srv-2u-epyc',
    type: 'server',
    name: 'CPU host server (2U)',
    shortName: '2U CPU Server',
    category: 'Compute',
    rackMountable: true,
    h: 2,
    kw: 1.2,
    kg: 28,
    widthMm: 482.6,
    depthMm: 820,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/studio/cast/server.glb',
    loader: 'gltf',
    fallbackGlbUrl: '/static/models/glb/compute_rack.glb',
    fallbackLoader: 'draco',
    fitOrientation: [0, 0, 0],
    tags: ['server', 'cpu', 'host', 'compute', 'head-node', '2u', 'air'],
    reference: '2U dual-socket host coordinator server (1.2 kW, 28 kg)'
  },
  {
    skuId: 'odc-sto-4u-nvme',
    type: 'storage',
    name: 'NVMe all-flash array (4U)',
    shortName: '4U NVMe Array',
    category: 'Storage',
    rackMountable: true,
    h: 4,
    kw: 1.6,
    kg: 48,
    widthMm: 482.6,
    depthMm: 860,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/studio/cast/server.glb',
    loader: 'gltf',
    fallbackGlbUrl: '/static/models/glb/battery_storage.glb',
    fallbackLoader: 'draco',
    fitOrientation: [0, 0, 0],
    tint: 0xd9e8f5,
    tags: ['storage', 'nvme', 'flash', 'array', 'dataset', '4u', 'air'],
    reference: '4U high-throughput NVMe flash shelf for AI training data (1.6 kW, 48 kg)'
  },
  {
    skuId: 'odc-net-1u-400g',
    type: 'switch',
    name: 'Fabric leaf switch (1U 400G)',
    shortName: '1U Fabric Switch',
    category: 'Network',
    rackMountable: true,
    h: 1,
    kw: 0.8,
    kg: 13,
    widthMm: 482.6,
    depthMm: 545,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/network_switch.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/switch.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [0, 0, 0],
    tags: ['switch', 'network', 'fabric', 'leaf', 'tor', '400g', 'infiniband', 'ethernet', '1u'],
    reference: '1U high-radix top-of-rack fabric switch (0.8 kW, 13 kg)'
  },
  {
    skuId: 'odc-net-1u-fiber',
    type: 'patch',
    name: 'Fiber optical patch panel (1U)',
    shortName: '1U Fiber Panel',
    category: 'Network',
    rackMountable: true,
    h: 1,
    kw: 0,
    kg: 4,
    widthMm: 482.6,
    depthMm: 420,
    coolingClass: 'passive',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/network_optics.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/switch.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [0, 0, 0],
    tags: ['patch', 'fiber', 'optics', 'network', 'passive', '1u', 'cabling'],
    reference: '1U passive fiber trunk organizer and cassette panel (0 kW, 4 kg)'
  },
  {
    skuId: 'odc-cool-4u-cdu',
    type: 'cdu',
    name: 'Coolant distribution unit (4U CDU)',
    shortName: '4U Coolant CDU',
    category: 'Cooling',
    rackMountable: true,
    h: 4,
    kw: 0.65,
    kg: 58,
    widthMm: 482.6,
    depthMm: 860,
    coolingClass: 'dlc-source',
    coolingOutputKW: 35,
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/liquid_cooling.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/cdu.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [0, 0, Math.PI / 2],
    tags: ['cdu', 'cooling', 'liquid', 'dlc', 'manifold', 'heat-exchanger', 'pump', '4u'],
    reference: '4U in-rack liquid-to-liquid CDU providing 35 kW modeled loop capacity (0.65 kW pump draw, 58 kg)'
  },
  {
    skuId: 'odc-pwr-2u-pdu',
    type: 'pdu',
    name: 'Metered rack PDU shelf (2U)',
    shortName: '2U Power PDU',
    category: 'Power',
    rackMountable: true,
    h: 2,
    kw: 0.05,
    kg: 11,
    widthMm: 482.6,
    depthMm: 480,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/power_distribution.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/psu.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [0, 0, 0],
    tags: ['pdu', 'power', 'distribution', 'metered', 'bus', '2u'],
    reference: '2U horizontal metered distribution shelf (0.05 kW auxiliary draw, 11 kg)'
  },
  {
    skuId: 'odc-pwr-3u-ups',
    type: 'ups',
    name: 'Battery backup UPS (3U)',
    shortName: '3U Battery UPS',
    category: 'Power',
    rackMountable: true,
    h: 3,
    kw: 0.15,
    kg: 72,
    widthMm: 482.6,
    depthMm: 780,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/power_800v_ups.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/psu.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [0, 0, Math.PI / 2],
    tags: ['ups', 'battery', 'backup', 'power', 'ride-through', '3u'],
    reference: '3U local battery bridge shelf (0.15 kW standby loss, 72 kg)'
  },
  {
    skuId: 'odc-air-1u-blank',
    type: 'blank',
    name: 'Airflow blanking panel (1U)',
    shortName: '1U Blanking Panel',
    category: 'Airflow',
    rackMountable: true,
    h: 1,
    kw: 0,
    kg: 1,
    widthMm: 482.6,
    depthMm: 36,
    coolingClass: 'passive',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/enclosure_floor.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/switch.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [Math.PI / 2, 0, Math.PI / 2],
    tags: ['blank', 'blanking', 'airflow', 'containment', 'panel', '1u'],
    reference: '1U tool-less airflow containment blanking panel (0 kW, 1 kg)'
  },
  // Facility & enclosure reference assets from the live ODC Matrix GLB registry
  {
    skuId: 'odc-cab-42u-enclosure',
    type: 'rack',
    name: '42U / 48U EIA-310 Server Cabinet',
    shortName: 'Server Cabinet',
    category: 'Enclosure',
    rackMountable: false,
    h: 42,
    kw: 0,
    kg: 145,
    widthMm: 600,
    depthMm: 1070,
    coolingClass: 'passive',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/compute_rack.glb',
    loader: 'draco',
    fallbackGlbUrl: '/studio/cast/rack.glb',
    fallbackLoader: 'gltf',
    fitOrientation: [0, 0, 0],
    tags: ['rack', 'cabinet', 'enclosure', '42u', '48u', 'eia-310'],
    reference: '19-inch EIA-310 high-density cabinet enclosure'
  },
  {
    skuId: 'odc-fac-manifold',
    type: 'manifold',
    name: 'Row Cooling Manifold Assembly',
    shortName: 'Cooling Manifold',
    category: 'Cooling',
    rackMountable: false,
    h: 0,
    kw: 0,
    kg: 82,
    widthMm: 300,
    depthMm: 900,
    coolingClass: 'dlc-source',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/cooling_manifold.glb',
    loader: 'draco',
    fitOrientation: [0, 0, 0],
    tags: ['manifold', 'cooling', 'liquid', 'uqd', 'row', 'facility'],
    reference: 'Facility reference mesh for secondary coolant distribution'
  },
  {
    skuId: 'odc-fac-bess',
    type: 'bess',
    name: 'Row Battery Energy Storage Cabinet',
    shortName: 'Battery Storage',
    category: 'Power',
    rackMountable: false,
    h: 0,
    kw: 0,
    kg: 480,
    widthMm: 600,
    depthMm: 1000,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/battery_storage.glb',
    loader: 'draco',
    fitOrientation: [0, 0, 0],
    tags: ['bess', 'battery', 'storage', 'power', 'facility'],
    reference: 'Facility reference mesh for row-level energy storage'
  },
  {
    skuId: 'odc-fac-meter',
    type: 'meter',
    name: 'Power Metering & Acoustics Unit',
    shortName: 'Metering Unit',
    category: 'Power',
    rackMountable: false,
    h: 0,
    kw: 0.05,
    kg: 18,
    widthMm: 450,
    depthMm: 450,
    coolingClass: 'air',
    compatibleRackUnits: [42, 48],
    glbUrl: '/static/models/glb/metering_acoustics.glb',
    loader: 'draco',
    fitOrientation: [0, 0, 0],
    tags: ['metering', 'telemetry', 'acoustics', 'monitoring', 'facility'],
    reference: 'Facility telemetry and power quality metering reference mesh'
  }
];

export const ASSET_CATALOG = Object.freeze(RAW_CATALOG.map(entry => Object.freeze({
  ...entry,
  tags: Object.freeze([...entry.tags]),
  compatibleRackUnits: Object.freeze([...entry.compatibleRackUnits]),
  fitOrientation: Object.freeze([...entry.fitOrientation])
})));

export const RACK_CATALOG_BY_TYPE = Object.freeze(
  Object.fromEntries(ASSET_CATALOG.filter(a => a.rackMountable).map(a => [a.type, a]))
);

export const ASSET_BY_SKU = Object.freeze(
  Object.fromEntries(ASSET_CATALOG.map(a => [a.skuId, a]))
);

export function resolveCatalogAsset(ref) {
  if (!ref || typeof ref !== 'string') return null;
  const key = ref.trim().toLowerCase();
  if (Object.hasOwn(RACK_CATALOG_BY_TYPE, key)) return RACK_CATALOG_BY_TYPE[key];
  if (Object.hasOwn(ASSET_BY_SKU, key)) return ASSET_BY_SKU[key];
  return ASSET_CATALOG.find(a => a.type === key || a.skuId === key) || null;
}

export function listAssets({ category = null, rackMountableOnly = false } = {}) {
  let list = ASSET_CATALOG;
  if (rackMountableOnly) list = list.filter(a => a.rackMountable);
  if (category && typeof category === 'string') {
    const c = category.trim().toLowerCase();
    list = list.filter(a => a.category.toLowerCase() === c);
  }
  return list.map(a => ({ ...a, tags: [...a.tags], compatibleRackUnits: [...a.compatibleRackUnits] }));
}

export function searchAssets(query = '', { category = null, rackMountableOnly = false, limit = 16 } = {}) {
  const base = listAssets({ category, rackMountableOnly });
  const q = String(query || '').trim().toLowerCase();
  const max = Math.max(1, Math.min(32, Number.isInteger(limit) ? limit : 16));
  if (!q) return base.slice(0, max);
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const item of base) {
    const hay = [item.skuId, item.type, item.name, item.category, item.coolingClass, item.reference, ...item.tags]
      .join(' ').toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (item.type === term || item.skuId === term) score += 10;
      else if (item.tags.includes(term)) score += 6;
      else if (item.name.toLowerCase().includes(term)) score += 4;
      else if (hay.includes(term)) score += 2;
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.skuId.localeCompare(b.item.skuId));
  return scored.slice(0, max).map(s => s.item);
}

// Runtime GLB Loader + Cache (browser only; no-op safe in Node unit tests)
const protoCache = new Map();
const loadedStats = { urls: new Set(), failed: new Set() };
let gltfLoaderPromise = null;
let dracoQueue = Promise.resolve();

async function getGLTFLoader(T) {
  if (!gltfLoaderPromise) {
    gltfLoaderPromise = import('/studio/cast/loader.js').then(({ factory }) => {
      const { GLTFLoader } = factory(T);
      return new GLTFLoader();
    });
  }
  return gltfLoaderPromise;
}

function decodeDracoWithWorker(buffer) {
  const job = dracoQueue.then(() => new Promise((resolve, reject) => {
    const worker = new Worker('/static/js/odc-draco-worker.js');
    const done = (ok, val) => {
      try { worker.terminate(); } catch {}
      ok ? resolve(val) : reject(val);
    };
    worker.onmessage = event => {
      if (event.data?.parts?.length) done(true, event.data.parts);
      else done(false, new Error(event.data?.error || 'Draco decode returned no parts'));
    };
    worker.onerror = err => done(false, new Error(err?.message || 'Draco worker error'));
    worker.postMessage(buffer, [buffer]);
  }));
  dracoQueue = job.catch(() => {});
  return job;
}

async function loadDracoAsset(T, url) {
  const response = await fetch(url, { credentials: 'omit' });
  if (!response.ok) throw new Error(`HTTP ${response.status} loading ${url}`);
  const buffer = await response.arrayBuffer();
  const pieces = await decodeDracoWithWorker(buffer);
  const group = new T.Group();
  group.name = 'draco:' + url;
  for (const { positions, normals, indices, material, emissive } of pieces) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
    geo.setIndex(new T.BufferAttribute(indices, 1));
    const mat = new T.MeshStandardMaterial({
      color: new T.Color().fromArray(material?.baseColorFactor || [0.78, 0.84, 0.9]),
      metalness: Math.min(0.88, material?.metallicFactor ?? 0.72),
      roughness: Math.max(0.22, material?.roughnessFactor ?? 0.36),
      emissive: new T.Color().fromArray(emissive || [0, 0, 0]),
      side: T.DoubleSide
    });
    const mesh = new T.Mesh(geo, mat);
    group.add(mesh);
  }
  return group;
}

async function loadGltfAsset(T, url) {
  const loader = await getGLTFLoader(T);
  const gltf = await new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
  const group = new T.Group();
  group.name = 'gltf:' + url;
  gltf.scene.traverse(obj => {
    if (obj.isMesh && obj.material) {
      if (obj.material.isMeshStandardMaterial) {
        obj.material.roughness = Math.max(0.25, Math.min(0.75, obj.material.roughness ?? 0.55));
        obj.material.metalness = Math.min(0.65, obj.material.metalness ?? 0.25);
      }
    }
  });
  group.add(gltf.scene);
  return group;
}

async function fetchPrototype(T, url, loaderKind) {
  const key = `${loaderKind}:${url}`;
  if (!protoCache.has(key)) {
    const promise = (loaderKind === 'draco' ? loadDracoAsset(T, url) : loadGltfAsset(T, url))
      .then(group => {
        loadedStats.urls.add(url);
        return group;
      })
      .catch(err => {
        loadedStats.failed.add(url);
        protoCache.delete(key);
        throw err;
      });
    protoCache.set(key, promise);
  }
  return protoCache.get(key);
}

export async function loadEquipmentPrototype(T, type) {
  const spec = RACK_CATALOG_BY_TYPE[type];
  if (!spec) return null;
  try {
    const proto = await fetchPrototype(T, spec.glbUrl, spec.loader);
    return { proto, spec, url: spec.glbUrl, loader: spec.loader };
  } catch {
    if (!spec.fallbackGlbUrl) return null;
    try {
      const proto = await fetchPrototype(T, spec.fallbackGlbUrl, spec.fallbackLoader || 'draco');
      return { proto, spec, url: spec.fallbackGlbUrl, loader: spec.fallbackLoader || 'draco' };
    } catch {
      return null;
    }
  }
}

export function buildFittedAssetInstance(T, loaded, { width, height, depth, tint = null }) {
  const wrapper = new T.Group();
  const inner = loaded.proto.clone(true);
  const [rx, ry, rz] = loaded.spec.fitOrientation || [0, 0, 0];
  inner.rotation.set(rx, ry, rz);
  inner.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(inner);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const sx = size.x > 1e-5 ? width / size.x : 1;
  const sy = size.y > 1e-5 ? height / size.y : 1;
  const sz = size.z > 1e-5 ? depth / size.z : 1;
  inner.position.set(-center.x * sx, -center.y * sy, -center.z * sz);
  inner.scale.set(sx, sy, sz);
  const applyTint = tint ?? loaded.spec.tint ?? null;
  if (applyTint) {
    const c = new T.Color(applyTint);
    inner.traverse(obj => {
      if (obj.isMesh && obj.material && obj.material.color) {
        obj.material = obj.material.clone();
        obj.material.color.multiply(c);
      }
    });
  }
  wrapper.add(inner);
  wrapper.userData.glbUrl = loaded.url;
  wrapper.userData.skuId = loaded.spec.skuId;
  wrapper.userData.loader = loaded.loader;
  return wrapper;
}

export function getLoadedAssetStats() {
  return {
    loadedUrls: [...loadedStats.urls],
    failedUrls: [...loadedStats.failed]
  };
}
