// GAME-TECH-RACE-004 — Native Engine Adapter, Validated Existing GLB Anchors & Campaign Persistence Bridge
// Ownership: Antigravity (isolated new module + campaign.js tech_race_ext hook only;
// zero edits to hero.js, rampage.js, panel.js, saves.js, or Gemini engine/contract sources).
//
// Strictly delegates ALL game rules, economy, validation, rack metrics, cluster scoring, and contract rewards
// to the verbatim Gemini packages under ./tech-race/:
//   - GAME-TECH-RACE-001B: tech_catalog_v1.json, tech_race_engine.mjs
//   - GAME-TECH-RACE-002:  engineering_contracts_v1.json
//   - GAME-TECH-RACE-001C: tech_catalog_v1_001c.patch.json (existing rack GLB rebind)
//   - GAME-TECH-RACE-001E / 002C: checkpoint_v2_adapter_v3.mjs, contract_rewards_v3.mjs

import {
  defaultTechRaceExt as engineDefaultTechRaceExt,
  addPart,
  procurePart as engineProcurePart,
  salvagePart as engineSalvagePart,
  createServerFromChassis,
  installComponent,
  createRack as engineCreateRack,
  mountRackItem,
  computeRackMetrics,
  commissionRack,
  createCluster as engineCreateCluster,
  commissionFirstCluster,
  computeRivalScore
} from './tech-race/js/tech_race_engine.mjs';

import {
  validateTechRaceExt,
  preserveTechRaceOnSiteSave,
  loadTechRaceFromCheckpoint,
  writeTechRaceToCheckpoint,
  loadFromPortableExport,
  writeToPortableExport
} from './tech-race/js/checkpoint_v2_adapter_v4.mjs';

import {
  assertContractEligible,
  claimContractReward
} from './tech-race/js/contract_rewards_v3.mjs';

import {
  mount as mountTechRaceUi,
  unmount as unmountTechRaceUi,
  validateEngineAdapter,
  validateAssetRegistry
} from './tech-race-ui.js';

export const TECH_RACE_ADAPTER_VERSION = 'game-tech-race-004.v2';

// Upstream reset/nullable-site load->write gate resolved & verified via verbatim GAME-TECH-RACE-001F adapter v4.
export const UPSTREAM_RESET_STATUS = Object.freeze({
  fixed: true,
  verifiedWith: 'GAME-TECH-RACE-001F',
  adapterModule: 'cms/rampage/tech-race/js/checkpoint_v2_adapter_v4.mjs',
  zipSha256: '6831862933545539916a13dec7818006d09013a4b26cbf486bf1e7d459f0f992'
});

export const EIA310_U_HEIGHT_M = 0.04445;

// Measured existing repository GLB envelope for cms/cast/rack.glb (raw: 0.7709 x 2.000 x 0.807 m, bottom y=0).
// EIA-310 42U interior spans 42 * 0.04445 = 1.8669m inside the 2.02m cabinet (plinth 0.0765m, header 0.0766m).
export const VALIDATED_RACK_ENVELOPE = Object.freeze({
  assetKey: 'rack',
  assetId: 'asset_rack_42u_existing',
  source: 'cms/cast/rack.glb',
  rawBoundsMeters: Object.freeze({ w: 0.7709, h: 2.0, d: 0.807, minY: 0.0, maxY: 2.0 }),
  fitBox: Object.freeze([0.62, 2.02, 0.92]),
  uTotal: 42,
  uPitchM: EIA310_U_HEIGHT_M,
  plinthTopY: 0.0765,
  headerBottomY: Number((0.0765 + 42 * EIA310_U_HEIGHT_M).toFixed(4)), // 1.9434 <= 2.02
  frontBezelZ: 0.44,
  innerWidthM: 0.50, // 19-inch rail opening (0.4826m) within 0.62m frame
  innerDepthM: 0.86
});

// Verified existing repository GLBs only (no invented Meshy rack or fused model).
// Native dimensions measured directly from GLB binary POSITION accessor bounds.
export function buildVerifiedAssetRegistry({ staticModelsBaseUrl = '/static/models/glb' } = {}) {
  const sm = String(staticModelsBaseUrl || '/static/models/glb').replace(/\/+$/, '');
  return Object.freeze({
    rack: Object.freeze({
      assetKey: 'rack',
      assetId: 'asset_rack_42u_existing',
      glbUrl: 'cast/rack.glb',
      label: '42U Enterprise Rack Cabinet (Existing GLB)',
      fitBox: [0.62, 2.02, 0.92],
      nativeSize: [0.7709, 2.0, 0.807],
      rotY: 0,
      source: 'cms/cast/rack.glb'
    }),
    ai_server: Object.freeze({
      assetKey: 'ai_server',
      assetId: 'asset_chassis_4u_gpu_meshy',
      glbUrl: 'cast/ai_server.glb',
      label: '4U Modular GPU Chassis',
      fitBox: [0.482, 0.174, 0.74],
      nativeSize: [0.3606, 0.15, 0.5613],
      rotY: 0,
      source: 'cms/cast/ai_server.glb'
    }),
    switch: Object.freeze({
      assetKey: 'switch',
      assetId: 'asset_switch_tor_1u_meshy',
      glbUrl: 'cast/switch.glb',
      label: '1U Top-of-Rack Optical Switch',
      fitBox: [0.482, 0.042, 0.34],
      nativeSize: [0.4816, 0.044, 0.2727],
      rotY: 0,
      source: 'cms/cast/switch.glb'
    }),
    pdu: Object.freeze({
      assetKey: 'pdu',
      assetId: 'asset_pdu_2u_20kw',
      glbUrl: 'cast/psu.glb',
      label: '2U Intelligent Metered PDU',
      fitBox: [0.44, 0.085, 0.32],
      nativeSize: [0.063, 0.04, 0.3739],
      rotY: Math.PI / 2,
      source: 'cms/cast/psu.glb'
    }),
    cpu: Object.freeze({
      assetKey: 'cpu',
      assetId: 'asset_cpu_nexus_x8',
      glbUrl: 'cast/mainboard.glb',
      label: 'Host Processor Module',
      fitBox: [0.11, 0.032, 0.11],
      nativeSize: [0.4243, 0.04, 0.3347],
      rotY: 0,
      source: 'cms/cast/mainboard.glb'
    }),
    gpu: Object.freeze({
      assetKey: 'gpu',
      assetId: 'asset_gpu_tensor_a4',
      glbUrl: 'cast/gpu.glb',
      label: 'Tensor A4 Compute Accelerator',
      fitBox: [0.064, 0.118, 0.27],
      nativeSize: [0.3051, 0.11, 0.0347],
      rotY: Math.PI / 2,
      source: 'cms/cast/gpu.glb'
    }),
    dimm: Object.freeze({
      assetKey: 'dimm',
      assetId: 'asset_dimm_ecc_64',
      glbUrl: 'cast/dimm.glb',
      label: '64G Sim-ECC Memory Module',
      fitBox: [0.018, 0.042, 0.135],
      nativeSize: [0.1165, 0.03, 0.0051],
      rotY: Math.PI / 2,
      source: 'cms/cast/dimm.glb'
    }),
    ssd: Object.freeze({
      assetKey: 'ssd',
      assetId: 'asset_ssd_nvme_4t',
      glbUrl: 'cast/server.glb',
      label: '4T Enterprise NVMe Blade',
      fitBox: [0.09, 0.034, 0.16],
      nativeSize: [0.5726, 0.09, 0.6748],
      rotY: 0,
      source: 'cms/cast/server.glb'
    }),
    nic: Object.freeze({
      assetKey: 'nic',
      assetId: 'asset_nic_opt_200',
      glbUrl: 'cast/switch.glb',
      label: '200G Optical Spine NIC',
      fitBox: [0.11, 0.038, 0.17],
      nativeSize: [0.4816, 0.044, 0.2727],
      rotY: 0,
      source: 'cms/cast/switch.glb'
    }),
    psu: Object.freeze({
      assetKey: 'psu',
      assetId: 'asset_psu_plat_2400',
      glbUrl: 'cast/psu.glb',
      label: '2400W Platinum Hot-Swap PSU',
      fitBox: [0.082, 0.082, 0.22],
      nativeSize: [0.063, 0.04, 0.3739],
      rotY: 0,
      source: 'cms/cast/psu.glb'
    }),
    cooling: Object.freeze({
      assetKey: 'cooling',
      assetId: 'asset_cool_manifold_1800',
      glbUrl: 'cast/cdu.glb',
      label: 'Direct-Plate Cooling Loop',
      fitBox: [0.095, 0.075, 0.21],
      nativeSize: [0.7338, 2.0, 0.6781],
      rotY: 0,
      source: 'cms/cast/cdu.glb'
    }),
    rails: Object.freeze({
      assetKey: 'rails',
      assetId: 'asset_rails_4u_slide',
      glbUrl: 'cast/server.glb',
      label: '4U Tool-Less Rack Rail Kit',
      fitBox: [0.43, 0.024, 0.56],
      nativeSize: [0.5726, 0.09, 0.6748],
      rotY: 0,
      source: 'cms/cast/server.glb'
    }),
    mainboard: Object.freeze({
      assetKey: 'mainboard',
      assetId: 'asset_chassis_4u_gpu_meshy',
      glbUrl: 'cast/mainboard.glb',
      label: '4U Server Mainboard Base',
      fitBox: [0.43, 0.04, 0.56],
      nativeSize: [0.4243, 0.04, 0.3347],
      rotY: 0,
      source: 'cms/cast/mainboard.glb'
    }),
    site_rack: Object.freeze({
      assetKey: 'site_rack',
      assetId: 'asset_rack_42u_existing',
      glbUrl: 'cast/rack.glb',
      label: 'Cluster Row 42U Rack',
      fitBox: [0.62, 2.02, 0.92],
      nativeSize: [0.7709, 2.0, 0.807],
      rotY: 0,
      source: 'cms/cast/rack.glb'
    })
  });
}

export const TECH_RACE_VERIFIED_ASSETS = buildVerifiedAssetRegistry();

// Compute validated EIA-310 rack slot 3D anchor with exact front-bezel alignment and 1U=0.04445m pitch.
export function computeValidatedRackSlotPose(uStart, uSpan, kind, env = VALIDATED_RACK_ENVELOPE) {
  const height = Number((uSpan * env.uPitchM - 0.0038).toFixed(4));
  const yCenter = Number((env.plinthTopY + (uStart - 1 + uSpan / 2) * env.uPitchM).toFixed(4));
  const width = kind === 'pdu' ? 0.44 : 0.472; // Clears EIA-310 corner posts (0.514m inner width) cleanly
  const depth = kind === 'server' ? 0.74 : kind === 'switch' ? 0.34 : 0.32;
  const zCenter = Number((env.frontBezelZ - depth / 2).toFixed(4)); // Front bezel flush at z = +0.44m
  return {
    position3d: [0, yCenter, zCenter],
    rotation3d: [0, 0, 0],
    fitBox: [width, height, depth]
  };
}

// Validates 001C rack anchor requirements: 42U pitch, front bezel rail alignment, cabinet interior clearance,
// and zero 3D AABB collisions across all mounted items (including 2x 4U chassis + 1U switch + 2U PDU).
export function validateRackAssetAnchors(slots, env = VALIDATED_RACK_ENVELOPE) {
  const errors = [];
  const boxes = [];
  const halfCabW = env.fitBox[0] / 2;
  const halfCabD = env.fitBox[2] / 2;

  for (const s of slots || []) {
    const u = Number(s.u ?? s.u_start);
    const span = Number(s.uSpan ?? s.u_height);
    if (!Number.isInteger(u) || !Number.isInteger(span) || u < 1 || u + span - 1 > env.uTotal) {
      errors.push(`Slot ${s.slotId || s.ref_id}: U${u}..U${u + span - 1} exceeds 1..${env.uTotal}`);
      continue;
    }
    const pose = s.position3d && s.fitBox
      ? { position3d: s.position3d, fitBox: s.fitBox }
      : computeValidatedRackSlotPose(u, span, s.kind || s.slotKind || 'server', env);
    const [cx, cy, cz] = pose.position3d;
    const [w, h, d] = pose.fitBox;
    const minY = cy - h / 2;
    const maxY = cy + h / 2;
    const expectedMinY = env.plinthTopY + (u - 1) * env.uPitchM;
    const expectedMaxY = env.plinthTopY + (u - 1 + span) * env.uPitchM;
    const frontZ = cz + d / 2;

    if (Math.abs(frontZ - env.frontBezelZ) > 0.002) {
      errors.push(`Slot ${s.slotId || s.ref_id}: front bezel z=${frontZ.toFixed(4)}m misaligned with rail z=${env.frontBezelZ}m`);
    }
    if (minY < env.plinthTopY - 0.001 || maxY > env.headerBottomY + 0.001) {
      errors.push(`Slot ${s.slotId || s.ref_id}: vertical bounds [${minY.toFixed(4)}, ${maxY.toFixed(4)}] exceed 42U rails [${env.plinthTopY}, ${env.headerBottomY}]`);
    }
    if (minY < expectedMinY - 0.001 || maxY > expectedMaxY + 0.001) {
      errors.push(`Slot ${s.slotId || s.ref_id}: exceeds 1U=${env.uPitchM}m slot envelope [${expectedMinY.toFixed(4)}, ${expectedMaxY.toFixed(4)}]`);
    }
    if (Math.abs(cx) + w / 2 > halfCabW || cz - d / 2 < -halfCabD || frontZ > halfCabD + 0.001) {
      errors.push(`Slot ${s.slotId || s.ref_id}: protrudes outside rack cabinet envelope [${env.fitBox.join('x')}]`);
    }

    const box = { id: s.slotId || s.ref_id || `u${u}`, minX: cx - w / 2, maxX: cx + w / 2, minY, maxY, minZ: cz - d / 2, maxZ: frontZ };
    for (const prev of boxes) {
      const overlapX = box.minX < prev.maxX - 1e-4 && box.maxX > prev.minX + 1e-4;
      const overlapY = box.minY < prev.maxY - 1e-4 && box.maxY > prev.minY + 1e-4;
      const overlapZ = box.minZ < prev.maxZ - 1e-4 && box.maxZ > prev.minZ + 1e-4;
      if (overlapX && overlapY && overlapZ) {
        errors.push(`3D AABB collision between ${prev.id} and ${box.id}`);
      }
    }
    boxes.push(box);
  }

  return {
    ok: errors.length === 0,
    uPitchM: env.uPitchM,
    frontBezelZ: env.frontBezelZ,
    cabinetEnvelope: env.fitBox,
    checkedCount: boxes.length,
    errors
  };
}

// Applies Gemini 001C asset rebind patch cleanly on an in-memory clone without mutating on-disk JSON.
export function applyCatalog001CPatch(catalog, catalogPatch) {
  const next = structuredClone(catalog);
  const rebind = catalogPatch?.existing_game_rack_rebinding;
  if (rebind && rebind.item_id) {
    const rackItem = next.items?.find(i => i.id === rebind.item_id);
    if (rackItem && rackItem.asset_id === rebind.deprecated_asset_id) {
      rackItem.asset_id = rebind.new_asset_id;
    }
    if (Array.isArray(catalogPatch.meshy_bound_assets)) {
      next.meshy_bound_assets = [...catalogPatch.meshy_bound_assets];
    }
  }
  return next;
}

// Loads verbatim Gemini JSON datasets in both Node.js and browser environments.
export async function loadTechRacePackageData({ baseUrl = null } = {}) {
  const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node) && !baseUrl;
  if (isNode) {
    const { readFile } = await import('node:fs/promises');
    const dir = new URL('./tech-race/data/', import.meta.url);
    const [catRaw, patchRaw, conRaw] = await Promise.all([
      readFile(new URL('tech_catalog_v1.json', dir), 'utf8'),
      readFile(new URL('tech_catalog_v1_001c.patch.json', dir), 'utf8'),
      readFile(new URL('engineering_contracts_v1.json', dir), 'utf8')
    ]);
    return {
      catalog: JSON.parse(catRaw),
      catalogPatch: JSON.parse(patchRaw),
      contractsPack: JSON.parse(conRaw)
    };
  }
  const root = baseUrl
    ? String(baseUrl).replace(/\/+$/, '') + '/'
    : new URL('./tech-race/data/', import.meta.url).href;
  const fetchJson = async name => {
    const res = await fetch(root + name);
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${name}`);
    return res.json();
  };
  const [catalog, catalogPatch, contractsPack] = await Promise.all([
    fetchJson('tech_catalog_v1.json'),
    fetchJson('tech_catalog_v1_001c.patch.json'),
    fetchJson('engineering_contracts_v1.json')
  ]);
  return { catalog, catalogPatch, contractsPack };
}

// Maps Gemini item type -> verified asset key in TECH_RACE_VERIFIED_ASSETS
function assetKeyForItem(itemDef) {
  if (!itemDef) return 'ai_server';
  switch (itemDef.type) {
    case 'chassis': return 'ai_server';
    case 'rack_frame': return 'rack';
    case 'cpu': return 'cpu';
    case 'gpu': return 'gpu';
    case 'dimm': return 'dimm';
    case 'ssd': return 'ssd';
    case 'nic': return 'nic';
    case 'psu': return 'psu';
    case 'cooling': return 'cooling';
    case 'rails': return 'rails';
    case 'switch': return 'switch';
    case 'pdu': return 'pdu';
    default: return 'ai_server';
  }
}

function categoryForItem(itemDef) {
  switch (itemDef?.type) {
    case 'chassis': return 'Server Chassis';
    case 'rack_frame': return 'Rack Enclosure';
    case 'cpu':
    case 'gpu': return 'Compute';
    case 'dimm': return 'Memory';
    case 'ssd': return 'Storage';
    case 'nic':
    case 'switch': return 'Network';
    case 'psu':
    case 'pdu': return 'Power';
    case 'cooling': return 'Cooling';
    case 'rails': return 'Mechanical';
    default: return 'Hardware';
  }
}

function itemSpecs(itemDef) {
  const out = [];
  if (itemDef.u_height) out.push({ label: 'Height', value: `${itemDef.u_height}U` });
  if (itemDef.u_total) out.push({ label: 'Envelope', value: `${itemDef.u_total}U` });
  if (itemDef.compute_pts) out.push({ label: 'Compute', value: `${itemDef.compute_pts} pts` });
  if (itemDef.power_w) out.push({ label: 'Draw', value: `${itemDef.power_w} W` });
  if (itemDef.power_supply_w) out.push({ label: 'Supply', value: `${itemDef.power_supply_w} W` });
  if (itemDef.power_capacity_w) out.push({ label: 'Capacity', value: `${(itemDef.power_capacity_w / 1000).toFixed(0)} kW` });
  if (itemDef.cooling_cap_w) out.push({ label: 'Cooling', value: `${itemDef.cooling_cap_w} W` });
  if (itemDef.efficiency) out.push({ label: 'Eff', value: `${Math.round(itemDef.efficiency * 100)}%` });
  if (itemDef.socket_compat?.length) out.push({ label: 'Socket', value: itemDef.socket_compat.join('/') });
  return out;
}

// Explicit non-overlapping 3D socket poses inside the 4U GPU Chassis (0.48m x 0.178m x 0.62m)
function chassisSlotPose(slotType, slotIndex) {
  if (slotType === 'chassis') {
    return { position3d: [0, 0.088, 0], rotation3d: [0, 0, 0], fitBox: [0.44, 0.15, 0.56] };
  }
  if (slotType === 'cpu') {
    return { position3d: [-0.095 + slotIndex * 0.19, 0.056, -0.05], rotation3d: [0, 0, 0], fitBox: [0.11, 0.032, 0.11] };
  }
  if (slotType === 'gpu') {
    return { position3d: [-0.135 + slotIndex * 0.09, 0.105, 0.06], rotation3d: [0, Math.PI / 2, 0], fitBox: [0.062, 0.115, 0.24] };
  }
  if (slotType === 'dimm') {
    return { position3d: [-0.155 + slotIndex * 0.032, 0.062, -0.155], rotation3d: [0, Math.PI / 2, 0], fitBox: [0.018, 0.042, 0.13] };
  }
  if (slotType === 'ssd') {
    return { position3d: [-0.13 + slotIndex * 0.10, 0.056, 0.205], rotation3d: [0, 0, 0], fitBox: [0.085, 0.034, 0.11] };
  }
  if (slotType === 'nic') {
    return { position3d: [0.04, 0.06, -0.19], rotation3d: [0, 0, 0], fitBox: [0.11, 0.038, 0.16] };
  }
  if (slotType === 'psu') {
    return { position3d: [0.115 + slotIndex * 0.088, 0.082, -0.18], rotation3d: [0, 0, 0], fitBox: [0.082, 0.082, 0.21] };
  }
  if (slotType === 'cooling') {
    return { position3d: [-0.095 + slotIndex * 0.19, 0.115, -0.05], rotation3d: [0, 0, 0], fitBox: [0.095, 0.075, 0.19] };
  }
  if (slotType === 'rails') {
    return { position3d: [0, 0.028, 0], rotation3d: [0, 0, 0], fitBox: [0.43, 0.024, 0.56] };
  }
  return { position3d: [0, 0.08, 0], rotation3d: [0, 0, 0], fitBox: [0.1, 0.08, 0.18] };
}

// Standard EIA-310 rack bay template supporting C01..C12 (up to 3x 4U servers, 2x 1U ToR switches, 2x 2U PDUs)
const RACK_SLOT_BLUEPRINT = Object.freeze([
  { slotId: 'u42', label: 'U42 · Primary 1U ToR Switch', slotKind: 'switch', u: 42, uSpan: 1 },
  { slotId: 'u41', label: 'U41 · Redundant 1U ToR Switch', slotKind: 'switch', u: 41, uSpan: 1 },
  { slotId: 'u11', label: 'U11–U14 · 4U GPU Server C', slotKind: 'server', u: 11, uSpan: 4 },
  { slotId: 'u07', label: 'U07–U10 · 4U GPU Server B', slotKind: 'server', u: 7, uSpan: 4 },
  { slotId: 'u03', label: 'U03–U06 · 4U GPU Server A', slotKind: 'server', u: 3, uSpan: 4 },
  { slotId: 'u39', label: 'U39–U40 · Redundant 2U Metered PDU', slotKind: 'pdu', u: 39, uSpan: 2 },
  { slotId: 'u01', label: 'U01–U02 · Primary 2U Metered PDU', slotKind: 'pdu', u: 1, uSpan: 2 }
]);

function extractErrorCode(err) {
  const msg = String(err?.message || err || 'ENGINE_ERROR');
  const m = /^([A-Z0-9_]+):/.exec(msg);
  return { code: m ? m[1] : 'ENGINE_ERROR', message: msg };
}

export function createNativeTechRaceAdapter({
  catalog: rawCatalog,
  catalogPatch = null,
  contractsPack,
  initialExt = null,
  staticModelsBaseUrl = '/static/models/glb',
  campaign = null,
  onPersist = null
} = {}) {
  if (!rawCatalog || !Array.isArray(rawCatalog.items)) {
    throw new Error('TECH_RACE_ADAPTER: verbatim Gemini catalog (tech_catalog_v1.json) is required.');
  }
  if (!contractsPack || !Array.isArray(contractsPack.contracts)) {
    throw new Error('TECH_RACE_ADAPTER: verbatim Gemini contractsPack (engineering_contracts_v1.json) is required.');
  }

  const catalog = catalogPatch ? applyCatalog001CPatch(rawCatalog, catalogPatch) : structuredClone(rawCatalog);
  const assets = buildVerifiedAssetRegistry({ staticModelsBaseUrl });
  const itemById = new Map(catalog.items.map(i => [i.id, i]));
  const listeners = new Set();

  let ext = initialExt
    ? validateTechRaceExt(structuredClone(initialExt))
    : engineDefaultTechRaceExt();
  let activeStage = 'chassis_4u';
  let activeServerId = Object.keys(ext.servers)[0] || null;
  let activeRackId = Object.keys(ext.racks)[0] || null;
  let activeClusterId = Object.keys(ext.clusters)[0] || null;
  let boundCampaign = null;
  let mountedUiHandle = null;
  let mountedContainer = null;

  function pickDefaultSelection() {
    if (!activeServerId || !ext.servers[activeServerId]) {
      activeServerId = Object.keys(ext.servers)[0] || null;
    }
    if (!activeRackId || !ext.racks[activeRackId]) {
      activeRackId = Object.keys(ext.racks)[0] || null;
    }
    if (!activeClusterId || !ext.clusters[activeClusterId]) {
      activeClusterId = Object.keys(ext.clusters)[0] || null;
    }
  }

  function findMountedRackForServer(serverId) {
    for (const r of Object.values(ext.racks)) {
      if (r.placements.some(p => p.kind === 'server' && p.ref_id === serverId)) return r.id;
    }
    return null;
  }

  function computeServerStats(srv) {
    const ch = itemById.get(srv.chassis_item_id);
    let powerDrawW = ch?.base_power_w || 0;
    let powerSupplyW = 0;
    let heatW = 0;
    let coolingCapW = ch?.base_cooling_w || 0;
    let computePts = 0;
    let effSum = 0;
    let effCount = 0;
    const counts = {};

    for (const c of srv.installed) {
      const d = itemById.get(c.item_id);
      const mult = catalog.rarities[c.rarity]?.stat_mult ?? 1.0;
      counts[c.slot_type] = (counts[c.slot_type] || 0) + 1;
      powerDrawW += d?.power_w || 0;
      powerSupplyW += d?.power_supply_w || 0;
      heatW += d?.heat_w || 0;
      coolingCapW += d?.cooling_cap_w || 0;
      computePts += Math.round((d?.compute_pts || 0) * mult);
      if (d?.efficiency) {
        effSum += d.efficiency;
        effCount++;
      }
    }
    return {
      powerDrawW,
      powerSupplyW,
      heatW,
      coolingCapW,
      computePts,
      avgEfficiency: effCount ? Number((effSum / effCount).toFixed(3)) : 0,
      counts,
      mountedRackId: findMountedRackForServer(srv.id)
    };
  }

  // Computes exact 8-channel metrics strictly from real Gemini computeRackMetrics() for contract evaluation.
  function computeClusterContractMetrics(clusterId = null) {
    const cid = clusterId || activeClusterId || Object.keys(ext.clusters)[0] || null;
    const cluster = cid ? ext.clusters[cid] : null;
    const rackList = cluster
      ? cluster.rack_ids.map(rid => ext.racks[rid]).filter(Boolean)
      : Object.values(ext.racks);
    const commissionedRacks = rackList.filter(r => r.commissioned);

    if (!commissionedRacks.length) {
      return {
        commissioned_racks: 0,
        min_servers_per_rack: 0,
        min_switches_per_rack: 0,
        min_pdus_per_rack: 0,
        interconnected: Boolean(cluster?.connected),
        compute_pts: 0,
        avg_efficiency: 0,
        heat_to_cooling_ratio: 0
      };
    }

    let minServers = Infinity;
    let minSwitches = Infinity;
    let minPdus = Infinity;
    let totalCompute = 0;
    let totalHeat = 0;
    let totalCooling = 0;
    let effSum = 0;

    for (const r of commissionedRacks) {
      const m = computeRackMetrics(ext, catalog, r.id);
      minServers = Math.min(minServers, m.serverCount);
      minSwitches = Math.min(minSwitches, m.switchCount);
      minPdus = Math.min(minPdus, m.pduCount);
      totalCompute += m.computePts;
      totalHeat += m.heatW;
      totalCooling += m.coolingCapW;
      effSum += m.avgEfficiency;
    }

    const avgEff = Number((effSum / commissionedRacks.length).toFixed(4));
    const heatRatio = totalCooling > 0
      ? Number((totalHeat / totalCooling).toFixed(4))
      : (totalHeat > 0 ? 999 : 0);

    return {
      commissioned_racks: commissionedRacks.length,
      min_servers_per_rack: Number.isFinite(minServers) ? minServers : 0,
      min_switches_per_rack: Number.isFinite(minSwitches) ? minSwitches : 0,
      min_pdus_per_rack: Number.isFinite(minPdus) ? minPdus : 0,
      interconnected: Boolean(cluster?.connected),
      compute_pts: totalCompute,
      avg_efficiency: Math.max(0, Math.min(1, avgEff)),
      heat_to_cooling_ratio: Math.max(0, heatRatio)
    };
  }

  function buildChassisAssemblyView() {
    if (!activeServerId || !ext.servers[activeServerId]) {
      return {
        id: 'bench-new-chassis',
        kind: 'chassis_4u',
        name: '4U GPU Server Bench · Seat Chassis to Begin',
        commitLabel: 'Commit 4U GPU Server',
        canCommit: false,
        slots: [{
          slotId: 'chassis-0',
          label: '4U Modular GPU Chassis Bay',
          slotKind: 'chassis',
          occupied: false,
          installedPart: null,
          ...chassisSlotPose('chassis', 0)
        }],
        telemetry: [
          { id: 'servers', label: 'Assembled Servers', value: `${Object.keys(ext.servers).length}`, tone: 'info' },
          { id: 'credits', label: 'Credits', value: `${ext.credits.toLocaleString('en-US')}`, tone: 'info' }
        ],
        diagnostics: [{
          code: 'NO_ACTIVE_CHASSIS',
          severity: 'info',
          message: 'Procure and seat a 4U Modular GPU Chassis (chassis_4u_gpu) to begin component assembly.'
        }]
      };
    }

    const srv = ext.servers[activeServerId];
    const stats = computeServerStats(srv);
    const slots = [];
    for (const [slotType, count] of Object.entries(srv.slots)) {
      for (let i = 0; i < count; i++) {
        const installed = srv.installed.find(c => c.slot_type === slotType && c.slot_index === i) || null;
        const def = installed ? itemById.get(installed.item_id) : null;
        const pose = chassisSlotPose(slotType, i);
        slots.push({
          slotId: `${slotType}-${i}`,
          label: `${slotType.toUpperCase()} Bay ${i + 1}`,
          slotKind: slotType,
          slotType,
          slotIndex: i,
          occupied: Boolean(installed),
          installedPart: installed ? {
            partId: installed.item_id,
            uid: installed.uid,
            name: def?.name || installed.item_id,
            assetKey: assetKeyForItem(def),
            rarity: installed.rarity,
            metrics: itemSpecs(def || {})
          } : null,
          ...pose
        });
      }
    }

    const diags = [];
    if ((stats.counts.cpu || 0) < 1) diags.push({ code: 'NEED_CPU', severity: 'warn', message: 'Install at least 1 compatible sim_s4 CPU.' });
    if ((stats.counts.gpu || 0) < 1) diags.push({ code: 'NEED_GPU', severity: 'warn', message: 'Install at least 1 Tensor A4 GPU accelerator.' });
    if ((stats.counts.psu || 0) < 1) diags.push({ code: 'NEED_PSU', severity: 'warn', message: 'Install at least 1 2400W PSU module.' });
    if ((stats.counts.cooling || 0) < 1) diags.push({ code: 'NEED_COOLING', severity: 'warn', message: 'Install at least 1 Direct-Plate Cooling Loop.' });
    if (stats.heatW > stats.coolingCapW) {
      diags.push({ code: 'THERMAL_DEFICIT', severity: 'error', message: `Heat ${stats.heatW}W exceeds cooling ${stats.coolingCapW}W.` });
    }
    if (stats.powerSupplyW > 0 && stats.powerDrawW > stats.powerSupplyW) {
      diags.push({ code: 'POWER_DEFICIT', severity: 'error', message: `Power draw ${stats.powerDrawW}W exceeds PSU supply ${stats.powerSupplyW}W.` });
    }
    if (srv.commissioned) {
      diags.push({ code: 'SERVER_COMMISSIONED', severity: 'ok', message: `${srv.id} commissioned (${stats.computePts} compute pts)${stats.mountedRackId ? ` · mounted in ${stats.mountedRackId}` : ' · ready for 42U rack'}.` });
    }

    const canCommit = !srv.commissioned
      && stats.computePts > 0
      && (stats.counts.cpu || 0) >= 1
      && (stats.counts.gpu || 0) >= 1
      && (stats.counts.psu || 0) >= 1
      && (stats.counts.cooling || 0) >= 1
      && stats.coolingCapW >= stats.heatW
      && stats.powerSupplyW >= stats.powerDrawW;

    return {
      id: srv.id,
      kind: 'chassis_4u',
      name: `4U GPU Server · ${srv.id}${srv.commissioned ? ' [COMMISSIONED]' : ''}`,
      commissioned: srv.commissioned,
      mountedRackId: stats.mountedRackId,
      commitLabel: srv.commissioned ? `Server ${srv.id} Commissioned` : `Commission ${srv.id} → Rack Pool`,
      canCommit,
      slots,
      telemetry: [
        { id: 'compute', label: 'Compute Output', value: `${stats.computePts} pts`, ratio: Math.min(1, stats.computePts / 2400), tone: stats.computePts > 0 ? 'ok' : 'warn' },
        { id: 'power', label: 'Power Draw / PSU', value: `${stats.powerDrawW} / ${stats.powerSupplyW} W`, ratio: stats.powerSupplyW ? Math.min(1, stats.powerDrawW / stats.powerSupplyW) : 0, tone: stats.powerDrawW > stats.powerSupplyW ? 'error' : 'info' },
        { id: 'thermal', label: 'Heat / Cooling', value: `${stats.heatW} / ${stats.coolingCapW} W`, ratio: stats.coolingCapW ? Math.min(1, stats.heatW / stats.coolingCapW) : 0, tone: stats.heatW > stats.coolingCapW ? 'error' : 'ok' },
        { id: 'eff', label: 'Avg Efficiency', value: `${Math.round(stats.avgEfficiency * 100)}%`, ratio: stats.avgEfficiency, tone: stats.avgEfficiency >= 0.88 ? 'ok' : 'info' }
      ],
      diagnostics: diags
    };
  }

  function buildRackAssemblyView() {
    if (!activeRackId || !ext.racks[activeRackId]) {
      return {
        id: 'bench-new-rack',
        kind: 'rack_42u',
        name: '42U Rack Bay · Seat Cabinet Frame to Begin',
        capacityUnits: 42,
        commitLabel: 'Commission 42U Rack',
        canCommit: false,
        slots: [{
          slotId: 'frame-0',
          label: '42U Enterprise Rack Frame (cms/cast/rack.glb)',
          slotKind: 'rack_frame',
          u: 1,
          uSpan: 42,
          occupied: false,
          installedPart: null,
          position3d: [0, 1.01, 0],
          rotation3d: [0, 0, 0],
          fitBox: [...VALIDATED_RACK_ENVELOPE.fitBox]
        }],
        telemetry: [
          { id: 'racks', label: 'Racks Built', value: `${Object.keys(ext.racks).length}`, tone: 'info' },
          { id: 'pitch', label: 'EIA-310 Pitch', value: '1U = 44.45 mm', tone: 'info' }
        ],
        diagnostics: [{
          code: 'NO_ACTIVE_RACK',
          severity: 'info',
          message: 'Procure and seat a 42U Enterprise Rack Cabinet (rack_42u_frame) to begin mounting servers, switches, and PDUs.'
        }]
      };
    }

    const rack = ext.racks[activeRackId];
    const metrics = computeRackMetrics(ext, catalog, rack.id);
    const slots = RACK_SLOT_BLUEPRINT.map(bp => {
      const placed = rack.placements.find(p => p.u_start === bp.u) || null;
      const pose = computeValidatedRackSlotPose(bp.u, placed ? placed.u_height : bp.uSpan, bp.slotKind);
      let installedPart = null;
      if (placed) {
        if (placed.kind === 'server') {
          const srv = ext.servers[placed.ref_id];
          const sStats = srv ? computeServerStats(srv) : null;
          installedPart = {
            partId: placed.ref_id,
            name: `4U Server ${placed.ref_id}`,
            assetKey: 'ai_server',
            metrics: sStats ? [{ label: 'Compute', value: `${sStats.computePts} pts` }, { label: 'Draw', value: `${sStats.powerDrawW}W` }] : []
          };
        } else {
          const def = itemById.get(placed.ref_id);
          installedPart = {
            partId: placed.ref_id,
            name: def?.name || placed.ref_id,
            assetKey: assetKeyForItem(def),
            metrics: itemSpecs(def || {})
          };
        }
      }
      return {
        ...bp,
        occupied: Boolean(placed),
        installedPart,
        ...pose
      };
    });

    const anchorCheck = validateRackAssetAnchors(slots.filter(s => s.occupied));
    const diags = [];
    if (metrics.serverCount < 1) diags.push({ code: 'EMPTY_RACK', severity: 'warn', message: 'Mount at least 1 assembled 4U server (2 required for First Cluster).' });
    if (metrics.pduCount < 1) diags.push({ code: 'MISSING_PDU', severity: 'warn', message: 'Mount at least 1 2U Metered PDU before commissioning.' });
    if (metrics.switchCount < 1) diags.push({ code: 'MISSING_SWITCH', severity: 'warn', message: 'Mount at least 1 1U ToR Optical Switch before commissioning.' });
    if (metrics.powerDrawW > metrics.powerSupplyW) {
      diags.push({ code: 'INSUFFICIENT_POWER', severity: 'error', message: `Draw ${metrics.powerDrawW}W > PDU supply ${metrics.powerSupplyW}W.` });
    }
    if (metrics.heatW > metrics.coolingCapW) {
      diags.push({ code: 'INSUFFICIENT_COOLING', severity: 'error', message: `Heat ${metrics.heatW}W > cooling capacity ${metrics.coolingCapW}W.` });
    }
    if (!anchorCheck.ok) {
      diags.push({ code: 'ANCHOR_VALIDATION_ERROR', severity: 'error', message: anchorCheck.errors.join('; ') });
    }
    if (rack.commissioned) {
      diags.push({ code: 'RACK_COMMISSIONED', severity: 'ok', message: `${rack.id} commissioned (${metrics.computePts} compute pts · ${metrics.uptimePct}% uptime).` });
    }

    const canCommit = !rack.commissioned
      && metrics.serverCount >= 1
      && metrics.computePts > 0
      && metrics.pduCount >= 1
      && metrics.switchCount >= 1
      && metrics.powerDrawW <= metrics.powerSupplyW
      && metrics.heatW <= metrics.coolingCapW
      && anchorCheck.ok;

    return {
      id: rack.id,
      kind: 'rack_42u',
      name: `42U Rack · ${rack.id}${rack.commissioned ? ' [COMMISSIONED]' : ''}`,
      capacityUnits: rack.u_total,
      commissioned: rack.commissioned,
      anchorValidation: anchorCheck,
      commitLabel: rack.commissioned ? `Rack ${rack.id} Commissioned` : `Commission ${rack.id} (Gemini Rules)`,
      canCommit,
      slots,
      telemetry: [
        { id: 'compute', label: 'Rack Compute', value: `${metrics.computePts} pts`, ratio: Math.min(1, metrics.computePts / 3000), tone: metrics.computePts > 0 ? 'ok' : 'warn' },
        { id: 'power', label: 'Power Draw / PDU', value: `${metrics.powerDrawW} / ${metrics.powerSupplyW} W`, ratio: metrics.powerSupplyW ? Math.min(1, metrics.powerDrawW / metrics.powerSupplyW) : 0, tone: metrics.powerDrawW > metrics.powerSupplyW ? 'error' : 'info' },
        { id: 'thermal', label: 'Heat / Cooling', value: `${metrics.heatW} / ${metrics.coolingCapW} W`, ratio: metrics.coolingCapW ? Math.min(1, metrics.heatW / metrics.coolingCapW) : 0, tone: metrics.heatW > metrics.coolingCapW ? 'error' : 'ok' },
        { id: 'uptime', label: 'Simulated Uptime', value: `${metrics.uptimePct}%`, ratio: metrics.uptimePct / 100, tone: metrics.uptimePct > 0 ? 'ok' : 'warn' }
      ],
      diagnostics: diags
    };
  }

  function buildClusterAssemblyView() {
    const cluster = activeClusterId ? ext.clusters[activeClusterId] : null;
    const rackIds = cluster ? cluster.rack_ids : [];
    const bayCount = Math.max(4, rackIds.length + 1);
    const slots = [];
    for (let i = 0; i < bayCount; i++) {
      const rid = rackIds[i] || null;
      const rack = rid ? ext.racks[rid] : null;
      const metrics = rack ? computeRackMetrics(ext, catalog, rack.id) : null;
      const x = -1.35 + (i % 5) * 0.78;
      const z = i < 5 ? -0.85 : 0.85;
      slots.push({
        slotId: `bay-${i + 1}`,
        label: `Cluster Bay ${i + 1} (42U Rack)`,
        slotKind: 'commissioned_rack',
        occupied: Boolean(rack),
        installedPart: rack ? {
          partId: rack.id,
          name: `42U Rack ${rack.id}${rack.commissioned ? ' ✓' : ''}`,
          assetKey: 'site_rack',
          metrics: metrics ? [{ label: 'Compute', value: `${metrics.computePts} pts` }, { label: 'Servers', value: `${metrics.serverCount}` }] : []
        } : null,
        position3d: [x, 1.01, z],
        rotation3d: [0, 0, 0],
        fitBox: [...VALIDATED_RACK_ENVELOPE.fitBox]
      });
    }

    const cm = computeClusterContractMetrics(cluster?.id || null);
    const req = catalog.first_cluster_requirements;
    const diags = [];
    if (!cluster) {
      diags.push({ code: 'NO_CLUSTER', severity: 'info', message: `Seat >= ${req.min_racks} commissioned 42U racks into Cluster Bays to form your First Cluster.` });
    } else {
      if (cluster.rack_ids.length < req.min_racks) {
        diags.push({ code: 'CLUSTER_TOO_SMALL', severity: 'warn', message: `Need >= ${req.min_racks} commissioned racks (${cluster.rack_ids.length}/${req.min_racks}).` });
      }
      if (req.require_interconnect && !cluster.connected) {
        diags.push({ code: 'CLUSTER_NOT_CONNECTED', severity: 'warn', message: 'Interconnect racks via optical ToR switches before commissioning.' });
      }
      if (cluster.commissioned) {
        diags.push({ code: 'CLUSTER_COMMISSIONED', severity: 'ok', message: `Cluster ${cluster.id} commissioned · Gemini Rival Score = ${cluster.score}.` });
      }
    }

    const canCommit = Boolean(
      cluster
      && !cluster.commissioned
      && cluster.rack_ids.length >= req.min_racks
      && (!req.require_interconnect || cluster.connected)
      && cm.commissioned_racks >= req.min_racks
      && cm.min_servers_per_rack >= req.min_servers_per_rack
      && cm.min_switches_per_rack >= req.min_switches_per_rack
      && cm.compute_pts > 0
    );

    return {
      id: cluster ? cluster.id : 'cluster_01',
      kind: 'cluster_row',
      name: cluster ? `Cluster · ${cluster.id}${cluster.commissioned ? ` [SCORE ${cluster.score}]` : ''}` : 'First Cluster Row · Hall Tier 1',
      commissioned: Boolean(cluster?.commissioned),
      connected: Boolean(cluster?.connected),
      score: cluster?.score || 0,
      commitLabel: cluster?.commissioned ? `Cluster Commissioned (Score ${cluster.score})` : 'Commission First Cluster (Gemini Rules)',
      canCommit,
      slots,
      telemetry: [
        { id: 'racks', label: 'Commissioned Racks', value: `${cm.commissioned_racks}`, ratio: Math.min(1, cm.commissioned_racks / 10), tone: cm.commissioned_racks >= req.min_racks ? 'ok' : 'warn' },
        { id: 'compute', label: 'Cluster Compute', value: `${cm.compute_pts} pts`, ratio: Math.min(1, cm.compute_pts / 20000), tone: cm.compute_pts > 0 ? 'ok' : 'warn' },
        { id: 'thermal', label: 'Heat / Cooling Ratio', value: `${Math.round(cm.heat_to_cooling_ratio * 100)}%`, ratio: Math.min(1, cm.heat_to_cooling_ratio), tone: cm.heat_to_cooling_ratio <= 0.85 ? 'ok' : cm.heat_to_cooling_ratio <= 1 ? 'warn' : 'error' },
        { id: 'score', label: 'Rival Score', value: `${cluster?.score || 0}`, ratio: Math.min(1, (cluster?.score || 0) / 4500), tone: (cluster?.score || 0) > 0 ? 'ok' : 'info' }
      ],
      diagnostics: diags
    };
  }

  function buildInventoryView() {
    const out = [];
    // Group physical parts from ext.inventory by item_id + rarity
    const grouped = new Map();
    for (const part of ext.inventory) {
      const key = `${part.item_id}::${part.rarity}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(part);
    }
    for (const [, list] of grouped.entries()) {
      const sample = list[0];
      const def = itemById.get(sample.item_id);
      if (!def) continue;
      out.push({
        partId: sample.item_id,
        uids: list.map(p => p.uid),
        rarity: sample.rarity,
        assetKey: assetKeyForItem(def),
        name: sample.rarity === 'common' ? def.name : `${def.name} (${sample.rarity.toUpperCase()})`,
        category: categoryForItem(def),
        slotKind: def.type,
        qty: list.length,
        specs: itemSpecs(def)
      });
    }
    // Add unmounted assembled servers for rack_42u mounting
    for (const srv of Object.values(ext.servers)) {
      if (!findMountedRackForServer(srv.id)) {
        const stats = computeServerStats(srv);
        out.push({
          partId: srv.id,
          assetKey: 'ai_server',
          name: `4U Server · ${srv.id}${srv.commissioned ? ' ✓' : ''}`,
          category: 'Assembled Server',
          slotKind: 'server',
          qty: 1,
          specs: [{ label: 'Height', value: `${srv.u_height}U` }, { label: 'Compute', value: `${stats.computePts} pts` }]
        });
      }
    }
    // Add unclustered commissioned racks for cluster_row mounting
    for (const rack of Object.values(ext.racks)) {
      if (rack.commissioned && !rack.cluster_id) {
        const m = computeRackMetrics(ext, catalog, rack.id);
        out.push({
          partId: rack.id,
          assetKey: 'site_rack',
          name: `Commissioned 42U Rack · ${rack.id}`,
          category: 'Commissioned Rack',
          slotKind: 'commissioned_rack',
          qty: 1,
          specs: [{ label: 'Servers', value: `${m.serverCount}` }, { label: 'Compute', value: `${m.computePts} pts` }]
        });
      }
    }
    return out;
  }

  function buildProcurementView() {
    return catalog.items.map(def => {
      const cost = Math.round(def.base_cost * (catalog.rarities.common?.cost_mult ?? 1));
      const affordable = ext.credits >= cost;
      return {
        skuId: def.id,
        assetKey: assetKeyForItem(def),
        name: def.name,
        category: categoryForItem(def),
        slotKind: def.type,
        cost,
        costDisplay: `${cost.toLocaleString('en-US')} cr`,
        affordable,
        unavailableReason: affordable ? null : `Need ${cost.toLocaleString('en-US')} cr`,
        tooltip: contractsPack.educational_tooltips?.[def.id] || null,
        specs: itemSpecs(def)
      };
    });
  }

  function buildContractsView() {
    const cm = computeClusterContractMetrics();
    return contractsPack.contracts.map(c => {
      const claimed = ext.claimed_drops.includes(c.rewards.claim_key);
      const prereqsMet = c.requires.every(reqId => {
        const rc = contractsPack.contracts.find(x => x.id === reqId);
        return rc && ext.claimed_drops.includes(rc.rewards.claim_key);
      });
      let eligible = false;
      let blockReason = null;
      if (!claimed && prereqsMet) {
        try {
          assertContractEligible(ext, contractsPack, c.id, cm);
          eligible = true;
        } catch (err) {
          blockReason = extractErrorCode(err).code;
        }
      }
      const g = c.gates;
      const status = claimed ? 'completed' : prereqsMet ? 'available' : 'locked';
      return {
        contractId: c.id,
        title: `${c.id} · ${c.title}`,
        tier: c.tier,
        status,
        eligible,
        blockReason,
        summary: c.objective_summary,
        rewardDisplay: `+${c.rewards.credits.toLocaleString('en-US')} cr · ${c.rewards.guaranteed_rarity.toUpperCase()} part`,
        requirements: [
          { label: 'Commissioned Racks', met: cm.commissioned_racks >= g.min_commissioned_racks, progressText: `${cm.commissioned_racks}/${g.min_commissioned_racks}` },
          { label: 'Servers / Rack', met: cm.min_servers_per_rack >= g.min_servers_per_rack, progressText: `${cm.min_servers_per_rack}/${g.min_servers_per_rack}` },
          { label: 'Compute Output', met: cm.compute_pts >= g.min_compute_pts, progressText: `${cm.compute_pts}/${g.min_compute_pts}` },
          { label: 'Avg Efficiency', met: cm.avg_efficiency >= g.min_avg_efficiency, progressText: `${Math.round(cm.avg_efficiency * 100)}%/${Math.round(g.min_avg_efficiency * 100)}%` },
          { label: 'Thermal Ratio', met: cm.heat_to_cooling_ratio <= g.max_heat_to_cooling_ratio, progressText: `${Math.round(cm.heat_to_cooling_ratio * 100)}% <= ${Math.round(g.max_heat_to_cooling_ratio * 100)}%` }
        ]
      };
    });
  }

  function buildCommittedMap() {
    const servers = {};
    for (const srv of Object.values(ext.servers)) {
      if (srv.commissioned) servers[srv.id] = { id: srv.id, ...computeServerStats(srv), installedCount: srv.installed.length };
    }
    const racks = {};
    for (const rack of Object.values(ext.racks)) {
      if (rack.commissioned) racks[rack.id] = { id: rack.id, ...computeRackMetrics(ext, catalog, rack.id), cluster_id: rack.cluster_id };
    }
    const clusters = {};
    for (const cl of Object.values(ext.clusters)) {
      if (cl.commissioned) clusters[cl.id] = { id: cl.id, score: cl.score, rack_ids: [...cl.rack_ids], connected: cl.connected };
    }
    return {
      servers,
      racks,
      clusters,
      claimedDrops: [...ext.claimed_drops]
    };
  }

  function computeTierLabel() {
    const cm = computeClusterContractMetrics();
    const tiers = catalog.hall_race_tiers || [];
    let current = tiers[0] || { tier: 1, name: 'Pod Alpha' };
    for (const t of tiers) {
      if (cm.commissioned_racks >= t.racks_required) current = t;
    }
    return `Tier ${current.tier} · ${current.name}`;
  }

  function getState() {
    pickDefaultSelection();
    const chassisAsm = buildChassisAssemblyView();
    const rackAsm = buildRackAssemblyView();
    const clusterAsm = buildClusterAssemblyView();
    const activeAssemblyId =
      activeStage === 'chassis_4u' ? chassisAsm.id :
      activeStage === 'rack_42u' ? rackAsm.id :
      clusterAsm.id;

    return {
      version: TECH_RACE_ADAPTER_VERSION,
      authoritative: true,
      upstreamResetStatus: UPSTREAM_RESET_STATUS,
      credits: ext.credits,
      currencyLabel: 'Credits',
      tierLabel: computeTierLabel(),
      activeStage,
      activeAssemblyId,
      activeServerId,
      activeRackId,
      activeClusterId,
      assemblies: [chassisAsm, rackAsm, clusterAsm],
      inventory: buildInventoryView(),
      procurement: buildProcurementView(),
      contracts: buildContractsView(),
      committed: buildCommittedMap(),
      clusterMetrics: computeClusterContractMetrics(),
      eventCount: ext.events_log.length,
      currentTick: ext.current_tick
    };
  }

  function emit(type, payload = {}) {
    const snapshot = getState();
    const ev = { type, payload, state: snapshot };
    for (const fn of [...listeners]) {
      try { fn(ev); } catch {}
    }
    return snapshot;
  }

  function persistIfBound() {
    if (boundCampaign?.state?.on) {
      boundCampaign.store();
    }
    if (typeof onPersist === 'function') {
      onPersist(structuredClone(ext));
    }
  }

  // Transactional atomic wrapper: guarantees ZERO mutation on any validation or Gemini engine throw.
  function runAtomic(eventType, work) {
    const snapExt = structuredClone(ext);
    const snapSel = { activeStage, activeServerId, activeRackId, activeClusterId };
    try {
      const result = work();
      pickDefaultSelection();
      persistIfBound();
      const state = emit(eventType, result?.payload || {});
      return { ok: true, mutated: result?.mutated !== false, ...result, state };
    } catch (err) {
      ext = snapExt;
      activeStage = snapSel.activeStage;
      activeServerId = snapSel.activeServerId;
      activeRackId = snapSel.activeRackId;
      activeClusterId = snapSel.activeClusterId;
      const { code, message } = extractErrorCode(err);
      const state = emit('action_rejected', { code, message });
      return { ok: false, mutated: false, code, message, state };
    }
  }

  function nextId(prefix, mapObj) {
    let n = Object.keys(mapObj).length + 1;
    while (mapObj[`${prefix}_${String(n).padStart(2, '0')}`]) n++;
    return `${prefix}_${String(n).padStart(2, '0')}`;
  }

  // ===========================================================================
  // Required TECH_RACE_UI_CONTRACT Engine Adapter Methods
  // ===========================================================================

  function subscribe(listener) {
    if (typeof listener !== 'function') throw new Error('INVALID_LISTENER: subscribe expects a function');
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function selectStage(stageId) {
    return runAtomic('state', () => {
      if (!['chassis_4u', 'rack_42u', 'cluster_row'].includes(stageId)) {
        throw new Error(`INVALID_STAGE: unsupported stage '${String(stageId)}'`);
      }
      activeStage = stageId;
      return { mutated: false, payload: { stageId, message: `Switched workbench stage to ${stageId}.` } };
    });
  }

  function selectAssembly(assemblyId) {
    return runAtomic('state', () => {
      if (typeof assemblyId !== 'string' || !assemblyId) {
        throw new Error('INVALID_ASSEMBLY_ID: assemblyId must be a non-empty string');
      }
      if (ext.servers[assemblyId]) {
        activeServerId = assemblyId;
        activeStage = 'chassis_4u';
      } else if (ext.racks[assemblyId]) {
        activeRackId = assemblyId;
        activeStage = 'rack_42u';
      } else if (ext.clusters[assemblyId]) {
        activeClusterId = assemblyId;
        activeStage = 'cluster_row';
      } else if (assemblyId === 'bench-new-chassis') {
        activeServerId = null;
        activeStage = 'chassis_4u';
      } else if (assemblyId === 'bench-new-rack') {
        activeRackId = null;
        activeStage = 'rack_42u';
      } else {
        throw new Error(`ASSEMBLY_NOT_FOUND: unknown assembly '${assemblyId}'`);
      }
      return { mutated: false, payload: { assemblyId, message: `Selected assembly ${assemblyId}.` } };
    });
  }

  function procurePart(args) {
    return runAtomic('part_procured', () => {
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('INVALID_PROCURE_ARGS: expected { skuId, qty?, rarity?, uid? }');
      }
      const { skuId, qty = 1, rarity = 'common', uid = null } = args;
      if (typeof skuId !== 'string' || !skuId) {
        throw new Error('UNKNOWN_ITEM_ID: missing skuId');
      }
      if (!Number.isSafeInteger(qty) || qty < 1 || qty > 25) {
        throw new Error(`INVALID_QTY: qty must be an integer 1..25 (got ${String(qty)})`);
      }
      if (uid !== null && qty !== 1) {
        throw new Error('INVALID_UID_WITH_QTY: explicit uid requires qty=1');
      }
      const parts = [];
      let totalCost = 0;
      for (let i = 0; i < qty; i++) {
        const res = engineProcurePart(ext, catalog, skuId, rarity, qty === 1 ? uid : null);
        parts.push(res.part);
        totalCost += res.cost;
      }
      return {
        parts,
        part: parts[0],
        totalCost,
        payload: { skuId, qty, totalCost, message: `Procured ${qty}× ${itemById.get(skuId)?.name || skuId} for ${totalCost.toLocaleString('en-US')} cr.` }
      };
    });
  }

  function salvagePart({ partUid } = {}) {
    return runAtomic('part_removed', () => {
      const res = engineSalvagePart(ext, catalog, partUid);
      return {
        refund: res.refund,
        payload: { partUid, refund: res.refund, message: `Salvaged ${partUid} for +${res.refund.toLocaleString('en-US')} cr.` }
      };
    });
  }

  function createServer({ serverId = null, chassisUid = null } = {}) {
    return runAtomic('part_installed', () => {
      const chPart = chassisUid
        ? ext.inventory.find(p => p.uid === chassisUid)
        : ext.inventory.find(p => p.item_id === 'chassis_4u_gpu');
      if (!chPart) throw new Error('CHASSIS_NOT_FOUND: no 4U chassis in inventory');
      const sid = serverId || nextId('srv', ext.servers);
      const server = createServerFromChassis(ext, catalog, sid, chPart.uid);
      activeServerId = server.id;
      activeStage = 'chassis_4u';
      return {
        server,
        payload: { serverId: server.id, slotId: 'chassis-0', message: `Seated 4U GPU Chassis as ${server.id}.` }
      };
    });
  }

  function createRack({ rackId = null, uTotal = 42, consumeInventory = true } = {}) {
    return runAtomic('part_installed', () => {
      let frameUid = null;
      if (consumeInventory) {
        const idx = ext.inventory.findIndex(p => p.item_id === 'rack_42u_frame');
        if (idx === -1) throw new Error('RACK_FRAME_NOT_FOUND: procure a 42U rack frame first');
        frameUid = ext.inventory[idx].uid;
        ext.inventory.splice(idx, 1);
      }
      const rid = rackId || nextId('rack', ext.racks);
      const rackDef = itemById.get('rack_42u_frame');
      const rack = engineCreateRack(ext, rid, uTotal, rackDef?.asset_id || 'asset_rack_42u_existing');
      if (frameUid) rack.frame_uid = frameUid;
      activeRackId = rack.id;
      activeStage = 'rack_42u';
      return {
        rack,
        payload: { rackId: rack.id, slotId: 'frame-0', message: `Built 42U rack cabinet ${rack.id} (${rack.asset_id}).` }
      };
    });
  }

  function createCluster({ clusterId = null, rackIds = [], connected = false } = {}) {
    return runAtomic('state', () => {
      const cid = clusterId || nextId('cluster', ext.clusters);
      const cluster = engineCreateCluster(ext, cid, rackIds, connected);
      activeClusterId = cluster.id;
      activeStage = 'cluster_row';
      return {
        cluster,
        payload: { clusterId: cluster.id, message: `Created cluster ${cluster.id}.` }
      };
    });
  }

  function setClusterConnected({ clusterId = null, connected = true } = {}) {
    return runAtomic('state', () => {
      const cid = clusterId || activeClusterId;
      const cluster = cid ? ext.clusters[cid] : null;
      if (!cluster) throw new Error(`CLUSTER_NOT_FOUND: ${String(cid)}`);
      if (connected) {
        if (cluster.rack_ids.length < catalog.first_cluster_requirements.min_racks) {
          throw new Error(`CLUSTER_TOO_SMALL: need >= ${catalog.first_cluster_requirements.min_racks} racks to interconnect`);
        }
        for (const rid of cluster.rack_ids) {
          const m = computeRackMetrics(ext, catalog, rid);
          if (m.switchCount < 1) throw new Error(`MISSING_SWITCH: ${rid} needs a ToR switch to interconnect`);
        }
      }
      cluster.connected = Boolean(connected);
      return {
        cluster,
        payload: { clusterId: cluster.id, connected: cluster.connected, message: `Optical interconnect ${cluster.connected ? 'ENABLED' : 'DISABLED'} on ${cluster.id}.` }
      };
    });
  }

  function installPart({ assemblyId, slotId, partId } = {}) {
    return runAtomic('part_installed', () => {
      if (typeof slotId !== 'string' || !slotId) throw new Error('INVALID_SLOT_ID: missing slotId');
      if (typeof partId !== 'string' || !partId) throw new Error('INVALID_PART_ID: missing partId');

      // Stage 1: 4U Server Chassis bench or active server
      if (assemblyId === 'bench-new-chassis' || slotId === 'chassis-0') {
        const chPart = ext.inventory.find(p => p.uid === partId || p.item_id === partId);
        if (!chPart) throw new Error(`CHASSIS_NOT_FOUND: ${partId}`);
        const sid = nextId('srv', ext.servers);
        const server = createServerFromChassis(ext, catalog, sid, chPart.uid);
        activeServerId = server.id;
        activeStage = 'chassis_4u';
        return { server, payload: { assemblyId: server.id, slotId, partId: chPart.uid, message: `Seated 4U chassis as ${server.id}.` } };
      }

      if (ext.servers[assemblyId]) {
        const srv = ext.servers[assemblyId];
        if (srv.commissioned) throw new Error(`SERVER_LOCKED: ${assemblyId} is already commissioned`);
        const m = /^([a-z_]+)-(\d+)$/.exec(slotId);
        if (!m) throw new Error(`INVALID_SLOT_ID: ${slotId}`);
        const [, slotType, idxStr] = m;
        const slotIndex = Number(idxStr);
        const invPart = ext.inventory.find(p => p.uid === partId) || ext.inventory.find(p => p.item_id === partId);
        if (!invPart) throw new Error(`PART_NOT_FOUND: ${partId}`);
        const def = itemById.get(invPart.item_id);
        if (def?.type !== slotType) {
          throw new Error(`INCOMPATIBLE_SLOT_TYPE: ${invPart.item_id} (${def?.type}) cannot seat in ${slotId}`);
        }
        const entry = installComponent(ext, catalog, assemblyId, invPart.uid, slotIndex);
        activeServerId = assemblyId;
        return { entry, payload: { assemblyId, slotId, partId: entry.uid, message: `Installed ${def.name} into ${assemblyId}/${slotId}.` } };
      }

      // Stage 2: 42U Rack frame or active rack mounting
      if (assemblyId === 'bench-new-rack' || slotId === 'frame-0') {
        const idx = ext.inventory.findIndex(p => p.uid === partId || (p.item_id === partId && p.item_id === 'rack_42u_frame'));
        if (idx === -1) throw new Error(`RACK_FRAME_NOT_FOUND: ${partId}`);
        const frame = ext.inventory[idx];
        const def = itemById.get(frame.item_id);
        if (def?.type !== 'rack_frame') throw new Error(`NOT_A_RACK_FRAME: ${frame.item_id}`);
        ext.inventory.splice(idx, 1);
        const rid = nextId('rack', ext.racks);
        const rack = engineCreateRack(ext, rid, def.u_total || 42, def.asset_id || 'asset_rack_42u_existing');
        rack.frame_uid = frame.uid;
        activeRackId = rack.id;
        activeStage = 'rack_42u';
        return { rack, payload: { assemblyId: rack.id, slotId, partId: frame.uid, message: `Built 42U rack ${rack.id}.` } };
      }

      if (ext.racks[assemblyId]) {
        const rack = ext.racks[assemblyId];
        if (rack.commissioned) throw new Error(`RACK_LOCKED: ${assemblyId} is already commissioned`);
        const bp = RACK_SLOT_BLUEPRINT.find(s => s.slotId === slotId);
        if (!bp) throw new Error(`INVALID_RACK_SLOT: ${slotId}`);

        if (bp.slotKind === 'server') {
          const srv = ext.servers[partId];
          if (!srv) throw new Error(`SERVER_NOT_FOUND: ${partId}`);
          const placement = mountRackItem(ext, catalog, assemblyId, 'server', srv.id, bp.u);
          const check = validateRackAssetAnchors(rack.placements.map(p => ({ ...p, slotId: `u${p.u_start}` })));
          if (!check.ok) throw new Error(`ANCHOR_VALIDATION_FAILED: ${check.errors[0]}`);
          activeRackId = assemblyId;
          if (activeServerId === srv.id) {
            activeServerId = Object.keys(ext.servers).find(id => !findMountedRackForServer(id)) || null;
          }
          return { placement, payload: { assemblyId, slotId, partId: srv.id, message: `Mounted 4U Server ${srv.id} at U${bp.u} in ${assemblyId}.` } };
        }

        // switch or pdu: require actual owned part in ext.inventory so economy remains authoritative
        const idx = ext.inventory.findIndex(p => p.uid === partId || p.item_id === partId);
        if (idx === -1) throw new Error(`PART_NOT_FOUND: ${partId}`);
        const invPart = ext.inventory[idx];
        const def = itemById.get(invPart.item_id);
        if (def?.type !== bp.slotKind) {
          throw new Error(`INCOMPATIBLE_SLOT_TYPE: ${invPart.item_id} (${def?.type}) cannot mount in ${slotId} (${bp.slotKind})`);
        }
        const placement = mountRackItem(ext, catalog, assemblyId, bp.slotKind, invPart.item_id, bp.u);
        placement.inventory_uid = invPart.uid;
        placement.rarity = invPart.rarity;
        placement.durability = invPart.durability;
        ext.inventory.splice(idx, 1);
        const check = validateRackAssetAnchors(rack.placements.map(p => ({ ...p, slotId: `u${p.u_start}` })));
        if (!check.ok) throw new Error(`ANCHOR_VALIDATION_FAILED: ${check.errors[0]}`);
        activeRackId = assemblyId;
        return { placement, payload: { assemblyId, slotId, partId: invPart.uid, message: `Mounted ${def.name} at U${bp.u} in ${assemblyId}.` } };
      }

      // Stage 3: Cluster row bay mounting
      if (assemblyId === 'cluster_01' || ext.clusters[assemblyId]) {
        const rack = ext.racks[partId];
        if (!rack) throw new Error(`RACK_NOT_FOUND: ${partId}`);
        if (!rack.commissioned) throw new Error(`RACK_NOT_COMMISSIONED: ${partId} must be commissioned before clustering`);
        if (rack.cluster_id) throw new Error(`DUPLICATE_RACK_IN_CLUSTER: ${partId} is already in ${rack.cluster_id}`);

        let cluster = ext.clusters[assemblyId];
        if (!cluster) {
          cluster = engineCreateCluster(ext, assemblyId, [rack.id], false);
          activeClusterId = cluster.id;
        } else {
          if (cluster.commissioned) throw new Error(`CLUSTER_LOCKED: ${cluster.id} is already commissioned`);
          cluster.rack_ids.push(rack.id);
          rack.cluster_id = cluster.id;
        }
        // Automatically enable optical interconnect once >= min_racks racks with switches are seated
        if (cluster.rack_ids.length >= catalog.first_cluster_requirements.min_racks) {
          const allSwitched = cluster.rack_ids.every(rid => computeRackMetrics(ext, catalog, rid).switchCount >= 1);
          if (allSwitched) cluster.connected = true;
        }
        activeStage = 'cluster_row';
        if (activeRackId === rack.id) {
          activeRackId = Object.keys(ext.racks).find(id => !ext.racks[id].cluster_id) || null;
        }
        return { cluster, payload: { assemblyId: cluster.id, slotId, partId: rack.id, message: `Assigned commissioned rack ${rack.id} to ${cluster.id}.` } };
      }

      throw new Error(`ASSEMBLY_NOT_FOUND: ${String(assemblyId)}`);
    });
  }

  function removePart({ assemblyId, slotId } = {}) {
    return runAtomic('part_removed', () => {
      if (typeof slotId !== 'string' || !slotId) throw new Error('INVALID_SLOT_ID: missing slotId');

      if (ext.servers[assemblyId]) {
        const srv = ext.servers[assemblyId];
        if (findMountedRackForServer(assemblyId)) {
          throw new Error(`SERVER_MOUNTED_IN_RACK: unmount ${assemblyId} from rack before editing components`);
        }
        const m = /^([a-z_]+)-(\d+)$/.exec(slotId);
        if (!m) throw new Error(`INVALID_SLOT_ID: ${slotId}`);
        const [, slotType, idxStr] = m;
        const slotIndex = Number(idxStr);
        const idx = srv.installed.findIndex(c => c.slot_type === slotType && c.slot_index === slotIndex);
        if (idx === -1) throw new Error(`SLOT_EMPTY: ${assemblyId}/${slotId} has no installed component`);
        const [removed] = srv.installed.splice(idx, 1);
        srv.commissioned = false;
        addPart(ext, catalog, removed.item_id, removed.rarity, removed.uid, removed.durability);
        return { removed, payload: { assemblyId, slotId, uid: removed.uid, message: `Removed ${removed.item_id} from ${assemblyId}/${slotId} back to inventory.` } };
      }

      if (ext.racks[assemblyId]) {
        const rack = ext.racks[assemblyId];
        if (rack.cluster_id && ext.clusters[rack.cluster_id]?.commissioned) {
          throw new Error(`CLUSTER_COMMISSIONED: cannot remove items from rack in commissioned cluster ${rack.cluster_id}`);
        }
        const bp = RACK_SLOT_BLUEPRINT.find(s => s.slotId === slotId);
        if (!bp) throw new Error(`INVALID_RACK_SLOT: ${slotId}`);
        const idx = rack.placements.findIndex(p => p.u_start === bp.u);
        if (idx === -1) throw new Error(`SLOT_EMPTY: ${assemblyId}/${slotId} is empty`);
        const [removed] = rack.placements.splice(idx, 1);
        rack.commissioned = false;
        if (removed.kind !== 'server') {
          addPart(ext, catalog, removed.ref_id, removed.rarity || 'common', removed.inventory_uid || null, removed.durability ?? null);
        }
        return { removed, payload: { assemblyId, slotId, refId: removed.ref_id, message: `Unmounted ${removed.ref_id} from ${assemblyId}/${slotId}.` } };
      }

      if (ext.clusters[assemblyId]) {
        const cluster = ext.clusters[assemblyId];
        if (cluster.commissioned) throw new Error(`CLUSTER_COMMISSIONED: cannot remove rack from commissioned cluster`);
        const m = /^bay-(\d+)$/.exec(slotId);
        if (!m) throw new Error(`INVALID_CLUSTER_SLOT: ${slotId}`);
        const idx = Number(m[1]) - 1;
        if (idx < 0 || idx >= cluster.rack_ids.length) throw new Error(`SLOT_EMPTY: ${slotId} is empty`);
        const [rid] = cluster.rack_ids.splice(idx, 1);
        if (ext.racks[rid]) ext.racks[rid].cluster_id = null;
        if (cluster.rack_ids.length < catalog.first_cluster_requirements.min_racks) cluster.connected = false;
        return { removedRackId: rid, payload: { assemblyId, slotId, rackId: rid, message: `Removed rack ${rid} from ${assemblyId}.` } };
      }

      throw new Error(`ASSEMBLY_NOT_FOUND: ${String(assemblyId)}`);
    });
  }

  function commitAssembly({ assemblyId } = {}) {
    return runAtomic('assembly_committed', () => {
      if (ext.servers[assemblyId]) {
        const srv = ext.servers[assemblyId];
        if (srv.commissioned) throw new Error(`ALREADY_COMMISSIONED: ${assemblyId}`);
        const stats = computeServerStats(srv);
        if (stats.computePts <= 0) throw new Error('EMPTY_SERVER: server has zero compute output');
        if ((stats.counts.cpu || 0) < 1) throw new Error('MISSING_CPU: server requires at least 1 CPU');
        if ((stats.counts.gpu || 0) < 1) throw new Error('MISSING_GPU: server requires at least 1 GPU');
        if ((stats.counts.psu || 0) < 1) throw new Error('MISSING_PSU: server requires at least 1 PSU');
        if ((stats.counts.cooling || 0) < 1) throw new Error('MISSING_COOLING: server requires at least 1 cooling loop');
        if (stats.powerDrawW > stats.powerSupplyW) throw new Error(`INSUFFICIENT_POWER: draw ${stats.powerDrawW}W > PSU ${stats.powerSupplyW}W`);
        if (stats.heatW > stats.coolingCapW) throw new Error(`INSUFFICIENT_COOLING: heat ${stats.heatW}W > cooling ${stats.coolingCapW}W`);
        srv.commissioned = true;
        return {
          assemblyId,
          metrics: stats,
          payload: { assemblyId, kind: 'chassis_4u', computePts: stats.computePts, message: `Commissioned 4U Server ${assemblyId} (${stats.computePts} compute pts).` }
        };
      }

      if (ext.racks[assemblyId]) {
        const rack = ext.racks[assemblyId];
        if (rack.commissioned) throw new Error(`ALREADY_COMMISSIONED: ${assemblyId}`);
        const anchorCheck = validateRackAssetAnchors(rack.placements.map(p => ({ ...p, slotId: `u${p.u_start}` })));
        if (!anchorCheck.ok) throw new Error(`ANCHOR_VALIDATION_FAILED: ${anchorCheck.errors[0]}`);
        const metrics = commissionRack(ext, catalog, assemblyId);
        return {
          assemblyId,
          metrics,
          payload: { assemblyId, kind: 'rack_42u', computePts: metrics.computePts, message: `Commissioned 42U Rack ${assemblyId} (${metrics.computePts} pts · ${metrics.uptimePct}% uptime).` }
        };
      }

      if (ext.clusters[assemblyId]) {
        const cl = ext.clusters[assemblyId];
        if (cl.commissioned) throw new Error(`ALREADY_COMMISSIONED: ${assemblyId}`);
        const result = commissionFirstCluster(ext, catalog, assemblyId);
        return {
          assemblyId,
          ...result,
          payload: { assemblyId, kind: 'cluster_row', score: result.score, message: `Commissioned First Cluster ${assemblyId} · Rival Score ${result.score}!` }
        };
      }

      throw new Error(`ASSEMBLY_NOT_FOUND: ${String(assemblyId)}`);
    });
  }

  function acceptContract({ contractId, seed = 1001, metrics = null } = {}) {
    return runAtomic('contract_updated', () => {
      const m = metrics || computeClusterContractMetrics();
      const reward = claimContractReward(ext, catalog, contractsPack, contractId, m, seed);
      return {
        reward,
        payload: {
          contractId,
          credits: reward.credits,
          item: reward.item,
          message: `Contract ${contractId} completed! +${reward.credits.toLocaleString('en-US')} cr and ${reward.item.rarity.toUpperCase()} ${reward.item.item_id}.`
        }
      };
    });
  }

  // ===========================================================================
  // Campaign Persistence Hook & True mount/unmount Lifecycle
  // ===========================================================================

  function save() {
    return validateTechRaceExt(structuredClone(ext));
  }

  function begin(savedExt) {
    if (savedExt === undefined) {
      ext = engineDefaultTechRaceExt();
    } else {
      // Strictly validates via Gemini 001E validateTechRaceExt; throws on malformed save with zero corruption.
      const validated = validateTechRaceExt(structuredClone(savedExt));
      ext = validated;
    }
    activeServerId = Object.keys(ext.servers)[0] || null;
    activeRackId = Object.keys(ext.racks)[0] || null;
    activeClusterId = Object.keys(ext.clusters)[0] || null;
    emit('state', { hydrated: savedExt !== undefined, message: 'Hydrated tech_race_ext from campaign checkpoint.' });
    return getState();
  }

  function reset() {
    ext = engineDefaultTechRaceExt();
    activeServerId = null;
    activeRackId = null;
    activeClusterId = null;
    emit('state', { reset: true, message: 'Cleared in-memory tech_race_ext after campaign site wipe.' });
  }

  function attachCampaign(targetCampaign) {
    if (!targetCampaign || typeof targetCampaign !== 'object') {
      throw new Error('INVALID_CAMPAIGN: expected campaign API object');
    }
    boundCampaign = targetCampaign;
    targetCampaign.techRace = adapter;
    return () => {
      if (boundCampaign === targetCampaign) {
        if (targetCampaign.techRace === adapter) targetCampaign.techRace = null;
        boundCampaign = null;
      }
    };
  }

  function mountWorkbench(container, options = {}) {
    if (mountedUiHandle) unmountWorkbench();
    const uiAssets = options.assets || assets;
    const assetCheck = validateAssetRegistry(uiAssets);
    if (!assetCheck.ok) throw new Error(`INVALID_ASSET_REGISTRY: ${assetCheck.errors.join('; ')}`);
    const engineCheck = validateEngineAdapter(adapter);
    if (!engineCheck.ok) throw new Error(`INVALID_ENGINE_ADAPTER: ${engineCheck.errors.join('; ')}`);
    mountedContainer = container;
    mountedUiHandle = mountTechRaceUi(container, {
      ...options,
      engine: adapter,
      assets: uiAssets
    });
    return mountedUiHandle;
  }

  function unmountWorkbench() {
    if (!mountedUiHandle) return false;
    const ok = unmountTechRaceUi(mountedUiHandle);
    mountedUiHandle = null;
    mountedContainer = null;
    return ok;
  }

  const adapter = {
    version: TECH_RACE_ADAPTER_VERSION,
    upstreamResetStatus: UPSTREAM_RESET_STATUS,
    catalog,
    contractsPack,
    assets,
    // TECH_RACE_UI_CONTRACT required methods
    getState,
    subscribe,
    selectStage,
    selectAssembly,
    procurePart,
    installPart,
    removePart,
    commitAssembly,
    // Optional & campaign/progression methods
    acceptContract,
    claimContract: acceptContract,
    salvagePart,
    createServer,
    createRack,
    createCluster,
    setClusterConnected,
    computeClusterContractMetrics,
    validateRackAssetAnchors: (slots) => validateRackAssetAnchors(slots || buildRackAssemblyView().slots.filter(s => s.occupied)),
    // Campaign persistence & lifecycle hooks
    save,
    begin,
    reset,
    attachCampaign,
    mountWorkbench,
    unmountWorkbench,
    getMountedHandle: () => mountedUiHandle,
    getMountedContainer: () => mountedContainer,
    exportExt: () => structuredClone(ext),
    preserveOnSiteSave: (nextSite, prevSite) => preserveTechRaceOnSiteSave(nextSite, prevSite),
    loadFromCheckpoint: loadTechRaceFromCheckpoint,
    writeToCheckpoint: writeTechRaceToCheckpoint,
    loadFromPortable: loadFromPortableExport,
    writeToPortable: writeToPortableExport
  };

  if (campaign) attachCampaign(campaign);
  return adapter;
}

export {
  loadTechRaceFromCheckpoint,
  writeTechRaceToCheckpoint,
  preserveTechRaceOnSiteSave,
  loadFromPortableExport,
  writeToPortableExport,
  validateTechRaceExt
};

// Lazy, isolated in-game overlay for real rampage.html Campaign HUD (#trBenchBtn).
// Zero edits required to rampage.html, rampage.js, hero.js, panel.js, or saves.js.
let cachedPackagePromise = null;
export async function openCampaignWorkbenchOverlay({ campaign, THREE, assetBaseUrl = null, onClose = null } = {}) {
  if (typeof document === 'undefined') return null;
  try { document.exitPointerLock?.(); } catch {}
  // Freeze background town loop & raiders cleanly while player is assembling hardware in 3D Workbench
  const pauseBtn = document.getElementById('pause');
  const menuEl = document.getElementById('menu');
  const pausedByOverlay = Boolean(pauseBtn && menuEl && menuEl.hidden);
  if (pausedByOverlay) {
    try { pauseBtn.click(); } catch {}
  }

  const cssUrl = new URL('./tech-race-ui.css', import.meta.url).href;
  if (!document.querySelector('link[href*="tech-race-ui.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = cssUrl;
    document.head.append(link);
  }

  cachedPackagePromise ??= loadTechRacePackageData();
  const pkg = await cachedPackagePromise;

  let adapter = campaign?.techRace || null;
  if (!adapter) {
    adapter = createNativeTechRaceAdapter({ ...pkg, campaign });
  }

  // Auto-resolve cast/loader.js in both published /studio/rampage.html (./cast/loader.js) and repo checkout (../cast/loader.js)
  let gltfLoader = null;
  let resolvedAssetBase = assetBaseUrl;
  if (THREE) {
    for (const [modRel, base] of [['./cast/loader.js', ''], ['../cast/loader.js', '../']]) {
      try {
        const mod = await import(new URL(modRel, import.meta.url).href);
        if (typeof mod.factory === 'function') {
          const { GLTFLoader } = mod.factory(THREE);
          gltfLoader = new GLTFLoader();
          if (resolvedAssetBase === null) resolvedAssetBase = base;
          break;
        }
      } catch {}
    }
  }
  if (resolvedAssetBase === null) resolvedAssetBase = '';

  const modal = document.createElement('div');
  modal.id = 'trBenchModal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Hardware Assembly Workbench');
  Object.assign(modal.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '44',
    background: 'rgba(4, 13, 24, 0.94)',
    overflow: 'auto',
    padding: '12px',
    boxSizing: 'border-box',
    pointerEvents: 'auto',
    touchAction: 'auto'
  });

  const bar = document.createElement('div');
  Object.assign(bar.style, {
    maxWidth: '1440px',
    margin: '0 auto 10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '8px 12px',
    borderRadius: '10px',
    background: '#071b30',
    border: '1px solid #266a94',
    color: '#e6f7ff',
    font: '600 13px/1.3 Inter, system-ui, sans-serif'
  });
  const title = document.createElement('span');
  title.textContent = 'Total Demolition · Hardware Assembly Workbench (Authoritative Tech Race)';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.id = 'trBenchClose';
  closeBtn.textContent = 'Return to Campaign (Esc)';
  Object.assign(closeBtn.style, {
    padding: '7px 14px',
    borderRadius: '8px',
    border: '1px solid #6be8ff',
    background: 'linear-gradient(135deg, #0d3b5c, #07223a)',
    color: '#eaf9ff',
    fontWeight: '700',
    cursor: 'pointer'
  });
  bar.append(title, closeBtn);

  const host = document.createElement('div');
  host.id = 'trBenchHost';
  host.style.maxWidth = '1440px';
  host.style.margin = '0 auto';
  modal.append(bar, host);
  document.body.append(modal);

  let closed = false;
  const onWinKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  };
  function close() {
    if (closed) return;
    closed = true;
    if (typeof window !== 'undefined') window.removeEventListener('keydown', onWinKey, true);
    adapter.unmountWorkbench();
    modal.remove();
    if (typeof onClose === 'function') onClose();
  }
  if (typeof window !== 'undefined') window.addEventListener('keydown', onWinKey, true);
  closeBtn.addEventListener('click', close);
  modal.addEventListener('pointerdown', e => e.stopPropagation());
  modal.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  });

  const handle = adapter.mountWorkbench(host, {
    three: THREE,
    gltfLoader,
    assetBaseUrl: resolvedAssetBase,
    onClose: close
  });
  try { closeBtn.focus({ preventScroll: true }); } catch {}

  const overlay = { modal, host, adapter, handle, close, pausedByOverlay };
  if (typeof window !== 'undefined') window.__odcTechRaceOverlay = overlay;
  return overlay;
}

