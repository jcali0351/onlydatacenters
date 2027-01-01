// GAME-TECH-RACE-008 — Pure Read-Only Hardware Inventory, Component Inspection & Two-Part Comparison
// Strict sole-truth projection over existing engine.getState() (tech_catalog_v1.json + inventory + fleet).
// Zero DOM access, zero Three.js, zero state mutation, zero invented specifications or economics.
// Missing or unsupported catalog attributes are explicitly reported as Unavailable.

export const TECH_RACE_INSPECT_VERSION = 'game-tech-race-008.v1';

export const UNAVAILABLE_LABEL = 'Unavailable';
export const UNAVAILABLE_DETAIL = 'Unavailable (not in catalog)';
export const CATALOG_TRUTH_NOTICE = 'Values reflect actual engine/catalog records only; attributes marked Unavailable are not defined for that part.';

const STAGE_LABELS = Object.freeze({
  chassis_4u: '4U Chassis',
  rack_42u: '42U Rack',
  cluster_row: 'Cluster Row'
});

const SLOT_KIND_TO_STAGE = Object.freeze({
  chassis: 'chassis_4u',
  cpu: 'chassis_4u',
  gpu: 'chassis_4u',
  dimm: 'chassis_4u',
  ssd: 'chassis_4u',
  nic: 'chassis_4u',
  psu: 'chassis_4u',
  cooling: 'chassis_4u',
  rails: 'chassis_4u',
  rack_frame: 'rack_42u',
  server: 'rack_42u',
  switch: 'rack_42u',
  pdu: 'rack_42u',
  commissioned_rack: 'cluster_row'
});

function fieldNum(raw, formatFn) {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    return { available: false, value: null, display: UNAVAILABLE_LABEL };
  }
  return { available: true, value: raw, display: formatFn(raw) };
}

function fieldPct(raw) {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    return { available: false, value: null, display: UNAVAILABLE_LABEL };
  }
  const pct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
  return { available: true, value: pct, display: `${pct}%` };
}

function fieldText(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { available: false, value: null, display: UNAVAILABLE_LABEL };
  }
  return { available: true, value: raw.trim(), display: raw.trim() };
}

function extractExtraCatalogSpecs(specs) {
  if (!Array.isArray(specs) || !specs.length) return [];
  const skip = new Set(['Compute', 'Draw', 'Supply', 'Cooling', 'Eff', 'Socket', 'Height']);
  return specs
    .filter(s => s && s.label && s.value != null && !skip.has(s.label))
    .map(s => `${s.label}: ${s.value}`);
}

export function requiredStageForSlotKind(slotKind) {
  return SLOT_KIND_TO_STAGE[slotKind] || null;
}

export function evaluatePartCompatibility(record, assembly) {
  const reqStage = requiredStageForSlotKind(record.slotKind);
  const activeStage = assembly?.kind || null;
  const slots = Array.isArray(assembly?.slots) ? assembly.slots : [];
  const matchingSlots = slots.filter(s => s.slotKind === record.slotKind);
  const openSlots = matchingSlots.filter(s => !s.occupied);
  const activeSocket = assembly?.socket || null;
  const compatSockets = Array.isArray(record.socketCompat) && record.socketCompat.length ? record.socketCompat : null;
  const socketMismatch = Boolean(
    activeStage === 'chassis_4u' &&
    activeSocket &&
    compatSockets &&
    !compatSockets.includes(activeSocket)
  );

  let status = 'compatible';
  let tone = 'ok';
  let summary = '';

  if (reqStage && activeStage && reqStage !== activeStage) {
    status = 'stage_mismatch';
    tone = 'info';
    summary = `Requires ${STAGE_LABELS[reqStage] || reqStage} stage (active: ${STAGE_LABELS[activeStage] || activeStage}).`;
  } else if (activeStage === 'chassis_4u' && assembly?.hasChassis === false && record.slotKind !== 'chassis') {
    status = 'needs_enclosure';
    tone = 'warn';
    summary = 'Seat a 4U Modular GPU Chassis on this bench before installing internal parts.';
  } else if (activeStage === 'rack_42u' && assembly?.hasRackFrame === false && record.slotKind !== 'rack_frame') {
    status = 'needs_enclosure';
    tone = 'warn';
    summary = 'Seat a 42U Enterprise Rack Cabinet before mounting rack equipment.';
  } else if (record.slotKind === 'server' && record.commissioned === false) {
    status = 'uncommissioned_server';
    tone = 'warn';
    summary = 'Commission this 4U server on the 4U Chassis bench before mounting it into a 42U rack.';
  } else if (socketMismatch) {
    status = 'incompatible_socket';
    tone = 'err';
    summary = `Incompatible socket: part supports ${compatSockets.join('/')} but active chassis uses ${activeSocket}.`;
  } else if (assembly?.commissioned && openSlots.length === 0) {
    status = 'bench_commissioned';
    tone = 'info';
    summary = `${assembly.id} is already commissioned with no open ${record.slotKind} bays. Open a new bench to install.`;
  } else if (!openSlots.length) {
    status = 'no_open_slot';
    tone = 'warn';
    summary = matchingSlots.length
      ? `All ${matchingSlots.length} ${record.slotKind} bay${matchingSlots.length > 1 ? 's' : ''} on ${assembly?.id || 'this bench'} are occupied.`
      : `No ${record.slotKind} slot exists on the active bench.`;
  } else {
    status = 'compatible';
    tone = 'ok';
    const preview = openSlots.slice(0, 3).map(s => s.slotId).join(', ');
    summary = `Compatible · ${openSlots.length} open ${record.slotKind} bay${openSlots.length > 1 ? 's' : ''} (${preview}${openSlots.length > 3 ? ', …' : ''}).`;
  }

  return {
    status,
    tone,
    summary,
    requiredStage: reqStage,
    requiredStageLabel: reqStage ? (STAGE_LABELS[reqStage] || reqStage) : UNAVAILABLE_LABEL,
    socketMismatch,
    matchingSlotCount: matchingSlots.length,
    openSlots: openSlots.map(s => ({ slotId: s.slotId, label: s.label })),
    firstOpenSlotId: openSlots[0]?.slotId || null,
    // Owned incompatible parts with an open slot of matching slotKind can still be sent to
    // engine.installPart() when explicitly clicked so the authoritative engine validates/rejects.
    canInstallNow: Boolean(record.ownedQty > 0 && openSlots.length > 0 && status === 'compatible'),
    canTestEngineReject: Boolean(record.ownedQty > 0 && openSlots.length > 0 && status === 'incompatible_socket')
  };
}

/**
 * Builds a unified read-only inspection catalog combining owned inventory items and
 * catalog SKUs strictly from engine.getState().
 */
export function buildInspectionCatalog(state, assembly, assets = {}) {
  const procurement = Array.isArray(state?.procurement) ? state.procurement : [];
  const inventory = Array.isArray(state?.inventory) ? state.inventory : [];
  const fleetServers = Array.isArray(state?.fleet?.servers) ? state.fleet.servers : [];
  const fleetRacks = Array.isArray(state?.fleet?.racks) ? state.fleet.racks : [];
  const slots = Array.isArray(assembly?.slots) ? assembly.slots : [];

  const skuMap = new Map(procurement.map(s => [s.skuId, s]));
  const fleetSrvMap = new Map(fleetServers.map(s => [s.id, s]));
  const fleetRackMap = new Map(fleetRacks.map(r => [r.id, r]));

  const ownedQtyByPart = new Map();
  for (const inv of inventory) {
    ownedQtyByPart.set(inv.partId, (ownedQtyByPart.get(inv.partId) || 0) + (Number(inv.qty) || 0));
  }

  const seatedCountByPart = new Map();
  for (const sl of slots) {
    if (!sl.occupied || !sl.installedPart) continue;
    const keys = [sl.installedPart.skuId, sl.installedPart.partId].filter(Boolean);
    for (const k of new Set(keys)) {
      seatedCountByPart.set(k, (seatedCountByPart.get(k) || 0) + 1);
    }
  }

  const records = [];

  // 1. Owned Inventory records (physical parts + unmounted servers + unclustered racks)
  for (const inv of inventory) {
    const sku = skuMap.get(inv.partId) || null;
    const fleetSrv = inv.slotKind === 'server' ? fleetSrvMap.get(inv.partId) : null;
    const fleetRack = inv.slotKind === 'commissioned_rack' ? fleetRackMap.get(inv.partId) : null;
    const asset = assets[inv.assetKey] || null;
    const costVal = sku?.cost ?? fleetSrv?.totalCost ?? fleetRack?.totalCost ?? null;
    const computeVal = inv.computePts || fleetSrv?.computePts || fleetRack?.computePts || 0;
    const powerDrawVal = inv.powerW || fleetSrv?.powerDrawW || fleetRack?.powerDrawW || 0;
    const powerSupVal = inv.powerSupplyW || fleetSrv?.powerSupplyW || fleetRack?.powerSupplyW || 0;
    const heatVal = inv.heatW || fleetSrv?.heatW || fleetRack?.heatW || 0;
    const coolVal = inv.coolingCapW || fleetSrv?.coolingCapW || fleetRack?.coolingCapW || 0;
    const effVal = inv.efficiency || fleetSrv?.avgEfficiency || fleetRack?.avgEfficiency || 0;
    const uVal = sku?.uHeight || fleetSrv?.uHeight || fleetRack?.uTotal || 0;
    const ptsPer1k = costVal > 0 && computeVal > 0 ? Math.round((computeVal / costVal) * 1000) : 0;
    const extraSpecs = extractExtraCatalogSpecs(inv.specs || sku?.specs);
    if (fleetRack?.uptimePct) extraSpecs.push(`Uptime: ${fleetRack.uptimePct}%`);
    if (fleetSrv?.installedCount != null) extraSpecs.push(`Seated parts: ${fleetSrv.installedCount}`);

    const rec = {
      key: `inv::${inv.partId}::${inv.rarity || 'std'}`,
      source: 'inventory',
      partId: inv.partId,
      skuId: sku?.skuId || null,
      rarity: inv.rarity || null,
      name: inv.name,
      category: inv.category || 'Hardware',
      slotKind: inv.slotKind,
      commissioned: inv.commissioned ?? null,
      ownedQty: Number(inv.qty) || 0,
      seatedOnBench: seatedCountByPart.get(inv.partId) || 0,
      affordable: sku ? Boolean(sku.affordable) : false,
      unavailableReason: sku?.unavailableReason || null,
      assetKey: inv.assetKey || null,
      assetFile: asset?.glbUrl ? asset.glbUrl.split('/').pop() : null,
      socketCompat: inv.socketCompat || sku?.socketCompat || (fleetSrv?.socket ? [fleetSrv.socket] : null),
      tooltip: fieldText(sku?.tooltip || null),
      fields: {
        cost: fieldNum(costVal, v => `${v.toLocaleString('en-US')} cr`),
        computePts: fieldNum(computeVal, v => `${v.toLocaleString('en-US')} pts`),
        ptsPer1kCr: fieldNum(ptsPer1k, v => `${v.toLocaleString('en-US')} pts/1k`),
        powerW: fieldNum(powerDrawVal, v => `${v.toLocaleString('en-US')} W`),
        powerSupplyW: fieldNum(powerSupVal, v => `${v.toLocaleString('en-US')} W`),
        heatW: fieldNum(heatVal, v => `${v.toLocaleString('en-US')} W`),
        coolingCapW: fieldNum(coolVal, v => `${v.toLocaleString('en-US')} W`),
        efficiency: fieldPct(effVal),
        uHeight: fieldNum(uVal, v => `${v}U`),
        socket: (inv.socketCompat || sku?.socketCompat || (fleetSrv?.socket ? [fleetSrv.socket] : null))
          ? { available: true, value: (inv.socketCompat || sku?.socketCompat || [fleetSrv.socket]).join(', '), display: (inv.socketCompat || sku?.socketCompat || [fleetSrv.socket]).join(', ') }
          : { available: false, value: null, display: UNAVAILABLE_LABEL },
        extraSpecs: extraSpecs.length
          ? { available: true, value: extraSpecs, display: extraSpecs.join(' · ') }
          : { available: false, value: null, display: UNAVAILABLE_LABEL }
      },
      specs: inv.specs || [],
      raw: inv
    };
    rec.compat = evaluatePartCompatibility(rec, assembly);
    records.push(rec);
  }

  // 2. Catalog Procurement SKUs (all verified tech_catalog_v1 items)
  for (const sku of procurement) {
    const asset = assets[sku.assetKey] || null;
    const ownedQty = ownedQtyByPart.get(sku.skuId) || 0;
    const ptsPer1k = sku.cost > 0 && sku.computePts > 0 ? Math.round((sku.computePts / sku.cost) * 1000) : 0;
    const extraSpecs = extractExtraCatalogSpecs(sku.specs);
    const rec = {
      key: `sku::${sku.skuId}`,
      source: 'catalog',
      partId: ownedQty > 0 ? sku.skuId : null,
      skuId: sku.skuId,
      rarity: 'common',
      name: sku.name,
      category: sku.category || 'Hardware',
      slotKind: sku.slotKind,
      commissioned: null,
      ownedQty,
      seatedOnBench: seatedCountByPart.get(sku.skuId) || 0,
      affordable: Boolean(sku.affordable),
      unavailableReason: sku.unavailableReason || null,
      assetKey: sku.assetKey || null,
      assetFile: asset?.glbUrl ? asset.glbUrl.split('/').pop() : null,
      socketCompat: sku.socketCompat || null,
      tooltip: fieldText(sku.tooltip || null),
      fields: {
        cost: fieldNum(sku.cost, v => `${v.toLocaleString('en-US')} cr`),
        computePts: fieldNum(sku.computePts, v => `${v.toLocaleString('en-US')} pts`),
        ptsPer1kCr: fieldNum(ptsPer1k, v => `${v.toLocaleString('en-US')} pts/1k`),
        powerW: fieldNum(sku.powerW, v => `${v.toLocaleString('en-US')} W`),
        powerSupplyW: fieldNum(sku.powerSupplyW, v => `${v.toLocaleString('en-US')} W`),
        heatW: fieldNum(sku.heatW, v => `${v.toLocaleString('en-US')} W`),
        coolingCapW: fieldNum(sku.coolingCapW, v => `${v.toLocaleString('en-US')} W`),
        efficiency: fieldPct(sku.efficiency),
        uHeight: fieldNum(sku.uHeight, v => `${v}U`),
        socket: sku.socketCompat?.length
          ? { available: true, value: sku.socketCompat.join(', '), display: sku.socketCompat.join(', ') }
          : { available: false, value: null, display: UNAVAILABLE_LABEL },
        extraSpecs: extraSpecs.length
          ? { available: true, value: extraSpecs, display: extraSpecs.join(' · ') }
          : { available: false, value: null, display: UNAVAILABLE_LABEL }
      },
      specs: sku.specs || [],
      raw: sku
    };
    rec.compat = evaluatePartCompatibility(rec, assembly);
    records.push(rec);
  }

  return records;
}

export function deriveCategoryOptions(records, source = null) {
  const subset = source ? records.filter(r => r.source === source) : records;
  const cats = [...new Set(subset.map(r => r.category).filter(Boolean))];
  return ['All', ...cats];
}

export function filterCatalogRecords(records, {
  source = null,
  query = '',
  category = 'All',
  fitsOnly = false,
  ownedOnly = false
} = {}) {
  const tokens = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  return (records || []).filter(r => {
    if (source && r.source !== source) return false;
    if (category && category !== 'All' && r.category !== category) return false;
    if (fitsOnly && r.compat?.status !== 'compatible') return false;
    if (ownedOnly && !(r.ownedQty > 0)) return false;
    if (tokens.length) {
      const hay = [
        r.name,
        r.skuId,
        r.partId,
        r.category,
        r.slotKind,
        r.assetFile,
        r.fields?.socket?.value,
        r.tooltip?.value,
        r.fields?.extraSpecs?.display
      ].filter(Boolean).join(' ').toLowerCase();
      for (const t of tokens) {
        if (!hay.includes(t)) return false;
      }
    }
    return true;
  });
}

function numericDelta(fieldA, fieldB, suffix = '', { lowerIsBetter = false } = {}) {
  if (!fieldA?.available || !fieldB?.available) return { display: null, tone: 'neutral' };
  const diff = fieldB.value - fieldA.value;
  if (diff === 0) return { display: '0', tone: 'neutral' };
  const sign = diff > 0 ? '+' : '';
  const good = lowerIsBetter ? diff < 0 : diff > 0;
  return {
    display: `${sign}${diff.toLocaleString('en-US')}${suffix}`,
    tone: good ? 'pos' : 'warn'
  };
}

/**
 * Pure read-only side-by-side comparison of any two owned or catalog records.
 * Never fabricates missing values or deltas when either record lacks a field.
 */
export function buildPartComparison(recordA, recordB) {
  if (!recordA || !recordB) return null;

  const metricDefs = [
    { key: 'cost', label: 'Catalog Cost', suffix: ' cr', lowerIsBetter: true },
    { key: 'computePts', label: 'Compute Output', suffix: ' pts', lowerIsBetter: false },
    { key: 'ptsPer1kCr', label: 'Compute / 1k cr', suffix: ' pts/1k', lowerIsBetter: false },
    { key: 'powerW', label: 'Power Draw', suffix: ' W', lowerIsBetter: true },
    { key: 'powerSupplyW', label: 'Power Supply', suffix: ' W', lowerIsBetter: false },
    { key: 'heatW', label: 'Heat Output', suffix: ' W', lowerIsBetter: true },
    { key: 'coolingCapW', label: 'Cooling Capacity', suffix: ' W', lowerIsBetter: false },
    { key: 'efficiency', label: 'Efficiency', suffix: '%', lowerIsBetter: false },
    { key: 'uHeight', label: 'Rack Height', suffix: 'U', lowerIsBetter: true }
  ];

  const rows = [
    {
      key: 'identity',
      label: 'Identity / Inventory',
      aDisplay: `${recordA.skuId || recordA.partId} · ${recordA.ownedQty} owned`,
      bDisplay: `${recordB.skuId || recordB.partId} · ${recordB.ownedQty} owned`,
      aAvailable: true,
      bAvailable: true,
      deltaDisplay: null,
      deltaTone: 'neutral'
    },
    {
      key: 'slot',
      label: 'Category & Slot',
      aDisplay: `${recordA.category} · ${recordA.slotKind}`,
      bDisplay: `${recordB.category} · ${recordB.slotKind}`,
      aAvailable: true,
      bAvailable: true,
      deltaDisplay: recordA.slotKind === recordB.slotKind ? 'Same slot' : 'Different slot',
      deltaTone: 'neutral'
    }
  ];

  for (const m of metricDefs) {
    const fa = recordA.fields[m.key];
    const fb = recordB.fields[m.key];
    const d = numericDelta(fa, fb, m.suffix, { lowerIsBetter: m.lowerIsBetter });
    rows.push({
      key: m.key,
      label: m.label,
      aDisplay: fa.display,
      bDisplay: fb.display,
      aAvailable: fa.available,
      bAvailable: fb.available,
      deltaDisplay: d.display,
      deltaTone: d.tone
    });
  }

  rows.push(
    {
      key: 'socket',
      label: 'Socket Support',
      aDisplay: recordA.fields.socket.display,
      bDisplay: recordB.fields.socket.display,
      aAvailable: recordA.fields.socket.available,
      bAvailable: recordB.fields.socket.available,
      deltaDisplay: null,
      deltaTone: 'neutral'
    },
    {
      key: 'compat',
      label: 'Active Bench Fit',
      aDisplay: recordA.compat.summary,
      bDisplay: recordB.compat.summary,
      aAvailable: true,
      bAvailable: true,
      deltaDisplay: null,
      deltaTone: 'neutral'
    },
    {
      key: 'extraSpecs',
      label: 'Additional Specs',
      aDisplay: recordA.fields.extraSpecs.display,
      bDisplay: recordB.fields.extraSpecs.display,
      aAvailable: recordA.fields.extraSpecs.available,
      bAvailable: recordB.fields.extraSpecs.available,
      deltaDisplay: null,
      deltaTone: 'neutral'
    }
  );

  return {
    version: TECH_RACE_INSPECT_VERSION,
    partA: {
      key: recordA.key,
      name: recordA.name,
      source: recordA.source,
      id: recordA.skuId || recordA.partId,
      compatTone: recordA.compat.tone
    },
    partB: {
      key: recordB.key,
      name: recordB.name,
      source: recordB.source,
      id: recordB.skuId || recordB.partId,
      compatTone: recordB.compat.tone
    },
    rows,
    unavailableNotice: CATALOG_TRUTH_NOTICE
  };
}
