// GAME-TECH-RACE-009 — Isolated Pure Engineering Contracts Challenge Board & Performance Scoreboard Projection
// Ownership: Antigravity (isolated read-only projection; zero DOM, zero Three.js, zero storage/fetch, zero mutation).
// Sole Truth Invariant:
//   - Consumes ONLY authoritative engine state (`engine.getState()`) and optional read-only `contractsPack`.
//   - Surfaces ALL 8 gates actually enforced by `contract_rewards_v3.mjs` (`assertContractEligible`) against live
//     `state.clusterMetrics`, plus real commissioned rack readiness, Hall Race tiers, and cluster Rival Scores.
//   - Zero invented requirements, rewards, mechanics, timestamps, save keys, or automatic claims.

export const TECH_RACE_CONTRACTS_VERSION = 'game-tech-race-009.v1';

export const UNAVAILABLE_TEXT = 'Unavailable';

export const CONTRACT_TRUTH_NOTICE =
  'All 8 contract gates, cluster metrics, Hall Race tiers, Rival Scores, and rewards reflect authoritative engine records only; browsing, filtering, or reviewing never mutates state, credits, or saves.';

export const ACTION_SUPPORT_NOTICE =
  'Engine action interface: explicit submission calls engine.acceptContract() atomically to verify all 8 gates and claim the reward. Separate pre-accept or quest-pin actions are unavailable in the current engine.';

export const BLOCK_REASON_DESCRIPTIONS = Object.freeze({
  GATE_RACKS_FAILED: 'Commissioned rack count in the evaluated scope is below the contract minimum.',
  GATE_SERVERS_FAILED: 'At least one evaluated rack has fewer assembled 4U servers than required.',
  GATE_SWITCHES_FAILED: 'At least one evaluated rack is missing required Top-of-Rack optical switches.',
  GATE_PDUS_FAILED: 'At least one evaluated rack is missing required metered PDUs.',
  GATE_INTERCONNECT_FAILED: 'Evaluated cluster racks are not optically interconnected yet.',
  GATE_COMPUTE_FAILED: 'Aggregate commissioned compute output is below the contract target.',
  GATE_EFFICIENCY_FAILED: 'Average efficiency across evaluated racks is below the contract target.',
  GATE_THERMAL_FAILED: 'Aggregate heat-to-cooling ratio exceeds the contract thermal ceiling.',
  PREREQ_NOT_MET: 'Complete and claim the prerequisite contract before submitting this contract.',
  DUPLICATE_CLAIM: 'This contract reward has already been claimed.'
});

function formatInt(n) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

function formatCredits(n) {
  return `${formatInt(n)} cr`;
}

function formatPct(ratio) {
  const num = Number(ratio);
  if (!Number.isFinite(num)) return UNAVAILABLE_TEXT;
  const pct = Math.round(num * 1000) / 10;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function stripIdPrefix(contractId, title) {
  const raw = String(title || contractId || '').trim();
  const prefix = `${contractId} · `;
  return raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
}

/**
 * Evaluates ALL 8 authoritative gates checked by `assertContractEligible()` in `contract_rewards_v3.mjs`
 * strictly from `contract.gates` and live `state.clusterMetrics`.
 */
export function evaluateContractGates(gates, clusterMetrics) {
  const g = gates && typeof gates === 'object' ? gates : null;
  const cm = clusterMetrics && typeof clusterMetrics === 'object' ? clusterMetrics : null;

  if (!g || !cm) {
    return { gates: [], metCount: 0, totalCount: 0, allGatesMet: false };
  }

  const commRacks = Number(cm.commissioned_racks) || 0;
  const minSrv = Number(cm.min_servers_per_rack) || 0;
  const minSw = Number(cm.min_switches_per_rack) || 0;
  const minPdu = Number(cm.min_pdus_per_rack) || 0;
  const linked = Boolean(cm.interconnected);
  const compute = Number(cm.compute_pts) || 0;
  const avgEff = Number(cm.avg_efficiency) || 0;
  const heatRatio = Number(cm.heat_to_cooling_ratio) || 0;

  const reqRacks = Number(g.min_commissioned_racks) || 0;
  const reqSrv = Number(g.min_servers_per_rack) || 0;
  const reqSw = Number(g.min_switches_per_rack) || 0;
  const reqPdu = Number(g.min_pdus_per_rack) || 0;
  const reqLink = Boolean(g.require_interconnect);
  const reqCompute = Number(g.min_compute_pts) || 0;
  const reqEff = Number(g.min_avg_efficiency) || 0;
  const maxHeat = Number(g.max_heat_to_cooling_ratio) || 0;

  const rows = [
    {
      key: 'min_commissioned_racks',
      label: 'Commissioned Racks',
      code: 'GATE_RACKS_FAILED',
      met: commRacks >= reqRacks,
      actualDisplay: `${commRacks}`,
      targetDisplay: `>= ${reqRacks}`,
      progressText: `${commRacks}/${reqRacks}`,
      gapText: commRacks >= reqRacks
        ? (commRacks > reqRacks ? `+${commRacks - reqRacks} surplus` : 'Met')
        : `Need +${reqRacks - commRacks}`
    },
    {
      key: 'min_servers_per_rack',
      label: 'Min Servers / Rack',
      code: 'GATE_SERVERS_FAILED',
      met: minSrv >= reqSrv,
      actualDisplay: `${minSrv}`,
      targetDisplay: `>= ${reqSrv}`,
      progressText: `${minSrv}/${reqSrv}`,
      gapText: minSrv >= reqSrv ? 'Met' : `Need +${reqSrv - minSrv}/rack`
    },
    {
      key: 'min_switches_per_rack',
      label: 'Min Switches / Rack',
      code: 'GATE_SWITCHES_FAILED',
      met: minSw >= reqSw,
      actualDisplay: `${minSw}`,
      targetDisplay: `>= ${reqSw}`,
      progressText: `${minSw}/${reqSw}`,
      gapText: minSw >= reqSw ? 'Met' : `Need +${reqSw - minSw}/rack`
    },
    {
      key: 'min_pdus_per_rack',
      label: 'Min PDUs / Rack',
      code: 'GATE_PDUS_FAILED',
      met: minPdu >= reqPdu,
      actualDisplay: `${minPdu}`,
      targetDisplay: `>= ${reqPdu}`,
      progressText: `${minPdu}/${reqPdu}`,
      gapText: minPdu >= reqPdu ? 'Met' : `Need +${reqPdu - minPdu}/rack`
    },
    {
      key: 'require_interconnect',
      label: 'Optical Interconnect',
      code: 'GATE_INTERCONNECT_FAILED',
      met: !reqLink || linked,
      actualDisplay: linked ? 'Linked' : 'Unlinked',
      targetDisplay: reqLink ? 'Required' : 'Optional',
      progressText: linked ? 'Linked' : 'Unlinked',
      gapText: (!reqLink || linked) ? 'Met' : 'Seat >= 2 switched racks in Cluster Row'
    },
    {
      key: 'min_compute_pts',
      label: 'Cluster Compute',
      code: 'GATE_COMPUTE_FAILED',
      met: compute >= reqCompute,
      actualDisplay: `${formatInt(compute)} pts`,
      targetDisplay: `>= ${formatInt(reqCompute)} pts`,
      progressText: `${formatInt(compute)}/${formatInt(reqCompute)} pts`,
      gapText: compute >= reqCompute
        ? (compute > reqCompute ? `+${formatInt(compute - reqCompute)} pts headroom` : 'Met')
        : `Need +${formatInt(reqCompute - compute)} pts`
    },
    {
      key: 'min_avg_efficiency',
      label: 'Avg Efficiency',
      code: 'GATE_EFFICIENCY_FAILED',
      met: avgEff >= reqEff,
      actualDisplay: formatPct(avgEff),
      targetDisplay: `>= ${formatPct(reqEff)}`,
      progressText: `${formatPct(avgEff)} / ${formatPct(reqEff)}`,
      gapText: avgEff >= reqEff
        ? (avgEff > reqEff ? `+${formatPct(avgEff - reqEff)} margin` : 'Met')
        : `Short ${formatPct(reqEff - avgEff)}`
    },
    {
      key: 'max_heat_to_cooling_ratio',
      label: 'Thermal Load Ratio',
      code: 'GATE_THERMAL_FAILED',
      met: heatRatio <= maxHeat,
      actualDisplay: commRacks > 0 ? formatPct(heatRatio) : `${formatPct(heatRatio)} (0 racks)`,
      targetDisplay: `<= ${formatPct(maxHeat)}`,
      progressText: `${formatPct(heatRatio)} <= ${formatPct(maxHeat)}`,
      gapText: heatRatio <= maxHeat
        ? (commRacks > 0 ? (heatRatio < maxHeat ? `${formatPct(maxHeat - heatRatio)} headroom` : 'At ceiling') : 'No active load')
        : `Over by ${formatPct(heatRatio - maxHeat)}`
    }
  ];

  const metCount = rows.filter(r => r.met).length;
  return {
    gates: rows,
    metCount,
    totalCount: rows.length,
    allGatesMet: metCount === rows.length
  };
}

/**
 * Projects each commissioned 42U rack in `state.fleet.racks` against the selected contract's
 * per-rack gates strictly from live engine metrics.
 */
export function evaluateRackReadinessForContract(fleetRacks, contractGates, evaluatedClusterId = null) {
  const g = contractGates && typeof contractGates === 'object' ? contractGates : null;
  const commRacks = (fleetRacks || []).filter(r => r && r.commissioned);

  return commRacks.map(r => {
    const heatW = Number(r.heatW) || 0;
    const coolingCapW = Number(r.coolingCapW) || 0;
    const thermalRatio = coolingCapW > 0 ? heatW / coolingCapW : (heatW > 0 ? 999 : 0);
    const avgEff = Number(r.avgEfficiency) || 0;
    const inEvaluatedScope = evaluatedClusterId ? r.clusterId === evaluatedClusterId : true;

    const blockers = [];
    if (evaluatedClusterId && !inEvaluatedScope) {
      blockers.push(`Unassigned (not in ${evaluatedClusterId})`);
    }
    if (g) {
      if ((Number(r.serverCount) || 0) < (Number(g.min_servers_per_rack) || 0)) {
        blockers.push(`Servers ${r.serverCount || 0}/${g.min_servers_per_rack}`);
      }
      if ((Number(r.switchCount) || 0) < (Number(g.min_switches_per_rack) || 0)) {
        blockers.push(`Switches ${r.switchCount || 0}/${g.min_switches_per_rack}`);
      }
      if ((Number(r.pduCount) || 0) < (Number(g.min_pdus_per_rack) || 0)) {
        blockers.push(`PDUs ${r.pduCount || 0}/${g.min_pdus_per_rack}`);
      }
      if (avgEff < (Number(g.min_avg_efficiency) || 0)) {
        blockers.push(`Eff ${formatPct(avgEff)} < ${formatPct(g.min_avg_efficiency)}`);
      }
      if (thermalRatio > (Number(g.max_heat_to_cooling_ratio) || 0)) {
        blockers.push(`Thermal ${formatPct(thermalRatio)} > ${formatPct(g.max_heat_to_cooling_ratio)}`);
      }
    }

    return {
      id: r.id,
      clusterId: r.clusterId || null,
      inEvaluatedScope,
      uUsed: Number(r.uUsed) || 0,
      uTotal: Number(r.uTotal) || 42,
      serverCount: Number(r.serverCount) || 0,
      switchCount: Number(r.switchCount) || 0,
      pduCount: Number(r.pduCount) || 0,
      computePts: Number(r.computePts) || 0,
      totalCost: Number(r.totalCost) || 0,
      avgEfficiency: avgEff,
      avgEfficiencyDisplay: formatPct(avgEff),
      thermalRatio,
      thermalDisplay: formatPct(thermalRatio),
      uptimePct: Number(r.uptimePct) || 0,
      readyForContract: blockers.length === 0,
      blockers
    };
  });
}

/**
 * Builds the complete read-only Challenge Board & Performance Scoreboard projection from `engine.getState()`.
 */
export function buildChallengeBoard(state, { contractsPack = null, canSubmit = false, canClaimPilot = false, canReturnStarter = false } = {}) {
  const rawContracts = Array.isArray(state?.contracts) ? state.contracts : [];
  const cm = state?.clusterMetrics && typeof state.clusterMetrics === 'object'
    ? {
      commissioned_racks: Number(state.clusterMetrics.commissioned_racks) || 0,
      min_servers_per_rack: Number(state.clusterMetrics.min_servers_per_rack) || 0,
      min_switches_per_rack: Number(state.clusterMetrics.min_switches_per_rack) || 0,
      min_pdus_per_rack: Number(state.clusterMetrics.min_pdus_per_rack) || 0,
      interconnected: Boolean(state.clusterMetrics.interconnected),
      compute_pts: Number(state.clusterMetrics.compute_pts) || 0,
      avg_efficiency: Number(state.clusterMetrics.avg_efficiency) || 0,
      heat_to_cooling_ratio: Number(state.clusterMetrics.heat_to_cooling_ratio) || 0
    }
    : {
      commissioned_racks: 0,
      min_servers_per_rack: 0,
      min_switches_per_rack: 0,
      min_pdus_per_rack: 0,
      interconnected: false,
      compute_pts: 0,
      avg_efficiency: 0,
      heat_to_cooling_ratio: 0
    };

  const fleet = state?.fleet || { servers: [], racks: [], clusters: [] };
  const fleetRacks = Array.isArray(fleet.racks) ? fleet.racks : [];
  const fleetClusters = Array.isArray(fleet.clusters) ? fleet.clusters : [];
  const packMap = new Map((contractsPack?.contracts || []).map(c => [c.id, c]));

  // Mirror tech-race-adapter.js computeClusterContractMetrics() scope resolution without mutating anything
  const activeClusterId = state?.activeClusterId || null;
  const evaluatedCluster = (activeClusterId && fleetClusters.find(c => c.id === activeClusterId))
    || fleetClusters[0]
    || null;
  const evaluatedScopeLabel = evaluatedCluster
    ? `Cluster ${evaluatedCluster.id} (${evaluatedCluster.rackIds.length} assigned rack${evaluatedCluster.rackIds.length === 1 ? '' : 's'} · ${evaluatedCluster.connected ? 'Interconnected' : 'Unlinked'})`
    : `All commissioned racks (${fleetRacks.filter(r => r.commissioned).length} commissioned · no cluster formed yet)`;

  // Resolve SKU metadata & owned quantities from engine.getState()
  const procById = new Map((state?.procurement || []).map(p => [p.skuId, p]));
  const ownedQtyBySku = new Map();
  for (const inv of (state?.inventory || [])) {
    if (!inv || inv.slotKind === 'server' || inv.slotKind === 'commissioned_rack') continue;
    ownedQtyBySku.set(inv.partId, (ownedQtyBySku.get(inv.partId) || 0) + (Number(inv.qty) || 0));
  }

  const statusById = new Map(rawContracts.map(c => [c.contractId, c.status]));

  const contracts = rawContracts.map(c => {
    const packDef = packMap.get(c.contractId) || null;
    const gateEval = evaluateContractGates(c.gates, cm);
    const rackReadiness = evaluateRackReadinessForContract(fleetRacks, c.gates, evaluatedCluster?.id || null);

    let requires = null;
    let prereqSummary = UNAVAILABLE_TEXT;
    if (packDef && Array.isArray(packDef.requires)) {
      requires = packDef.requires.map(reqId => ({
        contractId: reqId,
        completed: statusById.get(reqId) === 'completed'
      }));
      prereqSummary = requires.length === 0
        ? 'None (Starter Contract)'
        : requires.map(r => `${r.contractId}${r.completed ? ' ✓' : ' (pending)'}`).join(', ');
    }

    let lootPool = null;
    if (packDef?.rewards && Array.isArray(packDef.rewards.loot_pool)) {
      lootPool = packDef.rewards.loot_pool.map(skuId => {
        const sku = procById.get(skuId) || null;
        return {
          skuId,
          name: sku?.name || skuId,
          recordKey: sku ? `sku::${sku.skuId}` : null
        };
      });
    }

    const recommendedItems = (c.recommendedItems || []).map(skuId => {
      const sku = procById.get(skuId) || null;
      return {
        skuId,
        name: sku?.name || skuId,
        costDisplay: sku?.costDisplay || UNAVAILABLE_TEXT,
        ownedQty: ownedQtyBySku.get(skuId) || 0,
        recordKey: sku ? `sku::${sku.skuId}` : null
      };
    });

    const isCompleted = c.status === 'completed';
    const isLocked = c.status === 'locked';
    const isEligible = Boolean(c.status === 'available' && c.eligible);
    const blockCode = isCompleted
      ? null
      : isLocked
        ? 'PREREQ_NOT_MET'
        : (c.blockReason || (!isEligible ? (gateEval.gates.find(g => !g.met)?.code || null) : null));
    const blockReasonText = blockCode
      ? (BLOCK_REASON_DESCRIPTIONS[blockCode] || blockCode)
      : null;

    let actionMode = 'read_only_no_method';
    if (isCompleted) actionMode = 'completed';
    else if (isLocked) actionMode = 'locked';
    else if (!canSubmit) actionMode = 'read_only_no_method';
    else if (isEligible) actionMode = 'claim_ready';
    else actionMode = 'gate_blocked';

    return {
      contractId: c.contractId,
      title: c.title || c.contractId,
      shortTitle: stripIdPrefix(c.contractId, c.title),
      tier: Number(c.tier) || 1,
      status: c.status,
      eligible: isEligible,
      blockReason: blockCode,
      blockReasonText,
      requires,
      prereqSummary,
      summary: c.summary || '',
      successCriteria: c.successCriteria || '',
      failureCriteria: packDef?.failure_criteria || null,
      rewardCredits: Number(c.rewardCredits) || 0,
      rewardDisplay: c.rewardDisplay || formatCredits(c.rewardCredits),
      guaranteedRarity: c.guaranteedRarity || null,
      claimKey: packDef?.rewards?.claim_key || null,
      lootPool,
      recommendedItems,
      gates: c.gates ? { ...c.gates } : null,
      gateEval,
      rackReadiness,
      actionSupport: {
        canSubmitMethod: Boolean(canSubmit),
        canClaimNow: Boolean(canSubmit && isEligible),
        canTestGateCheck: Boolean(canSubmit && c.status === 'available' && !isEligible),
        mode: actionMode
      }
    };
  });

  const completedCount = contracts.filter(c => c.status === 'completed').length;
  const readyCount = contracts.filter(c => c.eligible).length;
  const availableCount = contracts.filter(c => c.status === 'available').length;
  const lockedCount = contracts.filter(c => c.status === 'locked').length;
  const creditsClaimed = contracts
    .filter(c => c.status === 'completed')
    .reduce((sum, c) => sum + c.rewardCredits, 0);
  const creditsRemaining = contracts
    .filter(c => c.status !== 'completed')
    .reduce((sum, c) => sum + c.rewardCredits, 0);

  const clusters = fleetClusters.map(cl => ({
    id: cl.id,
    rackIds: [...(cl.rackIds || [])],
    rackCount: (cl.rackIds || []).length,
    connected: Boolean(cl.connected),
    commissioned: Boolean(cl.commissioned),
    score: Number(cl.score) || 0
  }));
  const bestRivalScore = clusters.reduce((hi, cl) => Math.max(hi, cl.score), 0);
  const hasCommissionedCluster = clusters.some(cl => cl.commissioned);

  const rawTiers = Array.isArray(state?.hallRaceTiers) ? state.hallRaceTiers : [];
  let currentTierIndex = 0;
  rawTiers.forEach((t, idx) => {
    if (cm.commissioned_racks >= (Number(t.racks_required) || 0)) currentTierIndex = idx;
  });
  const hallTiers = rawTiers.map((t, idx) => {
    const reqRacks = Number(t.racks_required) || 0;
    const targetScore = Number(t.target_score) || 0;
    const racksMet = cm.commissioned_racks >= reqRacks;
    const scoreMet = hasCommissionedCluster && bestRivalScore >= targetScore;
    return {
      tier: Number(t.tier) || idx + 1,
      name: t.name || `Tier ${idx + 1}`,
      racksRequired: reqRacks,
      targetScore,
      racksMet,
      scoreMet,
      isCurrent: idx === currentTierIndex,
      isNext: idx === currentTierIndex + 1,
      rackProgressPct: reqRacks > 0 ? Math.min(100, Math.round((cm.commissioned_racks / reqRacks) * 100)) : 100
    };
  });

  const activeContract = contracts.find(c => c.eligible)
    || contracts.find(c => c.status === 'available')
    || contracts.find(c => c.status !== 'completed')
    || contracts[contracts.length - 1]
    || null;

  const tiers = ['All', ...[...new Set(contracts.map(c => c.tier))].sort((a, b) => a - b)];

  const rawPilot = state?.pilotObjective && typeof state.pilotObjective === 'object' ? state.pilotObjective : null;
  const pilotObjective = rawPilot ? {
    ...rawPilot,
    rewardDisplay: `+${formatCredits(rawPilot.credits || 10000)}`,
    canClaimMethod: Boolean(canClaimPilot),
    canClaimNow: Boolean(canClaimPilot && rawPilot.eligible)
  } : null;

  const rawReturns = state?.starterReturns && typeof state.starterReturns === 'object' ? state.starterReturns : null;
  const starterReturns = rawReturns ? {
    ...rawReturns,
    optionalRefundDisplay: `+${formatCredits(rawReturns.optionalRefund || 0)}`,
    totalRefundDisplay: `+${formatCredits(rawReturns.totalRefund || 0)}`,
    canReturnMethod: Boolean(canReturnStarter),
    canReturnOptionalNow: Boolean(canReturnStarter && rawReturns.optionalCount > 0),
    canReturnAnyNow: Boolean(canReturnStarter && rawReturns.eligibleCount > 0)
  } : null;
  const starterBudget = state?.starterBudget && typeof state.starterBudget === 'object' ? { ...state.starterBudget } : null;

  return {
    version: TECH_RACE_CONTRACTS_VERSION,
    pilotObjective,
    starterReturns,
    starterBudget,
    scoreboard: {
      completedCount,
      totalContracts: contracts.length,
      readyCount,
      availableCount,
      lockedCount,
      creditsClaimed,
      creditsClaimedDisplay: formatCredits(creditsClaimed),
      creditsRemaining,
      creditsRemainingDisplay: formatCredits(creditsRemaining),
      creditsTotalPool: creditsClaimed + creditsRemaining,
      claimedDropsCount: Array.isArray(state?.committed?.claimedDrops) ? state.committed.claimedDrops.length : completedCount,
      currentCredits: Number(state?.credits) || 0,
      currentCreditsDisplay: formatCredits(state?.credits),
      tierLabel: state?.tierLabel || (hallTiers[currentTierIndex] ? `Tier ${hallTiers[currentTierIndex].tier} · ${hallTiers[currentTierIndex].name}` : UNAVAILABLE_TEXT),
      evaluatedClusterId: evaluatedCluster?.id || null,
      evaluatedScopeLabel,
      fleetCommissionedRacks: fleetRacks.filter(r => r.commissioned).length,
      clusters,
      bestRivalScore,
      hasCommissionedCluster,
      rivalScoreDisplay: hasCommissionedCluster ? `${formatInt(bestRivalScore)} pts` : 'Not commissioned',
      hallTiers,
      currentTier: hallTiers[currentTierIndex] || null,
      nextTier: hallTiers[currentTierIndex + 1] || null,
      clusterMetrics: cm,
      clusterMetricsDisplay: {
        commissionedRacks: `${cm.commissioned_racks}`,
        minServers: `${cm.min_servers_per_rack}`,
        minSwitches: `${cm.min_switches_per_rack}`,
        minPdus: `${cm.min_pdus_per_rack}`,
        interconnected: cm.interconnected ? 'Linked' : 'Unlinked',
        computePts: `${formatInt(cm.compute_pts)} pts`,
        avgEfficiency: formatPct(cm.avg_efficiency),
        thermalRatio: cm.commissioned_racks > 0 ? formatPct(cm.heat_to_cooling_ratio) : '0% (idle)'
      }
    },
    contracts,
    tiers,
    activeContractId: activeContract?.contractId || null,
    truthNotice: CONTRACT_TRUTH_NOTICE,
    actionNotice: ACTION_SUPPORT_NOTICE
  };
}

/**
 * Pure read-only filter for Challenge Board / Contracts tab entries.
 */
export function filterChallengeContracts(contracts, { tier = 'All', status = 'All', query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return (contracts || []).filter(c => {
    if (tier !== 'All' && Number(c.tier) !== Number(tier)) return false;
    if (status === 'ready' && !c.eligible) return false;
    if (status === 'available' && c.status !== 'available') return false;
    if (status === 'locked' && c.status !== 'locked') return false;
    if (status === 'completed' && c.status !== 'completed') return false;
    if (q) {
      const hay = [
        c.contractId,
        c.title,
        c.summary,
        c.successCriteria,
        c.status,
        `tier ${c.tier}`,
        ...(c.recommendedItems || []).map(i => `${i.skuId} ${i.name}`)
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
