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
  expandCommissionedCluster,
  computeRivalScore,
  PILOT_RACK_SIGNOFF,
  evaluatePilotRackSignoff,
  claimPilotRackSignoff,
  findLegacyUncommissionedMembers,
  decommissionLegacyClusterForRepair,
  OPTIONAL_STARTER_ITEM_TYPES,
  evaluateStarterInventoryReturns,
  returnStarterPart as engineReturnStarterPart,
  returnUnusedStarterParts as engineReturnUnusedStarterParts,
  computePreC01BudgetReserve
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

import {
  KIT_BRIDGE_VERSION,
  KIT_EXPECTED_VERSION,
  KIT_PROFILES,
  EIA_PROFILE,
  ORV3_PROFILE,
  getKitProfile,
  loadKitModule,
  gpuSlotIndexToKitAnchorNumber,
  checkProfileMountCompatibility,
  computeEiaRackBayPose,
  computeEiaChassisBenchSlotPose,
  validateEiaRackPlacements,
  validateEiaChassisInterior
} from './tech-race-kit-bridge.js';

export const TECH_RACE_ADAPTER_VERSION = 'game-tech-race-005.v1';

// Upstream reset/nullable-site load->write gate resolved & verified via verbatim GAME-TECH-RACE-001F adapter v4.
export const UPSTREAM_RESET_STATUS = Object.freeze({
  fixed: true,
  verifiedWith: 'GAME-TECH-RACE-001F',
  adapterModule: 'cms/rampage/tech-race/js/checkpoint_v2_adapter_v4.mjs',
  zipSha256: '6831862933545539916a13dec7818006d09013a4b26cbf486bf1e7d459f0f992'
});

export const EIA310_U_HEIGHT_M = EIA_PROFILE.rack.uPitchM; // 0.04445 m

// Measured Fable KIT-001 EIA-310 rack envelope (cms/cast/kit-rack-eia.glb: 600 x 1200 x 2000 mm, bottom y=0).
// 42U interior spans 42 * 44.45mm = 1.8669m starting at first_unit_z = 0.06655m (top 1.93345m <= 2.000m),
// front rail face at z = +0.500m, rear rail face at z = -0.2366m, opening = 450.85mm.
export const VALIDATED_RACK_ENVELOPE = Object.freeze({
  assetKey: 'rack',
  assetId: 'asset_rack_42u_existing',
  standard: EIA_PROFILE.standard,
  kitVersion: KIT_EXPECTED_VERSION,
  kitPartKey: EIA_PROFILE.rack.partKey,
  source: EIA_PROFILE.rack.source,
  legacyFallbackSource: 'cms/cast/rack.glb',
  rawBoundsMeters: Object.freeze({ w: 0.600, h: 2.000, d: 1.200, minY: 0.0, maxY: 2.000 }),
  fitBox: EIA_PROFILE.rack.outerMeters, // exact [0.600, 2.000, 1.200] (NOT legacy 0.92m)
  uTotal: EIA_PROFILE.rack.units, // 42
  uPitchM: EIA_PROFILE.rack.uPitchM, // 0.04445
  plinthTopY: EIA_PROFILE.rack.firstUnitYM, // 0.06655
  headerBottomY: EIA_PROFILE.rack.topUnitYM, // 1.93345
  frontBezelZ: EIA_PROFILE.rack.frontRailZM, // +0.500
  frontRailZM: EIA_PROFILE.rack.frontRailZM, // +0.500
  rearRailZM: EIA_PROFILE.rack.rearRailZM, // -0.2366
  innerWidthM: EIA_PROFILE.rack.openingM, // 0.45085
  innerDepthM: Number((EIA_PROFILE.rack.railDepthMm * 0.001).toFixed(4)), // 0.7366
  chassisDepthM: EIA_PROFILE.chassis.bodyMeters[2] // 0.800 (NOT legacy 0.74m)
});

// Verified repository GLBs only: Fable KIT-001 1:1 physical assets for EIA rack/chassis/GPU (+ separate ORv3 profile)
// with graceful fallback to existing cms/cast/*.glb models, plus existing 11 models where kit geometry is absent.
export function buildVerifiedAssetRegistry({ staticModelsBaseUrl = '/static/models/glb' } = {}) {
  void staticModelsBaseUrl;
  return Object.freeze({
    rack: Object.freeze({
      assetKey: 'rack',
      assetId: 'asset_rack_42u_existing',
      glbUrl: EIA_PROFILE.rack.glbUrl, // cast/kit-rack-eia.glb (1:1 physical metres)
      fallbackGlbUrl: 'cast/rack.glb',
      kitPartKey: EIA_PROFILE.rack.partKey,
      kitProfile: EIA_PROFILE.id,
      kitStandard: EIA_PROFILE.standard,
      useNativeKitScale: true,
      label: '42U EIA-310 Rack Cabinet (KIT-001 600×1200×2000 mm)',
      fitBox: [...EIA_PROFILE.rack.outerMeters],
      nativeSize: [...EIA_PROFILE.rack.outerMeters],
      rotY: 0,
      source: EIA_PROFILE.rack.source,
      fallbackSource: 'cms/cast/rack.glb'
    }),
    ai_server: Object.freeze({
      assetKey: 'ai_server',
      assetId: 'asset_chassis_4u_gpu_meshy',
      glbUrl: EIA_PROFILE.chassis.glbUrl, // cast/kit-chassis-4u-eia.glb (1:1 physical metres)
      fallbackGlbUrl: 'cast/ai_server.glb',
      kitPartKey: EIA_PROFILE.chassis.partKey,
      kitProfile: EIA_PROFILE.id,
      kitStandard: EIA_PROFILE.standard,
      useNativeKitScale: true,
      label: '4U EIA-310 GPU Chassis (KIT-001 438×174×800 mm)',
      fitBox: [...EIA_PROFILE.chassis.bodyMeters],
      nativeSize: [...EIA_PROFILE.chassis.bodyMeters],
      rotY: 0,
      source: EIA_PROFILE.chassis.source,
      fallbackSource: 'cms/cast/ai_server.glb'
    }),
    gpu: Object.freeze({
      assetKey: 'gpu',
      assetId: 'asset_gpu_tensor_a4',
      glbUrl: EIA_PROFILE.gpu.glbUrl, // cast/kit-gpu-fhfl.glb (1:1 PCIe FHFL metres)
      fallbackGlbUrl: 'cast/gpu.glb',
      kitPartKey: EIA_PROFILE.gpu.partKey,
      kitProfile: EIA_PROFILE.id,
      kitStandard: EIA_PROFILE.gpu.standard,
      useNativeKitScale: true,
      label: 'Tensor A4 PCIe FHFL Accelerator (KIT-001 267×111.15×39 mm)',
      fitBox: [...EIA_PROFILE.gpu.outerMeters],
      nativeSize: [...EIA_PROFILE.gpu.outerMeters],
      rotY: 0,
      fallbackRotY: Math.PI / 2,
      source: EIA_PROFILE.gpu.source,
      fallbackSource: 'cms/cast/gpu.glb'
    }),
    // Separate Open Rack V3 kit assets (44 OU x 48 mm) — NEVER mixed into 42U EIA-310 racks
    rack_orv3: Object.freeze({
      assetKey: 'rack_orv3',
      assetId: 'asset_rack_44ou_orv3',
      glbUrl: ORV3_PROFILE.rack.glbUrl,
      fallbackGlbUrl: 'cast/rack.glb',
      kitPartKey: ORV3_PROFILE.rack.partKey,
      kitProfile: ORV3_PROFILE.id,
      kitStandard: ORV3_PROFILE.standard,
      useNativeKitScale: true,
      label: '44 OU ORv3 Open Rack (KIT-001 600×1068×2286 mm — Separate Profile)',
      fitBox: [...ORV3_PROFILE.rack.outerMeters],
      nativeSize: [...ORV3_PROFILE.rack.outerMeters],
      rotY: 0,
      source: ORV3_PROFILE.rack.source
    }),
    chassis_orv3: Object.freeze({
      assetKey: 'chassis_orv3',
      assetId: 'asset_chassis_4ou_orv3',
      glbUrl: ORV3_PROFILE.chassis.glbUrl,
      fallbackGlbUrl: 'cast/ai_server.glb',
      kitPartKey: ORV3_PROFILE.chassis.partKey,
      kitProfile: ORV3_PROFILE.id,
      kitStandard: ORV3_PROFILE.standard,
      useNativeKitScale: true,
      label: '4 OU ORv3 GPU Chassis (KIT-001 533.4×174×770 mm — Separate Profile)',
      fitBox: [...ORV3_PROFILE.chassis.bodyMeters],
      nativeSize: [...ORV3_PROFILE.chassis.bodyMeters],
      rotY: 0,
      source: ORV3_PROFILE.chassis.source
    }),
    // Existing verified legacy cms/cast/*.glb models retained where kit geometry is absent
    switch: Object.freeze({
      assetKey: 'switch',
      assetId: 'asset_switch_tor_1u_meshy',
      glbUrl: 'cast/switch.glb',
      label: '1U Top-of-Rack Optical Switch',
      fitBox: [0.442, 0.041, 0.36],
      nativeSize: [0.4816, 0.044, 0.2727],
      rotY: 0,
      source: 'cms/cast/switch.glb'
    }),
    pdu: Object.freeze({
      assetKey: 'pdu',
      assetId: 'asset_pdu_2u_20kw',
      glbUrl: 'cast/psu.glb',
      label: '2U Intelligent Metered PDU',
      fitBox: [0.436, 0.085, 0.32],
      nativeSize: [0.063, 0.04, 0.3739],
      rotY: Math.PI / 2,
      source: 'cms/cast/psu.glb'
    }),
    cpu: Object.freeze({
      assetKey: 'cpu',
      assetId: 'asset_cpu_nexus_x8',
      glbUrl: 'cast/mainboard.glb',
      label: 'Host Processor Module',
      fitBox: [0.105, 0.028, 0.105],
      nativeSize: [0.4243, 0.04, 0.3347],
      rotY: 0,
      source: 'cms/cast/mainboard.glb'
    }),
    dimm: Object.freeze({
      assetKey: 'dimm',
      assetId: 'asset_dimm_ecc_64',
      glbUrl: 'cast/dimm.glb',
      label: '64G Sim-ECC Memory Module',
      fitBox: [0.016, 0.040, 0.115],
      nativeSize: [0.1165, 0.03, 0.0051],
      rotY: Math.PI / 2,
      source: 'cms/cast/dimm.glb'
    }),
    ssd: Object.freeze({
      assetKey: 'ssd',
      assetId: 'asset_ssd_nvme_4t',
      glbUrl: 'cast/server.glb',
      label: '4T Enterprise NVMe Blade',
      fitBox: [0.082, 0.032, 0.110],
      nativeSize: [0.5726, 0.09, 0.6748],
      rotY: 0,
      source: 'cms/cast/server.glb'
    }),
    nic: Object.freeze({
      assetKey: 'nic',
      assetId: 'asset_nic_opt_200',
      glbUrl: 'cast/switch.glb',
      label: '200G Optical Spine NIC',
      fitBox: [0.105, 0.036, 0.115],
      nativeSize: [0.4816, 0.044, 0.2727],
      rotY: 0,
      source: 'cms/cast/switch.glb'
    }),
    psu: Object.freeze({
      assetKey: 'psu',
      assetId: 'asset_psu_plat_2400',
      glbUrl: 'cast/psu.glb',
      label: '2400W Platinum Hot-Swap PSU',
      fitBox: [0.072, 0.040, 0.178],
      nativeSize: [0.063, 0.04, 0.3739],
      rotY: 0,
      source: 'cms/cast/psu.glb'
    }),
    cooling: Object.freeze({
      assetKey: 'cooling',
      assetId: 'asset_cool_manifold_1800',
      glbUrl: 'cast/cdu.glb',
      label: 'Direct-Plate Cooling Loop',
      fitBox: [0.095, 0.068, 0.115],
      nativeSize: [0.7338, 2.0, 0.6781],
      rotY: 0,
      source: 'cms/cast/cdu.glb'
    }),
    rails: Object.freeze({
      assetKey: 'rails',
      assetId: 'asset_rails_4u_slide',
      glbUrl: 'cast/server.glb',
      label: '4U Tool-Less Rack Rail Kit',
      fitBox: [0.410, 0.016, 0.560],
      nativeSize: [0.5726, 0.09, 0.6748],
      rotY: 0,
      source: 'cms/cast/server.glb'
    }),
    mainboard: Object.freeze({
      assetKey: 'mainboard',
      assetId: 'asset_chassis_4u_gpu_meshy',
      glbUrl: 'cast/mainboard.glb',
      label: '4U Server Mainboard Base',
      fitBox: [0.42, 0.036, 0.56],
      nativeSize: [0.4243, 0.04, 0.3347],
      rotY: 0,
      source: 'cms/cast/mainboard.glb'
    }),
    site_rack: Object.freeze({
      assetKey: 'site_rack',
      assetId: 'asset_rack_42u_existing',
      glbUrl: EIA_PROFILE.rack.glbUrl,
      fallbackGlbUrl: 'cast/rack.glb',
      kitPartKey: EIA_PROFILE.rack.partKey,
      kitProfile: EIA_PROFILE.id,
      kitStandard: EIA_PROFILE.standard,
      useNativeKitScale: true,
      label: 'Cluster Row 42U EIA-310 Rack (KIT-001)',
      fitBox: [...EIA_PROFILE.rack.outerMeters],
      nativeSize: [...EIA_PROFILE.rack.outerMeters],
      rotY: 0,
      source: EIA_PROFILE.rack.source,
      fallbackSource: 'cms/cast/rack.glb'
    })
  });
}

export const TECH_RACE_VERIFIED_ASSETS = buildVerifiedAssetRegistry();

// Compute measured EIA-310 rack slot pose in kit-rack-eia.glb coordinates (600x2000x1200mm, rail z=+0.500m).
export function computeValidatedRackSlotPose(uStart, uSpan, kind, env = VALIDATED_RACK_ENVELOPE) {
  void env;
  return computeEiaRackBayPose(uStart, uSpan, kind, EIA_PROFILE);
}

// Validates EIA-310 rack placements against measured KIT-001 kit-rack-eia.glb dimensions,
// 44.45mm unit pitch, 450.85mm rail opening, front rail alignment (+0.500m/+0.502m), and zero 3D AABB collisions.
export function validateRackAssetAnchors(slots, env = VALIDATED_RACK_ENVELOPE) {
  void env;
  return validateEiaRackPlacements(slots, EIA_PROFILE);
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

// Measured non-overlapping 3D socket poses inside KIT-001 EIA-310 4U Chassis (435.6 x 171.6 x 797.6 mm interior)
function chassisSlotPose(slotType, slotIndex, totalSlotsOfType = 4) {
  return computeEiaChassisBenchSlotPose(slotType, slotIndex, totalSlotsOfType, EIA_PROFILE);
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
  let wantNewChassis = false;
  let wantNewRack = false;
  let boundCampaign = null;
  let mountedUiHandle = null;
  let mountedContainer = null;

  function pickDefaultSelection() {
    if (!wantNewChassis && (!activeServerId || !ext.servers[activeServerId])) {
      activeServerId = Object.keys(ext.servers)[0] || null;
    }
    if (!wantNewRack && (!activeRackId || !ext.racks[activeRackId])) {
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
    let totalCost = ch?.base_cost || 0;
    let effSum = 0;
    let effCount = 0;
    const counts = {};

    for (const c of srv.installed) {
      const d = itemById.get(c.item_id);
      const mult = catalog.rarities[c.rarity]?.stat_mult ?? 1.0;
      const costMult = catalog.rarities[c.rarity]?.cost_mult ?? 1.0;
      counts[c.slot_type] = (counts[c.slot_type] || 0) + 1;
      powerDrawW += d?.power_w || 0;
      powerSupplyW += d?.power_supply_w || 0;
      heatW += d?.heat_w || 0;
      coolingCapW += d?.cooling_cap_w || 0;
      computePts += Math.round((d?.compute_pts || 0) * mult);
      totalCost += Math.round((d?.base_cost || 0) * costMult);
      if (d?.efficiency) {
        effSum += d.efficiency;
        effCount++;
      }
    }
    const maxSlots = Object.values(srv.slots || {}).reduce((s, n) => s + (Number(n) || 0), 0);
    return {
      powerDrawW,
      powerSupplyW,
      heatW,
      coolingCapW,
      computePts,
      totalCost,
      maxSlots,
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
        kitProfile: EIA_PROFILE.id,
        standard: EIA_PROFILE.standard,
        hasChassis: false,
        name: '4U EIA-310 Server Bench · Seat Chassis to Begin',
        commitLabel: 'Commit 4U GPU Server',
        canCommit: false,
        slots: [{
          slotId: 'chassis-0',
          label: '4U EIA-310 Modular GPU Chassis Bay (438×174×800 mm)',
          slotKind: 'chassis',
          occupied: false,
          installedPart: null,
          ...chassisSlotPose('chassis', 0, 1)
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
        const pose = chassisSlotPose(slotType, i, count);
        slots.push({
          slotId: `${slotType}-${i}`,
          label: slotType === 'gpu' && pose.anchorName
            ? `GPU Bay ${i + 1} (snap_${pose.anchorName})`
            : `${slotType.toUpperCase()} Bay ${i + 1}`,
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
    } else if (stats.mountedRackId) {
      const mRack = ext.racks[stats.mountedRackId];
      const inLockedCluster = Boolean(mRack?.cluster_id && ext.clusters[mRack.cluster_id]?.commissioned);
      diags.push({
        code: 'LEGACY_MOUNTED_SERVER',
        severity: 'info',
        message: inLockedCluster
          ? `${srv.id} is mounted in locked cluster rack ${stats.mountedRackId} (read-only hardware; metrics preserved).`
          : `${srv.id} is mounted in ${stats.mountedRackId}. Unmount from ${stats.mountedRackId} to edit components, or commission if checks pass.`
      });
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
      socket: srv.socket,
      kitProfile: EIA_PROFILE.id,
      standard: EIA_PROFILE.standard,
      hasChassis: true,
      name: `4U EIA-310 Server · ${srv.id}${srv.commissioned ? ' [COMMISSIONED]' : ''}`,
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

  function serverGpuAnchors(srv) {
    if (!srv) return [];
    const total = srv.slots?.gpu || 4;
    return srv.installed
      .filter(c => c.slot_type === 'gpu')
      .map(c => gpuSlotIndexToKitAnchorNumber(c.slot_index, total))
      .filter(n => Number.isInteger(n));
  }

  function buildRackAssemblyView() {
    if (!activeRackId || !ext.racks[activeRackId]) {
      return {
        id: 'bench-new-rack',
        kind: 'rack_42u',
        kitProfile: EIA_PROFILE.id,
        standard: EIA_PROFILE.standard,
        hasFrame: false,
        name: '42U EIA-310 Rack Bay · Seat Cabinet Frame to Begin',
        capacityUnits: 42,
        commitLabel: 'Commission 42U Rack',
        canCommit: false,
        slots: [{
          slotId: 'frame-0',
          label: '42U EIA-310 Rack Cabinet (600×1200×2000 mm · kit-rack-eia.glb)',
          slotKind: 'rack_frame',
          u: 1,
          uSpan: 42,
          occupied: false,
          installedPart: null,
          position3d: [0, 1.0, 0],
          rotation3d: [0, 0, 0],
          fitBox: [...VALIDATED_RACK_ENVELOPE.fitBox]
        }],
        telemetry: [
          { id: 'racks', label: 'Racks Built', value: `${Object.keys(ext.racks).length}`, tone: 'info' },
          { id: 'pitch', label: 'EIA-310 Pitch', value: '42U · 44.45 mm', tone: 'info' }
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
          const liquidGpu = srv?.chassis_item_id === 'chassis_4u_gpu' &&
            srv.installed.some(c => c.slot_type === 'cooling' && c.item_id === 'cool_manifold_1800') &&
            srv.installed.some(c => c.slot_type === 'gpu');
          installedPart = {
            partId: placed.ref_id,
            liquidGpu: !!liquidGpu,
            name: liquidGpu ? `Liquid GPU 4U · ${placed.ref_id}` : `4U Server ${placed.ref_id}`,
            assetKey: 'ai_server',
            standard: EIA_PROFILE.standard,
            installedGpuAnchors: serverGpuAnchors(srv),
            metrics: sStats ? [{ label: 'Compute', value: `${sStats.computePts} pts` }, { label: 'Draw', value: `${sStats.powerDrawW}W` }] : []
          };
        } else {
          const def = itemById.get(placed.ref_id);
          installedPart = {
            partId: placed.ref_id,
            name: def?.name || placed.ref_id,
            assetKey: assetKeyForItem(def),
            standard: EIA_PROFILE.standard,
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
      kitProfile: EIA_PROFILE.id,
      standard: EIA_PROFILE.standard,
      hasFrame: true,
      name: `42U EIA-310 Rack · ${rack.id}${rack.commissioned ? ' [COMMISSIONED]' : ''}`,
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
      const x = -1.26 + (i % 5) * 0.72;
      const z = i < 5 ? -1.0 : 1.0;
      const mountedServers = rack
        ? rack.placements
            .filter(p => p.kind === 'server')
            .map(p => ({ u: p.u_start, gpuAnchors: serverGpuAnchors(ext.servers[p.ref_id]) }))
        : [];
      const mountedLegacy = rack
        ? rack.placements
            .filter(p => p.kind !== 'server')
            .map(p => {
              const def = itemById.get(p.ref_id);
              return {
                u: p.u_start,
                uSpan: p.u_height,
                slotKind: p.kind,
                assetKey: assetKeyForItem(def),
                pose: computeValidatedRackSlotPose(p.u_start, p.u_height, p.kind)
              };
            })
        : [];
      slots.push({
        slotId: `bay-${i + 1}`,
        label: `Cluster Bay ${i + 1} (42U EIA-310 Rack)`,
        slotKind: 'commissioned_rack',
        standard: EIA_PROFILE.standard,
        kitProfile: EIA_PROFILE.id,
        occupied: Boolean(rack),
        installedPart: rack ? {
          partId: rack.id,
          name: `42U Rack ${rack.id}${rack.commissioned ? ' ✓' : ''}`,
          assetKey: 'site_rack',
          mountedServers,
          mountedLegacy,
          metrics: metrics ? [{ label: 'Compute', value: `${metrics.computePts} pts` }, { label: 'Servers', value: `${metrics.serverCount}` }] : []
        } : null,
        position3d: [x, 1.0, z],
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
      kitProfile: EIA_PROFILE.id,
      standard: EIA_PROFILE.standard,
      name: cluster ? `Cluster · ${cluster.id}${cluster.commissioned ? ` [SCORE ${cluster.score}]` : ''}` : 'First Cluster Row · Hall Tier 1',
      commissioned: Boolean(cluster?.commissioned),
      connected: Boolean(cluster?.connected),
      hallTier: Number(cluster?.hall_tier) || 1,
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
    const returnsEval = evaluateStarterInventoryReturns(ext, catalog);
    const returnByUid = new Map(returnsEval.eligibleParts.map(e => [e.uid, e]));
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
      const returnableEntries = list.map(p => returnByUid.get(p.uid)).filter(Boolean);
      out.push({
        partId: sample.item_id,
        uids: list.map(p => p.uid),
        returnableUids: returnableEntries.map(e => e.uid),
        returnRefundEach: returnableEntries[0]?.verifiedCost ?? 0,
        returnableCount: returnableEntries.length,
        rarity: sample.rarity,
        assetKey: assetKeyForItem(def),
        name: sample.rarity === 'common' ? def.name : `${def.name} (${sample.rarity.toUpperCase()})`,
        category: categoryForItem(def),
        slotKind: def.type,
        qty: list.length,
        socketCompat: def.socket_compat ? [...def.socket_compat] : null,
        computePts: Math.round((def.compute_pts || 0) * (catalog.rarities[sample.rarity]?.stat_mult ?? 1.0)),
        powerW: def.power_w || 0,
        powerSupplyW: def.power_supply_w || def.power_capacity_w || 0,
        heatW: def.heat_w || 0,
        coolingCapW: def.cooling_cap_w || 0,
        efficiency: def.efficiency || 0,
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
          commissioned: Boolean(srv.commissioned),
          computePts: stats.computePts,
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
          commissioned: true,
          computePts: m.computePts,
          qty: 1,
          specs: [{ label: 'Servers', value: `${m.serverCount}` }, { label: 'Compute', value: `${m.computePts} pts` }]
        });
      }
    }
    return out;
  }

  function buildProcurementView() {
    const budget = computePreC01BudgetReserve(ext, catalog);
    return catalog.items.map(def => {
      const cost = Math.round(def.base_cost * (catalog.rarities.common?.cost_mult ?? 1));
      const affordable = ext.credits >= cost;
      const isOptionalStarter = OPTIONAL_STARTER_ITEM_TYPES.includes(def.type) || def.id === 'cpu_legacy_s1';
      const exceedsStarterReserve = Boolean(budget.applies && isOptionalStarter && cost > budget.discretionaryHeadroom);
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
        isOptionalStarter,
        exceedsStarterReserve,
        reserveWarning: exceedsStarterReserve
          ? `Exceeds C01 next-rack reserve (${budget.discretionaryHeadroom.toLocaleString('en-US')} cr discretionary headroom); unused parts return 100% before C01.`
          : null,
        socketCompat: def.socket_compat ? [...def.socket_compat] : null,
        computePts: def.compute_pts || 0,
        powerW: def.power_w || 0,
        powerSupplyW: def.power_supply_w || def.power_capacity_w || 0,
        heatW: def.heat_w || 0,
        coolingCapW: def.cooling_cap_w || 0,
        efficiency: def.efficiency || 0,
        uHeight: def.u_height || def.u_total || 0,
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
        successCriteria: c.success_criteria || '',
        rewardCredits: c.rewards.credits,
        guaranteedRarity: c.rewards.guaranteed_rarity,
        recommendedItems: [...(c.recommended_items || [])],
        gates: { ...g },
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

  function buildFleetProjection() {
    const servers = Object.values(ext.servers).map(srv => {
      const stats = computeServerStats(srv);
      return {
        id: srv.id,
        socket: srv.socket,
        uHeight: srv.u_height,
        commissioned: Boolean(srv.commissioned),
        mountedRackId: stats.mountedRackId,
        installedCount: srv.installed.length,
        maxSlots: stats.maxSlots,
        counts: { ...stats.counts },
        computePts: stats.computePts,
        totalCost: stats.totalCost,
        powerDrawW: stats.powerDrawW,
        powerSupplyW: stats.powerSupplyW,
        heatW: stats.heatW,
        coolingCapW: stats.coolingCapW,
        avgEfficiency: stats.avgEfficiency
      };
    });
    const racks = Object.values(ext.racks).map(rack => {
      const m = computeRackMetrics(ext, catalog, rack.id);
      const uUsed = rack.placements.reduce((sum, p) => sum + (Number(p.u_height) || 0), 0);
      const serverIds = rack.placements.filter(p => p.kind === 'server').map(p => p.ref_id);
      return {
        id: rack.id,
        commissioned: Boolean(rack.commissioned),
        clusterId: rack.cluster_id || null,
        uTotal: rack.u_total,
        uUsed,
        placementsCount: rack.placements.length,
        serverIds,
        ...m
      };
    });
    const clusters = Object.values(ext.clusters).map(cl => ({
      id: cl.id,
      rackIds: [...cl.rack_ids],
      connected: Boolean(cl.connected),
      commissioned: Boolean(cl.commissioned),
      hallTier: Number(cl.hall_tier) || 1,
      score: cl.score || 0
    }));
    return { servers, racks, clusters };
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
      if (cl.commissioned) clusters[cl.id] = { id: cl.id, score: cl.score, hall_tier: Number(cl.hall_tier) || 1, rack_ids: [...cl.rack_ids], connected: cl.connected };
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
      fleet: buildFleetProjection(),
      firstClusterRequirements: { ...catalog.first_cluster_requirements },
      hallRaceTiers: (catalog.hall_race_tiers || []).map(t => ({ ...t })),
      inventory: buildInventoryView(),
      procurement: buildProcurementView(),
      contracts: buildContractsView(),
      pilotObjective: evaluatePilotRackSignoff(ext, catalog),
      legacyMaintenance: (() => {
        const members = findLegacyUncommissionedMembers(ext, catalog);
        return {
          members,
          hasLockedIncompleteMember: members.some(m => m.clusterCommissioned)
        };
      })(),
      starterReturns: evaluateStarterInventoryReturns(ext, catalog),
      starterBudget: computePreC01BudgetReserve(ext, catalog),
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
    const snapSel = { activeStage, activeServerId, activeRackId, activeClusterId, wantNewChassis, wantNewRack };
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
      wantNewChassis = snapSel.wantNewChassis;
      wantNewRack = snapSel.wantNewRack;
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
        wantNewChassis = false;
        activeStage = 'chassis_4u';
      } else if (ext.racks[assemblyId]) {
        activeRackId = assemblyId;
        wantNewRack = false;
        activeStage = 'rack_42u';
      } else if (ext.clusters[assemblyId]) {
        activeClusterId = assemblyId;
        activeStage = 'cluster_row';
      } else if (assemblyId === 'bench-new-chassis') {
        activeServerId = null;
        wantNewChassis = true;
        activeStage = 'chassis_4u';
      } else if (assemblyId === 'bench-new-rack') {
        activeRackId = null;
        wantNewRack = true;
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
      wantNewChassis = false;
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
      wantNewRack = false;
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
      if (cluster.commissioned) {
        throw new Error(`CLUSTER_COMMISSIONED: cannot change optical interconnect on commissioned cluster ${cluster.id}`);
      }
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

  function expandCluster({ clusterId = null, rackId } = {}) {
    return runAtomic('assembly_committed', () => {
      if (typeof rackId !== 'string' || !rackId) {
        throw new Error('INVALID_RACK_ID: expandCluster requires rackId');
      }
      const cid = clusterId || activeClusterId || Object.keys(ext.clusters)[0] || null;
      if (!cid || !ext.clusters[cid]) {
        throw new Error(`CLUSTER_NOT_FOUND: ${String(cid)}`);
      }
      const result = expandCommissionedCluster(ext, catalog, cid, rackId);
      activeClusterId = cid;
      activeStage = 'cluster_row';
      if (activeRackId === rackId) {
        activeRackId = Object.keys(ext.racks).find(id => !ext.racks[id].cluster_id) || null;
      }
      const slotId = `bay-${result.cluster.rack_ids.length}`;
      return {
        assemblyId: cid,
        slotId,
        ...result,
        payload: {
          assemblyId: cid,
          clusterId: cid,
          rackId,
          slotId,
          kind: 'cluster_row',
          rackCount: result.cluster.rack_ids.length,
          hallTier: result.hallTier,
          score: result.score,
          message: `Expanded ${cid} with ${rackId} (${result.cluster.rack_ids.length} racks · Hall Tier ${result.hallTier} · Score ${result.score}).`
        }
      };
    });
  }

  function installPart({ assemblyId, slotId, partId, kitProfile = null, standard = null } = {}) {
    return runAtomic('part_installed', () => {
      if (typeof slotId !== 'string' || !slotId) throw new Error('INVALID_SLOT_ID: missing slotId');
      if (typeof partId !== 'string' || !partId) throw new Error('INVALID_PART_ID: missing partId');
      if (kitProfile === 'orv3' || standard === 'ORv3') {
        throw new Error('STANDARD_MISMATCH: ORv3 gear (44 OU / 48 mm) does not mount in an EIA-310 assembly');
      }

      // Stage 1: 4U Server Chassis bench or active server
      if (assemblyId === 'bench-new-chassis' || slotId === 'chassis-0') {
        const chPart = ext.inventory.find(p => p.uid === partId || p.item_id === partId);
        if (!chPart) throw new Error(`CHASSIS_NOT_FOUND: ${partId}`);
        const sid = nextId('srv', ext.servers);
        const server = createServerFromChassis(ext, catalog, sid, chPart.uid);
        activeServerId = server.id;
        wantNewChassis = false;
        activeStage = 'chassis_4u';
        return { server, payload: { assemblyId: server.id, slotId, partId: chPart.uid, message: `Seated 4U chassis as ${server.id}.` } };
      }

      if (ext.servers[assemblyId]) {
        const srv = ext.servers[assemblyId];
        if (srv.commissioned) throw new Error(`SERVER_LOCKED: ${assemblyId} is already commissioned`);
        const mountedRack = findMountedRackForServer(assemblyId);
        if (mountedRack) {
          throw new Error(`SERVER_MOUNTED_IN_RACK: unmount ${assemblyId} from ${mountedRack.id} before editing components`);
        }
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
        wantNewChassis = false;
        return { entry, payload: { assemblyId, slotId, partId: entry.uid, message: `Installed ${def.name} into ${assemblyId}/${slotId}.` } };
      }

      // Stage 2: 42U Rack frame or active rack mounting
      if (assemblyId === 'bench-new-rack' || slotId === 'frame-0') {
        if (kitProfile === 'orv3' || standard === 'ORv3') {
          throw new Error('STANDARD_MISMATCH: ORv3 44 OU rack is separate from 42U EIA-310 rack');
        }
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
        wantNewRack = false;
        activeStage = 'rack_42u';
        return { rack, payload: { assemblyId: rack.id, slotId, partId: frame.uid, message: `Built 42U rack ${rack.id}.` } };
      }

      if (ext.racks[assemblyId]) {
        const rack = ext.racks[assemblyId];
        if (rack.commissioned) throw new Error(`RACK_LOCKED: ${assemblyId} is already commissioned`);
        const bp = RACK_SLOT_BLUEPRINT.find(s => s.slotId === slotId);
        if (!bp) throw new Error(`INVALID_RACK_SLOT: ${slotId}`);

        if (bp.slotKind === 'server') {
          const chassisProfileId = kitProfile || (standard === 'ORv3' ? 'orv3' : 'eia-310');
          const compat = checkProfileMountCompatibility({
            rackProfileId: 'eia-310',
            chassisProfileId,
            uStart: bp.u,
            chassisUnits: bp.uSpan
          });
          if (!compat.ok) {
            throw new Error(`${compat.code}: ${compat.reason}`);
          }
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

  function claimPilotObjective() {
    return runAtomic('contract_updated', () => {
      const reward = claimPilotRackSignoff(ext, catalog);
      return {
        reward,
        payload: {
          objectiveId: reward.objectiveId,
          claimKey: reward.claimKey,
          rackId: reward.rackId,
          credits: reward.credits,
          message: `Pilot Rack Sign-Off completed (${reward.rackId})! +${reward.credits.toLocaleString('en-US')} cr.`
        }
      };
    });
  }

  function repairLegacyCluster({ clusterId } = {}) {
    return runAtomic('assembly_committed', () => {
      const cid = clusterId || activeClusterId || Object.keys(ext.clusters)[0];
      const res = decommissionLegacyClusterForRepair(ext, catalog, cid);
      activeClusterId = cid;
      const firstMember = res.legacyMembers[0];
      return {
        repair: res,
        payload: {
          clusterId: cid,
          legacyMembers: res.legacyMembers,
          message: `Decommissioned ${cid} for legacy repair — unmount ${firstMember.serverId} from ${firstMember.rackId} (${firstMember.slotId}), finish & commission it, remount, then re-commission ${cid}.`
        }
      };
    });
  }

  function returnStarterPart({ partUid } = {}) {
    return runAtomic('part_returned', () => {
      const res = engineReturnStarterPart(ext, catalog, partUid);
      return {
        returned: res,
        payload: {
          uid: res.uid,
          itemId: res.itemId,
          refund: res.refund,
          message: `Returned unused ${res.itemId} at verified pre-C01 acquisition cost (+${res.refund.toLocaleString('en-US')} cr).`
        }
      };
    });
  }

  function returnUnusedStarterParts({ optionalOnly = true } = {}) {
    return runAtomic('part_returned', () => {
      const res = engineReturnUnusedStarterParts(ext, catalog, { optionalOnly });
      return {
        returned: res,
        payload: {
          returnedCount: res.returnedCount,
          totalRefund: res.totalRefund,
          returnedUids: res.returnedUids,
          message: `Returned ${res.returnedCount} unused starter part${res.returnedCount === 1 ? '' : 's'} at verified acquisition cost (+${res.totalRefund.toLocaleString('en-US')} cr).`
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
      try {
        // Strictly validates via Gemini 001E/001F validateTechRaceExt; throws on malformed/future save with zero corruption.
        const validated = validateTechRaceExt(structuredClone(savedExt));
        ext = validated;
      } catch (err) {
        boundCampaign = null;
        throw err;
      }
    }
    activeServerId = Object.keys(ext.servers)[0] || null;
    activeRackId = Object.keys(ext.racks)[0] || null;
    activeClusterId = Object.keys(ext.clusters)[0] || null;
    wantNewChassis = false;
    wantNewRack = false;
    emit('state', { hydrated: savedExt !== undefined, message: 'Hydrated tech_race_ext from campaign checkpoint.' });
    return getState();
  }

  function reset() {
    ext = engineDefaultTechRaceExt();
    activeServerId = null;
    activeRackId = null;
    activeClusterId = null;
    wantNewChassis = false;
    wantNewRack = false;
    emit('state', { reset: true, message: 'Cleared in-memory tech_race_ext after campaign site wipe.' });
  }

  function attachCampaign(targetCampaign) {
    if (!targetCampaign || typeof targetCampaign !== 'object') {
      throw new Error('INVALID_CAMPAIGN: expected campaign API object');
    }
    // Validate-before-bind: campaign.js setter calls adapter.begin(keptTech) BEFORE binding.
    // Only record boundCampaign if validation & assignment succeed so rejected saves stay untouched.
    targetCampaign.techRace = adapter;
    boundCampaign = targetCampaign;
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
    claimPilotObjective,
    repairLegacyCluster,
    returnStarterPart,
    returnUnusedStarterParts,
    salvagePart,
    createServer,
    createRack,
    createCluster,
    setClusterConnected,
    expandCluster,
    computeClusterContractMetrics,
    validateRackAssetAnchors: (slots) => validateRackAssetAnchors(slots || buildRackAssemblyView().slots.filter(s => s.occupied)),
    validateChassisInterior: (slots) => validateEiaChassisInterior(slots || buildChassisAssemblyView().slots),
    checkProfileMountCompatibility,
    kitProfiles: KIT_PROFILES,
    kitBridgeVersion: KIT_BRIDGE_VERSION,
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
  PILOT_RACK_SIGNOFF,
  OPTIONAL_STARTER_ITEM_TYPES,
  loadTechRaceFromCheckpoint,
  writeTechRaceToCheckpoint,
  preserveTechRaceOnSiteSave,
  loadFromPortableExport,
  writeToPortableExport,
  validateTechRaceExt,
  KIT_PROFILES,
  EIA_PROFILE,
  ORV3_PROFILE,
  getKitProfile,
  loadKitModule,
  checkProfileMountCompatibility,
  validateEiaChassisInterior
};

function renderProtectedStateOverlay({ err, pausedByOverlay, onClose }) {
  const { code, message } = extractErrorCode(err);
  const modal = document.createElement('div');
  modal.id = 'trBenchModal';
  modal.setAttribute('role', 'alertdialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'trBenchProtectedTitle');
  modal.setAttribute('aria-describedby', 'trBenchProtectedBody');
  Object.assign(modal.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '44',
    background: 'rgba(4, 13, 24, 0.94)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    boxSizing: 'border-box',
    pointerEvents: 'auto',
    touchAction: 'auto'
  });

  const card = document.createElement('section');
  card.id = 'trBenchProtectedAlert';
  Object.assign(card.style, {
    maxWidth: '560px',
    width: '100%',
    borderRadius: '12px',
    border: '1px solid #f0b429',
    background: 'linear-gradient(155deg, #071b30, #04111f)',
    boxShadow: '0 18px 48px rgba(0, 0, 0, 0.55)',
    color: '#e6f7ff',
    padding: '18px 20px',
    font: '500 13.5px/1.5 Inter, system-ui, sans-serif'
  });

  const badge = document.createElement('div');
  badge.id = 'trBenchProtectedCode';
  badge.textContent = `PROTECTED SAVE · ${code}`;
  Object.assign(badge.style, {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '6px',
    background: '#3d2a08',
    border: '1px solid #f0b429',
    color: '#ffe394',
    fontSize: '11px',
    fontWeight: '800',
    letterSpacing: '.04em',
    marginBottom: '8px'
  });

  const heading = document.createElement('h2');
  heading.id = 'trBenchProtectedTitle';
  heading.textContent = 'Hardware Workbench Protected — Existing Save Preserved';
  Object.assign(heading.style, { margin: '0 0 8px', fontSize: '17px', fontWeight: '800', color: '#ffffff' });

  const body = document.createElement('p');
  body.id = 'trBenchProtectedBody';
  body.textContent =
    'This browser checkpoint contains tech_race_ext data from an unsupported future schema or a corrupted record. ' +
    'To prevent data loss, the Hardware Workbench did NOT bind or overwrite it. Your original saved extension will remain preserved verbatim across autosaves, resume, reload, save slots, and portable backups.';
  Object.assign(body.style, { margin: '0 0 10px', color: '#cbe6f7' });

  const detail = document.createElement('p');
  detail.id = 'trBenchProtectedDetail';
  detail.textContent = `Reason: ${message}`;
  Object.assign(detail.style, {
    margin: '0 0 14px',
    padding: '8px 10px',
    borderRadius: '8px',
    background: '#051526',
    border: '1px solid #1b4b6e',
    color: '#9ee3ff',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12px',
    wordBreak: 'break-word'
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.id = 'trBenchClose';
  closeBtn.textContent = 'Return to Campaign (Esc)';
  Object.assign(closeBtn.style, {
    padding: '8px 14px',
    borderRadius: '8px',
    border: '1px solid #6be8ff',
    background: 'linear-gradient(135deg, #0d3b5c, #07223a)',
    color: '#eaf9ff',
    fontWeight: '700',
    fontSize: '13px',
    cursor: 'pointer'
  });

  card.append(badge, heading, body, detail, closeBtn);
  modal.append(card);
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
  try { closeBtn.focus({ preventScroll: true }); } catch {}

  const overlay = { modal, protected: true, errorCode: code, errorMessage: message, adapter: null, handle: null, kit: null, close, pausedByOverlay };
  if (typeof window !== 'undefined') window.__odcTechRaceOverlay = overlay;
  return overlay;
}

// Lazy, isolated in-game overlay for real rampage.html Campaign HUD (#trBenchBtn / #mBench / KeyU).
// Zero auto-fetching outside Workbench: cast/kit.js and kit-*.glb only load after the player opens Workbench.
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
    try {
      adapter = createNativeTechRaceAdapter({ ...pkg, campaign });
    } catch (err) {
      // Save was rejected by strict validation (future schema_ver / malformed credits / explicit null).
      // campaign.techRace stayed unbound (null) so keptTech stays preserved verbatim on every future save.
      return renderProtectedStateOverlay({ err, pausedByOverlay, onClose });
    }
  }

  // Auto-resolve cast/loader.js and Fable cast/kit.js ONLY inside Workbench (published ./cast/* or repo ../cast/*)
  let gltfLoader = null;
  let kitMod = null;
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
    kitMod = await loadKitModule({
      moduleCandidates: resolvedAssetBase === '../' ? ['../cast/kit.js', './cast/kit.js'] : ['./cast/kit.js', '../cast/kit.js']
    });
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
    padding: '8px 12px',
    boxSizing: 'border-box',
    pointerEvents: 'auto',
    touchAction: 'auto'
  });

  const bar = document.createElement('div');
  Object.assign(bar.style, {
    maxWidth: '1440px',
    margin: '0 auto 6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '5px 12px',
    borderRadius: '10px',
    background: '#071b30',
    border: '1px solid #266a94',
    color: '#e6f7ff',
    font: '600 12.5px/1.3 Inter, system-ui, sans-serif'
  });
  const title = document.createElement('span');
  title.textContent = 'Total Demolition · Hardware Assembly Workbench (Authoritative Tech Race · EIA-310 Kit)';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.id = 'trBenchClose';
  closeBtn.textContent = 'Return to Campaign (Esc)';
  Object.assign(closeBtn.style, {
    padding: '5px 12px',
    borderRadius: '8px',
    border: '1px solid #6be8ff',
    background: 'linear-gradient(135deg, #0d3b5c, #07223a)',
    color: '#eaf9ff',
    fontWeight: '700',
    fontSize: '12px',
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
  let handle = null;
  const onWinKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (handle && typeof handle.handleEscape === 'function' && handle.handleEscape()) return;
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
    if (e.key === 'Escape') {
      if (handle && typeof handle.handleEscape === 'function' && handle.handleEscape()) return;
      close();
    }
  });

  handle = adapter.mountWorkbench(host, {
    three: THREE,
    gltfLoader,
    kit: kitMod,
    assetBaseUrl: resolvedAssetBase,
    onClose: close
  });
  try { closeBtn.focus({ preventScroll: true }); } catch {}

  const overlay = { modal, host, adapter, handle, kit: kitMod, close, pausedByOverlay };
  if (typeof window !== 'undefined') window.__odcTechRaceOverlay = overlay;
  return overlay;
}

