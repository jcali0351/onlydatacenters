/**
 * GAME-BABYLON-STAGES-002 — Automated Pure ES Module Test Suite
 * Run on Windows/Node (>=18.18):
 *   node ./tests/babylonStagesMachine.test.mjs
 */

import assert from "node:assert/strict";
import {
  ADAPTER_EVENTS,
  BABYLON_STAGES_SAVE_KEY,
  BabylonStagesController,
  CURRENCY_TYPES,
  STAGE_IDS,
  createInitialGameState,
  createIsolatedBabylonSaveAdapter
} from "../src/gameplay/babylonStagesMachine.js";

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`[PASS] ${name}`);
}

// 1. Stage 1–5 Full Happy-Path Golden Sequence
test("Golden Path: Stage 1 -> Stage 2 -> Stage 3 -> Stage 4 -> Stage 5 progression", () => {
  const events = [];
  const ctrl = new BabylonStagesController({
    onAdapterEvent: (e) => events.push(e.event)
  });

  // Stage 1: Claim & Clear unoccupied parcel LOT-ODC-04A (siteCash)
  assert.equal(ctrl.claimParcel({ parcelId: "LOT-ODC-04A", txId: "tx-claim-1" }).ok, true);
  assert.equal(ctrl.clearParcel({ parcelId: "LOT-ODC-04A", txId: "tx-clear-1" }).ok, true);
  assert.equal(ctrl.getState().currentStage, STAGE_IDS.STAGE_2_SHELL);

  // Stage 2: Foundation & Enclosed Walkable Shell (siteCash)
  assert.equal(ctrl.buildFoundation({ parcelId: "LOT-ODC-04A", txId: "tx-fnd-1" }).ok, true);
  assert.equal(ctrl.erectEnclosedHallShell({ parcelId: "LOT-ODC-04A", txId: "tx-shl-1" }).ok, true);
  assert.equal(ctrl.getState().currentStage, STAGE_IDS.STAGE_3_INDOOR_FITOUT);
  assert.equal(ctrl.getState().wallets.siteCash, 115000 - 15000 - 8500 - 24000 - 36000);

  // Stage 3: Enter indoor hall, purchase with componentCredits, install rack + 4 components + PDU + CDU
  assert.equal(ctrl.setPlayerZone({ zone: "INDOOR" }).ok, true);
  for (const skuId of [
    "SKU-RACK-LIQ-48U",
    "SKU-GPU-TENSOR-X8",
    "SKU-DIMM-DDR5-KIT",
    "SKU-NVME-ARRAY-64T",
    "SKU-SWITCH-FABRIC-400G",
    "SKU-PDU-FEED-90U",
    "SKU-COOL-CDU-110U"
  ]) {
    const res = ctrl.purchaseStockroomItem({ skuId, quantity: 1 });
    assert.equal(res.ok, true, `Failed buying ${skuId}`);
  }

  assert.equal(ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-RACK-E1", skuId: "SKU-RACK-LIQ-48U", placementZone: "INDOOR" }).ok, true);
  for (const comp of ["SKU-GPU-TENSOR-X8", "SKU-DIMM-DDR5-KIT", "SKU-NVME-ARRAY-64T", "SKU-SWITCH-FABRIC-400G"]) {
    assert.equal(ctrl.installRackComponent({ slotId: "SLOT-INDOOR-RACK-E1", skuId: comp, placementZone: "INDOOR" }).ok, true);
  }
  assert.equal(ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-P1", skuId: "SKU-PDU-FEED-90U", placementZone: "INDOOR" }).ok, true);
  assert.equal(ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-C1", skuId: "SKU-COOL-CDU-110U", placementZone: "INDOOR" }).ok, true);

  assert.equal(ctrl.getState().currentStage, STAGE_IDS.STAGE_4_COMMISSION);

  // Stage 4: Commission compatible cluster
  const comm = ctrl.commissionCluster({ txId: "tx-comm-1" });
  assert.equal(comm.ok, true);
  assert.equal(ctrl.getState().currentStage, STAGE_IDS.STAGE_5_PROGRESSION);
  assert.equal(ctrl.getState().cluster.commissioned, true);

  // Stage 5: Activate contract, collect revenue tick, unlock next parcel LOT-ODC-05B
  assert.equal(ctrl.activateContract({ contractId: "CONTRACT-ODC-DENSE-SIM", txId: "tx-cnt-1" }).ok, true);
  assert.equal(ctrl.collectRevenueTick({ tickId: "tick-001" }).ok, true);
  const unlock = ctrl.unlockNextParcel({ parcelId: "LOT-ODC-05B", txId: "tx-unl-1" });
  assert.equal(unlock.ok, true);
  assert.equal(unlock.state.progression.stage5Completed, true);
  assert.equal(events.includes(ADAPTER_EVENTS.PARCEL_UNLOCKED), true);
});

// 2. Occupied Parcel & Outdoor Placement Rejection (Zero Spend Guarantee)
test("Guardrails: Occupied parcel, wrong currency, and outdoor rack placement spend nothing", () => {
  const ctrl = new BabylonStagesController();
  const initialWallets = ctrl.getState().wallets;

  // Occupied parcel rejected
  const occ = ctrl.claimParcel({ parcelId: "LOT-ODC-04X-OCCUPIED" });
  assert.equal(occ.ok, false);
  assert.deepEqual(ctrl.getState().wallets, initialWallets);

  // Advance to Stage 3 legitimately
  ctrl.claimParcel({ parcelId: "LOT-ODC-04A" });
  ctrl.clearParcel({ parcelId: "LOT-ODC-04A" });
  ctrl.buildFoundation({ parcelId: "LOT-ODC-04A" });
  ctrl.erectEnclosedHallShell({ parcelId: "LOT-ODC-04A" });

  const walletsAfterShell = ctrl.getState().wallets;

  // Attempting to buy components with siteCash fails and spends nothing
  const badCurr = ctrl.purchaseStockroomItem({
    skuId: "SKU-GPU-TENSOR-X8",
    quantity: 1,
    currency: CURRENCY_TYPES.SITE_CASH
  });
  assert.equal(badCurr.ok, false);
  assert.equal(badCurr.code, "ERR_CURRENCY_SEPARATION");
  assert.deepEqual(ctrl.getState().wallets, walletsAfterShell);

  // Non-finite or negative quantity fails and spends nothing
  assert.equal(ctrl.purchaseStockroomItem({ skuId: "SKU-DIMM-DDR5-KIT", quantity: -2 }).ok, false);
  assert.equal(ctrl.purchaseStockroomItem({ skuId: "SKU-DIMM-DDR5-KIT", quantity: Number.NaN }).ok, false);
  assert.deepEqual(ctrl.getState().wallets, walletsAfterShell);

  // Buy 1 rack legitimately, then attempt OUTDOOR placement while player is still outdoors
  ctrl.purchaseStockroomItem({ skuId: "SKU-RACK-STD-42U", quantity: 1 });
  const stockBefore = ctrl.getState().stockroom["SKU-RACK-STD-42U"];

  const outdoorAttempt = ctrl.placeSlotUnit({
    slotId: "SLOT-INDOOR-RACK-W1",
    skuId: "SKU-RACK-STD-42U",
    placementZone: "OUTDOOR"
  });
  assert.equal(outdoorAttempt.ok, false);
  assert.equal(outdoorAttempt.code, "ERR_OUTDOOR_PLACEMENT_FORBIDDEN");
  assert.equal(ctrl.getState().stockroom["SKU-RACK-STD-42U"], stockBefore);

  // Even if placementZone says INDOOR, fails if player has not entered enclosed hall
  const notEnteredAttempt = ctrl.placeSlotUnit({
    slotId: "SLOT-INDOOR-RACK-W1",
    skuId: "SKU-RACK-STD-42U",
    placementZone: "INDOOR"
  });
  assert.equal(notEnteredAttempt.ok, false);
  assert.equal(ctrl.getState().stockroom["SKU-RACK-STD-42U"], stockBefore);
});

// 3. Cooling Incompatibility & Capacity Guardrails
test("Commissioning rejects liquid rack paired only with air cooling, then passes after undo + CDU swap", () => {
  const ctrl = new BabylonStagesController();
  ctrl.claimParcel({ parcelId: "LOT-ODC-04A" });
  ctrl.clearParcel({ parcelId: "LOT-ODC-04A" });
  ctrl.buildFoundation({ parcelId: "LOT-ODC-04A" });
  ctrl.erectEnclosedHallShell({ parcelId: "LOT-ODC-04A" });
  ctrl.setPlayerZone({ zone: "INDOOR" });

  for (const skuId of [
    "SKU-RACK-LIQ-48U",
    "SKU-GPU-TENSOR-X8",
    "SKU-DIMM-DDR5-KIT",
    "SKU-NVME-ARRAY-64T",
    "SKU-SWITCH-FABRIC-400G",
    "SKU-PDU-FEED-90U",
    "SKU-COOL-AIR-75U",
    "SKU-COOL-CDU-110U"
  ]) {
    ctrl.purchaseStockroomItem({ skuId, quantity: 1 });
  }

  ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-RACK-E1", skuId: "SKU-RACK-LIQ-48U" });
  for (const comp of ["SKU-GPU-TENSOR-X8", "SKU-DIMM-DDR5-KIT", "SKU-NVME-ARRAY-64T", "SKU-SWITCH-FABRIC-400G"]) {
    ctrl.installRackComponent({ slotId: "SLOT-INDOOR-RACK-E1", skuId: comp });
  }
  ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-P1", skuId: "SKU-PDU-FEED-90U" });
  ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-C1", skuId: "SKU-COOL-AIR-75U" });

  // Liquid rack + Air-only cooler must fail commissioning
  const badComm = ctrl.commissionCluster();
  assert.equal(badComm.ok, false);
  assert.equal(badComm.code, "ERR_COMMISSION_CHECKS_FAILED");

  // Undo air cooler placement and install liquid CDU
  assert.equal(ctrl.undoLastAction().ok, true);
  assert.equal(ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-C1", skuId: "SKU-COOL-CDU-110U" }).ok, true);
  assert.equal(ctrl.commissionCluster().ok, true);
});

// 4. Undo, Cancel, Duplicate Cost/Reward Prevention, Legacy Save Isolation, Resume & Replay
test("Undo/cancel paths, duplicate tx/tick prevention, isolated save guard, resume & replay", () => {
  // Legacy save keys must throw immediately
  assert.throws(() => createIsolatedBabylonSaveAdapter({ key: "checkpoint.v2" }));
  assert.throws(() => createIsolatedBabylonSaveAdapter({ key: "rampage_save" }));

  const fakeStorage = new Map();
  const storageObj = {
    getItem: (k) => fakeStorage.get(k) ?? null,
    setItem: (k, v) => fakeStorage.set(k, v),
    removeItem: (k) => fakeStorage.delete(k)
  };
  const adapter = createIsolatedBabylonSaveAdapter({
    mode: "localStorage",
    storage: storageObj,
    key: BABYLON_STAGES_SAVE_KEY
  });

  const ctrl = new BabylonStagesController({ saveAdapter: adapter });

  // Claim + duplicate txId prevention + undo full refund
  assert.equal(ctrl.claimParcel({ parcelId: "LOT-ODC-04A", txId: "dup-1" }).ok, true);
  const dupClaim = ctrl.claimParcel({ parcelId: "LOT-ODC-04A", txId: "dup-1" });
  assert.equal(dupClaim.ok, false);
  assert.equal(dupClaim.code, "ERR_DUPLICATE_TRANSACTION");

  assert.equal(ctrl.undoLastAction().ok, true);
  assert.equal(ctrl.getState().wallets.siteCash, 115000);

  // Run through to Stage 5 to verify duplicate revenue tick prevention, resume, and replay
  ctrl.claimParcel({ parcelId: "LOT-ODC-04A" });
  ctrl.clearParcel({ parcelId: "LOT-ODC-04A" });
  ctrl.buildFoundation({ parcelId: "LOT-ODC-04A" });
  ctrl.erectEnclosedHallShell({ parcelId: "LOT-ODC-04A" });
  ctrl.setPlayerZone({ zone: "INDOOR" });

  // Preview + cancel spends nothing
  assert.equal(ctrl.beginPendingPlacement({ slotId: "SLOT-INDOOR-RACK-W1", skuId: "SKU-RACK-STD-42U" }).ok, true);
  assert.equal(ctrl.cancelPendingOperation().ok, true);
  assert.equal(ctrl.getState().pendingOperation, null);

  for (const skuId of [
    "SKU-RACK-STD-42U",
    "SKU-GPU-TENSOR-X8",
    "SKU-DIMM-DDR5-KIT",
    "SKU-NVME-ARRAY-64T",
    "SKU-SWITCH-FABRIC-400G",
    "SKU-PDU-FEED-90U",
    "SKU-COOL-AIR-75U"
  ]) {
    ctrl.purchaseStockroomItem({ skuId, quantity: 1 });
  }
  ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-RACK-W1", skuId: "SKU-RACK-STD-42U" });
  for (const comp of ["SKU-GPU-TENSOR-X8", "SKU-DIMM-DDR5-KIT", "SKU-NVME-ARRAY-64T", "SKU-SWITCH-FABRIC-400G"]) {
    ctrl.installRackComponent({ slotId: "SLOT-INDOOR-RACK-W1", skuId: comp });
  }
  ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-P1", skuId: "SKU-PDU-FEED-90U" });
  ctrl.placeSlotUnit({ slotId: "SLOT-INDOOR-INFRA-C1", skuId: "SKU-COOL-AIR-75U" });
  ctrl.commissionCluster();
  ctrl.activateContract({ contractId: "CONTRACT-ODC-DENSE-SIM" });

  assert.equal(ctrl.collectRevenueTick({ tickId: "cycle-A" }).ok, true);
  const cashAfterFirstTick = ctrl.getState().wallets.siteCash;
  const dupTick = ctrl.collectRevenueTick({ tickId: "cycle-A" });
  assert.equal(dupTick.ok, false);
  assert.equal(dupTick.code, "ERR_DUPLICATE_REVENUE_TICK");
  assert.equal(ctrl.getState().wallets.siteCash, cashAfterFirstTick);

  // Verify isolated storage only wrote BABYLON_STAGES_SAVE_KEY
  assert.deepEqual([...fakeStorage.keys()], [BABYLON_STAGES_SAVE_KEY]);

  // Resume into a brand-new controller instance
  const resumedCtrl = new BabylonStagesController({ saveAdapter: adapter });
  assert.equal(resumedCtrl.resumeFromAdapter().ok, true);
  assert.equal(resumedCtrl.getState().currentStage, STAGE_IDS.STAGE_5_PROGRESSION);
  assert.equal(resumedCtrl.getState().wallets.siteCash, cashAfterFirstTick);

  // Replay resets cleanly to Stage 1 Run #2
  assert.equal(resumedCtrl.replayNewCycle({ preserveUnlockedLots: true }).ok, true);
  assert.equal(resumedCtrl.getState().runNumber, 2);
  assert.equal(resumedCtrl.getState().currentStage, STAGE_IDS.STAGE_1_PARCEL);
});

console.log(`\nAll ${passed} GAME-BABYLON-STAGES-002 test suites PASSED.`);
