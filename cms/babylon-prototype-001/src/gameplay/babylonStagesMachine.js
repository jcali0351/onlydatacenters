/**
 * GAME-BABYLON-STAGES-002 — Pure Bounded Gameplay State Machine
 * Target integration: https://odcmatrix.com/studio/babylon-prototype-001/index.html (main 114a79a)
 *
 * Scope & Boundaries:
 * - Pure ES module: zero imports of Babylon.js, Havok, Three.js, DOM, or network APIs.
 * - Does NOT touch or duplicate Astra's Hall 04 scene, physics, camera, shaders, or assets.
 * - Emits explicit adapter events referencing existing licensed asset IDs / relative paths.
 * - All currencies, thermal/power figures, parcels, and SKUs are FICTIONAL_ILLUSTRATIVE_GAME_VALUES.
 * - Memory-only persistence by default; optional isolated Babylon storage key
 *   ("odc_babylon_stages_002_save_v1"). Never accesses legacy rampage.html / checkpoint.v2 keys.
 */

export const MODULE_ID = "GAME-BABYLON-STAGES-002";
export const SCHEMA_VERSION = "babylon.stages.v1";
export const BABYLON_STAGES_SAVE_KEY = "odc_babylon_stages_002_save_v1";
export const SIMULATION_DISCLAIMER = "FICTIONAL_ILLUSTRATIVE_GAME_SIMULATION_VALUES_ONLY";

export const STAGE_IDS = Object.freeze({
  STAGE_1_PARCEL: "STAGE_1_CLAIM_AND_CLEAR_PARCEL",
  STAGE_2_SHELL: "STAGE_2_FOUNDATION_AND_ENCLOSED_SHELL",
  STAGE_3_INDOOR_FITOUT: "STAGE_3_INDOOR_RACK_AND_COMPONENT_FITOUT",
  STAGE_4_COMMISSION: "STAGE_4_CLUSTER_COMMISSIONING",
  STAGE_5_PROGRESSION: "STAGE_5_CONTRACTS_REVENUE_AND_LOT_UNLOCK"
});

export const STAGE_ORDER = Object.freeze([
  STAGE_IDS.STAGE_1_PARCEL,
  STAGE_IDS.STAGE_2_SHELL,
  STAGE_IDS.STAGE_3_INDOOR_FITOUT,
  STAGE_IDS.STAGE_4_COMMISSION,
  STAGE_IDS.STAGE_5_PROGRESSION
]);

export const CURRENCY_TYPES = Object.freeze({
  SITE_CASH: "siteCash",
  COMPONENT_CREDITS: "componentCredits"
});

export const ADAPTER_EVENTS = Object.freeze({
  PARCEL_CLAIMED: "odc:babylon:parcelClaimed",
  PARCEL_CLEARED: "odc:babylon:parcelCleared",
  FOUNDATION_ESTABLISHED: "odc:babylon:foundationEstablished",
  SHELL_ENCLOSED_READY: "odc:babylon:shellEnclosedReady",
  PLAYER_ZONE_CHANGED: "odc:babylon:playerZoneChanged",
  STOCKROOM_PURCHASED: "odc:babylon:stockroomPurchased",
  RACK_SLOT_PLACED: "odc:babylon:rackSlotPlaced",
  COMPONENT_INSTALLED: "odc:babylon:componentInstalled",
  PLACEMENT_UNDONE: "odc:babylon:placementUndone",
  ACTION_CANCELLED: "odc:babylon:actionCancelled",
  CLUSTER_COMMISSIONED: "odc:babylon:clusterCommissioned",
  CONTRACT_ACTIVATED: "odc:babylon:contractActivated",
  REVENUE_TICK_CREDITED: "odc:babylon:revenueTickCredited",
  PARCEL_UNLOCKED: "odc:babylon:parcelUnlocked",
  STAGE_ADVANCED: "odc:babylon:stageAdvanced",
  RUN_REPLAY_RESET: "odc:babylon:runReplayReset",
  STATE_RESTORED: "odc:babylon:stateRestored"
});

/**
 * Fictional unoccupied & expansion parcels (illustrative game lots only).
 */
export const FICTIONAL_PARCEL_CATALOG = Object.freeze({
  "LOT-ODC-04A": Object.freeze({
    parcelId: "LOT-ODC-04A",
    label: "Fictional Parcel 04-A (North Sector Annex — Unoccupied)",
    occupied: false,
    initiallyEligible: true,
    claimSiteCashCost: 15000,
    clearDebrisSiteCashCost: 8500,
    foundationSiteCashCost: 24000,
    enclosedShellSiteCashCost: 36000,
    indoorZoneId: "ZONE_HALL_04_INDOOR",
    outdoorZoneId: "ZONE_STREET_04_EXTERIOR",
    unlocksNextParcelId: "LOT-ODC-05B",
    hallAnchorRef: "ANCHOR_HALL_04_INTERIOR"
  }),
  "LOT-ODC-04X-OCCUPIED": Object.freeze({
    parcelId: "LOT-ODC-04X-OCCUPIED",
    label: "Fictional Parcel 04-X ( municipal Substation — Ineligible Occupied)",
    occupied: true,
    initiallyEligible: false,
    claimSiteCashCost: 999999,
    clearDebrisSiteCashCost: 0,
    foundationSiteCashCost: 0,
    enclosedShellSiteCashCost: 0,
    indoorZoneId: null,
    outdoorZoneId: "ZONE_STREET_04_EXTERIOR",
    unlocksNextParcelId: null,
    hallAnchorRef: null
  }),
  "LOT-ODC-05B": Object.freeze({
    parcelId: "LOT-ODC-05B",
    label: "Fictional Parcel 05-B (East Expansion Lot — Unoccupied, Locked Until Stage 5)",
    occupied: false,
    initiallyEligible: false,
    unlockSiteCashCost: 25000,
    claimSiteCashCost: 20000,
    clearDebrisSiteCashCost: 10000,
    foundationSiteCashCost: 30000,
    enclosedShellSiteCashCost: 45000,
    indoorZoneId: "ZONE_HALL_05_INDOOR",
    outdoorZoneId: "ZONE_STREET_05_EXTERIOR",
    unlocksNextParcelId: null,
    hallAnchorRef: "ANCHOR_HALL_05_INTERIOR"
  })
});

/**
 * Indoor-only rack & infrastructure floor slots inside the completed enclosed hall shell.
 * References existing verified prototype GLB relative paths without loading/editing them directly.
 */
export const INDOOR_HALL_SLOTS = Object.freeze({
  "SLOT-INDOOR-RACK-W1": Object.freeze({
    slotId: "SLOT-INDOOR-RACK-W1",
    zone: "INDOOR",
    slotKind: "COMPUTE_RACK",
    label: "West Cold-Aisle Rack Bay W1",
    anchorNodeName: "glbAnchor_rack-hall-four",
    assetRef: "studio/cast/hall-four.glb"
  }),
  "SLOT-INDOOR-RACK-E1": Object.freeze({
    slotId: "SLOT-INDOOR-RACK-E1",
    zone: "INDOOR",
    slotKind: "COMPUTE_RACK",
    label: "East Liquid-Ready Rack Bay E1",
    anchorNodeName: "glbAnchor_rack-hall-liquid",
    assetRef: "studio/cast/hall-liquid.glb"
  }),
  "SLOT-INDOOR-INFRA-P1": Object.freeze({
    slotId: "SLOT-INDOOR-INFRA-P1",
    zone: "INDOOR",
    slotKind: "POWER_UNIT",
    label: "West Perimeter PDU Feed Bay P1",
    anchorNodeName: "westFacilityPdu_9.5",
    assetRef: "ref:existing-hall04-pdu"
  }),
  "SLOT-INDOOR-INFRA-C1": Object.freeze({
    slotId: "SLOT-INDOOR-INFRA-C1",
    zone: "INDOOR",
    slotKind: "COOLING_UNIT",
    label: "East Perimeter Cooling Bay C1",
    anchorNodeName: "eastFacilityCrah_9.5",
    assetRef: "ref:existing-hall04-cooling"
  })
});

/**
 * Illustrative fictional stockroom hardware items priced strictly in componentCredits.
 */
export const FICTIONAL_COMPONENT_CATALOG = Object.freeze({
  "SKU-RACK-STD-42U": Object.freeze({
    skuId: "SKU-RACK-STD-42U",
    category: "RACK_FRAME",
    label: "Illustrative 42U High-Density Air Rack Frame",
    componentCreditCost: 1200,
    coolingType: "AIR",
    simPowerDrawUnits: 2,
    simHeatLoadUnits: 2,
    simComputeScore: 0,
    assetRef: "studio/cast/hall-four.glb"
  }),
  "SKU-RACK-LIQ-48U": Object.freeze({
    skuId: "SKU-RACK-LIQ-48U",
    category: "RACK_FRAME",
    label: "Illustrative 48U Direct-Liquid Manifold Rack Frame",
    componentCreditCost: 1800,
    coolingType: "LIQUID",
    simPowerDrawUnits: 3,
    simHeatLoadUnits: 2,
    simComputeScore: 0,
    assetRef: "studio/cast/hall-liquid.glb"
  }),
  "SKU-GPU-TENSOR-X8": Object.freeze({
    skuId: "SKU-GPU-TENSOR-X8",
    category: "GPU",
    label: "Illustrative Fictional Tensor-X8 Accelerator Sled",
    componentCreditCost: 3400,
    simPowerDrawUnits: 28,
    simHeatLoadUnits: 26,
    simComputeScore: 120,
    assetRef: "ref:existing-hall04-gpu-sled"
  }),
  "SKU-DIMM-DDR5-KIT": Object.freeze({
    skuId: "SKU-DIMM-DDR5-KIT",
    category: "DIMM",
    label: "Illustrative Kit-2 DDR5 Memory Pack (16x Modules)",
    componentCreditCost: 650,
    simPowerDrawUnits: 3,
    simHeatLoadUnits: 3,
    simComputeScore: 25,
    assetRef: "studio/cast/kit2-dimm-ddr5.glb"
  }),
  "SKU-NVME-ARRAY-64T": Object.freeze({
    skuId: "SKU-NVME-ARRAY-64T",
    category: "STORAGE",
    label: "Illustrative Fictional 64TB NVMe Flash Drawer",
    componentCreditCost: 900,
    simPowerDrawUnits: 5,
    simHeatLoadUnits: 5,
    simComputeScore: 30,
    assetRef: "ref:existing-hall04-storage-tray"
  }),
  "SKU-SWITCH-FABRIC-400G": Object.freeze({
    skuId: "SKU-SWITCH-FABRIC-400G",
    category: "SWITCH",
    label: "Illustrative Fictional Top-of-Rack Fabric Switch",
    componentCreditCost: 1100,
    simPowerDrawUnits: 4,
    simHeatLoadUnits: 4,
    simComputeScore: 20,
    assetRef: "ref:existing-hall04-tor-switch"
  }),
  "SKU-PDU-FEED-90U": Object.freeze({
    skuId: "SKU-PDU-FEED-90U",
    category: "POWER",
    label: "Illustrative Fictional Simulated Power Feed Unit (+90 Sim Power)",
    componentCreditCost: 1500,
    simPowerCapacityUnits: 90,
    simPowerDrawUnits: 0,
    simHeatLoadUnits: 2,
    assetRef: "ref:existing-hall04-pdu"
  }),
  "SKU-COOL-AIR-75U": Object.freeze({
    skuId: "SKU-COOL-AIR-75U",
    category: "COOLING",
    coolingModeSupported: "AIR",
    label: "Illustrative Fictional Simulated Air Handler (+75 Sim Cooling)",
    componentCreditCost: 1400,
    simCoolingCapacityUnits: 75,
    simPowerDrawUnits: 8,
    simHeatLoadUnits: 0,
    assetRef: "ref:existing-hall04-cooling"
  }),
  "SKU-COOL-CDU-110U": Object.freeze({
    skuId: "SKU-COOL-CDU-110U",
    category: "COOLING",
    coolingModeSupported: "LIQUID",
    label: "Illustrative Fictional Simulated Liquid CDU Skid (+110 Sim Cooling)",
    componentCreditCost: 2100,
    simCoolingCapacityUnits: 110,
    simPowerDrawUnits: 10,
    simHeatLoadUnits: 0,
    assetRef: " studio/cast/hall-liquid.glb".trim()
  })
});

/**
 * Fictional commercial AI/cloud compute contracts unlocked at Stage 5.
 */
export const FICTIONAL_CONTRACT_CATALOG = Object.freeze({
  "CONTRACT-ODC-REGIONAL-BATCH": Object.freeze({
    contractId: "CONTRACT-ODC-REGIONAL-BATCH",
    title: "Fictional Regional Telemetry Batch Hosting",
    minComputeScore: 160,
    activationBonusSiteCash: 18000,
    activationBonusComponentCredits: 2500,
    tickSiteCashRevenue: 6500,
    tickComponentCreditGrant: 600
  }),
  "CONTRACT-ODC-DENSE-SIM": Object.freeze({
    contractId: "CONTRACT-ODC-DENSE-SIM",
    title: "Fictional Civil Bridge & Rail Archive Simulation Cluster",
    minComputeScore: 195,
    activationBonusSiteCash: 28000,
    activationBonusComponentCredits: 4000,
    tickSiteCashRevenue: 11000,
    tickComponentCreditGrant: 950
  })
});

export const DEFAULT_STARTING_WALLET = Object.freeze({
  siteCash: 115000,
  componentCredits: 16000
});

const REQUIRED_RACK_COMPONENT_CATEGORIES = Object.freeze(["GPU", "DIMM", "STORAGE", "SWITCH"]);

/**
 * Strict nonnegative finite number validator.
 */
export function isNonNegativeFinite(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0 && Number.isSafeInteger(value);
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Creates a clean initial state for GAME-BABYLON-STAGES-002.
 */
export function createInitialGameState(overrides = {}) {
  const startSiteCash = overrides.siteCash ?? DEFAULT_STARTING_WALLET.siteCash;
  const startCredits = overrides.componentCredits ?? DEFAULT_STARTING_WALLET.componentCredits;

  if (!isNonNegativeFinite(startSiteCash) || !isNonNegativeFinite(startCredits)) {
    throw new RangeError("Initial wallet balances must be nonnegative finite numbers.");
  }

  const parcels = {};
  for (const [id, spec] of Object.entries(FICTIONAL_PARCEL_CATALOG)) {
    parcels[id] = {
      parcelId: id,
      occupied: spec.occupied,
      eligible: spec.initiallyEligible && !spec.occupied,
      unlocked: spec.initiallyEligible,
      claimed: false,
      cleared: false,
      foundationBuilt: false,
      shellEnclosed: false,
      walkableOpeningReady: false
    };
  }

  const slots = {};
  for (const [slotId, spec] of Object.entries(INDOOR_HALL_SLOTS)) {
    slots[slotId] = {
      slotId,
      zone: spec.zone,
      slotKind: spec.slotKind,
      installedSkuId: null,
      components: {
        GPU: null,
        DIMM: null,
        STORAGE: null,
        SWITCH: null
      }
    };
  }

  return {
    moduleId: MODULE_ID,
    schemaVersion: SCHEMA_VERSION,
    disclaimer: SIMULATION_DISCLAIMER,
    runNumber: isPositiveInteger(overrides.runNumber) ? overrides.runNumber : 1,
    currentStage: STAGE_IDS.STAGE_1_PARCEL,
    activeParcelId: null,
    playerInsideEnclosedHall: false,
    pendingOperation: null,
    wallets: {
      siteCash: startSiteCash,
      componentCredits: startCredits
    },
    parcels,
    stockroom: {},
    slots,
    cluster: {
      commissioned: false,
      commissionedAtTick: null,
      simPowerCapacityUnits: 0,
      simPowerDrawUnits: 0,
      simCoolingCapacityUnits: 0,
      simHeatLoadUnits: 0,
      simComputeScore: 0,
      coolingCompatible: false
    },
    progression: {
      activeContractId: null,
      completedRevenueTicks: 0,
      unlockedParcelIds: ["LOT-ODC-04A"],
      stage5Completed: false
    },
    ledger: {
      processedTxIds: [],
      rewardedMilestones: [],
      undoStack: []
    }
  };
}

/**
 * Evaluates simulated cluster capacity, power draw, heat load, cooling compatibility, and compute score.
 */
export function evaluateSimulatedCluster(state) {
  let simPowerCapacityUnits = 0;
  let simCoolingCapacityUnits = 0;
  let simPowerDrawUnits = 0;
  let simHeatLoadUnits = 0;
  let simComputeScore = 0;
  let completeRackCount = 0;
  let requiresLiquidCooling = false;
  const supportedCoolingModes = new Set();
  const issues = [];

  for (const slot of Object.values(state.slots)) {
    if (!slot.installedSkuId) continue;
    const baseSpec = FICTIONAL_COMPONENT_CATALOG[slot.installedSkuId];
    if (!baseSpec) continue;

    simPowerDrawUnits += baseSpec.simPowerDrawUnits || 0;
    simHeatLoadUnits += baseSpec.simHeatLoadUnits || 0;
    simComputeScore += baseSpec.simComputeScore || 0;

    if (slot.slotKind === "POWER_UNIT") {
      simPowerCapacityUnits += baseSpec.simPowerCapacityUnits || 0;
    } else if (slot.slotKind === "COOLING_UNIT") {
      simCoolingCapacityUnits += baseSpec.simCoolingCapacityUnits || 0;
      if (baseSpec.coolingModeSupported) {
        supportedCoolingModes.add(baseSpec.coolingModeSupported);
      }
    } else if (slot.slotKind === "COMPUTE_RACK") {
      if (baseSpec.coolingType === "LIQUID") {
        requiresLiquidCooling = true;
      }
      let allCategoriesPresent = true;
      for (const cat of REQUIRED_RACK_COMPONENT_CATEGORIES) {
        const compSku = slot.components[cat];
        if (!compSku) {
          allCategoriesPresent = false;
        } else {
          const compSpec = FICTIONAL_COMPONENT_CATALOG[compSku];
          if (compSpec) {
            simPowerDrawUnits += compSpec.simPowerDrawUnits || 0;
            simHeatLoadUnits += compSpec.simHeatLoadUnits || 0;
            simComputeScore += compSpec.simComputeScore || 0;
          }
        }
      }
      if (allCategoriesPresent) {
        completeRackCount += 1;
      } else {
        issues.push(`Rack ${slot.slotId} requires GPU, DIMM, STORAGE, and SWITCH installed.`);
      }
    }
  }

  if (completeRackCount < 1) {
    issues.push("At least 1 fully populated indoor compute rack (GPU + DIMM + STORAGE + SWITCH) is required.");
  }
  if (simPowerCapacityUnits <= 0) {
    issues.push("No indoor power feed unit (PDU) installed.");
  }
  if (simCoolingCapacityUnits <= 0) {
    issues.push("No indoor cooling unit installed.");
  }
  if (simPowerDrawUnits > simPowerCapacityUnits) {
    issues.push(`Simulated power draw (${simPowerDrawUnits}u) exceeds installed power capacity (${simPowerCapacityUnits}u).`);
  }
  if (simHeatLoadUnits > simCoolingCapacityUnits) {
    issues.push(`Simulated heat load (${simHeatLoadUnits}u) exceeds installed cooling capacity (${simCoolingCapacityUnits}u).`);
  }

  let coolingCompatible = supportedCoolingModes.size > 0;
  if (requiresLiquidCooling && !supportedCoolingModes.has("LIQUID")) {
    coolingCompatible = false;
    issues.push("Liquid-manifold rack requires a LIQUID-capable CDU cooling unit.");
  }

  return {
    readyToCommission: issues.length === 0 && coolingCompatible,
    completeRackCount,
    simPowerCapacityUnits,
    simPowerDrawUnits,
    simCoolingCapacityUnits,
    simHeatLoadUnits,
    simComputeScore,
    coolingCompatible,
    issues
  };
}

/**
 * Isolated storage helper — memory-only by default; if explicit storage object is supplied,
 * reads/writes ONLY BABYLON_STAGES_SAVE_KEY and rejects any non-Babylon key name.
 */
export function createIsolatedBabylonSaveAdapter({ mode = "memory", storage = null, key = BABYLON_STAGES_SAVE_KEY } = {}) {
  if (key !== BABYLON_STAGES_SAVE_KEY) throw Error("Unexpected save key");
  let memorySlot = null;

  return {
    mode,
    key,
    saveSnapshot(snapshot) {
      const serialized = JSON.stringify(snapshot);
      memorySlot = serialized;
      if (mode === "localStorage" && storage && typeof storage.setItem === "function") {
        storage.setItem(key, serialized);
      }
      return serialized.length;
    },
    loadSnapshot() {
      let raw = memorySlot;
      if (mode === "localStorage" && storage && typeof storage.getItem === "function") {
        raw = storage.getItem(key);
      }
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.moduleId !== MODULE_ID || parsed.schemaVersion !== SCHEMA_VERSION) {
        throw new Error("Invalid or incompatible GAME-BABYLON-STAGES-002 save payload.");
      }
      return parsed;
    },
    clearIsolatedSnapshot() {
      memorySlot = null;
      if (mode === "localStorage" && storage && typeof storage.removeItem === "function") {
        storage.removeItem(key);
      }
    }
  };
}

/**
 * Bounded 5-Stage Gameplay State Machine Controller.
 */
export class BabylonStagesController {
  constructor({ initialState = null, saveAdapter = null, onAdapterEvent = null } = {}) {
    this._state = initialState ? this._validateAndCloneState(initialState) : createInitialGameState();
    this._saveAdapter = saveAdapter || createIsolatedBabylonSaveAdapter({ mode: "memory" });
    this._listeners = new Set();
    if (typeof onAdapterEvent === "function") {
      this._listeners.add(onAdapterEvent);
    }
  }

  onEvent(listener) {
    if (typeof listener !== "function") {
      throw new TypeError("Event listener must be a function.");
    }
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  getState() {
    return deepClone(this._state);
  }

  getClusterEvaluation() {
    return evaluateSimulatedCluster(this._state);
  }

  _emit(eventName, payload) {
    const envelope = Object.freeze({
      event: eventName,
      moduleId: MODULE_ID,
      stage: this._state.currentStage,
      payload: Object.freeze(deepClone(payload))
    });
    for (const fn of this._listeners) {
      fn(envelope);
    }
  }

  _fail(code, message) {
    return {
      ok: false,
      code,
      message,
      state: this.getState()
    };
  }

  _ok(code, message, extra = {}) {
    this._saveAdapter.saveSnapshot(this._state);
    return {
      ok: true,
      code,
      message,
      ...extra,
      state: this.getState()
    };
  }

  _checkDuplicateTx(txId) {
    if (txId !== undefined && txId !== null) {
      if (typeof txId !== "string" || txId.trim().length === 0) {
        return "ERR_INVALID_TX_ID";
      }
      if (this._state.ledger.processedTxIds.includes(txId)) {
        return "ERR_DUPLICATE_TRANSACTION";
      }
    }
    return null;
  }

  _recordTx(txId) {
    if (typeof txId === "string" && txId.trim().length > 0) {
      this._state.ledger.processedTxIds.push(txId);
    }
  }

  _debitAtomic(currency, amount) {
    if (!isNonNegativeFinite(amount)) {
      return { ok: false, code: "ERR_NONFINITE_OR_NEGATIVE_AMOUNT", message: "Cost must be a nonnegative finite number." };
    }
    if (currency !== CURRENCY_TYPES.SITE_CASH && currency !== CURRENCY_TYPES.COMPONENT_CREDITS) {
      return { ok: false, code: "ERR_INVALID_CURRENCY", message: `Unknown currency "${currency}".` };
    }
    const current = this._state.wallets[currency];
    if (current < amount) {
      return {
        ok: false,
        code: "ERR_INSUFFICIENT_FUNDS",
        message: `Insufficient ${currency}: need ${amount}, have ${current}.`
      };
    }
    this._state.wallets[currency] = current - amount;
    return { ok: true };
  }

  _creditAtomic(currency, amount) {
    if (!isNonNegativeFinite(amount)) {
      throw new RangeError("Credit amount must be nonnegative finite.");
    }
    this._state.wallets[currency] += amount;
  }

  // ==========================================================================
  // STAGE 1: Claim and clear one eligible fictional unoccupied parcel (siteCash)
  // ==========================================================================
  claimParcel({ parcelId, txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (this._state.currentStage !== STAGE_IDS.STAGE_1_PARCEL) {
      return this._fail("ERR_WRONG_STAGE", "Parcel claiming is only active during Stage 1.");
    }
    const spec = FICTIONAL_PARCEL_CATALOG[parcelId];
    const parcelState = this._state.parcels[parcelId];
    if (!spec || !parcelState) {
      return this._fail("ERR_UNKNOWN_PARCEL", `Unknown fictional parcel "${parcelId}".`);
    }
    if (parcelState.occupied || !parcelState.eligible || !parcelState.unlocked) {
      return this._fail("ERR_INELIGIBLE_PARCEL", `Parcel "${parcelId}" is occupied or locked and cannot be claimed.`);
    }
    if (parcelState.claimed || this._state.activeParcelId) {
      return this._fail("ERR_DUPLICATE_CLAIM", "An eligible parcel has already been claimed for this build stage.");
    }

    const debit = this._debitAtomic(CURRENCY_TYPES.SITE_CASH, spec.claimSiteCashCost);
    if (!debit.ok) return this._fail(debit.code, debit.message);

    parcelState.claimed = true;
    this._state.activeParcelId = parcelId;
    this._recordTx(txId);
    this._state.ledger.undoStack.push({
      kind: "CLAIM_PARCEL",
      parcelId,
      refundCurrency: CURRENCY_TYPES.SITE_CASH,
      refundAmount: spec.claimSiteCashCost
    });

    this._emit(ADAPTER_EVENTS.PARCEL_CLAIMED, {
      parcelId,
      siteCashSpent: spec.claimSiteCashCost,
      anchorRef: spec.hallAnchorRef
    });

    return this._ok("PARCEL_CLAIMED", `Claimed unoccupied fictional parcel ${parcelId}.`);
  }

  clearParcel({ parcelId, txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (this._state.currentStage !== STAGE_IDS.STAGE_1_PARCEL) {
      return this._fail("ERR_WRONG_STAGE", "Parcel clearing is only active during Stage 1.");
    }
    if (!this._state.activeParcelId || this._state.activeParcelId !== parcelId) {
      return this._fail("ERR_PARCEL_NOT_CLAIMED", "Must claim the target parcel before clearing it.");
    }

    const spec = FICTIONAL_PARCEL_CATALOG[parcelId];
    const parcelState = this._state.parcels[parcelId];
    if (parcelState.cleared) {
      return this._fail("ERR_ALREADY_CLEARED", "Parcel is already cleared.");
    }

    const debit = this._debitAtomic(CURRENCY_TYPES.SITE_CASH, spec.clearDebrisSiteCashCost);
    if (!debit.ok) return this._fail(debit.code, debit.message);

    parcelState.cleared = true;
    this._state.currentStage = STAGE_IDS.STAGE_2_SHELL;
    this._state.ledger.undoStack = []; // Stage transition commits Stage 1
    this._recordTx(txId);

    this._emit(ADAPTER_EVENTS.PARCEL_CLEARED, {
      parcelId,
      siteCashSpent: spec.clearDebrisSiteCashCost
    });
    this._emit(ADAPTER_EVENTS.STAGE_ADVANCED, {
      fromStage: STAGE_IDS.STAGE_1_PARCEL,
      toStage: STAGE_IDS.STAGE_2_SHELL,
      parcelId
    });

    return this._ok("PARCEL_CLEARED_STAGE_2", `Cleared ${parcelId} and advanced to Stage 2 (Foundation & Shell).`);
  }

  // ==========================================================================
  // STAGE 2: Foundation & enclosed walkable hall shell/opening (priced in siteCash)
  // ==========================================================================
  buildFoundation({ parcelId, txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (this._state.currentStage !== STAGE_IDS.STAGE_2_SHELL) {
      return this._fail("ERR_WRONG_STAGE", "Foundation construction requires Stage 2.");
    }
    if (parcelId !== this._state.activeParcelId) {
      return this._fail("ERR_PARCEL_MISMATCH", "Foundation must target the active cleared parcel.");
    }

    const spec = FICTIONAL_PARCEL_CATALOG[parcelId];
    const parcelState = this._state.parcels[parcelId];
    if (parcelState.foundationBuilt) {
      return this._fail("ERR_DUPLICATE_FOUNDATION", "Foundation is already established.");
    }

    const debit = this._debitAtomic(CURRENCY_TYPES.SITE_CASH, spec.foundationSiteCashCost);
    if (!debit.ok) return this._fail(debit.code, debit.message);

    parcelState.foundationBuilt = true;
    this._recordTx(txId);
    this._state.ledger.undoStack.push({
      kind: "BUILD_FOUNDATION",
      parcelId,
      refundCurrency: CURRENCY_TYPES.SITE_CASH,
      refundAmount: spec.foundationSiteCashCost
    });

    this._emit(ADAPTER_EVENTS.FOUNDATION_ESTABLISHED, {
      parcelId,
      siteCashSpent: spec.foundationSiteCashCost,
      anchorRef: spec.hallAnchorRef
    });

    return this._ok("FOUNDATION_BUILT", `Established concrete slab foundation on ${parcelId}.`);
  }

  erectEnclosedHallShell({ parcelId, txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (this._state.currentStage !== STAGE_IDS.STAGE_2_SHELL) {
      return this._fail("ERR_WRONG_STAGE", "Enclosed hall shell requires Stage 2.");
    }
    if (parcelId !== this._state.activeParcelId) {
      return this._fail("ERR_PARCEL_MISMATCH", "Shell must target the active parcel.");
    }

    const spec = FICTIONAL_PARCEL_CATALOG[parcelId];
    const parcelState = this._state.parcels[parcelId];
    if (!parcelState.foundationBuilt) {
      return this._fail("ERR_NO_FOUNDATION", "Must build foundation before erecting enclosed hall shell.");
    }
    if (parcelState.shellEnclosed) {
      return this._fail("ERR_DUPLICATE_SHELL", "Enclosed hall shell is already erected.");
    }

    const debit = this._debitAtomic(CURRENCY_TYPES.SITE_CASH, spec.enclosedShellSiteCashCost);
    if (!debit.ok) return this._fail(debit.code, debit.message);

    parcelState.shellEnclosed = true;
    parcelState.walkableOpeningReady = true;
    this._state.currentStage = STAGE_IDS.STAGE_3_INDOOR_FITOUT;
    this._state.ledger.undoStack = []; // Stage transition commits Stage 2
    this._recordTx(txId);

    this._emit(ADAPTER_EVENTS.SHELL_ENCLOSED_READY, {
      parcelId,
      siteCashSpent: spec.enclosedShellSiteCashCost,
      indoorZoneId: spec.indoorZoneId,
      walkableOpeningReady: true
    });
    this._emit(ADAPTER_EVENTS.STAGE_ADVANCED, {
      fromStage: STAGE_IDS.STAGE_2_SHELL,
      toStage: STAGE_IDS.STAGE_3_INDOOR_FITOUT,
      parcelId
    });

    return this._ok("SHELL_READY_STAGE_3", `Enclosed walkable hall shell completed on ${parcelId}; enter hall for Stage 3 fit-out.`);
  }

  // ==========================================================================
  // STAGE 3: Enter completed hall, stockroom purchases (componentCredits),
  //          indoor-only rack/component placement, staged cancel & undo
  // ==========================================================================
  setPlayerZone({ zone } = {}) {
    if (zone !== "INDOOR" && zone !== "OUTDOOR") {
      return this._fail("ERR_INVALID_ZONE", 'Zone must be "INDOOR" or "OUTDOOR".');
    }
    if (zone === "INDOOR") {
      const activeParcel = this._state.activeParcelId ? this._state.parcels[this._state.activeParcelId] : null;
      if (!activeParcel || !activeParcel.shellEnclosed || !activeParcel.walkableOpeningReady) {
        return this._fail("ERR_HALL_NOT_ENCLOSED", "Cannot enter indoor hall before Stage 2 enclosed walkable shell is complete.");
      }
      this._state.playerInsideEnclosedHall = true;
    } else {
      this._state.playerInsideEnclosedHall = false;
    }

    this._emit(ADAPTER_EVENTS.PLAYER_ZONE_CHANGED, {
      zone,
      playerInsideEnclosedHall: this._state.playerInsideEnclosedHall
    });

    return this._ok("PLAYER_ZONE_UPDATED", `Player zone set to ${zone}.`);
  }

  purchaseStockroomItem({ skuId, quantity = 1, currency = CURRENCY_TYPES.COMPONENT_CREDITS, txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    const stageIdx = STAGE_ORDER.indexOf(this._state.currentStage);
    if (stageIdx < STAGE_ORDER.indexOf(STAGE_IDS.STAGE_3_INDOOR_FITOUT)) {
      return this._fail("ERR_WRONG_STAGE", "Stockroom hardware procurement unlocks in Stage 3 once the hall shell is enclosed.");
    }
    if (currency !== CURRENCY_TYPES.COMPONENT_CREDITS) {
      return this._fail("ERR_CURRENCY_SEPARATION", "Hardware components must be purchased strictly with componentCredits, never siteCash.");
    }
    if (!isPositiveInteger(quantity)) {
      return this._fail("ERR_INVALID_QUANTITY", "Purchase quantity must be a positive integer.");
    }

    const sku = FICTIONAL_COMPONENT_CATALOG[skuId];
    if (!sku) {
      return this._fail("ERR_UNKNOWN_SKU", `Unknown stockroom SKU "${skuId}".`);
    }

    const totalCost = sku.componentCreditCost * quantity;
    if (!isNonNegativeFinite(totalCost)) {
      return this._fail("ERR_NONFINITE_COST", "Computed cost is not a nonnegative finite value.");
    }

    const debit = this._debitAtomic(CURRENCY_TYPES.COMPONENT_CREDITS, totalCost);
    if (!debit.ok) return this._fail(debit.code, debit.message);

    this._state.stockroom[skuId] = (this._state.stockroom[skuId] || 0) + quantity;
    this._recordTx(txId);
    this._state.ledger.undoStack.push({
      kind: "PURCHASE_STOCKROOM",
      skuId,
      quantity,
      refundCurrency: CURRENCY_TYPES.COMPONENT_CREDITS,
      refundAmount: totalCost
    });

    this._emit(ADAPTER_EVENTS.STOCKROOM_PURCHASED, {
      skuId,
      quantity,
      componentCreditsSpent: totalCost,
      stockCount: this._state.stockroom[skuId],
      assetRef: sku.assetRef
    });

    return this._ok("STOCKROOM_PURCHASED", `Purchased ${quantity}x ${sku.label} into stockroom.`);
  }

  /**
   * Optional preview/stage operation before committing placement so player/UI can cancel cleanly.
   */
  beginPendingPlacement({ slotId, skuId, placementZone = "INDOOR" } = {}) {
    if (placementZone !== "INDOOR" || !this._state.playerInsideEnclosedHall) {
      return this._fail("ERR_OUTDOOR_PLACEMENT_FORBIDDEN", "Outdoor rack or component placement is forbidden; enter the completed indoor hall.");
    }
    if (!INDOOR_HALL_SLOTS[slotId]) {
      return this._fail("ERR_UNKNOWN_SLOT", `Unknown indoor hall slot "${slotId}".`);
    }
    if (!FICTIONAL_COMPONENT_CATALOG[skuId]) {
      return this._fail("ERR_UNKNOWN_SKU", `Unknown SKU "${skuId}".`);
    }
    this._state.pendingOperation = { slotId, skuId, placementZone };
    return this._ok("PENDING_PLACEMENT_STAGED", `Staged ${skuId} preview on ${slotId}.`);
  }

  cancelPendingOperation() {
    if (!this._state.pendingOperation) {
      return this._fail("ERR_NOTHING_TO_CANCEL", "No pending preview operation to cancel.");
    }
    const cancelled = this._state.pendingOperation;
    this._state.pendingOperation = null;
    this._emit(ADAPTER_EVENTS.ACTION_CANCELLED, cancelled);
    return this._ok("PENDING_OPERATION_CANCELLED", "Cancelled staged placement without spending currency or inventory.");
  }

  /**
   * Places a rack frame, power unit, or cooling unit from stockroom into an indoor floor slot.
   */
  placeSlotUnit({ slotId, skuId, placementZone = "INDOOR", txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    const stageIdx = STAGE_ORDER.indexOf(this._state.currentStage);
    if (stageIdx < STAGE_ORDER.indexOf(STAGE_IDS.STAGE_3_INDOOR_FITOUT)) {
      return this._fail("ERR_WRONG_STAGE", "Indoor rack/unit placement requires Stage 3 or later.");
    }
    if (this._state.cluster.commissioned) {
      return this._fail("ERR_CLUSTER_LOCKED", "Cluster is commissioned; use replay or uncommission before altering structural slots.");
    }
    if (placementZone !== "INDOOR" || !this._state.playerInsideEnclosedHall) {
      return this._fail("ERR_OUTDOOR_PLACEMENT_FORBIDDEN", "Outdoor placement is forbidden for new builds; player must be inside the completed hall.");
    }

    const slotSpec = INDOOR_HALL_SLOTS[slotId];
    const slotState = this._state.slots[slotId];
    if (!slotSpec || !slotState || slotSpec.zone !== "INDOOR") {
      return this._fail("ERR_INVALID_INDOOR_SLOT", `Slot "${slotId}" is not a valid indoor hall slot.`);
    }
    if (slotState.installedSkuId) {
      return this._fail("ERR_SLOT_OCCUPIED", `Slot "${slotId}" already has "${slotState.installedSkuId}" installed.`);
    }

    const sku = FICTIONAL_COMPONENT_CATALOG[skuId];
    if (!sku) {
      return this._fail("ERR_UNKNOWN_SKU", `Unknown SKU "${skuId}".`);
    }

    const expectedCategory =
      slotSpec.slotKind === "COMPUTE_RACK"
        ? "RACK_FRAME"
        : slotSpec.slotKind === "POWER_UNIT"
        ? "POWER"
        : "COOLING";

    if (sku.category !== expectedCategory) {
      return this._fail("ERR_SLOT_CATEGORY_MISMATCH", `Slot "${slotId}" expects ${expectedCategory}, received ${sku.category}.`);
    }
    if ((this._state.stockroom[skuId] || 0) < 1) {
      return this._fail("ERR_NOT_IN_STOCKROOM", `Stockroom has 0 of "${skuId}". Purchase with componentCredits first.`);
    }

    this._state.stockroom[skuId] -= 1;
    slotState.installedSkuId = skuId;
    if (this._state.pendingOperation && this._state.pendingOperation.slotId === slotId) {
      this._state.pendingOperation = null;
    }
    this._recordTx(txId);
    this._state.ledger.undoStack.push({
      kind: "PLACE_SLOT_UNIT",
      slotId,
      skuId
    });

    this._emit(ADAPTER_EVENTS.RACK_SLOT_PLACED, {
      slotId,
      skuId,
      slotKind: slotSpec.slotKind,
      anchorNodeName: slotSpec.anchorNodeName,
      assetRef: sku.assetRef
    });

    this._maybeAdvanceStage3ToStage4();
    return this._ok("SLOT_UNIT_PLACED", `Installed ${sku.label} indoors at ${slotId}.`);
  }

  /**
   * Installs a compute component (GPU, DIMM, STORAGE, SWITCH) from stockroom into an indoor rack slot.
   */
  installRackComponent({ slotId, skuId, placementZone = "INDOOR", txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    const stageIdx = STAGE_ORDER.indexOf(this._state.currentStage);
    if (stageIdx < STAGE_ORDER.indexOf(STAGE_IDS.STAGE_3_INDOOR_FITOUT)) {
      return this._fail("ERR_WRONG_STAGE", "Component installation requires Stage 3 or later.");
    }
    if (this._state.cluster.commissioned) {
      return this._fail("ERR_CLUSTER_LOCKED", "Cluster is already commissioned.");
    }
    if (placementZone !== "INDOOR" || !this._state.playerInsideEnclosedHall) {
      return this._fail("ERR_OUTDOOR_PLACEMENT_FORBIDDEN", "Outdoor component installation is forbidden; player must be indoors.");
    }

    const slotSpec = INDOOR_HALL_SLOTS[slotId];
    const slotState = this._state.slots[slotId];
    if (!slotSpec || !slotState || slotSpec.slotKind !== "COMPUTE_RACK") {
      return this._fail("ERR_NOT_COMPUTE_RACK_SLOT", `Slot "${slotId}" is not an indoor compute rack slot.`);
    }
    if (!slotState.installedSkuId) {
      return this._fail("ERR_NO_RACK_FRAME", `Install a rack frame in "${slotId}" before inserting server components.`);
    }

    const sku = FICTIONAL_COMPONENT_CATALOG[skuId];
    if (!sku || !REQUIRED_RACK_COMPONENT_CATEGORIES.includes(sku.category)) {
      return this._fail("ERR_INVALID_RACK_COMPONENT", `SKU "${skuId}" is not a rack sub-component (GPU/DIMM/STORAGE/SWITCH).`);
    }
    if (slotState.components[sku.category]) {
      return this._fail("ERR_COMPONENT_BAY_OCCUPIED", `Rack "${slotId}" already has a ${sku.category} installed.`);
    }
    if ((this._state.stockroom[skuId] || 0) < 1) {
      return this._fail("ERR_NOT_IN_STOCKROOM", `Stockroom has 0 of "${skuId}".`);
    }

    this._state.stockroom[skuId] -= 1;
    slotState.components[sku.category] = skuId;
    if (this._state.pendingOperation && this._state.pendingOperation.slotId === slotId) {
      this._state.pendingOperation = null;
    }
    this._recordTx(txId);
    this._state.ledger.undoStack.push({
      kind: "INSTALL_RACK_COMPONENT",
      slotId,
      category: sku.category,
      skuId
    });

    this._emit(ADAPTER_EVENTS.COMPONENT_INSTALLED, {
      slotId,
      category: sku.category,
      skuId,
      anchorNodeName: slotSpec.anchorNodeName,
      assetRef: sku.assetRef
    });

    this._maybeAdvanceStage3ToStage4();
    return this._ok("RACK_COMPONENT_INSTALLED", `Installed ${sku.label} (${sku.category}) into ${slotId}.`);
  }

  _maybeAdvanceStage3ToStage4() {
    if (this._state.currentStage !== STAGE_IDS.STAGE_3_INDOOR_FITOUT) return;
    const evalReport = evaluateSimulatedCluster(this._state);
    if (evalReport.readyToCommission) {
      this._state.currentStage = STAGE_IDS.STAGE_4_COMMISSION;
      this._emit(ADAPTER_EVENTS.STAGE_ADVANCED, {
        fromStage: STAGE_IDS.STAGE_3_INDOOR_FITOUT,
        toStage: STAGE_IDS.STAGE_4_COMMISSION,
        clusterPreview: evalReport
      });
    }
  }

  /**
   * Reverses the latest reversible action within the active uncommitted stage/fit-out window.
   */
  undoLastAction() {
    const stack = this._state.ledger.undoStack;
    if (stack.length === 0) {
      return this._fail("ERR_UNDO_EMPTY", "No reversible action available in the current stage.");
    }

    const last = stack[stack.length - 1];

    if (last.kind === "PLACE_SLOT_UNIT") {
      const slotState = this._state.slots[last.slotId];
      const hasSubComponents = Object.values(slotState.components).some(Boolean);
      if (hasSubComponents) {
        return this._fail("ERR_RACK_NOT_EMPTY", "Undo installed rack sub-components before removing the rack frame.");
      }
      stack.pop();
      slotState.installedSkuId = null;
      this._state.stockroom[last.skuId] = (this._state.stockroom[last.skuId] || 0) + 1;
    } else if (last.kind === "INSTALL_RACK_COMPONENT") {
      stack.pop();
      this._state.slots[last.slotId].components[last.category] = null;
      this._state.stockroom[last.skuId] = (this._state.stockroom[last.skuId] || 0) + 1;
    } else if (last.kind === "PURCHASE_STOCKROOM") {
      if ((this._state.stockroom[last.skuId] || 0) < last.quantity) {
        return this._fail("ERR_ITEM_ALREADY_INSTALLED", "Undo placement of the item before refunding its stockroom purchase.");
      }
      stack.pop();
      this._state.stockroom[last.skuId] -= last.quantity;
      this._creditAtomic(last.refundCurrency, last.refundAmount);
    } else if (last.kind === "CLAIM_PARCEL") {
      stack.pop();
      this._state.parcels[last.parcelId].claimed = false;
      this._state.activeParcelId = null;
      this._creditAtomic(last.refundCurrency, last.refundAmount);
    } else if (last.kind === "BUILD_FOUNDATION") {
      stack.pop();
      this._state.parcels[last.parcelId].foundationBuilt = false;
      this._creditAtomic(last.refundCurrency, last.refundAmount);
    } else {
      return this._fail("ERR_UNSUPPORTED_UNDO", "Action cannot be undone.");
    }

    // If undoing hardware drops readiness below Stage 4 threshold before commissioning, return to Stage 3
    if (this._state.currentStage === STAGE_IDS.STAGE_4_COMMISSION && !this._state.cluster.commissioned) {
      const evalReport = evaluateSimulatedCluster(this._state);
      if (!evalReport.readyToCommission) {
        this._state.currentStage = STAGE_IDS.STAGE_3_INDOOR_FITOUT;
      }
    }

    this._emit(ADAPTER_EVENTS.PLACEMENT_UNDONE, last);
    return this._ok("ACTION_UNDONE", `Undid ${last.kind} cleanly.`);
  }

  // ==========================================================================
  // STAGE 4: Commission compatible cluster with simulated power/cooling capacity
  // ==========================================================================
  commissionCluster({ txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (
      this._state.currentStage !== STAGE_IDS.STAGE_4_COMMISSION &&
      this._state.currentStage !== STAGE_IDS.STAGE_3_INDOOR_FITOUT
    ) {
      return this._fail("ERR_WRONG_STAGE", "Cluster commissioning requires Stage 3/4 indoor fit-out.");
    }
    if (!this._state.playerInsideEnclosedHall) {
      return this._fail("ERR_MUST_BE_INDOORS", "Enter the indoor hall to commission the server cluster.");
    }
    if (this._state.cluster.commissioned) {
      return this._fail("ERR_ALREADY_COMMISSIONED", "Cluster is already commissioned; duplicate commissioning prevented.");
    }

    const report = evaluateSimulatedCluster(this._state);
    if (!report.readyToCommission) {
      return this._fail("ERR_COMMISSION_CHECKS_FAILED", report.issues.join(" "));
    }

    this._state.cluster = {
      commissioned: true,
      commissionedAtTick: 0,
      simPowerCapacityUnits: report.simPowerCapacityUnits,
      simPowerDrawUnits: report.simPowerDrawUnits,
      simCoolingCapacityUnits: report.simCoolingCapacityUnits,
      simHeatLoadUnits: report.simHeatLoadUnits,
      simComputeScore: report.simComputeScore,
      coolingCompatible: report.coolingCompatible
    };

    const prevStage = this._state.currentStage;
    this._state.currentStage = STAGE_IDS.STAGE_5_PROGRESSION;
    this._state.ledger.undoStack = []; // Commissioning locks Stage 4 hardware state
    this._recordTx(txId);

    // One-time commissioning milestone grant (idempotent check via rewardedMilestones)
    const milestoneId = `COMMISSION_${this._state.activeParcelId}_RUN_${this._state.runNumber}`;
    let commissioningRewardSiteCash = 0;
    if (!this._state.ledger.rewardedMilestones.includes(milestoneId)) {
      commissioningRewardSiteCash = 12000;
      this._state.ledger.rewardedMilestones.push(milestoneId);
      this._creditAtomic(CURRENCY_TYPES.SITE_CASH, commissioningRewardSiteCash);
    }

    this._emit(ADAPTER_EVENTS.CLUSTER_COMMISSIONED, {
      parcelId: this._state.activeParcelId,
      cluster: this._state.cluster,
      commissioningRewardSiteCash,
      npcCueTarget: "npc-victor",
      npcClipHint: "idle"
    });
    this._emit(ADAPTER_EVENTS.STAGE_ADVANCED, {
      fromStage: prevStage,
      toStage: STAGE_IDS.STAGE_5_PROGRESSION,
      parcelId: this._state.activeParcelId
    });

    return this._ok("CLUSTER_COMMISSIONED_STAGE_5", "Cluster commissioned within simulated power/cooling capacity; Stage 5 contracts unlocked.");
  }

  // ==========================================================================
  // STAGE 5: Contracts, simulated revenue ticks, next lot unlock, & progression
  // ==========================================================================
  activateContract({ contractId, txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (this._state.currentStage !== STAGE_IDS.STAGE_5_PROGRESSION || !this._state.cluster.commissioned) {
      return this._fail("ERR_WRONG_STAGE", "Contracts require a commissioned cluster in Stage 5.");
    }
    const contract = FICTIONAL_CONTRACT_CATALOG[contractId];
    if (!contract) {
      return this._fail("ERR_UNKNOWN_CONTRACT", `Unknown fictional contract "${contractId}".`);
    }
    if (this._state.progression.activeContractId === contractId) {
      return this._fail("ERR_DUPLICATE_CONTRACT", `Contract "${contractId}" is already active.`);
    }
    if (this._state.cluster.simComputeScore < contract.minComputeScore) {
      return this._fail(
        "ERR_INSUFFICIENT_COMPUTE_SCORE",
        `Contract requires simulated compute score ${contract.minComputeScore}, cluster provides ${this._state.cluster.simComputeScore}.`
      );
    }

    this._state.progression.activeContractId = contractId;
    this._recordTx(txId);

    // Prevent duplicate signing bonus on contract switching / re-signing within same run
    const bonusKey = `SIGN_${contractId}_RUN_${this._state.runNumber}`;
    let bonusCash = 0;
    let bonusCredits = 0;
    if (!this._state.ledger.rewardedMilestones.includes(bonusKey)) {
      this._state.ledger.rewardedMilestones.push(bonusKey);
      bonusCash = contract.activationBonusSiteCash;
      bonusCredits = contract.activationBonusComponentCredits;
      this._creditAtomic(CURRENCY_TYPES.SITE_CASH, bonusCash);
      this._creditAtomic(CURRENCY_TYPES.COMPONENT_CREDITS, bonusCredits);
    }

    this._emit(ADAPTER_EVENTS.CONTRACT_ACTIVATED, {
      contractId,
      bonusSiteCashCredited: bonusCash,
      bonusComponentCreditsCredited: bonusCredits,
      npcCueTarget: "npc-associate"
    });

    return this._ok("CONTRACT_ACTIVATED", `Activated ${contract.title}.`);
  }

  collectRevenueTick({ tickId } = {}) {
    if (typeof tickId !== "string" || tickId.trim().length === 0) {
      return this._fail("ERR_INVALID_TICK_ID", "A unique string tickId is required to prevent duplicate revenue payouts.");
    }
    if (this._state.currentStage !== STAGE_IDS.STAGE_5_PROGRESSION || !this._state.cluster.commissioned) {
      return this._fail("ERR_WRONG_STAGE", "Revenue collection requires Stage 5 commissioned cluster.");
    }
    if (!this._state.progression.activeContractId) {
      return this._fail("ERR_NO_ACTIVE_CONTRACT", "Activate a Stage 5 contract before collecting revenue ticks.");
    }

    const milestoneKey = `REV_TICK_${tickId}`;
    if (this._state.ledger.rewardedMilestones.includes(milestoneKey)) {
      return this._fail("ERR_DUPLICATE_REVENUE_TICK", `Revenue tick "${tickId}" was already credited.`);
    }

    const contract = FICTIONAL_CONTRACT_CATALOG[this._state.progression.activeContractId];
    this._state.ledger.rewardedMilestones.push(milestoneKey);
    this._creditAtomic(CURRENCY_TYPES.SITE_CASH, contract.tickSiteCashRevenue);
    this._creditAtomic(CURRENCY_TYPES.COMPONENT_CREDITS, contract.tickComponentCreditGrant);
    this._state.progression.completedRevenueTicks += 1;

    this._emit(ADAPTER_EVENTS.REVENUE_TICK_CREDITED, {
      tickId,
      contractId: contract.contractId,
      siteCashEarned: contract.tickSiteCashRevenue,
      componentCreditsEarned: contract.tickComponentCreditGrant,
      completedRevenueTicks: this._state.progression.completedRevenueTicks
    });

    return this._ok("REVENUE_TICK_CREDITED", `Credited revenue cycle ${tickId}.`);
  }

  unlockNextParcel({ parcelId = "LOT-ODC-05B", txId = null } = {}) {
    const dupErr = this._checkDuplicateTx(txId);
    if (dupErr) return this._fail(dupErr, "Duplicate or invalid transaction identifier rejected.");

    if (this._state.currentStage !== STAGE_IDS.STAGE_5_PROGRESSION || !this._state.cluster.commissioned) {
      return this._fail("ERR_WRONG_STAGE", "Next lot unlock requires Stage 5 commissioned cluster.");
    }
    if (this._state.progression.completedRevenueTicks < 1) {
      return this._fail("ERR_REVENUE_PREREQUISITE", "Complete at least 1 active contract revenue cycle before unlocking the expansion parcel.");
    }

    const spec = FICTIONAL_PARCEL_CATALOG[parcelId];
    const parcelState = this._state.parcels[parcelId];
    if (!spec || !parcelState || spec.occupied) {
      return this._fail("ERR_INVALID_EXPANSION_PARCEL", `Parcel "${parcelId}" cannot be unlocked.`);
    }
    if (parcelState.unlocked || this._state.progression.unlockedParcelIds.includes(parcelId)) {
      return this._fail("ERR_ALREADY_UNLOCKED", `Parcel "${parcelId}" is already unlocked.`);
    }

    const unlockCost = spec.unlockSiteCashCost || 0;
    const debit = this._debitAtomic(CURRENCY_TYPES.SITE_CASH, unlockCost);
    if (!debit.ok) return this._fail(debit.code, debit.message);

    parcelState.unlocked = true;
    parcelState.eligible = true;
    this._state.progression.unlockedParcelIds.push(parcelId);
    this._state.progression.stage5Completed = true;
    this._recordTx(txId);

    this._emit(ADAPTER_EVENTS.PARCEL_UNLOCKED, {
      parcelId,
      siteCashSpent: unlockCost,
      stage5Completed: true
    });

    return this._ok("NEXT_PARCEL_UNLOCKED", `Unlocked expansion parcel ${parcelId}; Stage 1–5 sequence complete!`);
  }

  // ==========================================================================
  // RESUME & REPLAY
  // ==========================================================================
  exportSnapshot() {
    return this.getState();
  }

  resumeFromSnapshot(snapshot) {
    try {
      const validated = this._validateAndCloneState(snapshot);
      this._state = validated;
      this._saveAdapter.saveSnapshot(this._state);
      this._emit(ADAPTER_EVENTS.STATE_RESTORED, {
        currentStage: this._state.currentStage,
        runNumber: this._state.runNumber
      });
      return this._ok("STATE_RESUMED", `Resumed run #${this._state.runNumber} at ${this._state.currentStage}.`);
    } catch (err) {
      return this._fail("ERR_INVALID_SNAPSHOT", err.message);
    }
  }

  resumeFromAdapter() {
    try {
      const loaded = this._saveAdapter.loadSnapshot();
      if (!loaded) {
        return this._fail("ERR_NO_SAVED_STATE", "No saved snapshot exists in the isolated Babylon adapter.");
      }
      return this.resumeFromSnapshot(loaded);
    } catch (err) {
      return this._fail("ERR_CORRUPT_SAVED_STATE", err.message);
    }
  }

  replayNewCycle({ preserveUnlockedLots = false } = {}) {
    const nextRun = this._state.runNumber + 1;
    const previouslyUnlocked = [...this._state.progression.unlockedParcelIds];
    const fresh = createInitialGameState({ runNumber: nextRun });

    if (preserveUnlockedLots) {
      for (const pid of previouslyUnlocked) {
        if (fresh.parcels[pid] && !fresh.parcels[pid].occupied) {
          fresh.parcels[pid].unlocked = true;
          fresh.parcels[pid].eligible = true;
          if (!fresh.progression.unlockedParcelIds.includes(pid)) {
            fresh.progression.unlockedParcelIds.push(pid);
          }
        }
      }
    }

    this._state = fresh;
    this._saveAdapter.saveSnapshot(this._state);
    this._emit(ADAPTER_EVENTS.RUN_REPLAY_RESET, {
      runNumber: nextRun,
      preserveUnlockedLots
    });

    return this._ok("REPLAY_RESET", `Started fresh replay cycle #${nextRun} at Stage 1.`);
  }

  _validateAndCloneState(candidate) {
    if (!candidate || typeof candidate !== "object") {
      throw new Error("Snapshot must be a non-null object.");
    }
    if (candidate.moduleId !== MODULE_ID || candidate.schemaVersion !== SCHEMA_VERSION) {
      throw new Error(`Snapshot schema mismatch: expected ${MODULE_ID} / ${SCHEMA_VERSION}.`);
    }
    if (!STAGE_ORDER.includes(candidate.currentStage)) {
      throw new Error(`Unknown stage identifier "${candidate.currentStage}".`);
    }
    if (
      !candidate.wallets ||
      !isNonNegativeFinite(candidate.wallets.siteCash) ||
      !isNonNegativeFinite(candidate.wallets.componentCredits)
    ) {
      throw new Error("Snapshot wallets must contain nonnegative finite siteCash and componentCredits.");
    }
    return deepClone(candidate);
  }
}
