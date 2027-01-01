// GAME-TECH-RACE-002C: Deterministic contract-specific reward selection
// Minimal delta over 002B:
// Requires actual numeric finite in-range metrics BEFORE comparing;
// rejects missing, string, NaN, Infinity, negative, or boolean channels with zero mutation.

function createSeededRng(seed) {
  let s = (Number(seed) >>> 0);
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

const RARITY_ORDER = ['common', 'rare', 'epic'];

function requireFiniteNumber(metrics, key, { min = 0, max = Infinity, integer = false } = {}) {
  if (!Object.prototype.hasOwnProperty.call(metrics, key)) {
    throw new Error(`INVALID_METRICS: missing ${key}`);
  }
  const val = metrics[key];
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new Error(`INVALID_METRICS: ${key} must be a finite number`);
  }
  if (integer && !Number.isSafeInteger(val)) {
    throw new Error(`INVALID_METRICS: ${key} must be a safe integer`);
  }
  if (val < min || val > max) {
    throw new Error(`INVALID_METRICS: ${key} (${val}) out of range [${min}, ${max}]`);
  }
  return val;
}

function requireBoolean(metrics, key) {
  if (!Object.prototype.hasOwnProperty.call(metrics, key) || typeof metrics[key] !== 'boolean') {
    throw new Error(`INVALID_METRICS: ${key} must be a boolean`);
  }
  return metrics[key];
}

export function assertContractEligible(ext, contractsPack, contractId, metrics) {
  const contract = contractsPack.contracts.find((c) => c.id === contractId);
  if (!contract) throw new Error(`UNKNOWN_CONTRACT_ID: ${contractId}`);

  for (const reqId of contract.requires) {
    const reqContract = contractsPack.contracts.find((c) => c.id === reqId);
    if (!reqContract) throw new Error(`MISSING_PREREQ_DEF: ${reqId}`);
    if (!ext.claimed_drops.includes(reqContract.rewards.claim_key)) {
      throw new Error(`PREREQ_NOT_MET: ${contractId} requires completed ${reqId}`);
    }
  }

  if (ext.claimed_drops.includes(contract.rewards.claim_key)) {
    throw new Error(`DUPLICATE_CLAIM: ${contract.rewards.claim_key} already claimed`);
  }

  if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) {
    throw new Error('INVALID_METRICS: metrics must be a plain object');
  }

  // Validate ALL metric channels strictly BEFORE comparing against gates
  const commissioned_racks = requireFiniteNumber(metrics, 'commissioned_racks', { min: 0, integer: true });
  const min_servers_per_rack = requireFiniteNumber(metrics, 'min_servers_per_rack', { min: 0, integer: true });
  const min_switches_per_rack = requireFiniteNumber(metrics, 'min_switches_per_rack', { min: 0, integer: true });
  const min_pdus_per_rack = requireFiniteNumber(metrics, 'min_pdus_per_rack', { min: 0, integer: true });
  const interconnected = requireBoolean(metrics, 'interconnected');
  const compute_pts = requireFiniteNumber(metrics, 'compute_pts', { min: 0 });
  const avg_efficiency = requireFiniteNumber(metrics, 'avg_efficiency', { min: 0, max: 1 });
  const heat_to_cooling_ratio = requireFiniteNumber(metrics, 'heat_to_cooling_ratio', { min: 0 });

  const g = contract.gates;
  if (commissioned_racks < g.min_commissioned_racks) {
    throw new Error(`GATE_RACKS_FAILED: need >= ${g.min_commissioned_racks}`);
  }
  if (min_servers_per_rack < g.min_servers_per_rack) {
    throw new Error(`GATE_SERVERS_FAILED: need >= ${g.min_servers_per_rack} per rack`);
  }
  if (min_switches_per_rack < g.min_switches_per_rack) {
    throw new Error(`GATE_SWITCHES_FAILED: need >= ${g.min_switches_per_rack} per rack`);
  }
  if (min_pdus_per_rack < g.min_pdus_per_rack) {
    throw new Error(`GATE_PDUS_FAILED: need >= ${g.min_pdus_per_rack} per rack`);
  }
  if (g.require_interconnect && !interconnected) {
    throw new Error('GATE_INTERCONNECT_FAILED: cluster must be interconnected');
  }
  if (compute_pts < g.min_compute_pts) {
    throw new Error(`GATE_COMPUTE_FAILED: need >= ${g.min_compute_pts}`);
  }
  if (avg_efficiency < g.min_avg_efficiency) {
    throw new Error(`GATE_EFFICIENCY_FAILED: need >= ${g.min_avg_efficiency}`);
  }
  if (heat_to_cooling_ratio > g.max_heat_to_cooling_ratio) {
    throw new Error(`GATE_THERMAL_FAILED: heat/cooling ratio must be <= ${g.max_heat_to_cooling_ratio}`);
  }

  return contract;
}

export function claimContractReward(ext, catalog, contractsPack, contractId, metrics, seed = 1001) {
  if (!Number.isSafeInteger(seed) || seed < 0) {
    throw new Error('INVALID_SEED: seed must be a safe non-negative integer');
  }
  const contract = assertContractEligible(ext, contractsPack, contractId, metrics);
  const { loot_pool, guaranteed_rarity, credits, claim_key } = contract.rewards;

  if (!Array.isArray(loot_pool) || loot_pool.length === 0) {
    throw new Error(`EMPTY_LOOT_POOL: ${contractId}`);
  }
  if (!RARITY_ORDER.includes(guaranteed_rarity)) {
    throw new Error(`INVALID_GUARANTEED_RARITY: ${guaranteed_rarity}`);
  }
  if (credits < contractsPack.bounded_progression.min_contract_credits ||
      credits > contractsPack.bounded_progression.max_contract_credits) {
    throw new Error(`CREDITS_OUT_OF_BOUNDS: ${contractId}`);
  }

  const rng = createSeededRng(seed);
  const chosenItemId = loot_pool[Math.floor(rng() * loot_pool.length)];
  const itemDef = catalog.items.find((i) => i.id === chosenItemId);
  if (!itemDef) {
    throw new Error(`UNKNOWN_ITEM_IN_POOL: ${chosenItemId}`);
  }

  const minIdx = RARITY_ORDER.indexOf(guaranteed_rarity);
  const roll = rng();
  const rarityIdx = Math.min(RARITY_ORDER.length - 1, minIdx + (roll > 0.85 ? 1 : 0));
  const chosenRarity = RARITY_ORDER[rarityIdx];

  const partUid = `${claim_key}_${chosenItemId}_${seed}`;
  const part = {
    uid: partUid,
    item_id: chosenItemId,
    rarity: chosenRarity,
    durability: itemDef.base_durability ?? 100,
  };
  ext.claimed_drops.push(claim_key);
  ext.credits += credits;
  ext.inventory.push(part);
  ext.events_log.push({
    tick: ++ext.current_tick,
    type: 'CONTRACT_REWARD_CLAIMED',
    contract_id: contractId,
    claim_key,
    asset_id: itemDef.asset_id,
    uid: part.uid,
    rarity: chosenRarity,
    credits,
  });

  return { contract_id: contractId, claim_key, credits, item: part };
}
