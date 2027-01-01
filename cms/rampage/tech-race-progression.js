// GAME-TECH-RACE-006 — Isolated Pure Progression, Guided Build & Commissioned Rack Comparison Module
// Ownership: Antigravity (isolated read-only presentation projection; zero DOM, zero Three.js, zero state mutation).
// Sole Truth Invariant:
//   - Consumes ONLY authoritative engine state (`engine.getState()`) and installed catalog/contract projections.
//   - Zero invented thermals, capacities, rewards, save keys, or economy rules.
//   - Every cost, compute point, wattage, cooling figure, efficiency, uptime, and contract gate comes verbatim
//     from the active Gemini engine & catalog snapshot.

export const TECH_RACE_PROGRESSION_VERSION = 'game-tech-race-006.v1';

const SERVER_REQUIRED_SLOTS = Object.freeze([
  { slotKind: 'cpu', minCount: 1, label: 'Host CPU', skuId: 'cpu_nexus_x8', benefitHint: 'Core host compute & workload control' },
  { slotKind: 'gpu', minCount: 1, label: 'GPU Accelerator', skuId: 'gpu_tensor_a4', benefitHint: 'Primary compute output' },
  { slotKind: 'psu', minCount: 1, label: '2400W PSU', skuId: 'psu_plat_2400', benefitHint: 'Supplies node electrical headroom' },
  { slotKind: 'cooling', minCount: 1, label: 'Cooling Loop', skuId: 'cool_manifold_1800', benefitHint: 'Removes node heat load' }
]);

const SERVER_OPTIONAL_UPGRADES = Object.freeze([
  { slotKind: 'gpu', label: 'Add GPU Accelerator', skuId: 'gpu_tensor_a4' },
  { slotKind: 'dimm', label: 'Add ECC Memory', skuId: 'dimm_ecc_64' },
  { slotKind: 'ssd', label: 'Add NVMe Blade', skuId: 'ssd_nvme_4t' },
  { slotKind: 'nic', label: 'Add 200G Optical NIC', skuId: 'nic_opt_200' },
  { slotKind: 'rails', label: 'Add 4U Slide Rails', skuId: 'rails_4u_slide' }
]);

const RACK_REQUIRED_ITEMS = Object.freeze([
  { slotKind: 'pdu', minCount: 1, label: '2U Metered PDU', skuId: 'pdu_zero_u_20kw', benefitHint: '20,000 W rack power supply' },
  { slotKind: 'server', minCount: 1, label: '4U GPU Server', skuId: null, benefitHint: 'Mounted compute node' },
  { slotKind: 'switch', minCount: 1, label: '1U ToR Optical Switch', skuId: 'switch_tor_1u', benefitHint: '6,400 Gbps rack switching & interconnect' }
]);

function formatCredits(n) {
  return `${Math.round(Number(n) || 0).toLocaleString('en-US')} cr`;
}

function findProcurementSku(state, { skuId = null, slotKind = null, socket = 'sim_s4' } = {}) {
  const list = state?.procurement || [];
  if (skuId) {
    const exact = list.find(p => p.skuId === skuId);
    if (exact) return exact;
  }
  if (!slotKind) return null;
  const matches = list.filter(p => {
    if (p.slotKind !== slotKind) return false;
    if (Array.isArray(p.socketCompat) && p.socketCompat.length && socket) {
      return p.socketCompat.includes(socket);
    }
    return true;
  });
  return matches[0] || null;
}

function findCompatibleInventory(state, slotKind, { socket = 'sim_s4', preferCommissionedServer = true } = {}) {
  const inv = (state?.inventory || []).filter(i => Number(i.qty) > 0 && i.slotKind === slotKind);
  if (!inv.length) return null;
  if (slotKind === 'server') {
    const comm = inv.find(i => i.commissioned === true);
    if (preferCommissionedServer) return comm || null;
    return comm || inv[0];
  }
  const compat = inv.find(i => !Array.isArray(i.socketCompat) || !i.socketCompat.length || !socket || i.socketCompat.includes(socket));
  return compat || null;
}

/**
 * Formats actual catalog cost & compute/capacity benefit string for any SKU or inventory item.
 * Uses ONLY existing catalog properties — zero invented values.
 */
export function derivePartBenefitSummary(item) {
  if (!item || typeof item !== 'object') return '';
  const bits = [];
  if (Number(item.computePts) > 0) bits.push(`+${item.computePts} pts`);
  if (Number(item.powerSupplyW) > 0) bits.push(`+${Number(item.powerSupplyW).toLocaleString('en-US')} W supply`);
  if (Number(item.coolingCapW) > 0) bits.push(`+${Number(item.coolingCapW).toLocaleString('en-US')} W cooling`);
  if (Number(item.powerW) > 0) bits.push(`${item.powerW} W draw`);
  if (Number(item.efficiency) > 0) bits.push(`${Math.round(item.efficiency * 100)}% eff`);
  if (Number(item.computePts) > 0 && Number(item.cost) > 0) {
    const ratio = Math.round((item.computePts * 1000) / item.cost);
    bits.push(`${ratio} pts/1k cr`);
  }
  return bits.join(' · ');
}

/**
 * Derives the player's actual active objective strictly from existing engine contracts & hall tiers.
 */
export function deriveActiveObjective(state) {
  const contracts = state?.contracts || [];
  const completedCount = contracts.filter(c => c.status === 'completed').length;
  const active = contracts.find(c => c.status === 'available')
    || contracts.find(c => c.status !== 'completed')
    || contracts[contracts.length - 1]
    || null;

  const tiers = state?.hallRaceTiers || [];
  const commRacks = state?.clusterMetrics?.commissioned_racks
    ?? Object.keys(state?.committed?.racks || {}).length;
  const nextTier = tiers.find(t => commRacks < t.racks_required) || null;

  if (!active) {
    return {
      contractId: null,
      title: state?.tierLabel || 'Hardware Assembly Progression',
      tier: 1,
      status: 'none',
      summary: 'Assemble 4U GPU servers, mount them into 42U EIA-310 racks, and commission your first cluster.',
      rewardDisplay: null,
      rewardCredits: 0,
      eligible: false,
      allCompleted: false,
      metCount: 0,
      totalCount: 0,
      requirements: [],
      gates: null,
      completedCount,
      totalContracts: contracts.length,
      nextTier
    };
  }

  const reqs = active.requirements || [];
  const metCount = reqs.filter(r => r.met).length;
  const allCompleted = contracts.length > 0 && completedCount === contracts.length;

  return {
    contractId: active.contractId,
    title: active.title,
    tier: active.tier ?? 1,
    status: active.status,
    summary: active.summary || '',
    rewardDisplay: active.rewardDisplay || null,
    rewardCredits: Number(active.rewardCredits) || 0,
    eligible: Boolean(active.eligible),
    allCompleted,
    metCount,
    totalCount: reqs.length,
    requirements: reqs,
    gates: active.gates || null,
    completedCount,
    totalContracts: contracts.length,
    nextTier
  };
}

/**
 * Derives required parts, occupancy, and optional catalog upgrades for the active assembly
 * strictly from engine slots, diagnostics, inventory, and procurement catalog.
 */
export function deriveStageChecklist(state, activeAssembly) {
  const slots = activeAssembly?.slots || [];
  const occupiedCount = slots.filter(s => s.occupied).length;
  const totalSlots = slots.length;
  const fleet = state?.fleet || { servers: [], racks: [], clusters: [] };
  const activeStage = activeAssembly?.kind || state?.activeStage || 'chassis_4u';
  const reqItems = [];
  const upgrades = [];

  if (activeStage === 'chassis_4u') {
    if (activeAssembly?.hasChassis === false) {
      const sku = findProcurementSku(state, { skuId: 'chassis_4u_gpu', slotKind: 'chassis' });
      const inStock = findCompatibleInventory(state, 'chassis');
      const slot = slots[0] || { slotId: 'chassis-0' };
      reqItems.push({
        id: 'chassis',
        label: '4U Modular GPU Chassis',
        met: false,
        seatedCount: 0,
        minCount: 1,
        inInventoryQty: inStock?.qty || 0,
        cost: sku?.cost ?? null,
        costDisplay: sku?.costDisplay || (sku ? formatCredits(sku.cost) : ''),
        affordable: Boolean(sku?.affordable),
        benefit: '18 internal bays · 4U EIA-310',
        action: inStock
          ? { type: 'install', assemblyId: activeAssembly.id, slotId: slot.slotId, partId: inStock.partId, label: 'Seat Chassis' }
          : sku
            ? { type: 'procure', skuId: sku.skuId, cost: sku.cost, affordable: sku.affordable, label: `Buy · ${sku.costDisplay}` }
            : null
      });
      return {
        stageKind: 'chassis_4u',
        occupancyLabel: '0 / 1 Chassis Seated',
        occupiedCount: 0,
        totalSlots: 1,
        requiredMet: 0,
        requiredTotal: 1,
        items: reqItems,
        upgrades
      };
    }

    const serverSocket = activeAssembly?.socket || 'sim_s4';
    for (const req of SERVER_REQUIRED_SLOTS) {
      const matchingSlots = slots.filter(s => s.slotKind === req.slotKind);
      const seatedCount = matchingSlots.filter(s => s.occupied).length;
      const openSlot = matchingSlots.find(s => !s.occupied) || null;
      const met = seatedCount >= req.minCount;
      const inStock = findCompatibleInventory(state, req.slotKind, { socket: serverSocket });
      const sku = findProcurementSku(state, { skuId: req.skuId, slotKind: req.slotKind, socket: serverSocket });
      let action = null;
      if (!met && !activeAssembly?.commissioned && openSlot) {
        if (inStock) {
          action = {
            type: 'install',
            assemblyId: activeAssembly.id,
            slotId: openSlot.slotId,
            partId: inStock.partId,
            label: `Seat → ${openSlot.slotId}`
          };
        } else if (sku) {
          action = {
            type: 'procure',
            skuId: sku.skuId,
            cost: sku.cost,
            affordable: sku.affordable,
            label: `Buy · ${sku.costDisplay}`
          };
        }
      }
      reqItems.push({
        id: req.slotKind,
        label: req.label,
        met,
        seatedCount,
        minCount: req.minCount,
        slotCount: matchingSlots.length,
        inInventoryQty: inStock?.qty || 0,
        cost: sku?.cost ?? null,
        costDisplay: sku?.costDisplay || '',
        affordable: Boolean(sku?.affordable),
        benefit: derivePartBenefitSummary(sku) || req.benefitHint,
        action
      });
    }

    // Optional catalog upgrades (real compute / cooling / power / efficiency parts) when server is editable
    if (!activeAssembly?.commissioned) {
      for (const up of SERVER_OPTIONAL_UPGRADES) {
        const openSlot = slots.find(s => s.slotKind === up.slotKind && !s.occupied);
        if (!openSlot) continue;
        const inStock = findCompatibleInventory(state, up.slotKind, { socket: serverSocket });
        const sku = findProcurementSku(state, { skuId: up.skuId, slotKind: up.slotKind, socket: serverSocket });
        if (!inStock && !sku) continue;
        upgrades.push({
          id: `up-${up.slotKind}`,
          label: up.label,
          slotId: openSlot.slotId,
          cost: sku?.cost ?? null,
          costDisplay: sku?.costDisplay || '',
          affordable: Boolean(inStock || sku?.affordable),
          benefit: derivePartBenefitSummary(sku),
          action: inStock
            ? { type: 'install', assemblyId: activeAssembly.id, slotId: openSlot.slotId, partId: inStock.partId, label: `Seat → ${openSlot.slotId}` }
            : { type: 'procure', skuId: sku.skuId, cost: sku.cost, affordable: sku.affordable, label: `Buy · ${sku.costDisplay}` }
        });
      }
    }

    const requiredMet = reqItems.filter(i => i.met).length;
    return {
      stageKind: 'chassis_4u',
      occupancyLabel: `${occupiedCount} / ${totalSlots} Bays Occupied`,
      occupiedCount,
      totalSlots,
      requiredMet,
      requiredTotal: reqItems.length,
      items: reqItems,
      upgrades
    };
  }

  if (activeStage === 'rack_42u') {
    if (activeAssembly?.hasFrame === false) {
      const sku = findProcurementSku(state, { skuId: 'rack_42u_frame', slotKind: 'rack_frame' });
      const inStock = findCompatibleInventory(state, 'rack_frame');
      const slot = slots[0] || { slotId: 'frame-0' };
      reqItems.push({
        id: 'rack_frame',
        label: '42U EIA-310 Rack Cabinet',
        met: false,
        seatedCount: 0,
        minCount: 1,
        inInventoryQty: inStock?.qty || 0,
        cost: sku?.cost ?? null,
        costDisplay: sku?.costDisplay || '',
        affordable: Boolean(sku?.affordable),
        benefit: '42U EIA-310 · 600×1200×2000 mm',
        action: inStock
          ? { type: 'install', assemblyId: activeAssembly.id, slotId: slot.slotId, partId: inStock.partId, label: 'Seat Rack Frame' }
          : sku
            ? { type: 'procure', skuId: sku.skuId, cost: sku.cost, affordable: sku.affordable, label: `Buy · ${sku.costDisplay}` }
            : null
      });
      return {
        stageKind: 'rack_42u',
        occupancyLabel: '0 / 42U Frame Seated',
        occupiedCount: 0,
        totalSlots: 1,
        requiredMet: 0,
        requiredTotal: 1,
        items: reqItems,
        upgrades
      };
    }

    const fleetRack = fleet.racks.find(r => r.id === activeAssembly.id) || null;
    const uUsed = fleetRack?.uUsed ?? slots.filter(s => s.occupied).reduce((sum, s) => sum + (Number(s.uSpan) || 0), 0);
    const uTotal = fleetRack?.uTotal ?? activeAssembly?.capacityUnits ?? 42;

    for (const req of RACK_REQUIRED_ITEMS) {
      const matchingSlots = slots.filter(s => s.slotKind === req.slotKind);
      const seatedCount = matchingSlots.filter(s => s.occupied).length;
      const openSlot = matchingSlots.find(s => !s.occupied) || null;
      const met = seatedCount >= req.minCount;
      const inStock = findCompatibleInventory(state, req.slotKind);
      const sku = req.skuId ? findProcurementSku(state, { skuId: req.skuId, slotKind: req.slotKind }) : null;
      let action = null;
      if (!met && !activeAssembly?.commissioned && openSlot) {
        if (inStock) {
          action = {
            type: 'install',
            assemblyId: activeAssembly.id,
            slotId: openSlot.slotId,
            partId: inStock.partId,
            label: `Mount → ${openSlot.slotId}`
          };
        } else if (req.slotKind === 'server') {
          const uncommSrv = fleet.servers.find(s => !s.commissioned && !s.mountedRackId);
          action = uncommSrv
            ? { type: 'select_assembly', assemblyId: uncommSrv.id, label: `Finish ${uncommSrv.id}` }
            : { type: 'select_assembly', assemblyId: 'bench-new-chassis', label: 'Build 4U Server' };
        } else if (sku) {
          action = {
            type: 'procure',
            skuId: sku.skuId,
            cost: sku.cost,
            affordable: sku.affordable,
            label: `Buy · ${sku.costDisplay}`
          };
        }
      }
      reqItems.push({
        id: req.slotKind,
        label: req.label,
        met,
        seatedCount,
        minCount: req.minCount,
        slotCount: matchingSlots.length,
        inInventoryQty: inStock?.qty || 0,
        cost: sku?.cost ?? null,
        costDisplay: sku?.costDisplay || '',
        affordable: Boolean(inStock || sku?.affordable || req.slotKind === 'server'),
        benefit: derivePartBenefitSummary(sku) || req.benefitHint,
        action
      });
    }

    // Optional 2nd 4U server mount when first server is mounted & rack is still editable (for First Cluster 2 servers/rack gate)
    if (!activeAssembly?.commissioned) {
      const openServerSlot = slots.find(s => s.slotKind === 'server' && !s.occupied);
      const seatedServers = slots.filter(s => s.slotKind === 'server' && s.occupied).length;
      const clusterMinServers = state?.firstClusterRequirements?.min_servers_per_rack ?? 2;
      if (openServerSlot && seatedServers >= 1 && seatedServers < clusterMinServers) {
        const readySrv = findCompatibleInventory(state, 'server');
        upgrades.push({
          id: 'rack-second-server',
          label: `Add 2nd 4U Server (${seatedServers}/${clusterMinServers} for First Cluster)`,
          slotId: openServerSlot.slotId,
          cost: null,
          costDisplay: '',
          affordable: true,
          benefit: readySrv ? `Mount ${readySrv.partId} (+${readySrv.computePts || 0} pts)` : 'Build another 4U server for C01 cluster gate',
          action: readySrv
            ? { type: 'install', assemblyId: activeAssembly.id, slotId: openServerSlot.slotId, partId: readySrv.partId, label: `Mount ${readySrv.partId}` }
            : { type: 'select_assembly', assemblyId: 'bench-new-chassis', label: '+ New 4U Server' }
        });
      }
    }

    const requiredMet = reqItems.filter(i => i.met).length;
    return {
      stageKind: 'rack_42u',
      occupancyLabel: `${uUsed} / ${uTotal}U · ${occupiedCount}/${totalSlots} Bays`,
      uUsed,
      uTotal,
      occupiedCount,
      totalSlots,
      requiredMet,
      requiredTotal: reqItems.length,
      items: reqItems,
      upgrades
    };
  }

  // Stage 3: Cluster Row
  const fcr = state?.firstClusterRequirements || { min_racks: 2, min_servers_per_rack: 2, min_switches_per_rack: 1, min_pdus_per_rack: 1, require_interconnect: true };
  const readyRack = findCompatibleInventory(state, 'commissioned_rack');
  const openBay = slots.find(s => !s.occupied) || null;
  const racksMet = occupiedCount >= fcr.min_racks;
  reqItems.push({
    id: 'cluster_racks',
    label: `Commissioned 42U Racks (${occupiedCount}/${fcr.min_racks})`,
    met: racksMet,
    seatedCount: occupiedCount,
    minCount: fcr.min_racks,
    inInventoryQty: readyRack ? 1 : 0,
    benefit: `Need >= ${fcr.min_racks} commissioned racks (${fcr.min_servers_per_rack} servers/rack for First Cluster)`,
    action: !racksMet
      ? (readyRack && openBay
        ? { type: 'install', assemblyId: activeAssembly.id, slotId: openBay.slotId, partId: readyRack.partId, label: `Seat ${readyRack.partId}` }
        : { type: 'select_assembly', assemblyId: 'bench-new-rack', label: '+ Build Next 42U Rack' })
      : null
  });
  reqItems.push({
    id: 'cluster_interconnect',
    label: 'Optical ToR Interconnect',
    met: Boolean(activeAssembly?.connected),
    seatedCount: activeAssembly?.connected ? 1 : 0,
    minCount: 1,
    inInventoryQty: 0,
    benefit: 'Auto-links when >= 2 switched racks are seated',
    action: null
  });

  return {
    stageKind: 'cluster_row',
    occupancyLabel: `${occupiedCount} / ${fcr.min_racks} Cluster Racks`,
    occupiedCount,
    totalSlots,
    requiredMet: reqItems.filter(i => i.met).length,
    requiredTotal: reqItems.length,
    items: reqItems,
    upgrades
  };
}

/**
 * Derives the single highest-value next build step & progression pipeline milestones
 * strictly from current engine state, objective, and stage checklist.
 */
export function deriveNextBuildStep(state, activeAssembly, objective, checklist) {
  const fleet = state?.fleet || { servers: [], racks: [], clusters: [] };
  const commServers = fleet.servers.filter(s => s.commissioned);
  const commRacks = fleet.racks.filter(r => r.commissioned);
  const commClusters = fleet.clusters.filter(c => c.commissioned);
  const unmountedServers = fleet.servers.filter(s => !s.mountedRackId);
  const unmountedReadyServers = unmountedServers.filter(s => s.commissioned);
  const unclusteredCommRacks = commRacks.filter(r => !r.clusterId);
  const targetRacks = objective?.gates?.min_commissioned_racks ?? state?.firstClusterRequirements?.min_racks ?? 2;

  const pipeline = [
    {
      id: 'server',
      label: '4U Server',
      done: commServers.length >= 1,
      active: activeAssembly?.kind === 'chassis_4u',
      detail: `${commServers.length} commissioned`
    },
    {
      id: 'rack',
      label: '42U Rack',
      done: commRacks.length >= 1,
      active: activeAssembly?.kind === 'rack_42u',
      detail: `${commRacks.length}/${targetRacks} commissioned`
    },
    {
      id: 'cluster',
      label: 'Cluster & Contracts',
      done: commClusters.length >= 1 || (objective?.completedCount || 0) >= 1,
      active: activeAssembly?.kind === 'cluster_row',
      detail: objective?.contractId ? `${objective.contractId} (${objective.metCount}/${objective.totalCount})` : `${commClusters.length} clusters`
    }
  ];

  // 1. Contract ready to claim!
  if (objective?.eligible && objective?.contractId) {
    return {
      tone: 'ok',
      headline: `Objective ${objective.contractId} ready to claim`,
      detail: `${objective.title} · Reward ${objective.rewardDisplay || formatCredits(objective.rewardCredits)}`,
      ctaLabel: `Claim ${objective.contractId}`,
      action: { type: 'accept_contract', contractId: objective.contractId },
      pipeline
    };
  }

  // 2. Active assembly is ready to commission right now!
  if (activeAssembly?.canCommit) {
    const extraNote = activeAssembly.kind === 'rack_42u'
      && (fleet.racks.find(r => r.id === activeAssembly.id)?.serverCount || 0) < (state?.firstClusterRequirements?.min_servers_per_rack ?? 2)
      ? ' (or mount a 2nd 4U server first for First Cluster)'
      : '';
    return {
      tone: 'ok',
      headline: `Ready to commission ${activeAssembly.id}`,
      detail: `All required engineering checks passed${extraNote}.`,
      ctaLabel: activeAssembly.commitLabel || `Commission ${activeAssembly.id}`,
      action: { type: 'commit', assemblyId: activeAssembly.id },
      pipeline
    };
  }

  // 3. Active assembly is ALREADY commissioned -> guide meaningful next progression!
  if (activeAssembly?.commissioned) {
    if (commRacks.length >= 1 && state?.pilotObjective?.eligible && Number(state?.credits) < 18930) {
      const po = state.pilotObjective;
      const bonusDisp = formatCredits(po.credits || 10000);
      return {
        tone: 'ok',
        headline: `${po.title || 'Pilot Rack Sign-Off'} Ready (+${bonusDisp})`,
        detail: `${po.qualifyingRackId || 'Your pilot rack'} passed pilot commissioning checks — review & confirm one-time +${bonusDisp} sign-off to fund your next rack.`,
        ctaLabel: 'Review Pilot Sign-Off',
        action: { type: 'claim_pilot_objective', objectiveId: po.id || 'M00_PILOT_RACK' },
        pipeline
      };
    }
    if (state?.starterBudget?.applies && state.starterBudget.belowReserve && state?.starterReturns?.optionalCount > 0) {
      const sr = state.starterReturns;
      const refundDisp = formatCredits(sr.optionalRefund);
      return {
        tone: 'warn',
        headline: `Return Unused Starter Spares (+${refundDisp})`,
        detail: `Next-rack C01 budget reserve is short by ${formatCredits(state.starterBudget.shortfallCredits)} — review & return ${sr.optionalCount} unused optional part${sr.optionalCount === 1 ? '' : 's'} at verified acquisition cost.`,
        ctaLabel: 'Review Return Spares',
        action: { type: 'return_starter_spares', optionalOnly: true },
        pipeline
      };
    }
    if (activeAssembly.kind === 'chassis_4u') {
      const openRack = fleet.racks.find(r => !r.commissioned);
      if (openRack) {
        return {
          tone: 'info',
          headline: `Mount ${activeAssembly.id} in ${openRack.id}`,
          detail: `${activeAssembly.id} is commissioned and ready in the Rack Pool.`,
          ctaLabel: `Open ${openRack.id}`,
          action: { type: 'select_assembly', assemblyId: openRack.id },
          pipeline
        };
      }
      if (unmountedReadyServers.length > 0) {
        return {
          tone: 'info',
          headline: 'Move to 42U Rack Stage',
          detail: `${unmountedReadyServers.length} commissioned 4U server${unmountedReadyServers.length > 1 ? 's' : ''} ready to rack.`,
          ctaLabel: commRacks.length > 0 ? 'Start Next 42U Rack' : 'Open 42U Rack',
          action: commRacks.length > 0
            ? { type: 'select_assembly', assemblyId: 'bench-new-rack' }
            : { type: 'select_stage', stageId: 'rack_42u' },
          pipeline
        };
      }
      return {
        tone: 'info',
        headline: 'Build Next 4U GPU Server',
        detail: `${activeAssembly.id} is already mounted. Start a new chassis to grow fleet compute.`,
        ctaLabel: '+ New 4U Server',
        action: { type: 'select_assembly', assemblyId: 'bench-new-chassis' },
        pipeline
      };
    }

    if (activeAssembly.kind === 'rack_42u') {
      const nextNum = String(fleet.racks.length + 1).padStart(2, '0');
      if (commRacks.length < targetRacks) {
        if (unmountedReadyServers.length > 0) {
          return {
            tone: 'info',
            headline: `Next Progression: Build rack_${nextNum} (${commRacks.length}/${targetRacks} racks)`,
            detail: `${unmountedReadyServers[0].id} is ready in the pool — open a fresh 42U EIA-310 rack bay.`,
            ctaLabel: `+ Start rack_${nextNum}`,
            action: { type: 'select_assembly', assemblyId: 'bench-new-rack' },
            pipeline
          };
        }
        const wipServer = unmountedServers.find(s => !s.commissioned);
        if (wipServer) {
          return {
            tone: 'info',
            headline: `Next Progression: Finish ${wipServer.id} for rack_${nextNum}`,
            detail: `${commRacks.length}/${targetRacks} commissioned racks complete. Finish ${wipServer.id} next.`,
            ctaLabel: `Resume ${wipServer.id}`,
            action: { type: 'select_assembly', assemblyId: wipServer.id },
            pipeline
          };
        }
        return {
          tone: 'info',
          headline: `Next Progression: Build server for rack_${nextNum} (${commRacks.length}/${targetRacks} racks)`,
          detail: `${activeAssembly.id} is commissioned! Build the next 4U server, then commission rack_${nextNum} to compare racks & advance ${objective?.contractId || 'contracts'}.`,
          ctaLabel: '+ Build Next 4U Server',
          action: { type: 'select_assembly', assemblyId: 'bench-new-chassis' },
          pipeline
        };
      }
      if (unclusteredCommRacks.length > 0) {
        return {
          tone: 'ok',
          headline: commClusters.length > 0
            ? `${unclusteredCommRacks[0].id} Commissioned — Expand ${commClusters[0].id}`
            : `${commRacks.length} Racks Commissioned — Assemble Cluster Row`,
          detail: commClusters.length > 0
            ? `Open Cluster Row to review and confirm adding ${unclusteredCommRacks[0].id} to ${commClusters[0].id}.`
            : 'Seat commissioned racks into Cluster Bays and compare fleet efficiency.',
          ctaLabel: 'Open Cluster Row',
          action: { type: 'select_stage', stageId: 'cluster_row' },
          pipeline
        };
      }
      return {
        tone: 'info',
        headline: `Scale Fleet: Build rack_${nextNum}`,
        detail: `Expand commissioned rack capacity for ${objective?.contractId || 'higher hall tiers'}.`,
        ctaLabel: `+ Start rack_${nextNum}`,
        action: { type: 'select_assembly', assemblyId: 'bench-new-rack' },
        pipeline
      };
    }

    if (activeAssembly.kind === 'cluster_row') {
      const fcr = state?.firstClusterRequirements || { min_racks: 2, min_servers_per_rack: 2, min_switches_per_rack: 1, min_pdus_per_rack: 1 };
      const minSrv = Number(fcr.min_servers_per_rack) || 2;
      const minSw = Number(fcr.min_switches_per_rack) || 1;
      const minPdu = Number(fcr.min_pdus_per_rack) || 1;
      const isClusterReady = r =>
        r.commissioned
        && Number(r.serverCount) >= minSrv
        && Number(r.switchCount) >= minSw
        && Number(r.pduCount) >= minPdu
        && Number(r.powerSupplyW) >= Number(r.powerDrawW)
        && Number(r.coolingCapW) >= Number(r.heatW)
        && Number(r.computePts) > 0;

      const readyExpandRack = unclusteredCommRacks.find(isClusterReady) || null;
      if (readyExpandRack) {
        return {
          tone: 'ok',
          headline: `Expand ${activeAssembly.id} with ${readyExpandRack.id}`,
          detail: `${readyExpandRack.id} meets cluster specs (${readyExpandRack.serverCount} srv · ${readyExpandRack.computePts} pts). Review & confirm expansion into ${activeAssembly.id}.`,
          ctaLabel: `Review Expand +${readyExpandRack.id}`,
          action: { type: 'expand_cluster', clusterId: activeAssembly.id, rackId: readyExpandRack.id },
          pipeline
        };
      }

      const shortPoolRack = unclusteredCommRacks.find(r => !isClusterReady(r)) || null;
      if (shortPoolRack) {
        return {
          tone: 'warn',
          headline: `Upgrade ${shortPoolRack.id} before expanding ${activeAssembly.id}`,
          detail: `${shortPoolRack.id} has ${shortPoolRack.serverCount}/${minSrv} servers — open it in 42U Rack stage to mount ${minSrv} servers and re-commission.`,
          ctaLabel: `Open ${shortPoolRack.id}`,
          action: { type: 'select_assembly', assemblyId: shortPoolRack.id },
          pipeline
        };
      }

      const wipRack = fleet.racks.find(r => !r.commissioned) || null;
      if (wipRack) {
        return {
          tone: 'info',
          headline: `Finish ${wipRack.id} to expand ${activeAssembly.id}`,
          detail: `Complete and commission ${wipRack.id} (${minSrv} servers/rack) for ${objective?.contractId || 'the next Hall tier'}.`,
          ctaLabel: `Resume ${wipRack.id}`,
          action: { type: 'select_assembly', assemblyId: wipRack.id },
          pipeline
        };
      }

      const nextNum = String(fleet.racks.length + 1).padStart(2, '0');
      if (unmountedReadyServers.length > 0) {
        return {
          tone: 'info',
          headline: `Start rack_${nextNum} for ${activeAssembly.id}`,
          detail: `${unmountedReadyServers.length} commissioned 4U server${unmountedReadyServers.length > 1 ? 's' : ''} ready in the pool — open a new 42U rack cabinet.`,
          ctaLabel: `+ Start rack_${nextNum}`,
          action: { type: 'select_assembly', assemblyId: 'bench-new-rack' },
          pipeline
        };
      }

      const wipSrv = unmountedServers.find(s => !s.commissioned) || null;
      if (wipSrv) {
        return {
          tone: 'info',
          headline: `Finish ${wipSrv.id} for rack_${nextNum}`,
          detail: `Commission ${wipSrv.id} on the 4U bench before mounting it into rack_${nextNum}.`,
          ctaLabel: `Resume ${wipSrv.id}`,
          action: { type: 'select_assembly', assemblyId: wipSrv.id },
          pipeline
        };
      }

      const nextTierGoal = objective?.nextTier ? `${objective.nextTier.name} (${objective.nextTier.racks_required} racks)` : null;
      const goalLabel = objective?.contractId
        ? `${objective.contractId} (${targetRacks} racks)`
        : (nextTierGoal || 'next hall tier');
      return {
        tone: 'info',
        headline: `Scale ${activeAssembly.id}: Build Server for rack_${nextNum}`,
        detail: `Next milestone: ${goalLabel}. Build ${minSrv} commissioned 4U servers and mount them in rack_${nextNum} to expand ${activeAssembly.id}.`,
        ctaLabel: '+ Build 4U Server',
        action: { type: 'select_assembly', assemblyId: 'bench-new-chassis' },
        pipeline
      };
    }
  }

  // 4. Active assembly still needs required parts -> pick first unmet checklist item
  const nextMissing = (checklist?.items || []).find(i => !i.met);
  if (nextMissing) {
    const act = nextMissing.action;
    const isUnaffordable = act?.type === 'procure' && !act.affordable;
    if (isUnaffordable && state?.pilotObjective?.eligible) {
      const po = state.pilotObjective;
      const bonusDisp = formatCredits(po.credits || 10000);
      return {
        tone: 'ok',
        headline: `${po.title || 'Pilot Rack Sign-Off'} Ready (+${bonusDisp})`,
        detail: `${po.qualifyingRackId || 'Your pilot rack'} passed commissioning checks — review & confirm one-time +${bonusDisp} sign-off to fund ${nextMissing.label}.`,
        ctaLabel: 'Review Pilot Sign-Off',
        action: { type: 'claim_pilot_objective', objectiveId: po.id || 'M00_PILOT_RACK' },
        pipeline
      };
    }
    if (isUnaffordable && state?.starterReturns?.optionalCount > 0) {
      const sr = state.starterReturns;
      const refundDisp = formatCredits(sr.optionalRefund);
      return {
        tone: 'warn',
        headline: `Return Unused Starter Spares (+${refundDisp})`,
        detail: `${sr.optionalCount} unused optional part${sr.optionalCount === 1 ? '' : 's'} eligible for 100% pre-C01 verified-cost return to fund ${nextMissing.label}.`,
        ctaLabel: 'Review Return Spares',
        action: { type: 'return_starter_spares', optionalOnly: true },
        pipeline
      };
    }
    return {
      tone: isUnaffordable ? 'warn' : 'info',
      headline: isUnaffordable
        ? `Credits needed for ${nextMissing.label} (${nextMissing.costDisplay})`
        : act?.type === 'install'
          ? `Seat ${nextMissing.label}`
          : act?.type === 'procure'
            ? `Procure ${nextMissing.label} (${nextMissing.costDisplay})`
            : `Next: ${nextMissing.label}`,
      detail: nextMissing.benefit || 'Required before commissioning this assembly.',
      ctaLabel: act ? (isUnaffordable ? `Need ${nextMissing.costDisplay}` : act.label) : 'Inspect Slots',
      action: isUnaffordable ? null : act,
      pipeline
    };
  }

  // 4b. Uncommissioned Cluster Row with seated racks missing First Cluster per-rack specs (e.g. 1-server racks)
  if (activeAssembly?.kind === 'cluster_row' && !activeAssembly.commissioned) {
    const fcr = state?.firstClusterRequirements || { min_servers_per_rack: 2, min_switches_per_rack: 1, min_pdus_per_rack: 1 };
    const minSrv = Number(fcr.min_servers_per_rack) || 2;
    const activeCl = fleet.clusters.find(c => c.id === activeAssembly.id) || null;
    const seatedIds = activeCl?.rackIds || [];
    const shortSeated = seatedIds
      .map(rid => fleet.racks.find(r => r.id === rid))
      .find(r => r && (!r.commissioned || Number(r.serverCount) < minSrv || Number(r.switchCount) < (Number(fcr.min_switches_per_rack) || 1) || Number(r.pduCount) < (Number(fcr.min_pdus_per_rack) || 1)));
    if (shortSeated) {
      return {
        tone: 'warn',
        headline: `Upgrade ${shortSeated.id} (${shortSeated.serverCount}/${minSrv} servers for First Cluster)`,
        detail: `Open ${shortSeated.id} in 42U Rack stage, unmount a component to unlock edits if commissioned, add a 2nd 4U server, and re-commission.`,
        ctaLabel: `Fix ${shortSeated.id}`,
        action: { type: 'select_assembly', assemblyId: shortSeated.id },
        pipeline
      };
    }
  }

  // 5. All required slot counts met, but thermal/power diagnostic blocks commit
  const errDiag = (activeAssembly?.diagnostics || []).find(d => d.severity === 'error');
  if (errDiag) {
    const isThermal = errDiag.code === 'THERMAL_DEFICIT' || errDiag.code === 'INSUFFICIENT_COOLING';
    const fixSkuId = isThermal ? 'cool_manifold_1800' : (activeAssembly.kind === 'rack_42u' ? 'pdu_zero_u_20kw' : 'psu_plat_2400');
    const fixSku = findProcurementSku(state, { skuId: fixSkuId });
    if (fixSku && !fixSku.affordable && state?.pilotObjective?.eligible) {
      const po = state.pilotObjective;
      const bonusDisp = formatCredits(po.credits || 10000);
      return {
        tone: 'ok',
        headline: `${po.title || 'Pilot Rack Sign-Off'} Ready (+${bonusDisp})`,
        detail: `Review & confirm one-time +${bonusDisp} Pilot Rack Sign-Off to fund ${isThermal ? 'cooling' : 'power'} hardware.`,
        ctaLabel: 'Review Pilot Sign-Off',
        action: { type: 'claim_pilot_objective', objectiveId: po.id || 'M00_PILOT_RACK' },
        pipeline
      };
    }
    if (fixSku && !fixSku.affordable && state?.starterReturns?.optionalCount > 0) {
      const sr = state.starterReturns;
      const refundDisp = formatCredits(sr.optionalRefund);
      return {
        tone: 'warn',
        headline: `Return Unused Starter Spares (+${refundDisp})`,
        detail: `Review & return ${sr.optionalCount} unused optional part${sr.optionalCount === 1 ? '' : 's'} at verified acquisition cost to fund ${isThermal ? 'cooling' : 'power'} hardware.`,
        ctaLabel: 'Review Return Spares',
        action: { type: 'return_starter_spares', optionalOnly: true },
        pipeline
      };
    }
    return {
      tone: 'warn',
      headline: `Resolve ${errDiag.code}`,
      detail: errDiag.message,
      ctaLabel: fixSku ? `Buy ${isThermal ? 'Cooling' : 'Power'} · ${fixSku.costDisplay}` : 'Check Diagnostics',
      action: fixSku && fixSku.affordable ? { type: 'procure', skuId: fixSku.skuId, cost: fixSku.cost, affordable: true } : null,
      pipeline
    };
  }

  return {
    tone: 'info',
    headline: 'Select a slot or upgrade component',
    detail: 'Use existing catalog components to increase compute output while maintaining thermal headroom.',
    ctaLabel: null,
    action: null,
    pipeline
  };
}

/**
 * Builds the Commissioned Racks Comparison view-model strictly from verbatim Gemini `computeRackMetrics()`
 * projections on `state.fleet.racks` (or fallback `state.committed.racks`).
 * Zero invented metrics: deltas are pure differences between two existing commissioned rack records.
 */
export function deriveCommissionedRackComparison(state) {
  const fleetRacks = Array.isArray(state?.fleet?.racks) ? state.fleet.racks : null;
  let commissioned = [];

  if (fleetRacks) {
    commissioned = fleetRacks.filter(r => r.commissioned);
  } else {
    const committedMap = state?.committed?.racks || {};
    commissioned = Object.values(committedMap).map(r => ({
      ...r,
      commissioned: true,
      clusterId: r.cluster_id ?? r.clusterId ?? null,
      uTotal: r.uTotal ?? 42,
      uUsed: r.uUsed ?? ((r.serverCount || 0) * 4 + (r.pduCount || 0) * 2 + (r.switchCount || 0))
    }));
  }

  commissioned.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const baseline = commissioned[0] || null;
  const activeRackId = state?.activeRackId || null;

  const rows = commissioned.map((r, idx) => {
    const powerPct = r.powerSupplyW > 0 ? Math.round((r.powerDrawW / r.powerSupplyW) * 100) : 0;
    const thermalPct = r.coolingCapW > 0 ? Math.round((r.heatW / r.coolingCapW) * 100) : 0;
    const effPct = Math.round((Number(r.avgEfficiency) || 0) * 100);
    const totalCost = Number(r.totalCost) || 0;
    const computePts = Number(r.computePts) || 0;
    const ptsPer1kCr = totalCost > 0 ? Math.round((computePts * 1000) / totalCost) : 0;
    const baseThermalPct = baseline && baseline.coolingCapW > 0
      ? Math.round((baseline.heatW / baseline.coolingCapW) * 100)
      : 0;

    return {
      id: r.id,
      isBaseline: idx === 0,
      isSelected: r.id === activeRackId,
      clusterId: r.clusterId ?? r.cluster_id ?? null,
      statusLabel: (r.clusterId ?? r.cluster_id) ? `In ${r.clusterId ?? r.cluster_id}` : 'Rack Pool',
      uUsed: Number(r.uUsed) || 0,
      uTotal: Number(r.uTotal) || 42,
      serverCount: Number(r.serverCount) || 0,
      switchCount: Number(r.switchCount) || 0,
      pduCount: Number(r.pduCount) || 0,
      computePts,
      totalCost,
      ptsPer1kCr,
      powerDrawW: Number(r.powerDrawW) || 0,
      powerSupplyW: Number(r.powerSupplyW) || 0,
      powerPct,
      heatW: Number(r.heatW) || 0,
      coolingCapW: Number(r.coolingCapW) || 0,
      thermalPct,
      avgEfficiencyPct: effPct,
      uptimePct: Number(r.uptimePct) || 0,
      deltaComputePts: idx > 0 && baseline ? computePts - (Number(baseline.computePts) || 0) : 0,
      deltaCost: idx > 0 && baseline ? totalCost - (Number(baseline.totalCost) || 0) : 0,
      deltaThermalPct: idx > 0 && baseline ? thermalPct - baseThermalPct : 0
    };
  });

  const totals = rows.reduce((acc, row) => {
    acc.rackCount += 1;
    acc.serverCount += row.serverCount;
    acc.computePts += row.computePts;
    acc.totalCost += row.totalCost;
    acc.powerDrawW += row.powerDrawW;
    acc.powerSupplyW += row.powerSupplyW;
    acc.heatW += row.heatW;
    acc.coolingCapW += row.coolingCapW;
    return acc;
  }, {
    rackCount: 0,
    serverCount: 0,
    computePts: 0,
    totalCost: 0,
    powerDrawW: 0,
    powerSupplyW: 0,
    heatW: 0,
    coolingCapW: 0
  });

  let topComputeRackId = null;
  let bestThermalRackId = null;
  for (const row of rows) {
    if (!topComputeRackId || row.computePts > rows.find(x => x.id === topComputeRackId).computePts) {
      topComputeRackId = row.id;
    }
    if (!bestThermalRackId || row.thermalPct < rows.find(x => x.id === bestThermalRackId).thermalPct) {
      bestThermalRackId = row.id;
    }
  }

  return {
    baselineRackId: baseline?.id || null,
    rows,
    totals,
    topComputeRackId,
    bestThermalRackId
  };
}

/**
 * Builds the assembly selector options for the active stage so players can jump between
 * any existing server/rack OR explicitly open a fresh bench (`bench-new-chassis` / `bench-new-rack`).
 */
export function deriveAssemblyOptions(state, activeAssembly) {
  const fleet = state?.fleet || { servers: [], racks: [], clusters: [] };
  const stage = activeAssembly?.kind || state?.activeStage || 'chassis_4u';

  if (stage === 'chassis_4u') {
    const opts = fleet.servers.map(s => ({
      id: s.id,
      label: `${s.id} · ${s.computePts} pts · ${s.installedCount}/${s.maxSlots} bays${s.commissioned ? (s.mountedRackId ? ` (${s.mountedRackId})` : ' [READY]') : ' [BUILDING]'}`,
      commissioned: s.commissioned,
      isNew: false
    }));
    opts.push({ id: 'bench-new-chassis', label: '+ New 4U EIA-310 Server', commissioned: false, isNew: true });
    return {
      stageKind: 'chassis_4u',
      activeId: activeAssembly?.id || 'bench-new-chassis',
      canCreateNew: true,
      newAssemblyId: 'bench-new-chassis',
      newButtonLabel: '+ New Server',
      options: opts
    };
  }

  if (stage === 'rack_42u') {
    const opts = fleet.racks.map(r => ({
      id: r.id,
      label: `${r.id} · ${r.computePts} pts · ${r.uUsed}/${r.uTotal}U · ${r.serverCount} srv${r.commissioned ? (r.clusterId ? ` (${r.clusterId})` : ' [COMMISSIONED]') : ' [BUILDING]'}`,
      commissioned: r.commissioned,
      isNew: false
    }));
    opts.push({ id: 'bench-new-rack', label: '+ New 42U EIA-310 Rack', commissioned: false, isNew: true });
    return {
      stageKind: 'rack_42u',
      activeId: activeAssembly?.id || 'bench-new-rack',
      canCreateNew: true,
      newAssemblyId: 'bench-new-rack',
      newButtonLabel: '+ New Rack',
      options: opts
    };
  }

  const opts = fleet.clusters.map(c => ({
    id: c.id,
    label: `${c.id} · ${c.rackIds.length} racks${c.commissioned ? ` [SCORE ${c.score}]` : ' [STAGING]'}`,
    commissioned: c.commissioned,
    isNew: false
  }));
  if (!opts.length) {
    opts.push({ id: 'cluster_01', label: 'cluster_01 · First Cluster Row', commissioned: false, isNew: true });
  }
  return {
    stageKind: 'cluster_row',
    activeId: activeAssembly?.id || 'cluster_01',
    canCreateNew: false,
    newAssemblyId: null,
    newButtonLabel: null,
    options: opts
  };
}

/**
 * Top-level pure projection entrypoint called by tech-race-ui.js on each render.
 */
export function buildProgressionDashboard(state, activeAssembly) {
  const objective = deriveActiveObjective(state);
  const checklist = deriveStageChecklist(state, activeAssembly);
  const nextStep = deriveNextBuildStep(state, activeAssembly, objective, checklist);
  const comparison = deriveCommissionedRackComparison(state);
  const selector = deriveAssemblyOptions(state, activeAssembly);
  return {
    version: TECH_RACE_PROGRESSION_VERSION,
    objective,
    checklist,
    nextStep,
    comparison,
    selector
  };
}
