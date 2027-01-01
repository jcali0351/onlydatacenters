/**
 * GAME-BABYLON-HALL-PIECES-005 — Self-contained ES Module Test Suite
 * Run in Node 18+ (`node hallPieces.test.mjs`) or import `runAllTests()` in browser/demo.html.
 * Zero external dependencies.
 */

import {
  createParcelBlueprint,
  createHallPieceController,
  readParcelStateFromSave,
  writeParcelStateToSave
} from './hallPieces.mjs';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION_FAILED: ${message}`);
  }
}

function createMockSiteWallet(initialCash = 25000) {
  let siteCash = initialCash;
  const ledger = [];
  const seenRefundTargets = new Set();

  return {
    getBalance: () => siteCash,
    getLedger: () => [...ledger],
    canAfford: (amount) => siteCash >= amount,
    debit: ({ txId, amount, parcelId, slotId, pieceId }) => {
      if (siteCash < amount) {
        return { ok: false, code: 'INSUFFICIENT_FUNDS', message: 'Not enough site cash' };
      }
      siteCash -= amount;
      ledger.push({ type: 'DEBIT', txId, amount, parcelId, slotId, pieceId, balanceAfter: siteCash });
      return { ok: true, txId, balanceAfter: siteCash };
    },
    credit: ({ txId, refundOfTxId, amount, parcelId, slotId, pieceId }) => {
      if (seenRefundTargets.has(refundOfTxId)) {
        return { ok: false, code: 'WALLET_DUPLICATE_REFUND', message: 'Duplicate refund rejected by wallet' };
      }
      seenRefundTargets.add(refundOfTxId);
      siteCash += amount;
      ledger.push({ type: 'CREDIT', txId, refundOfTxId, amount, parcelId, slotId, pieceId, balanceAfter: siteCash });
      return { ok: true, txId, balanceAfter: siteCash };
    }
  };
}

function createMockSceneAdapter() {
  const events = [];
  const activeMeshes = new Map();
  return {
    events,
    activeMeshes,
    onPreviewUpdate: (e) => events.push({ type: 'preview', ...e }),
    onPreviewClear: (e) => events.push({ type: 'previewClear', ...e }),
    onPiecePlaced: (e) => {
      events.push({ type: 'placed', slotId: e.placement.slotId, pieceId: e.placement.pieceId, restored: !!e.restored });
      activeMeshes.set(e.placement.slotId, e.placement);
      return { ok: true };
    },
    onPieceRemoved: (e) => {
      events.push({ type: 'removed', slotId: e.removed.slotId });
      activeMeshes.delete(e.removed.slotId);
    },
    onStageChanged: (e) => events.push({ type: 'stage', from: e.previousStage, to: e.currentStage }),
    onHallReadyForRacks: (e) => events.push({ type: 'racksUnlocked', parcelId: e.parcelId }),
    onHallCompleted: (e) => events.push({ type: 'completed', parcelId: e.parcelId, totalPieces: e.totalPieces })
  };
}

export function runAllTests() {
  const results = [];
  const test = (name, fn) => {
    try {
      fn();
      results.push({ name, status: 'PASS' });
    } catch (err) {
      results.push({ name, status: 'FAIL', error: err.message });
    }
  };

  // 1. Parcel 04A protection & deterministic IDs
  test('Protects existing lot 04A and generates deterministic slot IDs for 05B', () => {
    let blocked04A = false;
    try {
      createParcelBlueprint({ parcelId: '04A' });
    } catch (e) {
      blocked04A = e.message.includes('PROTECTED_PARCEL_04A');
    }
    assert(blocked04A, 'Lot 04A must be rejected to protect existing guided progress');

    const bpA = createParcelBlueprint({ parcelId: '05B', cols: 2, rows: 2 });
    const bpB = createParcelBlueprint({ parcelId: '05B', cols: 2, rows: 2 });
    assert(JSON.stringify(bpA.slots) === JSON.stringify(bpB.slots), 'Slot IDs must be 100% deterministic');
    assert(bpA.slots[0].slotId === '05B:clear:0', 'Expected deterministic clear slot ID');
  });

  // 2. Out-of-bounds, invalid piece/slot, and rotation checks
  test('Rejects out-of-bounds coordinates, invalid piece/slot IDs, and illegal rotations', () => {
    const wallet = createMockSiteWallet(10000);
    const ctrl = createHallPieceController({ walletAdapter: wallet });

    const oob = ctrl.validatePlacement({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op', coords: { x: 5, z: 0 } });
    assert(!oob.ok && oob.code === 'OUT_OF_BOUNDS', 'Expected OUT_OF_BOUNDS');

    const negOob = ctrl.validatePlacement({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op', coords: { x: -1, z: 0 } });
    assert(!negOob.ok && negOob.code === 'OUT_OF_BOUNDS', 'Expected negative OUT_OF_BOUNDS');

    const badSlot = ctrl.validatePlacement({ slotId: '05B:nonexistent', pieceId: 'foundation_tile' });
    assert(!badSlot.ok && badSlot.code === 'INVALID_SLOT', 'Expected INVALID_SLOT');

    const badPiece = ctrl.validatePlacement({ slotId: '05B:clear:0', pieceId: 'quantum_reactor' });
    assert(!badPiece.ok && badPiece.code === 'INVALID_PIECE', 'Expected INVALID_PIECE');

    const wrongSlotPiece = ctrl.validatePlacement({ slotId: '05B:clear:0', pieceId: 'roof_section' });
    assert(!wrongSlotPiece.ok && wrongSlotPiece.code === 'INCOMPATIBLE_PIECE_FOR_SLOT', 'Expected INCOMPATIBLE_PIECE_FOR_SLOT');

    const badRot = ctrl.validatePlacement({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op', rotation: 90 });
    assert(!badRot.ok && badRot.code === 'PIECE_NOT_ROTATABLE', 'Non-rotatable piece should reject 90 deg');
  });

  // 3. Stage prerequisites, neighbor snapping, preview/rotate/cancel, duplicate occupancy
  test('Enforces prerequisites, neighbor snap rules, preview/rotate/cancel, and duplicate rejection', () => {
    const wallet = createMockSiteWallet(10000);
    const scene = createMockSceneAdapter();
    const ctrl = createHallPieceController({ walletAdapter: wallet, sceneAdapter: scene });

    // Foundation before clearing parcel -> rejected
    const earlyFnd = ctrl.beginPreview({ slotId: '05B:fnd:0_0', pieceId: 'foundation_tile' });
    assert(!earlyFnd.valid && earlyFnd.code === 'MISSING_PREREQUISITE', 'Foundation before clear must fail');
    const confirmInvalid = ctrl.confirmPreview();
    assert(!confirmInvalid.ok, 'Confirming invalid preview must fail');
    assert(wallet.getBalance() === 10000, 'No cash debit on failed confirm');

    // Preview + cancel leaves cash & placements untouched
    ctrl.beginPreview({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op' });
    const cancelled = ctrl.cancelPreview();
    assert(cancelled.ok && cancelled.cleared, 'Cancel should clear active preview');
    assert(ctrl.confirmPreview().code === 'NO_ACTIVE_PREVIEW', 'Confirm after cancel must fail');
    assert(wallet.getBalance() === 10000, 'Cancel must not debit cash');

    // Confirm parcel clear
    ctrl.beginPreview({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op' });
    const cleared = ctrl.confirmPreview();
    assert(cleared.ok && wallet.getBalance() === 9750, 'Parcel clear should debit 250');

    // Duplicate placement on occupied slot -> rejected
    const dup = ctrl.beginPreview({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op' });
    assert(!dup.valid && dup.code === 'SLOT_OCCUPIED', 'Duplicate slot placement must fail');
    ctrl.cancelPreview();

    // First foundation tile at (0,0) succeeds; diagonal (1,1) fails neighbor snap!
    ctrl.beginPreview({ slotId: '05B:fnd:0_0', pieceId: 'foundation_tile' });
    assert(ctrl.confirmPreview().ok, 'First foundation tile should place');

    const diagonalFnd = ctrl.beginPreview({ slotId: '05B:fnd:1_1', pieceId: 'foundation_tile' });
    assert(!diagonalFnd.valid && diagonalFnd.code === 'NEIGHBOR_SNAP_REQUIRED', 'Diagonal non-adjacent foundation must fail snap check');
    ctrl.cancelPreview();

    // Adjacent foundation (1,0) succeeds
    ctrl.beginPreview({ slotId: '05B:fnd:1_0', pieceId: 'foundation_tile' });
    assert(ctrl.confirmPreview().ok, 'Adjacent foundation tile (1,0) should snap cleanly');

    // Column on (0,0) with preview rotation
    const colPrev = ctrl.beginPreview({ slotId: '05B:col:0_0', pieceId: 'frame_column' });
    assert(colPrev.valid && colPrev.rotation === 0, 'Initial column rotation 0');
    const colRot = ctrl.rotatePreview(90);
    assert(colRot.valid && colRot.rotation === 90, 'Rotated preview should be 90 deg');
    const colPlaced = ctrl.confirmPreview();
    assert(colPlaced.ok && colPlaced.placement.rotation === 90, 'Confirmed column keeps 90 deg rotation');
  });

  // 4. Undo, dependent protection, and refund replay protection
  test('Supports safe undo with dependent blocking and strict refund replay protection', () => {
    const wallet = createMockSiteWallet(5000);
    const scene = createMockSceneAdapter();
    const ctrl = createHallPieceController({ walletAdapter: wallet, sceneAdapter: scene });

    ctrl.beginPreview({ slotId: '05B:clear:0', pieceId: 'parcel_clear_op' });
    ctrl.confirmPreview(); // -250 -> 4750

    ctrl.beginPreview({ slotId: '05B:fnd:0_0', pieceId: 'foundation_tile' });
    const fndRes = ctrl.confirmPreview(); // -150 -> 4600
    const purchaseTxId = fndRes.placement.purchaseTxId;

    // Cannot undo parcel clear while foundation depends on it
    const blockedUndo = ctrl.undoLast({ slotId: '05B:clear:0' });
    assert(!blockedUndo.ok && blockedUndo.code === 'HAS_DEPENDENT_PIECES', 'Must block removing prerequisite with dependents');
    assert(wallet.getBalance() === 4600, 'Blocked undo must not refund');

    // Undo top-of-stack (foundation) succeeds and refunds exact cost once
    const undoFnd = ctrl.undoLast();
    assert(undoFnd.ok && wallet.getBalance() === 4750, 'Undo foundation should refund 150');
    assert(!scene.activeMeshes.has('05B:fnd:0_0'), 'Scene mesh must be removed on undo');

    // Direct wallet replay attempt with same purchaseTxId is rejected by wallet + controller
    const replayAttempt = wallet.credit({
      txId: 'manual_replay',
      refundOfTxId: purchaseTxId,
      amount: 150,
      parcelId: '05B',
      slotId: '05B:fnd:0_0',
      pieceId: 'foundation_tile'
    });
    assert(!replayAttempt.ok && wallet.getBalance() === 4750, 'Duplicate refund replay must be blocked');
  });

  // 5. Full end-to-end build sequence, rack enclosure gate, save/reload hydration, and 04A isolation
  test('Completes full hall assembly piece-by-piece, gates racks on enclosure+door, and round-trips save state alongside 04A', () => {
    const wallet = createMockSiteWallet(50000);
    const scene = createMockSceneAdapter();
    const ctrl = createHallPieceController({ walletAdapter: wallet, sceneAdapter: scene });

    const place = (slotId, pieceId, rotation = null) => {
      const p = ctrl.beginPreview({ slotId, pieceId, rotation });
      assert(p.valid, `Expected valid preview for ${slotId} (${pieceId}), got ${p.code}: ${p.message}`);
      const c = ctrl.confirmPreview();
      assert(c.ok, `Expected confirm ok for ${slotId}, got ${c.code}: ${c.message}`);
      return c;
    };

    // Attempt rack placement early -> must fail
    const earlyRack = ctrl.validatePlacement({ slotId: '05B:rack:0_1', pieceId: 'server_rack_bay' });
    assert(!earlyRack.ok, 'Rack placement before enclosure must be rejected');

    // Stage 1: Clear
    place('05B:clear:0', 'parcel_clear_op');

    // Stage 2: Foundation (2x2)
    place('05B:fnd:0_0', 'foundation_tile');
    place('05B:fnd:1_0', 'foundation_tile');
    place('05B:fnd:0_1', 'foundation_tile');
    place('05B:fnd:1_1', 'foundation_tile');

    // Stage 3: Frame columns & perimeter beams
    for (const [x, z] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      place(`05B:col:${x}_${z}`, 'frame_column');
    }
    const perim = [
      ['0_0_N'], ['1_0_N'],
      ['0_1_S'], ['1_1_S'],
      ['0_0_W'], ['0_1_W'],
      ['1_0_E'], ['1_1_E']
    ];
    for (const [suffix] of perim) {
      place(`05B:beam:${suffix}`, 'frame_beam');
    }

    // Stage 4: Envelope walls + window + mandatory door check
    // Fill 7 of 8 envelope slots with wall/window, then verify 8th rejects solid wall if no door placed yet!
    const envSlots = perim.map(([s]) => `05B:env:${s}`);
    for (let i = 0; i < envSlots.length - 1; i++) {
      const piece = i % 2 === 0 ? 'wall_panel' : 'window_panel';
      place(envSlots[i], piece);
    }
    const lastEnvSlot = envSlots[envSlots.length - 1];
    const sealWithoutDoor = ctrl.validatePlacement({ slotId: lastEnvSlot, pieceId: 'wall_panel' });
    assert(!sealWithoutDoor.ok && sealWithoutDoor.code === 'ENVELOPE_REQUIRES_DOOR', 'Must require at least one door_module before sealing envelope');

    // Place door_module in final envelope slot
    place(lastEnvSlot, 'door_module');

    // Interior floor still blocked until ROOF completes enclosure
    const floorBeforeRoof = ctrl.validatePlacement({ slotId: '05B:flr:0_0', pieceId: 'floor_panel' });
    assert(!floorBeforeRoof.ok && floorBeforeRoof.code === 'ENCLOSURE_INCOMPLETE', 'Interior floor must wait for roof enclosure');

    // Stage 5: Roof sections (neighbor-snapped)
    place('05B:roof:0_0', 'roof_section');
    place('05B:roof:1_0', 'roof_section');
    place('05B:roof:0_1', 'roof_section');
    const lastRoof = place('05B:roof:1_1', 'roof_section');
    assert(lastRoof.enclosureComplete === true, 'Enclosure should be marked complete once roof & door are installed');

    // Mid-build Save & Reload test alongside untouched existing 04A game save
    const existingGameSave = Object.freeze({
      commit: '23ea09e',
      siteCash: wallet.getBalance(),
      guidedBuild: { activeParcel: '04A', lot04ACommissioned: true, stage: 'COMMISSIONED' },
      unlockedLots: ['04A', '05B']
    });

    const midSnapshot = ctrl.serializeState();
    const mergedSave = writeParcelStateToSave(existingGameSave, midSnapshot);
    assert(mergedSave.guidedBuild.lot04ACommissioned === true, 'Existing 04A progress must remain intact');
    assert(mergedSave.siteCash === wallet.getBalance(), 'Existing siteCash field untouched by save envelope');

    // Hydrate into a fresh controller instance and ensure zero double-charge
    const cashBeforeReload = wallet.getBalance();
    const scene2 = createMockSceneAdapter();
    const ctrl2 = createHallPieceController({ walletAdapter: wallet, sceneAdapter: scene2 });
    const loadedSnap = readParcelStateFromSave(mergedSave, '05B');
    const hyd = ctrl2.hydrateState(loadedSnap);
    assert(hyd.ok && hyd.enclosureComplete === true, 'Hydrated controller must preserve enclosure state');
    assert(wallet.getBalance() === cashBeforeReload, 'Hydrating saved state must NOT re-debit site cash');
    assert(scene2.activeMeshes.size === midSnapshot.placements.length, 'Hydration must restore all visible meshes to sceneAdapter');

    // Continue from hydrated controller: Stage 6 Interior floor & lighting
    const place2 = (slotId, pieceId) => {
      const p = ctrl2.beginPreview({ slotId, pieceId });
      assert(p.valid, `ctrl2 preview ${slotId}: ${p.code}`);
      const c = ctrl2.confirmPreview();
      assert(c.ok, `ctrl2 confirm ${slotId}: ${c.code}`);
      return c;
    };

    for (const [x, z] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      place2(`05B:flr:${x}_${z}`, 'floor_panel');
      place2(`05B:lgt:${x}_${z}`, 'light_fixture');
    }

    // Rack still waits on utilities/stockroom
    const rackBeforeUtil = ctrl2.validatePlacement({ slotId: '05B:rack:0_1', pieceId: 'server_rack_bay' });
    assert(!rackBeforeUtil.ok && rackBeforeUtil.code === 'MISSING_PREREQUISITE', 'Racks must wait for hall utility & stockroom pods');

    // Stage 7: Abstract utilities & stockroom
    place2('05B:util:0_0', 'utility_pod');
    place2('05B:stock:1_0', 'stockroom_bay');

    // Stage 8: Rack mounting inside enclosed & outfitted hall
    const r1 = place2('05B:rack:0_1', 'server_rack_bay');
    assert(!r1.hallComplete, 'Not complete until final rack slot filled');
    const r2 = place2('05B:rack:1_1', 'server_rack_bay');
    assert(r2.hallComplete === true, 'Hall should report complete after all stages & interior racks placed');
    assert(ctrl2.getProgress().currentStage === 'COMPLETED', 'Final stage must be COMPLETED');
  });

  const failed = results.filter((r) => r.status === 'FAIL');
  return {
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    results
  };
}

// Auto-execute when run directly under Node CLI
const isNodeCli =
  typeof process !== 'undefined' &&
  process.versions &&
  process.versions.node &&
  typeof process.argv?.[1] === 'string' &&
  process.argv[1].endsWith('hallPieces.test.mjs');

if (isNodeCli) {
  const summary = runAllTests();
  for (const r of summary.results) {
    console.log(`[${r.status}] ${r.name}${r.error ? ' -> ' + r.error : ''}`);
  }
  console.log(`\nTotal: ${summary.total} | Passed: ${summary.passed} | Failed: ${summary.failed}`);
  if (summary.failed > 0) process.exit(1);
}
