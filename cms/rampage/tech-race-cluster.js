// GAME-TECH-RACE-010: Pure Read-Only Cluster Row Topology, Readiness & Connectivity Projection
// Authoritative truth only:
//   - Zero DOM access, zero Three.js imports, zero storage/network calls, zero timestamps, zero state mutation.
//   - Projects strictly from live engine snapshot (`state.fleet`, `state.assemblies`, `state.clusterMetrics`,
//     `state.firstClusterRequirements`, `state.contracts`) and optional verbatim catalog specs (`catalog.items`).
//   - Never fabricates per-port mappings, point-to-point cables, bandwidth utilization, or inferred connections:
//     fields absent from the engine are explicitly labeled "Unavailable".

export const TECH_RACE_CLUSTER_VERSION = '1.0.0-cluster-topology';

export const CLUSTER_DATA_SOURCE_NOTE =
  'All cluster membership, bay slots, servers, switches, PDUs, power, cooling, compute, efficiency, interconnect status, and Rival Scores come directly from authoritative engine snapshots. Browsing, selecting bays, or reviewing actions never mutates state, credits, or saves.';

export const CLUSTER_ENGINE_LIMITS_NOTE =
  'Optical interconnect uses engine.setClusterConnected() (cluster-level boolean flag). Commissioning uses engine.commitAssembly() (commissionFirstCluster), locking member racks and scoring the cluster. Additive expansion uses engine.expandCluster() (expandCommissionedCluster) to append qualified commissioned racks and advance hall_tier without removing locked racks.';

export const UNAVAILABLE_TOPOLOGY_FIELDS = Object.freeze([
  Object.freeze({
    id: 'per_port_assignments',
    label: 'Per-Port Switch Assignments',
    value: 'Unavailable',
    detail: 'Engine tracks ToR switch count per rack and a cluster-level optical interconnect flag, not individual port-to-server mappings.'
  }),
  Object.freeze({
    id: 'physical_cable_routes',
    label: 'Point-to-Point Optical Cables',
    value: 'Unavailable',
    detail: 'No physical inter-rack fiber cable or patch-panel graph exists in the current engine schema.'
  }),
  Object.freeze({
    id: 'live_link_telemetry',
    label: 'Live Link Utilization / Latency',
    value: 'Unavailable',
    detail: 'No runtime packet, throughput utilization, or fabric latency telemetry is simulated by the current engine.'
  }),
  Object.freeze({
    id: 'redundant_spine_paths',
    label: 'Spine / Leaf Failover Topology',
    value: 'Unavailable',
    detail: 'Engine validates per-rack switch count and cluster interconnect boolean without modeling separate spine switches.'
  })
]);

export const CLUSTER_BLOCK_REASONS = Object.freeze({
  NO_CLUSTER: 'No cluster formed yet — seat at least 2 commissioned 42U racks into Cluster Bays.',
  CLUSTER_TOO_SMALL: 'Cluster needs at least the minimum required number of seated 42U racks.',
  CLUSTER_NOT_CONNECTED: 'Optical ToR interconnect is currently unlinked — review and enable interconnect before commissioning.',
  RACK_NOT_COMMISSIONED: 'Every rack seated in the cluster must be commissioned first.',
  INSUFFICIENT_SERVERS: 'At least one seated rack has fewer 4U servers than First Cluster requires.',
  MISSING_SWITCH: 'At least one seated rack is missing a Top-of-Rack optical switch.',
  MISSING_PDU: 'At least one seated rack is missing a metered PDU.',
  INSUFFICIENT_POWER: 'At least one seated rack draws more power than its installed PDU supply.',
  INSUFFICIENT_COOLING: 'At least one seated rack produces more heat than its cooling capacity.',
  EMPTY_PROP_CLUSTER: 'Cluster has zero compute output.',
  CLUSTER_COMMISSIONED: 'Cluster is already commissioned and permanently locked.'
});

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function formatWatts(w) {
  const n = Math.round(num(w, 0));
  return `${n.toLocaleString('en-US')} W`;
}

export function formatPct(ratio) {
  const n = num(ratio, 0);
  return `${(n * 100).toFixed(1)}%`;
}

function getCatalogItemDef(catalog, itemId) {
  const items = Array.isArray(catalog?.items) ? catalog.items : [];
  return items.find(i => i && i.id === itemId) || null;
}

function readRackNicCount(rack, serversById) {
  const ids = Array.isArray(rack?.serverIds) ? rack.serverIds : [];
  let nics = 0;
  for (const sid of ids) {
    const srv = serversById.get(sid);
    if (srv && srv.counts && Number.isFinite(Number(srv.counts.nic))) {
      nics += Number(srv.counts.nic);
    }
  }
  return nics;
}

function evaluateRackRequirements(rack, req, serversById, switchDef, nicDef) {
  const serverCount = num(rack.serverCount, 0);
  const switchCount = num(rack.switchCount, 0);
  const pduCount = num(rack.pduCount, 0);
  const powerDrawW = num(rack.powerDrawW, 0);
  const powerSupplyW = num(rack.powerSupplyW, 0);
  const heatW = num(rack.heatW, 0);
  const coolingCapW = num(rack.coolingCapW, 0);
  const computePts = num(rack.computePts, 0);
  const avgEfficiency = num(rack.avgEfficiency, 0);
  const uptimePct = num(rack.uptimePct, 0);
  const totalCost = num(rack.totalCost, 0);
  const uUsed = num(rack.uUsed, 0);
  const uTotal = num(rack.uTotal, 42);
  const commissioned = Boolean(rack.commissioned);
  const nicCount = readRackNicCount(rack, serversById);

  const powerOk = pduCount >= req.min_pdus_per_rack && powerSupplyW >= powerDrawW;
  const coolingOk = coolingCapW >= heatW;
  const powerLoadRatio = powerSupplyW > 0 ? powerDrawW / powerSupplyW : (powerDrawW > 0 ? 999 : 0);
  const heatRatio = coolingCapW > 0 ? heatW / coolingCapW : (heatW > 0 ? 999 : 0);

  const rackCommissionBlockers = [];
  if (!commissioned) {
    if (serverCount < 1) rackCommissionBlockers.push('Mount at least 1 4U server');
    if (pduCount < 1) rackCommissionBlockers.push('Mount at least 1 2U PDU');
    if (switchCount < 1) rackCommissionBlockers.push('Mount at least 1 ToR switch');
    if (powerDrawW > powerSupplyW) rackCommissionBlockers.push(`Power deficit (${formatWatts(powerDrawW)} > ${formatWatts(powerSupplyW)})`);
    if (heatW > coolingCapW) rackCommissionBlockers.push(`Thermal deficit (${formatWatts(heatW)} > ${formatWatts(coolingCapW)})`);
    if (!rackCommissionBlockers.length) rackCommissionBlockers.push('Ready to commission in 42U Rack stage');
  }

  const clusterBlockers = [];
  if (!commissioned) clusterBlockers.push('Not commissioned');
  if (serverCount < req.min_servers_per_rack) {
    const need = req.min_servers_per_rack - serverCount;
    clusterBlockers.push(`Need ${need} more 4U server${need === 1 ? '' : 's'} (${serverCount}/${req.min_servers_per_rack})`);
  }
  if (switchCount < req.min_switches_per_rack) {
    clusterBlockers.push(`Missing ToR switch (${switchCount}/${req.min_switches_per_rack})`);
  }
  if (pduCount < req.min_pdus_per_rack) {
    clusterBlockers.push(`Missing PDU (${pduCount}/${req.min_pdus_per_rack})`);
  }
  if (powerDrawW > powerSupplyW) {
    clusterBlockers.push(`Power draw ${formatWatts(powerDrawW)} > ${formatWatts(powerSupplyW)}`);
  }
  if (heatW > coolingCapW) {
    clusterBlockers.push(`Heat ${formatWatts(heatW)} > ${formatWatts(coolingCapW)}`);
  }
  if (computePts <= 0) {
    clusterBlockers.push('Zero compute output');
  }

  const portsPerSwitch = Number.isFinite(Number(switchDef?.ports)) ? Number(switchDef.ports) : null;
  const gbpsPerSwitch = Number.isFinite(Number(switchDef?.bandwidth_gbps)) ? Number(switchDef.bandwidth_gbps) : null;
  const gbpsPerNic = Number.isFinite(Number(nicDef?.bandwidth_gbps)) ? Number(nicDef.bandwidth_gbps) : null;

  return {
    rackId: rack.id,
    commissioned,
    clusterId: rack.clusterId ?? rack.cluster_id ?? null,
    uUsed,
    uTotal,
    serverCount,
    serverIds: Array.isArray(rack.serverIds) ? [...rack.serverIds] : [],
    switchCount,
    pduCount,
    nicCount,
    powerDrawW,
    powerSupplyW,
    powerMarginW: powerSupplyW - powerDrawW,
    powerLoadRatio,
    powerLoadDisplay: powerSupplyW > 0 ? `${Math.round(powerLoadRatio * 100)}%` : 'Unavailable',
    powerOk,
    heatW,
    coolingCapW,
    coolingMarginW: coolingCapW - heatW,
    heatRatio,
    heatRatioDisplay: coolingCapW > 0 ? `${Math.round(heatRatio * 100)}%` : 'Unavailable',
    coolingOk,
    computePts,
    avgEfficiency,
    avgEfficiencyDisplay: formatPct(avgEfficiency),
    uptimePct,
    totalCost,
    catalogSwitchPorts: portsPerSwitch !== null ? switchCount * portsPerSwitch : null,
    catalogSwitchBandwidthGbps: gbpsPerSwitch !== null ? switchCount * gbpsPerSwitch : null,
    catalogNicBandwidthGbps: gbpsPerNic !== null ? nicCount * gbpsPerNic : null,
    readyForCluster: clusterBlockers.length === 0,
    clusterBlockers,
    rackCommissionBlockers
  };
}

/**
 * Evaluates every authoritative cluster commissioning check from `commissionFirstCluster()`
 * and `catalog.first_cluster_requirements` strictly on live engine data.
 */
export function evaluateClusterGates(cluster, memberRacks, requirements) {
  const req = {
    min_racks: num(requirements?.min_racks, 2),
    min_servers_per_rack: num(requirements?.min_servers_per_rack, 2),
    min_switches_per_rack: num(requirements?.min_switches_per_rack, 1),
    min_pdus_per_rack: num(requirements?.min_pdus_per_rack, 1),
    require_interconnect: requirements?.require_interconnect !== false
  };

  const count = memberRacks.length;
  const commCount = memberRacks.filter(r => r.commissioned).length;
  const uncommIds = memberRacks.filter(r => !r.commissioned).map(r => r.rackId);
  const shortServerRacks = memberRacks.filter(r => r.serverCount < req.min_servers_per_rack);
  const shortSwitchRacks = memberRacks.filter(r => r.switchCount < req.min_switches_per_rack);
  const badPowerRacks = memberRacks.filter(r => !r.powerOk);
  const badCoolingRacks = memberRacks.filter(r => !r.coolingOk);
  const minServers = count ? Math.min(...memberRacks.map(r => r.serverCount)) : 0;
  const minSwitches = count ? Math.min(...memberRacks.map(r => r.switchCount)) : 0;
  const minPdus = count ? Math.min(...memberRacks.map(r => r.pduCount)) : 0;
  const totalCompute = memberRacks.reduce((s, r) => s + r.computePts, 0);
  const totalPowerDraw = memberRacks.reduce((s, r) => s + r.powerDrawW, 0);
  const totalPowerSupply = memberRacks.reduce((s, r) => s + r.powerSupplyW, 0);
  const totalHeat = memberRacks.reduce((s, r) => s + r.heatW, 0);
  const totalCooling = memberRacks.reduce((s, r) => s + r.coolingCapW, 0);
  const connected = Boolean(cluster?.connected);

  const gates = [
    {
      key: 'min_racks',
      label: 'Seated 42U Racks',
      requirementText: `>= ${req.min_racks} racks`,
      actualText: `${count}`,
      met: count >= req.min_racks,
      marginText: count >= req.min_racks
        ? (count > req.min_racks ? `+${count - req.min_racks} extra` : 'Met')
        : `Seat +${req.min_racks - count} rack${req.min_racks - count === 1 ? '' : 's'}`,
      failCode: 'CLUSTER_TOO_SMALL',
      offendingRackIds: []
    },
    {
      key: 'commissioned_racks',
      label: 'Rack Commission Status',
      requirementText: `All seated racks commissioned (>= ${req.min_racks})`,
      actualText: count ? `${commCount}/${count} commissioned` : '0',
      met: count >= req.min_racks && uncommIds.length === 0,
      marginText: uncommIds.length
        ? `Uncommissioned: ${uncommIds.join(', ')}`
        : (count >= req.min_racks ? 'Met' : `Need ${req.min_racks - commCount} more`),
      failCode: count < req.min_racks ? 'CLUSTER_TOO_SMALL' : 'RACK_NOT_COMMISSIONED',
      offendingRackIds: uncommIds
    },
    {
      key: 'min_servers_per_rack',
      label: 'Servers / Rack',
      requirementText: `>= ${req.min_servers_per_rack} per rack`,
      actualText: count ? `min ${minServers}/rack` : '0',
      met: count > 0 && shortServerRacks.length === 0,
      marginText: shortServerRacks.length
        ? shortServerRacks.map(r => `${r.rackId} (${r.serverCount}/${req.min_servers_per_rack})`).join(', ')
        : (count ? 'Met' : `Need >= ${req.min_servers_per_rack}/rack`),
      failCode: 'INSUFFICIENT_SERVERS',
      offendingRackIds: shortServerRacks.map(r => r.rackId)
    },
    {
      key: 'min_switches_per_rack',
      label: 'ToR Optical Switches',
      requirementText: `>= ${req.min_switches_per_rack} per rack`,
      actualText: count ? `min ${minSwitches}/rack` : '0',
      met: count > 0 && shortSwitchRacks.length === 0,
      marginText: shortSwitchRacks.length
        ? `Missing on ${shortSwitchRacks.map(r => r.rackId).join(', ')}`
        : (count ? 'Met' : `Need >= ${req.min_switches_per_rack}/rack`),
      failCode: 'MISSING_SWITCH',
      offendingRackIds: shortSwitchRacks.map(r => r.rackId)
    },
    {
      key: 'power_balance',
      label: 'PDU & Power Headroom',
      requirementText: `>= ${req.min_pdus_per_rack} PDU/rack & draw <= supply`,
      actualText: count ? `${formatWatts(totalPowerDraw)} / ${formatWatts(totalPowerSupply)}` : '0 W',
      met: count > 0 && badPowerRacks.length === 0,
      marginText: badPowerRacks.length
        ? `Check ${badPowerRacks.map(r => r.rackId).join(', ')}`
        : (count ? `+${formatWatts(totalPowerSupply - totalPowerDraw)} margin (min ${minPdus} PDU)` : 'Seat powered racks'),
      failCode: minPdus < req.min_pdus_per_rack ? 'MISSING_PDU' : 'INSUFFICIENT_POWER',
      offendingRackIds: badPowerRacks.map(r => r.rackId)
    },
    {
      key: 'cooling_balance',
      label: 'Thermal Headroom',
      requirementText: 'Heat <= cooling capacity',
      actualText: count ? `${formatWatts(totalHeat)} / ${formatWatts(totalCooling)}` : '0 W',
      met: count > 0 && badCoolingRacks.length === 0,
      marginText: badCoolingRacks.length
        ? `Thermal deficit on ${badCoolingRacks.map(r => r.rackId).join(', ')}`
        : (count ? `+${formatWatts(totalCooling - totalHeat)} margin (${Math.round((totalHeat / Math.max(1, totalCooling)) * 100)}%)` : 'Seat cooled racks'),
      failCode: 'INSUFFICIENT_COOLING',
      offendingRackIds: badCoolingRacks.map(r => r.rackId)
    },
    {
      key: 'require_interconnect',
      label: 'Optical ToR Interconnect',
      requirementText: req.require_interconnect ? 'Linked' : 'Optional',
      actualText: connected ? 'Linked' : 'Unlinked',
      met: !req.require_interconnect || connected,
      marginText: connected ? 'Active (cluster.connected)' : 'Review & Enable Interconnect',
      failCode: 'CLUSTER_NOT_CONNECTED',
      offendingRackIds: []
    },
    {
      key: 'compute_output',
      label: 'Cluster Compute Output',
      requirementText: '> 0 pts',
      actualText: `${totalCompute.toLocaleString('en-US')} pts`,
      met: totalCompute > 0,
      marginText: totalCompute > 0 ? 'Active compute' : 'No compute seated',
      failCode: 'EMPTY_PROP_CLUSTER',
      offendingRackIds: []
    }
  ];

  // Match verbatim commissionFirstCluster() failure priority order exactly!
  let blockReason = null;
  if (!cluster?.exists) {
    blockReason = 'NO_CLUSTER';
  } else if (count < req.min_racks) {
    blockReason = 'CLUSTER_TOO_SMALL';
  } else if (req.require_interconnect && !connected) {
    blockReason = 'CLUSTER_NOT_CONNECTED';
  } else if (uncommIds.length > 0) {
    blockReason = 'RACK_NOT_COMMISSIONED';
  } else if (shortServerRacks.length > 0) {
    blockReason = 'INSUFFICIENT_SERVERS';
  } else if (shortSwitchRacks.length > 0) {
    blockReason = 'MISSING_SWITCH';
  } else if (badPowerRacks.length > 0) {
    blockReason = minPdus < req.min_pdus_per_rack ? 'MISSING_PDU' : 'INSUFFICIENT_POWER';
  } else if (badCoolingRacks.length > 0) {
    blockReason = 'INSUFFICIENT_COOLING';
  } else if (totalCompute <= 0) {
    blockReason = 'EMPTY_PROP_CLUSTER';
  }

  const metCount = gates.filter(g => g.met).length;
  return {
    metCount,
    totalCount: gates.length,
    allMet: blockReason === null && metCount === gates.length,
    blockReason,
    blockMessage: blockReason ? (CLUSTER_BLOCK_REASONS[blockReason] || blockReason) : null,
    gates
  };
}

/**
 * Pure read-only Cluster Row Topology, Readiness & Connectivity Workspace projection.
 */
export function buildClusterWorkspace(state, {
  clusterId = null,
  catalog = null,
  canSetConnected = false,
  canCommitCluster = false,
  canExpandCluster = false,
  canRepairLegacy = false,
  canInstallRack = false,
  canRemoveRack = false,
  canNavigate = true
} = {}) {
  const fleet = state?.fleet || { servers: [], racks: [], clusters: [] };
  const fleetServers = Array.isArray(fleet.servers) ? fleet.servers : [];
  const fleetRacks = Array.isArray(fleet.racks) ? fleet.racks : [];
  const fleetClusters = Array.isArray(fleet.clusters) ? fleet.clusters : [];
  const assemblies = Array.isArray(state?.assemblies) ? state.assemblies : [];
  const clusterAsm = assemblies.find(a => a && a.kind === 'cluster_row') || null;

  const req = {
    min_racks: num(state?.firstClusterRequirements?.min_racks, 2),
    min_servers_per_rack: num(state?.firstClusterRequirements?.min_servers_per_rack, 2),
    min_switches_per_rack: num(state?.firstClusterRequirements?.min_switches_per_rack, 1),
    min_pdus_per_rack: num(state?.firstClusterRequirements?.min_pdus_per_rack, 1),
    require_interconnect: state?.firstClusterRequirements?.require_interconnect !== false
  };

  const targetCluster = (clusterId && fleetClusters.find(c => c.id === clusterId))
    || (state?.activeClusterId && fleetClusters.find(c => c.id === state.activeClusterId))
    || fleetClusters[0]
    || null;

  const cluster = {
    id: targetCluster?.id || clusterAsm?.id || 'cluster_01',
    exists: Boolean(targetCluster),
    rackIds: Array.isArray(targetCluster?.rackIds) ? [...targetCluster.rackIds] : [],
    connected: Boolean(targetCluster?.connected),
    commissioned: Boolean(targetCluster?.commissioned),
    hallTier: num(targetCluster?.hallTier ?? targetCluster?.hall_tier ?? clusterAsm?.hallTier, 1),
    score: num(targetCluster?.score, 0)
  };

  const serversById = new Map(fleetServers.map(s => [s.id, s]));
  const switchDef = getCatalogItemDef(catalog, 'switch_tor_1u');
  const nicDef = getCatalogItemDef(catalog, 'nic_opt_200');
  const evaluatedRacks = fleetRacks.map(r => evaluateRackRequirements(r, req, serversById, switchDef, nicDef));
  const evalById = new Map(evaluatedRacks.map(r => [r.rackId, r]));

  const memberRacks = cluster.rackIds.map(rid => evalById.get(rid)).filter(Boolean);
  const memberSet = new Set(cluster.rackIds);

  // Build bays strictly from cluster_row assembly slots (or deterministic bay-1..bay-4 if absent)
  const rawSlots = Array.isArray(clusterAsm?.slots) && clusterAsm.slots.length
    ? clusterAsm.slots
    : Array.from({ length: Math.max(4, cluster.rackIds.length + 1) }, (_, idx) => ({
      slotId: `bay-${idx + 1}`,
      label: `Cluster Bay ${idx + 1} (42U EIA-310 Rack)`,
      occupied: Boolean(cluster.rackIds[idx]),
      installedPart: cluster.rackIds[idx] ? { partId: cluster.rackIds[idx] } : null
    }));

  const bays = rawSlots.map((slot, idx) => {
    const rid = slot.installedPart?.partId || cluster.rackIds[idx] || null;
    const rackInfo = rid ? evalById.get(rid) || null : null;
    const occupied = Boolean(slot.occupied && rackInfo);
    return {
      slotId: slot.slotId || `bay-${idx + 1}`,
      bayNumber: idx + 1,
      label: slot.label || `Cluster Bay ${idx + 1}`,
      occupied,
      rackId: occupied ? rackInfo.rackId : null,
      rack: occupied ? {
        ...rackInfo,
        interconnectActive: Boolean(cluster.connected && rackInfo.switchCount >= req.min_switches_per_rack),
        canInspectRack: Boolean(canNavigate),
        canRemove: Boolean(canRemoveRack && !cluster.commissioned)
      } : null
    };
  });

  const nextOpenBay = bays.find(b => !b.occupied) || null;
  const openBayCount = bays.filter(b => !b.occupied).length;

  // Partition non-member fleet racks cleanly
  const readyToSeat = [];
  const inProgress = [];
  const otherClusters = [];
  for (const r of evaluatedRacks) {
    if (memberSet.has(r.rackId)) continue;
    if (r.clusterId && r.clusterId !== cluster.id) {
      otherClusters.push({ ...r, canInspectRack: Boolean(canNavigate) });
    } else if (r.commissioned) {
      readyToSeat.push({
        ...r,
        canSeat: Boolean(canInstallRack && !cluster.commissioned && nextOpenBay),
        canExpand: Boolean(canExpandCluster && cluster.commissioned && r.readyForCluster && nextOpenBay),
        targetBayId: nextOpenBay?.slotId || null,
        canInspectRack: Boolean(canNavigate)
      });
    } else {
      inProgress.push({
        ...r,
        canInspectRack: Boolean(canNavigate)
      });
    }
  }

  // Aggregate real metrics over seated cluster members
  const totalServerCount = memberRacks.reduce((s, r) => s + r.serverCount, 0);
  const totalSwitchCount = memberRacks.reduce((s, r) => s + r.switchCount, 0);
  const totalPduCount = memberRacks.reduce((s, r) => s + r.pduCount, 0);
  const totalNicCount = memberRacks.reduce((s, r) => s + r.nicCount, 0);
  const totalPowerDrawW = memberRacks.reduce((s, r) => s + r.powerDrawW, 0);
  const totalPowerSupplyW = memberRacks.reduce((s, r) => s + r.powerSupplyW, 0);
  const totalHeatW = memberRacks.reduce((s, r) => s + r.heatW, 0);
  const totalCoolingCapW = memberRacks.reduce((s, r) => s + r.coolingCapW, 0);
  const totalComputePts = memberRacks.reduce((s, r) => s + r.computePts, 0);
  const totalCost = memberRacks.reduce((s, r) => s + r.totalCost, 0);
  const avgEfficiency = memberRacks.length
    ? Number((memberRacks.reduce((s, r) => s + r.avgEfficiency, 0) / memberRacks.length).toFixed(4))
    : 0;
  const powerLoadRatio = totalPowerSupplyW > 0 ? totalPowerDrawW / totalPowerSupplyW : 0;
  const heatRatio = totalCoolingCapW > 0 ? totalHeatW / totalCoolingCapW : 0;

  const portsPerSwitch = Number.isFinite(Number(switchDef?.ports)) ? Number(switchDef.ports) : null;
  const gbpsPerSwitch = Number.isFinite(Number(switchDef?.bandwidth_gbps)) ? Number(switchDef.bandwidth_gbps) : null;
  const gbpsPerNic = Number.isFinite(Number(nicDef?.bandwidth_gbps)) ? Number(nicDef.bandwidth_gbps) : null;

  const totals = {
    rackCount: memberRacks.length,
    minRacks: req.min_racks,
    commissionedRackCount: memberRacks.filter(r => r.commissioned).length,
    serverCount: totalServerCount,
    switchCount: totalSwitchCount,
    pduCount: totalPduCount,
    nicCount: totalNicCount,
    powerDrawW: totalPowerDrawW,
    powerSupplyW: totalPowerSupplyW,
    powerHeadroomW: totalPowerSupplyW - totalPowerDrawW,
    powerLoadRatio: Math.max(0, Math.min(1, powerLoadRatio)),
    powerDisplay: totalPowerSupplyW > 0
      ? `${formatWatts(totalPowerDrawW)} / ${formatWatts(totalPowerSupplyW)}`
      : `${formatWatts(totalPowerDrawW)} / 0 W`,
    heatW: totalHeatW,
    coolingCapW: totalCoolingCapW,
    coolingHeadroomW: totalCoolingCapW - totalHeatW,
    heatRatio: Math.max(0, Math.min(1, heatRatio)),
    coolingDisplay: totalCoolingCapW > 0
      ? `${formatWatts(totalHeatW)} / ${formatWatts(totalCoolingCapW)}`
      : `${formatWatts(totalHeatW)} / 0 W`,
    heatPctDisplay: totalCoolingCapW > 0 ? `${Math.round(heatRatio * 100)}%` : '0%',
    computePts: totalComputePts,
    computeDisplay: `${totalComputePts.toLocaleString('en-US')} pts`,
    avgEfficiency,
    avgEfficiencyDisplay: formatPct(avgEfficiency),
    totalCost,
    rivalScore: cluster.score,
    rivalScoreDisplay: cluster.commissioned ? `${cluster.score.toLocaleString('en-US')} pts` : 'Not commissioned',
    catalogSwitchPorts: portsPerSwitch !== null ? totalSwitchCount * portsPerSwitch : null,
    catalogSwitchPortsDisplay: portsPerSwitch !== null
      ? `${(totalSwitchCount * portsPerSwitch).toLocaleString('en-US')} ports (${portsPerSwitch}/switch)`
      : 'Unavailable',
    catalogSwitchBandwidthGbps: gbpsPerSwitch !== null ? totalSwitchCount * gbpsPerSwitch : null,
    catalogSwitchBandwidthDisplay: gbpsPerSwitch !== null
      ? `${((totalSwitchCount * gbpsPerSwitch) / 1000).toFixed(1)} Tbps (${gbpsPerSwitch.toLocaleString('en-US')} Gbps/switch)`
      : 'Unavailable',
    catalogNicBandwidthGbps: gbpsPerNic !== null ? totalNicCount * gbpsPerNic : null
  };

  const gateEval = evaluateClusterGates(cluster, memberRacks, req);

  // Evaluate authoritative engine.setClusterConnected() control state
  const allSeatedHaveSwitch = memberRacks.length > 0 && memberRacks.every(r => r.switchCount >= req.min_switches_per_rack);
  let interconnectBlockReason = null;
  if (!cluster.exists) interconnectBlockReason = 'NO_CLUSTER';
  else if (cluster.commissioned) interconnectBlockReason = 'CLUSTER_COMMISSIONED';
  else if (memberRacks.length < req.min_racks) interconnectBlockReason = 'CLUSTER_TOO_SMALL';
  else if (!allSeatedHaveSwitch) interconnectBlockReason = 'MISSING_SWITCH';

  const canEnableLink = Boolean(canSetConnected && !cluster.commissioned && !cluster.connected && !interconnectBlockReason);
  const canDisableLink = Boolean(canSetConnected && cluster.exists && !cluster.commissioned && cluster.connected);
  const interconnectMode = !canSetConnected
    ? 'unavailable'
    : cluster.commissioned
      ? 'locked_commissioned'
      : canDisableLink
        ? 'ready_disable'
        : canEnableLink
          ? 'ready_enable'
          : cluster.exists
            ? 'blocked_verify'
            : 'blocked_no_cluster';

  const interconnectControl = {
    supported: Boolean(canSetConnected),
    connected: cluster.connected,
    locked: cluster.commissioned,
    canEnable: canEnableLink,
    canDisable: canDisableLink,
    blockReason: interconnectBlockReason,
    blockMessage: interconnectBlockReason ? (CLUSTER_BLOCK_REASONS[interconnectBlockReason] || interconnectBlockReason) : null,
    mode: interconnectMode
  };

  // Evaluate authoritative engine.commitAssembly({ assemblyId: cluster.id }) control state
  const canCommission = Boolean(canCommitCluster && cluster.exists && !cluster.commissioned && gateEval.allMet);
  const commissionMode = !canCommitCluster
    ? 'unavailable'
    : cluster.commissioned
      ? 'completed'
      : canCommission
        ? 'ready_review'
        : cluster.exists
          ? 'blocked_verify'
          : 'blocked_no_cluster';

  const commissionControl = {
    supported: Boolean(canCommitCluster),
    commissioned: cluster.commissioned,
    canCommission,
    blockReason: cluster.commissioned ? 'CLUSTER_COMMISSIONED' : gateEval.blockReason,
    blockMessage: cluster.commissioned ? CLUSTER_BLOCK_REASONS.CLUSTER_COMMISSIONED : gateEval.blockMessage,
    mode: commissionMode,
    summaryText: `${totals.rackCount} racks · ${totals.serverCount} servers · ${totals.computeDisplay} · Power ${totals.powerDisplay} · Heat ${totals.coolingDisplay} · Optical Link ${cluster.connected ? 'Active' : 'Unlinked'}`
  };

  // Actionable non-mutating navigation steps to resolve unmet cluster requirements
  const fixActions = [];
  if (canNavigate && !cluster.commissioned) {
    // 1. Seated racks failing cluster spec (e.g., 1-server commissioned rack dead-end!)
    for (const r of memberRacks) {
      if (!r.readyForCluster) {
        fixActions.push({
          id: `fix-seated-${r.rackId}`,
          tone: 'warn',
          label: `Fix ${r.rackId} (${r.clusterBlockers[0]})`,
          detail: r.commissioned
            ? `Open ${r.rackId} in 42U Rack stage (unmount a part to unlock edits, mount a 2nd 4U server, and re-commission) or remove it from the bay.`
            : `Open ${r.rackId} in 42U Rack stage to resolve unmet cluster requirements.`,
          action: { type: 'select_assembly', assemblyId: r.rackId }
        });
      }
    }
    // 2. Ready unclustered racks waiting in Rack Pool
    if (memberRacks.length < req.min_racks && readyToSeat.length > 0 && nextOpenBay) {
      const candidate = readyToSeat.find(r => r.readyForCluster) || readyToSeat[0];
      if (!candidate.readyForCluster) {
        fixActions.push({
          id: `fix-pool-${candidate.rackId}`,
          tone: 'warn',
          label: `Upgrade ${candidate.rackId} (${candidate.clusterBlockers[0]})`,
          detail: `${candidate.rackId} is commissioned for single-rack use but needs ${req.min_servers_per_rack} servers for First Cluster.`,
          action: { type: 'select_assembly', assemblyId: candidate.rackId }
        });
      } else if (canInstallRack) {
        fixActions.push({
          id: `seat-pool-${candidate.rackId}`,
          tone: 'ok',
          label: `Seat ${candidate.rackId} → ${nextOpenBay.slotId}`,
          detail: `${candidate.rackId} meets all cluster gates (${candidate.serverCount} srv · ${candidate.computePts} pts).`,
          action: { type: 'install_rack', assemblyId: cluster.id, slotId: nextOpenBay.slotId, partId: candidate.rackId }
        });
      }
    }
    // 3. Building / uncommissioned racks
    if (memberRacks.length + readyToSeat.filter(r => r.readyForCluster).length < req.min_racks) {
      if (inProgress.length > 0) {
        const wip = inProgress[0];
        fixActions.push({
          id: `open-wip-${wip.rackId}`,
          tone: 'info',
          label: `Finish ${wip.rackId} [BUILDING]`,
          detail: wip.rackCommissionBlockers[0] || 'Finish building and commission this 42U rack.',
          action: { type: 'select_assembly', assemblyId: wip.rackId }
        });
      } else {
        const unmountedServers = fleetServers.filter(s => !s.mountedRackId);
        const readySrv = unmountedServers.find(s => s.commissioned);
        const wipSrv = unmountedServers.find(s => !s.commissioned);
        if (readySrv) {
          fixActions.push({
            id: 'start-next-rack',
            tone: 'info',
            label: '+ Start Next 42U Rack',
            detail: `${readySrv.id} is ready in the Rack Pool — open a fresh 42U rack cabinet.`,
            action: { type: 'select_assembly', assemblyId: 'bench-new-rack' }
          });
        } else if (wipSrv) {
          fixActions.push({
            id: `resume-srv-${wipSrv.id}`,
            tone: 'info',
            label: `Resume ${wipSrv.id}`,
            detail: 'Complete and commission this 4U server before mounting it into a rack.',
            action: { type: 'select_assembly', assemblyId: wipSrv.id }
          });
        } else {
          fixActions.push({
            id: 'build-next-server',
            tone: 'info',
            label: '+ Build 4U GPU Server',
            detail: `Build 4U servers (${req.min_servers_per_rack}/rack) to commission another 42U rack.`,
            action: { type: 'select_assembly', assemblyId: 'bench-new-chassis' }
          });
        }
      }
    }
  } else if (cluster.commissioned) {
    const contracts = Array.isArray(state?.contracts) ? state.contracts : [];
    const eligibleContract = contracts.find(c => c.eligible);
    if (eligibleContract) {
      fixActions.push({
        id: `review-contract-${eligibleContract.contractId}`,
        tone: 'ok',
        label: `Review Ready Contract · ${eligibleContract.contractId}`,
        detail: `${eligibleContract.title} (${eligibleContract.rewardDisplay}) is eligible on the Challenge Board.`,
        action: { type: 'open_challenges', contractId: eligibleContract.contractId }
      });
    }
    const readyExpand = readyToSeat.find(r => r.canExpand) || null;
    if (readyExpand) {
      fixActions.push({
        id: `expand-cluster-${readyExpand.rackId}`,
        tone: 'ok',
        label: `Review Expand +${readyExpand.rackId}`,
        detail: `${readyExpand.rackId} meets cluster specs (${readyExpand.serverCount} srv · ${readyExpand.computePts} pts). Confirm additive expansion into ${cluster.id}.`,
        action: { type: 'review_expand_cluster', clusterId: cluster.id, rackId: readyExpand.rackId }
      });
    } else if (canNavigate) {
      const shortPool = readyToSeat.find(r => !r.readyForCluster) || null;
      if (shortPool) {
        fixActions.push({
          id: `upgrade-pool-${shortPool.rackId}`,
          tone: 'warn',
          label: `Upgrade ${shortPool.rackId} (${shortPool.clusterBlockers[0]})`,
          detail: `${shortPool.rackId} needs ${req.min_servers_per_rack} servers before it can expand ${cluster.id}.`,
          action: { type: 'select_assembly', assemblyId: shortPool.rackId }
        });
      } else if (inProgress.length > 0) {
        const wip = inProgress[0];
        fixActions.push({
          id: `open-wip-${wip.rackId}`,
          tone: 'info',
          label: `Finish ${wip.rackId} [BUILDING]`,
          detail: wip.rackCommissionBlockers[0] || `Complete and commission ${wip.rackId} to expand ${cluster.id}.`,
          action: { type: 'select_assembly', assemblyId: wip.rackId }
        });
      } else {
        const nextContract = contracts.find(c => c.status === 'available') || contracts.find(c => c.status !== 'completed') || null;
        const nextTier = (Array.isArray(state?.hallRaceTiers) ? state.hallRaceTiers : []).find(t => memberRacks.length < num(t?.racks_required, 0)) || null;
        const neededRacks = Math.max(
          num(nextContract?.gates?.min_commissioned_racks, 0),
          num(nextTier?.racks_required, 0)
        );
        if (memberRacks.length < neededRacks) {
          const unmountedServers = fleetServers.filter(s => !s.mountedRackId);
          const readySrv = unmountedServers.find(s => s.commissioned);
          const wipSrv = unmountedServers.find(s => !s.commissioned);
          if (readySrv) {
            fixActions.push({
              id: 'start-expansion-rack',
              tone: 'info',
              label: '+ Start Next 42U Rack',
              detail: `${readySrv.id} is ready in the pool — build rack_${String(fleetRacks.length + 1).padStart(2, '0')} to expand ${cluster.id} (${memberRacks.length}/${neededRacks} racks).`,
              action: { type: 'select_assembly', assemblyId: 'bench-new-rack' }
            });
          } else if (wipSrv) {
            fixActions.push({
              id: `resume-srv-${wipSrv.id}`,
              tone: 'info',
              label: `Resume ${wipSrv.id}`,
              detail: `Commission ${wipSrv.id} on the 4U bench before mounting it in the next rack.`,
              action: { type: 'select_assembly', assemblyId: wipSrv.id }
            });
          } else {
            fixActions.push({
              id: 'build-expansion-server',
              tone: 'info',
              label: '+ Build 4U GPU Server',
              detail: `Build ${req.min_servers_per_rack} commissioned 4U servers and a 42U rack to expand ${cluster.id} toward ${nextContract?.contractId || nextTier?.name || 'the next Hall tier'} (${memberRacks.length}/${neededRacks} racks).`,
              action: { type: 'select_assembly', assemblyId: 'bench-new-chassis' }
            });
          }
        }
      }
    }
  }

  const eligibleExpansionRacks = readyToSeat.filter(r => r.canExpand);
  const blockedExpansionRacks = cluster.commissioned ? readyToSeat.filter(r => !r.readyForCluster) : [];
  const nextHallTier = (Array.isArray(state?.hallRaceTiers) ? state.hallRaceTiers : [])
    .find(t => memberRacks.length < num(t?.racks_required, 0)) || null;
  const expansionControl = {
    supported: Boolean(canExpandCluster),
    canExpand: Boolean(canExpandCluster && cluster.commissioned && eligibleExpansionRacks.length > 0 && nextOpenBay),
    eligibleRackIds: eligibleExpansionRacks.map(r => r.rackId),
    nextRack: eligibleExpansionRacks[0] || null,
    blockedRackIds: blockedExpansionRacks.map(r => r.rackId),
    nextHallTier: nextHallTier ? {
      tier: num(nextHallTier.tier, 2),
      name: nextHallTier.name || `Tier ${num(nextHallTier.tier, 2)}`,
      racksRequired: num(nextHallTier.racks_required, 4),
      racksRemaining: Math.max(0, num(nextHallTier.racks_required, 4) - memberRacks.length)
    } : null
  };

  const clusterLegacyMembers = (Array.isArray(state?.legacyMaintenance?.members) ? state.legacyMaintenance.members : [])
    .filter(m => m && m.clusterId === cluster.id);
  const legacyRepairControl = {
    supported: Boolean(canRepairLegacy),
    hasIncompleteMembers: clusterLegacyMembers.length > 0,
    canDecommissionForRepair: Boolean(canRepairLegacy && cluster.commissioned && clusterLegacyMembers.length > 0),
    members: clusterLegacyMembers
  };
  if (legacyRepairControl.canDecommissionForRepair) {
    const m0 = clusterLegacyMembers[0];
    fixActions.unshift({
      id: `legacy-repair-${cluster.id}`,
      tone: 'warn',
      label: `Review Legacy Repair (${m0.serverId} in ${m0.rackId})`,
      detail: `${m0.serverId} is an uncommissioned legacy server (${m0.computePts} pts) locked inside ${cluster.id}. Opt-in reversible maintenance unlocks ${cluster.id} so you can unmount, finish & commission ${m0.serverId}, then re-commission.`,
      action: { type: 'review_legacy_repair', clusterId: cluster.id }
    });
  } else if (!cluster.commissioned && clusterLegacyMembers.length > 0 && canNavigate) {
    const m0 = clusterLegacyMembers[0];
    fixActions.unshift({
      id: `legacy-unmount-${m0.rackId}`,
      tone: 'warn',
      label: `Open ${m0.rackId} to Unmount ${m0.serverId}`,
      detail: `${cluster.id} is unlocked for maintenance. Open ${m0.rackId}, remove ${m0.serverId} from ${m0.slotId}, finish & commission it on the 4U bench, remount, then re-commission.`,
      action: { type: 'select_assembly', assemblyId: m0.rackId }
    });
  }

  return {
    version: TECH_RACE_CLUSTER_VERSION,
    cluster: {
      ...cluster,
      rackCount: memberRacks.length,
      openBayCount,
      totalBays: bays.length,
      nextOpenBayId: nextOpenBay?.slotId || null
    },
    requirements: req,
    totals,
    bays,
    memberRacks,
    rackPool: {
      readyToSeat,
      inProgress,
      otherClusters
    },
    gateEval,
    interconnectControl,
    commissionControl,
    expansionControl,
    legacyRepairControl,
    fixActions,
    unavailableFields: UNAVAILABLE_TOPOLOGY_FIELDS,
    dataSourceNote: CLUSTER_DATA_SOURCE_NOTE,
    engineLimitsNote: CLUSTER_ENGINE_LIMITS_NOTE
  };
}
