// Pure, deterministic zero-dependency rules engine for GAME-TECH-RACE-001B.
// Validates BEFORE mutating state, credits, or inventory.
// Preserves checkpoint.v2 root keys via optional tech_race_ext namespace only.

export function createSeededRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function defaultTechRaceExt() {
  return {
    schema_ver: '1.0',
    credits: 70000,
    inventory: [],       // [{ uid, item_id, rarity, durability }]
    servers: {},         // { [server_id]: { id, chassis_uid, chassis_item_id, asset_id, socket, u_height, slots, installed, commissioned } }
    racks: {},           // { [rack_id]: { id, asset_id, u_total, placements, commissioned, cluster_id } }
    clusters: {},        // { [cluster_id]: { id, rack_ids, connected, commissioned, hall_tier, score } }
    claimed_drops: [],   // duplicate-prevention keys
    events_log: [],      // visual animation events with stable asset_id + transform
    current_tick: 0,
    noncombat_mode: true,
  };
}

export function hydrateCheckpointWithTechRace(checkpointV2) {
  if (checkpointV2 !== undefined && checkpointV2 !== null) {
    if (typeof checkpointV2 !== 'object' || Array.isArray(checkpointV2)) {
      throw new Error('MALFORMED_SAVE: checkpoint must be a plain object');
    }
    if (checkpointV2.version && checkpointV2.version !== 'checkpoint.v2') {
      throw new Error(`UNSUPPORTED_SAVE_VERSION: expected checkpoint.v2, got ${checkpointV2.version}`);
    }
  }
  const clone = structuredClone(checkpointV2 || { version: 'checkpoint.v2' });
  if (!clone.tech_race_ext) {
    clone.tech_race_ext = defaultTechRaceExt();
  } else {
    const ext = clone.tech_race_ext;
    if (
      typeof ext !== 'object' ||
      !Array.isArray(ext.inventory) ||
      typeof ext.servers !== 'object' ||
      typeof ext.racks !== 'object' ||
      typeof ext.clusters !== 'object' ||
      !Array.isArray(ext.claimed_drops) ||
      !Array.isArray(ext.events_log)
    ) {
      throw new Error('MALFORMED_SAVE: tech_race_ext failed structural validation');
    }
  }
  return clone;
}

function getItemDef(catalog, itemId) {
  const def = catalog.items.find((i) => i.id === itemId);
  if (!def) throw new Error(`UNKNOWN_ITEM_ID: ${itemId}`);
  return def;
}

function emitEvent(ext, type, payload) {
  const evt = { tick: ++ext.current_tick, type, ...payload };
  ext.events_log.push(evt);
  return evt;
}

export function addPart(ext, catalog, itemId, rarity = 'common', uid = null, durability = null) {
  const def = getItemDef(catalog, itemId);
  const partUid = uid || `${itemId}_${ext.current_tick + 1}_${ext.inventory.length + 1}`;
  if (ext.inventory.some((p) => p.uid === partUid)) {
    throw new Error(`DUPLICATE_PART_UID: ${partUid}`);
  }
  const part = {
    uid: partUid,
    item_id: itemId,
    rarity,
    durability: durability ?? def.base_durability,
  };
  ext.inventory.push(part);
  return part;
}

export function procurePart(ext, catalog, itemId, rarity = 'common', uid = null) {
  const def = getItemDef(catalog, itemId);
  if (!catalog.rarities[rarity]) throw new Error(`INVALID_RARITY: ${rarity}`);
  const cost = Math.round(def.base_cost * catalog.rarities[rarity].cost_mult);
  if (ext.credits < cost) {
    throw new Error(`INSUFFICIENT_CREDITS: need ${cost}, have ${ext.credits}`);
  }
  const partUid = uid || `${itemId}_${ext.current_tick + 1}_${ext.inventory.length + 1}`;
  if (ext.inventory.some((p) => p.uid === partUid)) {
    throw new Error(`DUPLICATE_PART_UID: ${partUid}`);
  }
  // Mutate ONLY after all validations pass
  ext.credits -= cost;
  const part = { uid: partUid, item_id: itemId, rarity, durability: def.base_durability };
  ext.inventory.push(part);
  emitEvent(ext, 'PART_PROCURED', { asset_id: def.asset_id, uid: part.uid, cost });
  return { part, cost };
}

export function salvagePart(ext, catalog, partUid) {
  const idx = ext.inventory.findIndex((p) => p.uid === partUid);
  if (idx === -1) throw new Error(`PART_NOT_FOUND: ${partUid}`);
  const part = ext.inventory[idx];
  const def = getItemDef(catalog, part.item_id);
  const ratio = catalog.rarities[part.rarity]?.salvage_ratio ?? 0.45;
  const cond = Math.max(0.2, part.durability / 100);
  const refund = Math.round(def.base_cost * ratio * cond);
  ext.inventory.splice(idx, 1);
  ext.credits += refund;
  emitEvent(ext, 'PART_SALVAGED', { asset_id: def.asset_id, uid: partUid, refund });
  return { refund };
}

export function createServerFromChassis(ext, catalog, serverId, chassisUid) {
  if (ext.servers[serverId]) {
    throw new Error(`DUPLICATE_SERVER_ID: ${serverId}`);
  }
  const idx = ext.inventory.findIndex((p) => p.uid === chassisUid);
  if (idx === -1) throw new Error(`CHASSIS_NOT_FOUND: ${chassisUid}`);
  const chassis = ext.inventory[idx];
  const def = getItemDef(catalog, chassis.item_id);
  if (def.type !== 'chassis') throw new Error(`NOT_A_CHASSIS: ${chassis.item_id}`);

  // Commit state after all checks
  ext.inventory.splice(idx, 1);
  const server = {
    id: serverId,
    chassis_uid: chassis.uid,
    chassis_item_id: chassis.item_id,
    asset_id: def.asset_id,
    socket: def.socket_compat[0],
    u_height: def.u_height,
    slots: { ...def.slots },
    installed: [],
    commissioned: false,
  };
  ext.servers[serverId] = server;
  emitEvent(ext, 'SERVER_CHASSIS_PLACED', {
    server_id: serverId,
    asset_id: def.asset_id,
    transform: { position: [0, 0, 0], rotation: [0, 0, 0] },
  });
  return server;
}

export function installComponent(ext, catalog, serverId, partUid, slotIndex = 0) {
  const server = ext.servers[serverId];
  if (!server) throw new Error(`SERVER_NOT_FOUND: ${serverId}`);
  const idx = ext.inventory.findIndex((p) => p.uid === partUid);
  if (idx === -1) throw new Error(`PART_NOT_FOUND: ${partUid}`);

  const part = ext.inventory[idx];
  const def = getItemDef(catalog, part.item_id);

  if (!(def.type in server.slots)) {
    throw new Error(`INCOMPATIBLE_SLOT_TYPE: ${def.type} not accepted by ${server.chassis_item_id}`);
  }
  if (!def.socket_compat || !def.socket_compat.includes(server.socket)) {
    throw new Error(`INCOMPATIBLE_SOCKET: ${part.item_id} does not match ${server.socket}`);
  }
  if (slotIndex < 0 || slotIndex >= server.slots[def.type]) {
    throw new Error(`INVALID_SLOT_INDEX: ${def.type}[${slotIndex}] out of bounds`);
  }
  if (server.installed.some((c) => c.uid === partUid)) {
    throw new Error(`DUPLICATE_PART_UID: ${partUid} already installed`);
  }
  const collision = server.installed.find((c) => c.slot_type === def.type && c.slot_index === slotIndex);
  if (collision) {
    throw new Error(`SLOT_COLLISION: ${def.type}[${slotIndex}] already holds ${collision.item_id}`);
  }

  // Commit only after full validation
  ext.inventory.splice(idx, 1);
  const local_transform = {
    position: [Number((slotIndex * 0.12).toFixed(3)), 0.04, 0],
    rotation: [0, 0, 0],
  };
  const entry = {
    uid: part.uid,
    item_id: part.item_id,
    slot_type: def.type,
    slot_index: slotIndex,
    asset_id: def.asset_id,
    rarity: part.rarity,
    durability: part.durability,
    local_transform,
  };
  server.installed.push(entry);
  emitEvent(ext, 'COMPONENT_INSTALLED', {
    server_id: serverId,
    parent_asset_id: server.asset_id,
    asset_id: def.asset_id,
    slot_type: def.type,
    slot_index: slotIndex,
    transform: local_transform,
  });
  return entry;
}

export function createRack(ext, rackId, uTotal = 42, assetId = 'asset_rack_42u_meshy') {
  if (ext.racks[rackId]) {
    throw new Error(`DUPLICATE_RACK_ID: ${rackId}`);
  }
  const rack = {
    id: rackId,
    asset_id: assetId,
    u_total: uTotal,
    placements: [],
    commissioned: false,
    cluster_id: null,
  };
  ext.racks[rackId] = rack;
  emitEvent(ext, 'RACK_CREATED', { rack_id: rackId, asset_id: assetId, u_total: uTotal });
  return rack;
}

function assertRackSpace(rack, uStart, uHeight) {
  const uEnd = uStart + uHeight - 1;
  if (uStart < 1 || uEnd > rack.u_total) {
    throw new Error(`RACK_BOUNDS_ERROR: U${uStart}-U${uEnd} outside 1..${rack.u_total}`);
  }
  for (const p of rack.placements) {
    const pEnd = p.u_start + p.u_height - 1;
    const overlaps = !(uEnd < p.u_start || uStart > pEnd);
    if (overlaps) {
      throw new Error(`RACK_U_COLLISION: U${uStart}-U${uEnd} collides with ${p.ref_id} at U${p.u_start}-U${pEnd}`);
    }
  }
}

export function mountRackItem(ext, catalog, rackId, kind, refId, uStart) {
  const rack = ext.racks[rackId];
  if (!rack) throw new Error(`RACK_NOT_FOUND: ${rackId}`);

  // Reject duplicate placement of the same server across any rack
  if (kind === 'server') {
    for (const r of Object.values(ext.racks)) {
      if (r.placements.some((p) => p.kind === 'server' && p.ref_id === refId)) {
        throw new Error(`DUPLICATE_PLACEMENT: server ${refId} is already mounted in ${r.id}`);
      }
    }
  }

  let uHeight, assetId;
  if (kind === 'server') {
    const srv = ext.servers[refId];
    if (!srv) throw new Error(`SERVER_NOT_FOUND: ${refId}`);
    if (!srv.commissioned) {
      throw new Error(`SERVER_NOT_COMMISSIONED: server ${refId} must be commissioned before mounting in a rack`);
    }
    uHeight = srv.u_height;
    assetId = srv.asset_id;
  } else {
    const def = getItemDef(catalog, refId);
    uHeight = def.u_height || 1;
    assetId = def.asset_id;
  }

  assertRackSpace(rack, uStart, uHeight);
  const yMeters = Number(((uStart - 1) * 0.04445).toFixed(4));
  const placement = {
    kind,
    ref_id: refId,
    asset_id: assetId,
    u_start: uStart,
    u_height: uHeight,
    local_transform: { position: [0, yMeters, 0], rotation: [0, 0, 0] },
  };
  rack.placements.push(placement);
  emitEvent(ext, 'RACK_ITEM_MOUNTED', { rack_id: rackId, ...placement });
  return placement;
}

export function computeRackMetrics(ext, catalog, rackId) {
  const rack = ext.racks[rackId];
  if (!rack) throw new Error(`RACK_NOT_FOUND: ${rackId}`);

  let powerDrawW = 0;
  let powerSupplyW = 0;
  let heatW = 0;
  let coolingCapW = 0;
  let computePts = 0;
  let totalCost = 0;
  let effSum = 0;
  let effCount = 0;
  let serverCount = 0;
  let switchCount = 0;
  let pduCount = 0;

  for (const p of rack.placements) {
    if (p.kind === 'switch') {
      const d = getItemDef(catalog, p.ref_id);
      switchCount++;
      powerDrawW += d.power_w || 0;
      heatW += d.heat_w || 0;
      totalCost += d.base_cost;
      effSum += d.efficiency || 0.9;
      effCount++;
    } else if (p.kind === 'pdu') {
      const d = getItemDef(catalog, p.ref_id);
      pduCount++;
      powerSupplyW += d.power_capacity_w || 0;
      totalCost += d.base_cost;
      effSum += d.efficiency || 0.95;
      effCount++;
    } else if (p.kind === 'server') {
      const srv = ext.servers[p.ref_id];
      const ch = getItemDef(catalog, srv.chassis_item_id);
      serverCount++;
      powerDrawW += ch.base_power_w || 0;
      coolingCapW += ch.base_cooling_w || 0;
      totalCost += ch.base_cost;
      for (const c of srv.installed) {
        const d = getItemDef(catalog, c.item_id);
        const mult = catalog.rarities[c.rarity]?.stat_mult ?? 1.0;
        powerDrawW += d.power_w || 0;
        heatW += d.heat_w || 0;
        coolingCapW += d.cooling_cap_w || 0;
        computePts += Math.round((d.compute_pts || 0) * mult);
        totalCost += Math.round(d.base_cost * (catalog.rarities[c.rarity]?.cost_mult ?? 1.0));
        effSum += d.efficiency || 0.9;
        effCount++;
      }
    }
  }

  const avgEfficiency = effCount ? effSum / effCount : 0;
  const poweredAndCooled = powerSupplyW >= powerDrawW && coolingCapW >= heatW;
  return {
    serverCount,
    switchCount,
    pduCount,
    powerDrawW,
    powerSupplyW,
    heatW,
    coolingCapW,
    computePts,
    totalCost,
    avgEfficiency: Number(avgEfficiency.toFixed(3)),
    uptimePct: poweredAndCooled && computePts > 0 ? 99.95 : 0,
  };
}

export function commissionRack(ext, catalog, rackId) {
  const m = computeRackMetrics(ext, catalog, rackId);
  if (m.serverCount === 0) throw new Error('EMPTY_RACK: Cannot commission rack with zero servers');
  if (m.computePts <= 0) throw new Error('EMPTY_PROP_RACK: Rack has zero compute output');
  if (m.pduCount < 1) throw new Error('MISSING_PDU: Rack requires at least one PDU to commission');
  if (m.switchCount < 1) throw new Error('MISSING_SWITCH: Rack requires at least one ToR switch to commission');
  if (m.powerDrawW > m.powerSupplyW) {
    throw new Error(`INSUFFICIENT_POWER: draw ${m.powerDrawW}W > supply ${m.powerSupplyW}W`);
  }
  if (m.heatW > m.coolingCapW) {
    throw new Error(`INSUFFICIENT_COOLING: heat ${m.heatW}W > cooling ${m.coolingCapW}W`);
  }
  ext.racks[rackId].commissioned = true;
  emitEvent(ext, 'RACK_COMMISSIONED', { rack_id: rackId, metrics: m });
  return m;
}

export function createCluster(ext, clusterId, rackIds = [], connected = false) {
  if (ext.clusters[clusterId]) throw new Error(`DUPLICATE_CLUSTER_ID: ${clusterId}`);
  const unique = [...new Set(rackIds)];
  if (unique.length !== rackIds.length) throw new Error('DUPLICATE_RACK_IN_CLUSTER');
  for (const rid of unique) {
    if (!ext.racks[rid]) throw new Error(`RACK_NOT_FOUND: ${rid}`);
  }
  const cluster = {
    id: clusterId,
    rack_ids: unique,
    connected,
    commissioned: false,
    hall_tier: 1,
    score: 0,
  };
  ext.clusters[clusterId] = cluster;
  for (const rid of unique) ext.racks[rid].cluster_id = clusterId;
  emitEvent(ext, 'CLUSTER_CREATED', { cluster_id: clusterId, rack_ids: unique, connected });
  return cluster;
}

export function computeHallTierForRacks(catalog, rackCount) {
  const tiers = Array.isArray(catalog?.hall_race_tiers) ? catalog.hall_race_tiers : [];
  let hallTier = 1;
  for (const t of tiers) {
    if (Number.isFinite(Number(t?.racks_required)) && rackCount >= Number(t.racks_required)) {
      hallTier = Math.max(hallTier, Number(t.tier) || hallTier);
    }
  }
  return hallTier;
}

function validateAndAggregateClusterRacks(ext, catalog, rackIds, req) {
  let totalCompute = 0;
  let totalCost = 0;
  let totalHeat = 0;
  let totalCooling = 0;
  let effSum = 0;

  for (const rid of rackIds) {
    const rack = ext.racks[rid];
    if (!rack) throw new Error(`RACK_NOT_FOUND: ${rid}`);
    if (!rack.commissioned) throw new Error(`RACK_NOT_COMMISSIONED: ${rid}`);
    const m = computeRackMetrics(ext, catalog, rid);
    if (m.serverCount < req.min_servers_per_rack) {
      throw new Error(`INSUFFICIENT_SERVERS: ${rid} has ${m.serverCount}, need >= ${req.min_servers_per_rack}`);
    }
    if (m.switchCount < req.min_switches_per_rack) {
      throw new Error(`MISSING_SWITCH: ${rid} needs >= ${req.min_switches_per_rack} switch`);
    }
    if (m.pduCount < req.min_pdus_per_rack) {
      throw new Error(`MISSING_PDU: ${rid} needs >= ${req.min_pdus_per_rack} PDU`);
    }
    if (m.powerDrawW > m.powerSupplyW) {
      throw new Error(`INSUFFICIENT_POWER: ${rid} draw ${m.powerDrawW}W > supply ${m.powerSupplyW}W`);
    }
    if (m.heatW > m.coolingCapW) {
      throw new Error(`INSUFFICIENT_COOLING: ${rid} heat ${m.heatW}W > cooling ${m.coolingCapW}W`);
    }
    totalCompute += m.computePts;
    totalCost += m.totalCost;
    totalHeat += m.heatW;
    totalCooling += m.coolingCapW;
    effSum += m.avgEfficiency;
  }

  if (totalCompute <= 0) throw new Error('EMPTY_PROP_CLUSTER: zero compute output');

  return {
    computePts: totalCompute,
    totalCost,
    heatW: totalHeat,
    coolingCapW: totalCooling,
    avgEfficiency: effSum / rackIds.length,
    uptimePct: 99.95,
  };
}

export function commissionFirstCluster(ext, catalog, clusterId) {
  const cluster = ext.clusters[clusterId];
  if (!cluster) throw new Error(`CLUSTER_NOT_FOUND: ${clusterId}`);
  const req = catalog.first_cluster_requirements;
  if (cluster.rack_ids.length < req.min_racks) {
    throw new Error(`CLUSTER_TOO_SMALL: need >= ${req.min_racks} racks`);
  }
  if (req.require_interconnect && !cluster.connected) {
    throw new Error('CLUSTER_NOT_CONNECTED: Racks must be interconnected via optical switches');
  }

  const aggMetrics = validateAndAggregateClusterRacks(ext, catalog, cluster.rack_ids, req);
  const score = computeRivalScore(aggMetrics, 14);
  const hallTier = computeHallTierForRacks(catalog, cluster.rack_ids.length);
  cluster.commissioned = true;
  cluster.hall_tier = hallTier;
  cluster.score = score;
  emitEvent(ext, 'CLUSTER_COMMISSIONED', { cluster_id: clusterId, hall_tier: hallTier, score, metrics: aggMetrics });
  return { score, hallTier, metrics: aggMetrics };
}

// Additive, non-destructive expansion of an already-commissioned cluster row.
// Preserves all existing locked member racks, validates every cluster invariant BEFORE mutating,
// updates existing hall_tier & score fields without adding save schema keys or minting credits.
export function expandCommissionedCluster(ext, catalog, clusterId, rackId) {
  const cluster = ext.clusters[clusterId];
  if (!cluster) throw new Error(`CLUSTER_NOT_FOUND: ${clusterId}`);
  if (!cluster.commissioned) {
    throw new Error(`CLUSTER_NOT_COMMISSIONED: ${clusterId} is still in staging; seat racks normally before commissioning`);
  }
  const req = catalog.first_cluster_requirements;
  if (req.require_interconnect && !cluster.connected) {
    throw new Error('CLUSTER_NOT_CONNECTED: Racks must be interconnected via optical switches');
  }
  const rack = ext.racks[rackId];
  if (!rack) throw new Error(`RACK_NOT_FOUND: ${rackId}`);
  if (!rack.commissioned) throw new Error(`RACK_NOT_COMMISSIONED: ${rackId}`);
  if (rack.cluster_id || cluster.rack_ids.includes(rackId)) {
    throw new Error(`DUPLICATE_RACK_IN_CLUSTER: ${rackId} is already in ${rack.cluster_id || clusterId}`);
  }

  const nextRackIds = [...cluster.rack_ids, rackId];
  const aggMetrics = validateAndAggregateClusterRacks(ext, catalog, nextRackIds, req);
  const score = computeRivalScore(aggMetrics, 14);
  const hallTier = computeHallTierForRacks(catalog, nextRackIds.length);

  // Mutate ONLY after every validation passes
  cluster.rack_ids.push(rackId);
  rack.cluster_id = cluster.id;
  cluster.hall_tier = hallTier;
  cluster.score = score;
  emitEvent(ext, 'CLUSTER_EXPANDED', {
    cluster_id: clusterId,
    rack_id: rackId,
    rack_count: cluster.rack_ids.length,
    hall_tier: hallTier,
    score,
    metrics: aggMetrics,
  });
  return { cluster, rackId, hallTier, score, metrics: aggMetrics };
}

export function computeRivalScore(metrics, buildTicks = 10) {
  if (!metrics || metrics.uptimePct <= 0 || metrics.computePts <= 0) return 0;
  const throughput = metrics.computePts;
  const uptimeFactor = metrics.uptimePct / 100;
  const thermalFactor = Math.min(1.15, metrics.coolingCapW / Math.max(1, metrics.heatW));
  const speedBonus = Math.max(0.8, 1.25 - buildTicks * 0.01);
  const costFactor = Math.min(1.2, 24000 / Math.max(8000, metrics.totalCost));
  return Math.round(throughput * uptimeFactor * thermalFactor * speedBonus * costFactor * metrics.avgEfficiency);
}

export function rollSeededContractDrop(ext, catalog, contractKey, seed = 42) {
  if (ext.claimed_drops.includes(contractKey)) {
    return { duplicate: true, item: null };
  }
  const rng = createSeededRng(seed);
  const pool = catalog.items.filter((i) => i.socket_compat?.includes('sim_s4') && i.type !== 'chassis');
  const picked = pool[Math.floor(rng() * pool.length)];
  const rRoll = rng();
  const rarity = rRoll > 0.85 ? 'epic' : rRoll > 0.5 ? 'rare' : 'common';
  ext.claimed_drops.push(contractKey);
  const part = addPart(ext, catalog, picked.id, rarity);
  emitEvent(ext, 'LOOT_DROPPED', { contract_key: contractKey, asset_id: picked.asset_id, uid: part.uid, rarity });
  return { duplicate: false, item: part };
}
