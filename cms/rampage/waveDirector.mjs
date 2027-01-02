/**
 * GAME-LEGACY-WAVES-016A — Total Demolition Arcade Wave Encounter Director
 * Pure JavaScript ES Module (source-only, engine-agnostic Three.js adapter contract).
 *
 * Fictional Roster Guardrail:
 * Strictly restricts encounters to explicitly fictional rival demolition combatants
 * and hostile arcade robots. Neutral NPC classes (pedestrians, vendors, site staff,
 * workers, bystanders, protestors, civilians, or real people/ethnicity tags) are
 * rejected at roster validation, spawn binding, status updates, and defeat/reward events.
 */

export const DIRECTOR_STATES = Object.freeze({
  IDLE: 'IDLE',
  WARMUP: 'WARMUP',
  SPAWNING: 'SPAWNING',
  ACTIVE_WAVE: 'ACTIVE_WAVE',
  INTERMISSION: 'INTERMISSION',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
  EXITED: 'EXITED',
});

export const ALLOWED_MODES = Object.freeze(new Set(['challenge', 'arena']));

export const ALLOWED_FACTIONS = Object.freeze(
  new Set(['fictional_rival_crew', 'hostile_arcade_robot'])
);

export const FORBIDDEN_ROLE_TOKENS = Object.freeze([
  'pedestrian',
  'vendor',
  'staff',
  'worker',
  'civilian',
  'bystander',
  'protestor',
  'protester',
  'spectator',
  'neutral',
  'citizen',
  'tourist',
  'shopkeeper',
  'ethnic',
  'real_person',
]);

/**
 * Default fictional arcade roster: generic fictional role IDs only.
 * Host Three.js game maps `roleId` to its existing enemy prefabs and combat handlers.
 */
export const DEFAULT_FICTIONAL_ROSTER = Object.freeze([
  Object.freeze({
    roleId: 'rival_scrapper',
    faction: 'fictional_rival_crew',
    displayName: 'Scrap-Rig Sprinter',
    minWave: 1,
    budgetCost: 1,
    baseWeight: 40,
    weightGrowth: -2,
    minWeight: 12,
    scoreValue: 100,
    arrivalFxId: 'fx_portal_amber',
  }),
  Object.freeze({
    roleId: 'robo_hopper_drone',
    faction: 'hostile_arcade_robot',
    displayName: 'Hopper Hazard Bot',
    minWave: 1,
    budgetCost: 1,
    baseWeight: 35,
    weightGrowth: -1,
    minWeight: 15,
    scoreValue: 110,
    arrivalFxId: 'fx_beam_cyan',
  }),
  Object.freeze({
    roleId: 'rival_rammer',
    faction: 'fictional_rival_crew',
    displayName: 'Bumper Bruiser',
    minWave: 2,
    budgetCost: 2,
    baseWeight: 24,
    weightGrowth: 2,
    minWeight: 10,
    scoreValue: 220,
    arrivalFxId: 'fx_portal_amber',
  }),
  Object.freeze({
    roleId: 'robo_magnet_strider',
    faction: 'hostile_arcade_robot',
    displayName: 'Mag-Strider Automaton',
    minWave: 2,
    budgetCost: 2,
    baseWeight: 22,
    weightGrowth: 3,
    minWeight: 10,
    scoreValue: 250,
    arrivalFxId: 'fx_beam_cyan',
  }),
  Object.freeze({
    roleId: 'rival_aegis_warden',
    faction: 'fictional_rival_crew',
    displayName: 'Holo-Bumper Warden',
    minWave: 3,
    budgetCost: 3,
    baseWeight: 14,
    weightGrowth: 3,
    minWeight: 8,
    scoreValue: 400,
    arrivalFxId: 'fx_drop_pod_gold',
  }),
  Object.freeze({
    roleId: 'robo_crusher_goliath',
    faction: 'hostile_arcade_robot',
    displayName: 'Crusher Goliath Mech',
    minWave: 4,
    budgetCost: 4,
    baseWeight: 10,
    weightGrowth: 4,
    minWeight: 8,
    scoreValue: 650,
    arrivalFxId: 'fx_drop_pod_violet',
  }),
]);

export const DEFAULT_DIRECTOR_CONFIG = Object.freeze({
  seed: 0x016a2027,
  warmupMs: 1500,
  spawnCadenceMs: 350,
  interWaveDelayMs: 3000,
  waveIntervalMs: 18000,
  timedWaveAdvance: false,
  maxWaves: 0, // 0 = repeatable endless arcade waves
  desktopMaxActive: 14,
  mobileMaxActive: 7,
  desktopActiveBudget: 26,
  mobileActiveBudget: 13,
  isMobile: false,
  baseWaveBudget: 5,
  waveBudgetStep: 3,
  maxWaveBudget: 48,
  waveClearBonusBase: 250,
  waveClearBonusStep: 75,
  spawnZones: Object.freeze([
    'arena_gate_north',
    'arena_gate_east',
    'arena_gate_south',
    'arena_gate_west',
  ]),
});

export function normalizeSeed(seedInput, preserveZero = false) {
  if (typeof seedInput === 'number' && Number.isFinite(seedInput)) {
    const n = seedInput >>> 0;
    return n === 0 && !preserveZero ? 0x016a2027 : n;
  }
  if (typeof seedInput === 'string') {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedInput.length; i += 1) {
      h ^= seedInput.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h === 0 && !preserveZero ? 0x016a2027 : h;
  }
  return 0x016a2027;
}

/**
 * Deterministic 32-bit PRNG (Mulberry32) with inspectable/restorable uint32 state.
 */
export function createSeededRng(seedInput = 0x016a2027) {
  let state = normalizeSeed(seedInput);

  function nextUint32() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  function nextFloat() {
    return nextUint32() / 4294967296;
  }

  function nextInt(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError(`maxExclusive must be a positive integer (got ${maxExclusive}).`);
    }
    return Math.floor(nextFloat() * maxExclusive);
  }

  return {
    nextUint32,
    nextFloat,
    nextInt,
    getState: () => state >>> 0,
    setState: (newState) => {
      state = normalizeSeed(newState, true);
    },
  };
}

/**
 * Enforces fictional roster policy: rival combatants & hostile arcade robots only.
 */
export function validateFictionalRole(role) {
  if (!role || typeof role !== 'object') {
    throw new TypeError('Roster role entry must be an object.');
  }
  const { roleId, faction, budgetCost, scoreValue, minWave } = role;
  if (typeof roleId !== 'string' || !/^[a-z0-9_]{3,48}$/.test(roleId)) {
    throw new Error(
      `Invalid roleId "${String(roleId)}": must be 3..48 lowercase alphanumeric/underscore characters.`
    );
  }
  if (
    role.isNeutral === true ||
    role.npcType === 'neutral' ||
    role.ethnicity !== undefined ||
    role.realPerson !== undefined
  ) {
    throw new Error(
      `Role "${roleId}" violates fictional combatant policy (neutral NPC, ethnicity, or real-person fields are forbidden).`
    );
  }
  if (!ALLOWED_FACTIONS.has(faction)) {
    throw new Error(
      `Invalid faction "${String(faction)}" for role "${roleId}". Allowed factions: ${Array.from(ALLOWED_FACTIONS).join(', ')}.`
    );
  }
  const textScan = `${roleId} ${String(role.displayName || '')}`.toLowerCase();
  for (const token of FORBIDDEN_ROLE_TOKENS) {
    if (textScan.includes(token)) {
      throw new Error(`Forbidden neutral/real-world token "${token}" in role "${roleId}".`);
    }
  }
  if (!Number.isInteger(budgetCost) || budgetCost < 1) {
    throw new Error(`Role "${roleId}" budgetCost must be an integer >= 1.`);
  }
  if (!Number.isInteger(minWave) || minWave < 1) {
    throw new Error(`Role "${roleId}" minWave must be an integer >= 1.`);
  }
  if (typeof scoreValue !== 'number' || !Number.isFinite(scoreValue) || scoreValue < 0) {
    throw new Error(`Role "${roleId}" scoreValue must be a finite number >= 0.`);
  }

  return Object.freeze({
    roleId,
    faction,
    displayName: String(role.displayName || roleId),
    minWave,
    budgetCost,
    baseWeight: Number.isFinite(role.baseWeight) ? Math.max(1, Math.floor(role.baseWeight)) : 10,
    weightGrowth: Number.isFinite(role.weightGrowth) ? Math.floor(role.weightGrowth) : 0,
    minWeight: Number.isFinite(role.minWeight) ? Math.max(1, Math.floor(role.minWeight)) : 1,
    scoreValue: Math.floor(scoreValue),
    arrivalFxId: String(role.arrivalFxId || 'fx_arcade_spawn'),
  });
}

function createNoopAdapter() {
  return {
    spawnEnemy: () => ({ accepted: true }),
    triggerArrivalFx: () => {},
    updateHealthStatusUi: () => {},
    onWaveCountChanged: () => {},
    onEnemyDefeated: () => {},
    grantScoreReward: () => {},
    cleanupEnemy: () => {},
    cleanupEncounterUi: () => {},
    isNeutralEntity: () => false,
  };
}

function validateConfig(rawConfig = {}) {
  const cfg = { ...DEFAULT_DIRECTOR_CONFIG, ...rawConfig };
  if (!Array.isArray(cfg.spawnZones) || cfg.spawnZones.length === 0) {
    throw new Error('spawnZones must be a non-empty array of abstract arena zone IDs.');
  }
  for (const zone of cfg.spawnZones) {
    if (typeof zone !== 'string' || zone.trim().length === 0) {
      throw new Error('Each spawnZone must be a non-empty abstract zone identifier string.');
    }
  }
  for (const key of ['warmupMs', 'spawnCadenceMs', 'interWaveDelayMs', 'waveIntervalMs']) {
    if (typeof cfg[key] !== 'number' || !Number.isFinite(cfg[key]) || cfg[key] < 0) {
      throw new RangeError(`Config "${key}" must be a finite number >= 0.`);
    }
  }
  for (const key of [
    'desktopMaxActive',
    'mobileMaxActive',
    'desktopActiveBudget',
    'mobileActiveBudget',
    'baseWaveBudget',
    'maxWaveBudget',
  ]) {
    if (!Number.isInteger(cfg[key]) || cfg[key] < 1) {
      throw new RangeError(`Config "${key}" must be an integer >= 1.`);
    }
  }
  if (!Number.isInteger(cfg.maxWaves) || cfg.maxWaves < 0) {
    throw new RangeError('Config "maxWaves" must be an integer >= 0.');
  }
  return {
    ...cfg,
    spawnZones: Object.freeze([...cfg.spawnZones]),
  };
}

/**
 * Factory for the deterministic Arcade Wave Encounter Director.
 */
export function createWaveDirector(options = {}) {
  const rosterInput = options.roster ?? DEFAULT_FICTIONAL_ROSTER;
  if (!Array.isArray(rosterInput) || rosterInput.length === 0) {
    throw new Error('Roster must be a non-empty array of fictional roles.');
  }
  const validatedRoster = rosterInput.map(validateFictionalRole);
  const roleById = new Map();
  for (const role of validatedRoster) {
    if (roleById.has(role.roleId)) {
      throw new Error(`Duplicate roleId "${role.roleId}" in roster.`);
    }
    roleById.set(role.roleId, role);
  }

  let config = validateConfig(options.config);
  const adapter = { ...createNoopAdapter(), ...(options.adapter || {}) };
  const rng = createSeededRng(config.seed);

  let state = DIRECTOR_STATES.IDLE;
  let pausedFromState = null;
  let activeMode = null;
  let sessionId = null;
  let elapsedActiveMs = 0;
  let phaseRemainingMs = 0;
  let waveElapsedMs = 0;
  let spawnCooldownMs = 0;
  let currentWave = 0;
  let nextUnitSeq = 1;
  let totalDefeated = 0;
  let totalScoreGranted = 0;

  let pendingQueue = [];
  const activeUnits = new Map();
  const spawnedInstanceIds = new Set();
  const rewardedInstanceIds = new Set();
  const rewardedWaveClearNumbers = new Set();

  function getEffectiveCaps() {
    const isMobile = Boolean(config.isMobile);
    return {
      isMobile,
      maxActive: isMobile ? config.mobileMaxActive : config.desktopMaxActive,
      maxActiveBudget: isMobile ? config.mobileActiveBudget : config.desktopActiveBudget,
    };
  }

  function getCurrentActiveBudget() {
    let sum = 0;
    for (const unit of activeUnits.values()) {
      sum += unit.budgetCost;
    }
    return sum;
  }

  function emitUiSnapshot(reason) {
    const caps = getEffectiveCaps();
    adapter.updateHealthStatusUi({
      reason,
      state,
      mode: activeMode,
      waveNumber: currentWave,
      activeCount: activeUnits.size,
      pendingCount: pendingQueue.length,
      activeBudget: getCurrentActiveBudget(),
      maxActive: caps.maxActive,
      maxActiveBudget: caps.maxActiveBudget,
      isMobile: caps.isMobile,
      totalDefeated,
      totalScoreGranted,
      units: Array.from(activeUnits.values()).map((u) => ({
        instanceId: u.instanceId,
        roleId: u.roleId,
        faction: u.faction,
        waveNumber: u.waveNumber,
        healthRatio: u.healthRatio,
        statusTag: u.statusTag,
      })),
    });
  }

  function computeRoleWeight(role, waveNumber) {
    const wavesSinceUnlock = Math.max(0, waveNumber - role.minWave);
    return Math.max(role.minWeight, role.baseWeight + wavesSinceUnlock * role.weightGrowth);
  }

  function pickWeightedRole(candidates, waveNumber) {
    let totalWeight = 0;
    const weights = candidates.map((role) => {
      const w = computeRoleWeight(role, waveNumber);
      totalWeight += w;
      return w;
    });
    let roll = rng.nextInt(totalWeight);
    for (let i = 0; i < candidates.length; i += 1) {
      if (roll < weights[i]) {
        return candidates[i];
      }
      roll -= weights[i];
    }
    return candidates[candidates.length - 1];
  }

  function buildWaveSpawnPlan(waveNumber) {
    const rawBudget = config.baseWaveBudget + (waveNumber - 1) * config.waveBudgetStep;
    let remainingBudget = Math.min(config.maxWaveBudget, rawBudget);
    const eligible = validatedRoster.filter((r) => r.minWave <= waveNumber);
    const minCost = Math.min(...eligible.map((r) => r.budgetCost));

    const chosenRoles = [];

    // Feature newly unlocked role tier on its debut wave if budget permits
    const newlyUnlocked = eligible.filter(
      (r) => r.minWave === waveNumber && r.budgetCost <= remainingBudget
    );
    if (newlyUnlocked.length > 0) {
      const featured = pickWeightedRole(newlyUnlocked, waveNumber);
      chosenRoles.push(featured);
      remainingBudget -= featured.budgetCost;
    }

    while (remainingBudget >= minCost) {
      const affordable = eligible.filter((r) => r.budgetCost <= remainingBudget);
      if (affordable.length === 0) break;

      let pool = affordable;
      if (chosenRoles.length >= 2 && affordable.length > 1) {
        const lastA = chosenRoles[chosenRoles.length - 1].roleId;
        const lastB = chosenRoles[chosenRoles.length - 2].roleId;
        if (lastA === lastB) {
          const nonRepeating = affordable.filter((r) => r.roleId !== lastA);
          if (nonRepeating.length > 0) pool = nonRepeating;
        }
      }

      if (chosenRoles.length >= 1 && affordable.length > 1) {
        const distinctIds = new Set(chosenRoles.map((r) => r.roleId));
        if (distinctIds.size === 1 && remainingBudget <= minCost * 2) {
          const distinctPool = affordable.filter((r) => !distinctIds.has(r.roleId));
          if (distinctPool.length > 0) pool = distinctPool;
        }
      }

      const picked = pickWeightedRole(pool, waveNumber);
      chosenRoles.push(picked);
      remainingBudget -= picked.budgetCost;
    }

    for (let i = chosenRoles.length - 1; i > 0; i -= 1) {
      const j = rng.nextInt(i + 1);
      const tmp = chosenRoles[i];
      chosenRoles[i] = chosenRoles[j];
      chosenRoles[j] = tmp;
    }

    return chosenRoles.map((role) => {
      const zoneIdx = rng.nextInt(config.spawnZones.length);
      const instanceId = `${sessionId}_w${waveNumber}_u${nextUnitSeq++}`;
      return {
        instanceId,
        roleId: role.roleId,
        faction: role.faction,
        waveNumber,
        spawnZoneId: config.spawnZones[zoneIdx],
        arrivalFxId: role.arrivalFxId,
        budgetCost: role.budgetCost,
        scoreValue: role.scoreValue,
      };
    });
  }

  function beginWave(waveNumber) {
    currentWave = waveNumber;
    waveElapsedMs = 0;
    spawnCooldownMs = 0;
    const plan = buildWaveSpawnPlan(waveNumber);
    pendingQueue.push(...plan);
    state = DIRECTOR_STATES.SPAWNING;

    adapter.onWaveCountChanged({
      waveNumber: currentWave,
      maxWaves: config.maxWaves,
      plannedCount: plan.length,
      totalQueuedCount: pendingQueue.length,
      mode: activeMode,
    });
    emitUiSnapshot('wave_started');
  }

  function trySpawnAvailableUnits() {
    const caps = getEffectiveCaps();

    while (pendingQueue.length > 0 && spawnCooldownMs <= 0) {
      if (activeUnits.size >= caps.maxActive) {
        break;
      }
      const currentBudget = getCurrentActiveBudget();
      let pickIndex = -1;
      for (let i = 0; i < pendingQueue.length; i += 1) {
        const candidate = pendingQueue[i];
        const fitsBudget = currentBudget + candidate.budgetCost <= caps.maxActiveBudget;
        const singleHeavyFallback = activeUnits.size === 0 && i === 0;
        if (fitsBudget || singleHeavyFallback) {
          pickIndex = i;
          break;
        }
      }

      if (pickIndex === -1) {
        break;
      }

      const [descriptor] = pendingQueue.splice(pickIndex, 1);

      if (spawnedInstanceIds.has(descriptor.instanceId) || activeUnits.has(descriptor.instanceId)) {
        continue;
      }

      const role = roleById.get(descriptor.roleId);
      if (!role) {
        throw new Error(`Unknown roleId "${descriptor.roleId}" in spawn queue.`);
      }

      adapter.triggerArrivalFx({
        instanceId: descriptor.instanceId,
        roleId: role.roleId,
        faction: role.faction,
        arrivalFxId: descriptor.arrivalFxId,
        spawnZoneId: descriptor.spawnZoneId,
        waveNumber: descriptor.waveNumber,
      });

      const spawnResult = adapter.spawnEnemy({
        instanceId: descriptor.instanceId,
        roleId: role.roleId,
        faction: role.faction,
        displayName: role.displayName,
        spawnZoneId: descriptor.spawnZoneId,
        waveNumber: descriptor.waveNumber,
        budgetCost: role.budgetCost,
        isNeutral: false,
      });

      if (spawnResult && spawnResult.isNeutral === true) {
        throw new Error(
          `Adapter attempted to bind neutral NPC to hostile wave unit "${descriptor.instanceId}".`
        );
      }

      if (spawnResult?.accepted === false) {
        pendingQueue.push(descriptor);
        spawnCooldownMs = Math.max(100, config.spawnCadenceMs);
        break;
      }
      spawnedInstanceIds.add(descriptor.instanceId);
      activeUnits.set(descriptor.instanceId, {
        instanceId: descriptor.instanceId,
        roleId: role.roleId,
        faction: role.faction,
        waveNumber: descriptor.waveNumber,
        spawnZoneId: descriptor.spawnZoneId,
        budgetCost: role.budgetCost,
        scoreValue: role.scoreValue,
        healthRatio: 1,
        statusTag: 'active',
        hostHandle:
          spawnResult && typeof spawnResult === 'object' ? (spawnResult.handle ?? null) : null,
      });

      spawnCooldownMs = config.spawnCadenceMs;
      emitUiSnapshot('unit_spawned');

      if (config.spawnCadenceMs > 0) {
        break;
      }
    }

    if (pendingQueue.length === 0 && state === DIRECTOR_STATES.SPAWNING) {
      state = DIRECTOR_STATES.ACTIVE_WAVE;
      emitUiSnapshot('wave_fully_spawned');
    }
  }

  function handleWaveClearedIfReady() {
    if (
      (state !== DIRECTOR_STATES.ACTIVE_WAVE && state !== DIRECTOR_STATES.SPAWNING) ||
      pendingQueue.length > 0 ||
      activeUnits.size > 0
    ) {
      return;
    }

    if (!rewardedWaveClearNumbers.has(currentWave)) {
      rewardedWaveClearNumbers.add(currentWave);
      const bonus =
        config.waveClearBonusBase + Math.max(0, currentWave - 1) * config.waveClearBonusStep;
      totalScoreGranted += bonus;
      adapter.grantScoreReward({
        rewardId: `${sessionId}_wave_clear_${currentWave}`,
        type: 'wave_clear',
        waveNumber: currentWave,
        points: bonus,
        totalScoreGranted,
      });
    }

    if (config.maxWaves > 0 && currentWave >= config.maxWaves) {
      state = DIRECTOR_STATES.COMPLETED;
      phaseRemainingMs = 0;
      emitUiSnapshot('encounter_completed');
      return;
    }

    if (config.interWaveDelayMs === 0) {
      beginWave(currentWave + 1);
      trySpawnAvailableUnits();
    } else {
      state = DIRECTOR_STATES.INTERMISSION;
      phaseRemainingMs = config.interWaveDelayMs;
      emitUiSnapshot('intermission_started');
    }
  }

  function start(startOptions = {}) {
    const requestedMode =
      typeof startOptions.mode === 'string' ? startOptions.mode.trim().toLowerCase() : '';
    if (!ALLOWED_MODES.has(requestedMode)) {
      throw new Error(
        `WaveDirector starts only in explicit "challenge" or "arena" mode (received "${String(startOptions.mode)}").`
      );
    }
    if (
      state !== DIRECTOR_STATES.IDLE &&
      state !== DIRECTOR_STATES.EXITED &&
      state !== DIRECTOR_STATES.COMPLETED
    ) {
      throw new Error(`Cannot start encounter from active state "${state}". Exit or cancel first.`);
    }

    if (startOptions.config) {
      config = validateConfig({ ...config, ...startOptions.config });
    }
    const effectiveSeed = startOptions.seed !== undefined ? startOptions.seed : config.seed;
    config = { ...config, seed: effectiveSeed };
    rng.setState(normalizeSeed(effectiveSeed));

    activeMode = requestedMode;
    sessionId = `td016a_${rng.getState().toString(16)}`;
    elapsedActiveMs = 0;
    waveElapsedMs = 0;
    spawnCooldownMs = 0;
    currentWave = 0;
    nextUnitSeq = 1;
    totalDefeated = 0;
    totalScoreGranted = 0;
    pausedFromState = null;
    pendingQueue = [];
    activeUnits.clear();
    spawnedInstanceIds.clear();
    rewardedInstanceIds.clear();
    rewardedWaveClearNumbers.clear();

    if (config.warmupMs > 0) {
      state = DIRECTOR_STATES.WARMUP;
      phaseRemainingMs = config.warmupMs;
      emitUiSnapshot('warmup_started');
    } else {
      phaseRemainingMs = 0;
      beginWave(1);
      trySpawnAvailableUnits();
    }

    return getStatus();
  }

  function update(deltaMs) {
    if (typeof deltaMs !== 'number' || !Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError(`deltaMs must be a finite number >= 0 (got ${deltaMs}).`);
    }
    if (
      deltaMs === 0 ||
      state === DIRECTOR_STATES.IDLE ||
      state === DIRECTOR_STATES.PAUSED ||
      state === DIRECTOR_STATES.COMPLETED ||
      state === DIRECTOR_STATES.EXITED
    ) {
      return getStatus();
    }

    let remainingStep = deltaMs;
    while (remainingStep > 0) {
      if (state === DIRECTOR_STATES.WARMUP) {
        const consume = Math.min(remainingStep, phaseRemainingMs);
        elapsedActiveMs += consume;
        phaseRemainingMs -= consume;
        remainingStep -= consume;
        if (phaseRemainingMs <= 0) {
          phaseRemainingMs = 0;
          beginWave(1);
          trySpawnAvailableUnits();
        }
        continue;
      }

      if (state === DIRECTOR_STATES.INTERMISSION) {
        const consume = Math.min(remainingStep, phaseRemainingMs);
        elapsedActiveMs += consume;
        phaseRemainingMs -= consume;
        remainingStep -= consume;
        if (phaseRemainingMs <= 0) {
          phaseRemainingMs = 0;
          beginWave(currentWave + 1);
          trySpawnAvailableUnits();
        }
        continue;
      }

      if (state === DIRECTOR_STATES.SPAWNING || state === DIRECTOR_STATES.ACTIVE_WAVE) {
        let nextBoundary = remainingStep;
        if (spawnCooldownMs > 0) {
          nextBoundary = Math.min(nextBoundary, spawnCooldownMs);
        }
        if (
          config.timedWaveAdvance &&
          config.waveIntervalMs > 0 &&
          (config.maxWaves === 0 || currentWave < config.maxWaves)
        ) {
          const timeToNextWave = Math.max(1, config.waveIntervalMs - waveElapsedMs);
          nextBoundary = Math.min(nextBoundary, timeToNextWave);
        }

        const consume = Math.max(0, nextBoundary);
        elapsedActiveMs += consume;
        waveElapsedMs += consume;
        remainingStep -= consume;

        if (spawnCooldownMs > 0) {
          spawnCooldownMs = Math.max(0, spawnCooldownMs - consume);
        }

        trySpawnAvailableUnits();

        if (
          config.timedWaveAdvance &&
          config.waveIntervalMs > 0 &&
          waveElapsedMs >= config.waveIntervalMs &&
          (config.maxWaves === 0 || currentWave < config.maxWaves)
        ) {
          beginWave(currentWave + 1);
          trySpawnAvailableUnits();
        } else {
          handleWaveClearedIfReady();
        }

        if (
          state === DIRECTOR_STATES.COMPLETED ||
          state === DIRECTOR_STATES.EXITED ||
          consume === 0
        ) {
          break;
        }
      }
    }

    return getStatus();
  }

  function reportUnitStatus(instanceId, patch = {}) {
    if (state === DIRECTOR_STATES.EXITED || state === DIRECTOR_STATES.IDLE) {
      return false;
    }
    if (
      patch.isNeutral === true ||
      patch.npcType === 'neutral' ||
      adapter.isNeutralEntity(instanceId, patch) === true
    ) {
      return false;
    }
    const unit = activeUnits.get(instanceId);
    if (!unit) return false;

    if (typeof patch.healthRatio === 'number' && Number.isFinite(patch.healthRatio)) {
      unit.healthRatio = Math.max(0, Math.min(1, patch.healthRatio));
    }
    if (typeof patch.statusTag === 'string' && patch.statusTag.length > 0) {
      unit.statusTag = patch.statusTag;
    }
    emitUiSnapshot('unit_status_updated');
    return true;
  }

  function notifyDefeated(event) {
    const payload = typeof event === 'string' ? { instanceId: event } : event || {};
    const { instanceId } = payload;

    if (state === DIRECTOR_STATES.IDLE || state === DIRECTOR_STATES.EXITED) {
      return { handled: false, reason: 'inactive_director' };
    }

    if (
      payload.isNeutral === true ||
      payload.npcType === 'neutral' ||
      adapter.isNeutralEntity(instanceId, payload) === true
    ) {
      return { handled: false, reason: 'neutral_entity_ignored' };
    }

    if (typeof instanceId !== 'string' || instanceId.length === 0) {
      return { handled: false, reason: 'invalid_instance_id' };
    }

    if (rewardedInstanceIds.has(instanceId)) {
      return { handled: false, reason: 'duplicate_defeat_ignored' };
    }

    const unit = activeUnits.get(instanceId);
    if (!unit) {
      return { handled: false, reason: 'untracked_entity_ignored' };
    }

    rewardedInstanceIds.add(instanceId);
    activeUnits.delete(instanceId);
    totalDefeated += 1;
    totalScoreGranted += unit.scoreValue;

    adapter.onEnemyDefeated({
      instanceId: unit.instanceId,
      roleId: unit.roleId,
      faction: unit.faction,
      waveNumber: unit.waveNumber,
      totalDefeated,
    });

    adapter.grantScoreReward({
      rewardId: `${unit.instanceId}_defeat`,
      type: 'unit_defeat',
      instanceId: unit.instanceId,
      roleId: unit.roleId,
      waveNumber: unit.waveNumber,
      points: unit.scoreValue,
      totalScoreGranted,
    });

    adapter.cleanupEnemy({
      instanceId: unit.instanceId,
      roleId: unit.roleId,
      reason: 'defeated',
      hostHandle: unit.hostHandle,
    });

    emitUiSnapshot('unit_defeated');

    if (state !== DIRECTOR_STATES.PAUSED) {
      trySpawnAvailableUnits();
      handleWaveClearedIfReady();
    }

    return {
      handled: true,
      pointsGranted: unit.scoreValue,
      waveNumber: currentWave,
      state,
    };
  }

  function pause() {
    if (
      state === DIRECTOR_STATES.WARMUP ||
      state === DIRECTOR_STATES.SPAWNING ||
      state === DIRECTOR_STATES.ACTIVE_WAVE ||
      state === DIRECTOR_STATES.INTERMISSION
    ) {
      pausedFromState = state;
      state = DIRECTOR_STATES.PAUSED;
      emitUiSnapshot('paused');
      return true;
    }
    return false;
  }

  function resume() {
    if (state === DIRECTOR_STATES.PAUSED && pausedFromState) {
      state = pausedFromState;
      pausedFromState = null;
      trySpawnAvailableUnits();
      handleWaveClearedIfReady();
      emitUiSnapshot('resumed');
      return true;
    }
    return false;
  }

  function setMobileMode(isMobile) {
    config = { ...config, isMobile: Boolean(isMobile) };
    if (state === DIRECTOR_STATES.SPAWNING) {
      trySpawnAvailableUnits();
    }
    if (state !== DIRECTOR_STATES.IDLE && state !== DIRECTOR_STATES.EXITED) {
      emitUiSnapshot('device_budget_changed');
    }
    return getEffectiveCaps();
  }

  function exit(reason = 'exited') {
    const unitsToCleanup = Array.from(activeUnits.values());
    activeUnits.clear();
    pendingQueue = [];
    pausedFromState = null;
    phaseRemainingMs = 0;
    spawnCooldownMs = 0;
    state = DIRECTOR_STATES.EXITED;

    for (const unit of unitsToCleanup) {
      adapter.cleanupEnemy({
        instanceId: unit.instanceId,
        roleId: unit.roleId,
        reason,
        hostHandle: unit.hostHandle,
      });
    }

    adapter.cleanupEncounterUi({
      reason,
      mode: activeMode,
      cleanedUnitCount: unitsToCleanup.length,
      finalWave: currentWave,
      totalDefeated,
      totalScoreGranted,
    });

    return {
      state,
      cleanedUnitCount: unitsToCleanup.length,
    };
  }

  function cancel() {
    return exit('cancelled');
  }

  function serialize() {
    return {
      schemaVersion: 'GAME-LEGACY-WAVES-016A.v1',
      state,
      pausedFromState,
      activeMode,
      sessionId,
      rngState: rng.getState(),
      config: {
        ...config,
        spawnZones: [...config.spawnZones],
      },
      elapsedActiveMs,
      phaseRemainingMs,
      waveElapsedMs,
      spawnCooldownMs,
      currentWave,
      nextUnitSeq,
      totalDefeated,
      totalScoreGranted,
      pendingQueue: pendingQueue.map((item) => ({ ...item })),
      activeUnits: Array.from(activeUnits.values()).map((u) => ({
        instanceId: u.instanceId,
        roleId: u.roleId,
        faction: u.faction,
        waveNumber: u.waveNumber,
        spawnZoneId: u.spawnZoneId,
        budgetCost: u.budgetCost,
        scoreValue: u.scoreValue,
        healthRatio: u.healthRatio,
        statusTag: u.statusTag,
      })),
      spawnedInstanceIds: Array.from(spawnedInstanceIds),
      rewardedInstanceIds: Array.from(rewardedInstanceIds),
      rewardedWaveClearNumbers: Array.from(rewardedWaveClearNumbers),
    };
  }

  function restore(snapshot, restoreOptions = {}) {
    if (!snapshot || snapshot.schemaVersion !== 'GAME-LEGACY-WAVES-016A.v1') {
      throw new Error('Incompatible or missing WaveDirector snapshot schemaVersion.');
    }
    if (snapshot.activeMode !== null && !ALLOWED_MODES.has(snapshot.activeMode)) {
      throw new Error(`Invalid snapshot activeMode "${String(snapshot.activeMode)}".`);
    }

    if (activeUnits.size > 0) {
      for (const unit of activeUnits.values()) {
        adapter.cleanupEnemy({
          instanceId: unit.instanceId,
          roleId: unit.roleId,
          reason: 'restore_replace',
          hostHandle: unit.hostHandle,
        });
      }
      activeUnits.clear();
    }

    config = validateConfig(snapshot.config);
    rng.setState(snapshot.rngState);
    state = snapshot.state;
    pausedFromState = snapshot.pausedFromState;
    activeMode = snapshot.activeMode;
    sessionId = snapshot.sessionId;
    elapsedActiveMs = snapshot.elapsedActiveMs;
    phaseRemainingMs = snapshot.phaseRemainingMs;
    waveElapsedMs = snapshot.waveElapsedMs;
    spawnCooldownMs = snapshot.spawnCooldownMs;
    currentWave = snapshot.currentWave;
    nextUnitSeq = snapshot.nextUnitSeq;
    totalDefeated = snapshot.totalDefeated;
    totalScoreGranted = snapshot.totalScoreGranted;

    pendingQueue = snapshot.pendingQueue.map((item) => {
      if (!roleById.has(item.roleId)) {
        throw new Error(`Snapshot references unknown roleId "${item.roleId}".`);
      }
      return { ...item };
    });

    spawnedInstanceIds.clear();
    for (const id of snapshot.spawnedInstanceIds) spawnedInstanceIds.add(id);

    rewardedInstanceIds.clear();
    for (const id of snapshot.rewardedInstanceIds) rewardedInstanceIds.add(id);

    rewardedWaveClearNumbers.clear();
    for (const w of snapshot.rewardedWaveClearNumbers) rewardedWaveClearNumbers.add(w);

    const rehydrateActive = restoreOptions.rehydrateActive !== false;
    for (const savedUnit of snapshot.activeUnits) {
      const role = roleById.get(savedUnit.roleId);
      if (!role) {
        throw new Error(`Snapshot active unit references unknown roleId "${savedUnit.roleId}".`);
      }
      let hostHandle = null;
      if (rehydrateActive) {
        const res = adapter.spawnEnemy({
          instanceId: savedUnit.instanceId,
          roleId: role.roleId,
          faction: role.faction,
          displayName: role.displayName,
          spawnZoneId: savedUnit.spawnZoneId,
          waveNumber: savedUnit.waveNumber,
          budgetCost: role.budgetCost,
          isNeutral: false,
          isRehydrated: true,
          healthRatio: savedUnit.healthRatio,
          statusTag: savedUnit.statusTag,
        });
        hostHandle = res && typeof res === 'object' ? (res.handle ?? null) : null;
      }
      spawnedInstanceIds.add(savedUnit.instanceId);
      activeUnits.set(savedUnit.instanceId, {
        ...savedUnit,
        hostHandle,
      });
    }

    if (state !== DIRECTOR_STATES.IDLE && state !== DIRECTOR_STATES.EXITED) {
      adapter.onWaveCountChanged({
        waveNumber: currentWave,
        maxWaves: config.maxWaves,
        plannedCount: pendingQueue.length + activeUnits.size,
        totalQueuedCount: pendingQueue.length,
        mode: activeMode,
        restored: true,
      });
      emitUiSnapshot('restored');
    }

    return getStatus();
  }

  function getStatus() {
    const caps = getEffectiveCaps();
    return {
      state,
      pausedFromState,
      mode: activeMode,
      sessionId,
      waveNumber: currentWave,
      elapsedActiveMs,
      waveElapsedMs,
      phaseRemainingMs,
      activeCount: activeUnits.size,
      pendingCount: pendingQueue.length,
      activeBudget: getCurrentActiveBudget(),
      maxActive: caps.maxActive,
      maxActiveBudget: caps.maxActiveBudget,
      isMobile: caps.isMobile,
      totalDefeated,
      totalScoreGranted,
      activeUnitIds: Array.from(activeUnits.keys()),
    };
  }

  return Object.freeze({
    start,
    update,
    pause,
    resume,
    notifyDefeated,
    reportUnitStatus,
    setMobileMode,
    exit,
    cancel,
    serialize,
    restore,
    getStatus,
    getRoster: () => [...validatedRoster],
  });
}
