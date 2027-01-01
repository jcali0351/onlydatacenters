/**
 * GAME-BABYLON-HALL-PIECES-005
 * Isolated modular hall-piece placement controller (pure ES module, zero runtime dependencies).
 *
 * Fictional abstract game mechanics only (grid tiles, snap slots, stage prerequisites,
 * atomic site-cash purchase/refund callbacks, adapter events for Babylon.js meshes & Havok colliders,
 * per-parcel serializable state without touching existing 04A guided build state or wallet storage).
 */

export const SCHEMA_VERSION = 'hall-pieces-005.v1';

export const STAGES = Object.freeze([
  'CLEAR_PARCEL',
  'FOUNDATION',
  'FRAME',
  'ENVELOPE',
  'ROOF',
  'INTERIOR',
  'UTILITIES',
  'RACK_MOUNT'
]);

/**
 * Default Piece Catalog (abstract fictional modular game pieces).
 * - layer: logical occupancy layer so columns/walls/roof/floor/racks can coexist on the same (x,z) cell
 *   while preventing duplicate occupancy within the same slot.
 * - rotatable: allowed 90-degree increments (0, 90, 180, 270).
 * - visualSpec: passed to Astra's Babylon/Havok scene adapter (supports existing GLB asset key OR
 *   procedural architectural section geometry + collider hint; never marks an empty placeholder complete).
 */
export const DEFAULT_PIECE_CATALOG = Object.freeze({
  parcel_clear_op: {
    id: 'parcel_clear_op',
    stage: 'CLEAR_PARCEL',
    label: 'Clear Unoccupied Parcel',
    cost: 250,
    rotatable: false,
    visualSpec: { kind: 'terrain_grade', assetKey: 'lot_grade_pad', collider: 'static_box' }
  },
  foundation_tile: {
    id: 'foundation_tile',
    stage: 'FOUNDATION',
    label: 'Modular Foundation Tile',
    cost: 150,
    rotatable: false,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_foundation_tile', dims: [4, 0.3, 4], collider: 'static_box' }
  },
  frame_column: {
    id: 'frame_column',
    stage: 'FRAME',
    label: 'Frame Corner/Grid Column',
    cost: 120,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_frame_column', dims: [0.35, 4.0, 0.35], collider: 'static_box' }
  },
  frame_beam: {
    id: 'frame_beam',
    stage: 'FRAME',
    label: 'Frame Span Beam',
    cost: 140,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_frame_beam', dims: [4.0, 0.35, 0.35], collider: 'static_box' }
  },
  wall_panel: {
    id: 'wall_panel',
    stage: 'ENVELOPE',
    label: 'Exterior Wall Panel',
    cost: 160,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_wall_solid', dims: [4.0, 4.0, 0.25], collider: 'static_box' }
  },
  window_panel: {
    id: 'window_panel',
    stage: 'ENVELOPE',
    label: 'Clerestory Window Panel',
    cost: 190,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_wall_window', dims: [4.0, 4.0, 0.25], collider: 'static_box' }
  },
  door_module: {
    id: 'door_module',
    stage: 'ENVELOPE',
    label: 'Double Access Door Module',
    cost: 240,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_wall_door', dims: [4.0, 4.0, 0.25], collider: 'static_compound' }
  },
  roof_section: {
    id: 'roof_section',
    stage: 'ROOF',
    label: 'Insulated Roof Section',
    cost: 180,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_roof_panel', dims: [4.0, 0.3, 4.0], collider: 'static_box' }
  },
  floor_panel: {
    id: 'floor_panel',
    stage: 'INTERIOR',
    label: 'Raised Interior Floor Panel',
    cost: 130,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_raised_floor', dims: [4.0, 0.2, 4.0], collider: 'static_box' }
  },
  light_fixture: {
    id: 'light_fixture',
    stage: 'INTERIOR',
    label: 'Overhead Hall Light Bar',
    cost: 95,
    rotatable: true,
    visualSpec: { kind: 'architectural_section', assetKey: 'hall_light_bar', dims: [3.2, 0.15, 0.4], collider: 'none' }
  },
  utility_pod: {
    id: 'utility_pod',
    stage: 'UTILITIES',
    label: 'Abstract Hall Utility Unit',
    cost: 420,
    rotatable: true,
    visualSpec: { kind: 'glb_or_section', assetKey: 'hall_utility_pod_abstract', dims: [1.8, 2.2, 1.2], collider: 'static_box' }
  },
  stockroom_bay: {
    id: 'stockroom_bay',
    stage: 'UTILITIES',
    label: 'Staging & Spares Alcove',
    cost: 310,
    rotatable: true,
    visualSpec: { kind: 'glb_or_section', assetKey: 'hall_stockroom_alcove', dims: [2.0, 2.2, 1.5], collider: 'static_box' }
  },
  server_rack_bay: {
    id: 'server_rack_bay',
    stage: 'RACK_MOUNT',
    label: 'Standard Rack Cabinet Slot',
    cost: 500,
    rotatable: true,
    visualSpec: { kind: 'existing_glb', assetKey: 'odc_rack_42u', dims: [0.8, 2.1, 1.2], collider: 'static_box' }
  }
});

const VALID_ROTATIONS = new Set([0, 90, 180, 270]);

/**
 * Generates a deterministic per-parcel snap-slot blueprint for a grid of (cols x rows) cells.
 * Default 2x2 bay hall keeps piece count tight & playable while exercising every required stage,
 * prerequisite, edge orientation, neighbor snap rule, enclosure gate, utility/stockroom, and rack mount.
 *
 * Coordinate convention:
 * - Parcel bounds: x in [0, cols - 1], z in [0, rows - 1]
 * - Edge orientations: 'N' (z=0), 'S' (z=rows-1), 'W' (x=0), 'E' (x=cols-1)
 */
export function createParcelBlueprint({
  parcelId = '05B',
  cols = 2,
  rows = 2,
  cellSizeMeters = 4.0,
  originWorld = { x: 0, y: 0, z: 0 }
} = {}) {
  if (!parcelId || typeof parcelId !== 'string') {
    throw new Error('INVALID_PARCEL_ID');
  }
  if (parcelId === '04A') {
    throw new Error('PROTECTED_PARCEL_04A: Existing lot 04A guided progress is read-only to this module.');
  }
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 2 || rows < 2 || cols > 16 || rows > 16) {
    throw new Error('INVALID_GRID_DIMENSIONS');
  }

  const slots = [];
  const addSlot = (slot) => slots.push(Object.freeze(slot));

  // 1. Parcel clear slot (single parcel-wide prerequisite)
  addSlot({
    slotId: `${parcelId}:clear:0`,
    stage: 'CLEAR_PARCEL',
    layer: 'terrain',
    x: 0,
    z: 0,
    edge: null,
    defaultRotation: 0,
    allowedPieces: Object.freeze(['parcel_clear_op']),
    requiresSlots: Object.freeze([]),
    snapNeighbors: Object.freeze([]),
    requiredForEnclosure: true,
    requiredForCompletion: true
  });

  const clearSlotId = `${parcelId}:clear:0`;

  // 2. Foundation tiles (one per cell; first tile anchors anywhere, subsequent tiles snap to an adjacent placed foundation tile)
  const foundationIds = [];
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const slotId = `${parcelId}:fnd:${x}_${z}`;
      foundationIds.push(slotId);
      const neighbors = [];
      if (x > 0) neighbors.push(`${parcelId}:fnd:${x - 1}_${z}`);
      if (x < cols - 1) neighbors.push(`${parcelId}:fnd:${x + 1}_${z}`);
      if (z > 0) neighbors.push(`${parcelId}:fnd:${x}_${z - 1}`);
      if (z < rows - 1) neighbors.push(`${parcelId}:fnd:${x}_${z + 1}`);

      addSlot({
        slotId,
        stage: 'FOUNDATION',
        layer: 'foundation',
        x,
        z,
        edge: null,
        defaultRotation: 0,
        allowedPieces: Object.freeze(['foundation_tile']),
        requiresSlots: Object.freeze([clearSlotId]),
        snapNeighbors: Object.freeze(neighbors),
        snapRule: 'ANY_NEIGHBOR_IF_STAGE_STARTED',
        requiredForEnclosure: true,
        requiredForCompletion: true
      });
    }
  }

  // 3. Frame columns (one per cell post anchor) & perimeter frame beams
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const fndId = `${parcelId}:fnd:${x}_${z}`;
      const colId = `${parcelId}:col:${x}_${z}`;
      addSlot({
        slotId: colId,
        stage: 'FRAME',
        layer: 'frame_column',
        x,
        z,
        edge: null,
        defaultRotation: 0,
        allowedPieces: Object.freeze(['frame_column']),
        requiresSlots: Object.freeze([fndId]),
        snapNeighbors: Object.freeze([]),
        requiredForEnclosure: true,
        requiredForCompletion: true
      });
    }
  }

  // Perimeter edges helper
  const perimeterEdges = [];
  for (let x = 0; x < cols; x++) {
    perimeterEdges.push({ x, z: 0, edge: 'N', rot: 0 });
    perimeterEdges.push({ x, z: rows - 1, edge: 'S', rot: 180 });
  }
  for (let z = 0; z < rows; z++) {
    perimeterEdges.push({ x: 0, z, edge: 'W', rot: 270 });
    perimeterEdges.push({ x: cols - 1, z, edge: 'E', rot: 90 });
  }

  const envelopeSlotIds = [];
  for (const p of perimeterEdges) {
    const colId = `${parcelId}:col:${p.x}_${p.z}`;
    const beamId = `${parcelId}:beam:${p.x}_${p.z}_${p.edge}`;
    addSlot({
      slotId: beamId,
      stage: 'FRAME',
      layer: `frame_beam_${p.edge}`,
      x: p.x,
      z: p.z,
      edge: p.edge,
      defaultRotation: p.rot,
      allowedPieces: Object.freeze(['frame_beam']),
      requiresSlots: Object.freeze([colId]),
      snapNeighbors: Object.freeze([]),
      requiredForEnclosure: true,
      requiredForCompletion: true
    });

    // 4. Envelope wall/window/door slot mounted on each perimeter beam
    const wallId = `${parcelId}:env:${p.x}_${p.z}_${p.edge}`;
    envelopeSlotIds.push(wallId);
    addSlot({
      slotId: wallId,
      stage: 'ENVELOPE',
      layer: `envelope_${p.edge}`,
      x: p.x,
      z: p.z,
      edge: p.edge,
      defaultRotation: p.rot,
      allowedPieces: Object.freeze(['wall_panel', 'window_panel', 'door_module']),
      requiresSlots: Object.freeze([beamId]),
      snapNeighbors: Object.freeze([]),
      requiredForEnclosure: true,
      requiredForCompletion: true
    });
  }

  // 5. Roof sections (one per cell; requires cell column + ALL perimeter beams on that cell)
  const roofSlotIds = [];
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const reqs = [`${parcelId}:col:${x}_${z}`];
      if (z === 0) reqs.push(`${parcelId}:env:${x}_${z}_N`);
      if (z === rows - 1) reqs.push(`${parcelId}:env:${x}_${z}_S`);
      if (x === 0) reqs.push(`${parcelId}:env:${x}_${z}_W`);
      if (x === cols - 1) reqs.push(`${parcelId}:env:${x}_${z}_E`);

      const roofId = `${parcelId}:roof:${x}_${z}`;
      roofSlotIds.push(roofId);

      const roofNeighbors = [];
      if (x > 0) roofNeighbors.push(`${parcelId}:roof:${x - 1}_${z}`);
      if (x < cols - 1) roofNeighbors.push(`${parcelId}:roof:${x + 1}_${z}`);
      if (z > 0) roofNeighbors.push(`${parcelId}:roof:${x}_${z - 1}`);
      if (z < rows - 1) roofNeighbors.push(`${parcelId}:roof:${x}_${z + 1}`);

      addSlot({
        slotId: roofId,
        stage: 'ROOF',
        layer: 'roof',
        x,
        z,
        edge: null,
        defaultRotation: 0,
        allowedPieces: Object.freeze(['roof_section']),
        requiresSlots: Object.freeze(reqs),
        snapNeighbors: Object.freeze(roofNeighbors),
        snapRule: 'ANY_NEIGHBOR_IF_STAGE_STARTED',
        requiredForEnclosure: true,
        requiredForCompletion: true
      });
    }
  }

  // 6. Interior floor panels & overhead lights (require foundation/roof at cell AND full shell enclosure)
  const floorSlotIds = [];
  const lightSlotIds = [];
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const floorId = `${parcelId}:flr:${x}_${z}`;
      const lightId = `${parcelId}:lgt:${x}_${z}`;
      floorSlotIds.push(floorId);
      lightSlotIds.push(lightId);

      addSlot({
        slotId: floorId,
        stage: 'INTERIOR',
        layer: 'interior_floor',
        x,
        z,
        edge: null,
        defaultRotation: 0,
        allowedPieces: Object.freeze(['floor_panel']),
        requiresSlots: Object.freeze([`${parcelId}:fnd:${x}_${z}`]),
        requiresEnclosure: true,
        snapNeighbors: Object.freeze([]),
        requiredForEnclosure: false,
        requiredForCompletion: true
      });

      addSlot({
        slotId: lightId,
        stage: 'INTERIOR',
        layer: 'interior_ceiling',
        x,
        z,
        edge: null,
        defaultRotation: 0,
        allowedPieces: Object.freeze(['light_fixture']),
        requiresSlots: Object.freeze([`${parcelId}:roof:${x}_${z}`, floorId]),
        requiresEnclosure: true,
        snapNeighbors: Object.freeze([]),
        requiredForEnclosure: false,
        requiredForCompletion: true
      });
    }
  }

  // 7. Abstract Utilities & Stockroom (placed on back row z=0 cells after interior floor + lighting on those cells)
  const utilSlotId = `${parcelId}:util:0_0`;
  const stockSlotId = `${parcelId}:stock:1_0`;
  addSlot({
    slotId: utilSlotId,
    stage: 'UTILITIES',
    layer: 'equipment',
    x: 0,
    z: 0,
    edge: null,
    defaultRotation: 0,
    allowedPieces: Object.freeze(['utility_pod']),
    requiresSlots: Object.freeze([`${parcelId}:flr:0_0`, `${parcelId}:lgt:0_0`]),
    requiresEnclosure: true,
    snapNeighbors: Object.freeze([]),
    requiredForEnclosure: false,
    requiredForCompletion: true
  });

  addSlot({
    slotId: stockSlotId,
    stage: 'UTILITIES',
    layer: 'equipment',
    x: 1,
    z: 0,
    edge: null,
    defaultRotation: 0,
    allowedPieces: Object.freeze(['stockroom_bay']),
    requiresSlots: Object.freeze([`${parcelId}:flr:1_0`, `${parcelId}:lgt:1_0`]),
    requiresEnclosure: true,
    snapNeighbors: Object.freeze([]),
    requiredForEnclosure: false,
    requiredForCompletion: true
  });

  // 8. Interior Rack Placement (strictly gated: enclosure complete + at least 1 door in envelope + floor/light + utility & stockroom)
  for (let z = 1; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      const rackSlotId = `${parcelId}:rack:${x}_${z}`;
      addSlot({
        slotId: rackSlotId,
        stage: 'RACK_MOUNT',
        layer: 'equipment',
        x,
        z,
        edge: null,
        defaultRotation: 0,
        allowedPieces: Object.freeze(['server_rack_bay']),
        requiresSlots: Object.freeze([
          `${parcelId}:flr:${x}_${z}`,
          `${parcelId}:lgt:${x}_${z}`,
          utilSlotId,
          stockSlotId
        ]),
        requiresEnclosure: true,
        requiresDoorInEnvelope: true,
        snapNeighbors: Object.freeze([]),
        requiredForEnclosure: false,
        requiredForCompletion: true
      });
    }
  }

  return Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    parcelId,
    cols,
    rows,
    cellSizeMeters,
    originWorld: Object.freeze({ ...originWorld }),
    envelopeSlotIds: Object.freeze(envelopeSlotIds),
    slots: Object.freeze(slots)
  });
}

/**
 * Computes deterministic world transform for Astra's Babylon.js scene adapter.
 */
export function computeSlotTransform(blueprint, slot, rotationDeg = 0) {
  const cs = blueprint.cellSizeMeters;
  const baseX = blueprint.originWorld.x + (slot.x + 0.5) * cs;
  const baseZ = blueprint.originWorld.z + (slot.z + 0.5) * cs;
  let offsetX = 0;
  let offsetZ = 0;
  let y = blueprint.originWorld.y;

  if (slot.edge === 'N') offsetZ = -cs * 0.5;
  else if (slot.edge === 'S') offsetZ = cs * 0.5;
  else if (slot.edge === 'W') offsetX = -cs * 0.5;
  else if (slot.edge === 'E') offsetX = cs * 0.5;

  if (slot.stage === 'FRAME' && slot.edge) y += 3.85;
  else if (slot.stage === 'ROOF') y += 4.05;
  else if (slot.stage === 'INTERIOR' && slot.layer === 'interior_ceiling') y += 3.7;
  else if (slot.stage === 'INTERIOR' && slot.layer === 'interior_floor') y += 0.3;
  else if (slot.stage === 'UTILITIES' || slot.stage === 'RACK_MOUNT') y += 0.5;

  return {
    position: { x: Number((baseX + offsetX).toFixed(3)), y: Number(y.toFixed(3)), z: Number((baseZ + offsetZ).toFixed(3)) },
    rotationYDeg: rotationDeg
  };
}

/**
 * Creates an isolated per-parcel HallPieceController.
 *
 * @param {Object} options
 * @param {Object} [options.blueprint] - Output of createParcelBlueprint()
 * @param {Object} [options.catalog] - Piece catalog map (defaults to DEFAULT_PIECE_CATALOG)
 * @param {Object} options.walletAdapter - Bridges to existing site cash:
 *   { canAfford(amount), debit({ txId, amount, parcelId, slotId, pieceId }), credit({ txId, refundOfTxId, amount, parcelId, slotId, pieceId }) }
 * @param {Object} [options.sceneAdapter] - Bridges to Astra's Babylon.js / Havok runtime:
 *   { onPreviewUpdate(evt), onPreviewClear(evt), onPiecePlaced(evt), onPieceRemoved(evt), onStageChanged(evt), onHallReadyForRacks(evt), onHallCompleted(evt) }
 */
export function createHallPieceController({
  blueprint = createParcelBlueprint({ parcelId: '05B' }),
  catalog = DEFAULT_PIECE_CATALOG,
  walletAdapter,
  sceneAdapter = {}
} = {}) {
  if (!blueprint || !Array.isArray(blueprint.slots)) {
    throw new Error('INVALID_BLUEPRINT');
  }
  if (blueprint.parcelId === '04A') {
    throw new Error('PROTECTED_PARCEL_04A');
  }
  if (!walletAdapter || typeof walletAdapter.debit !== 'function' || typeof walletAdapter.credit !== 'function') {
    throw new Error('MISSING_WALLET_ADAPTER: Must bind to existing site cash debit/credit callbacks.');
  }

  const slotMap = new Map();
  for (const s of blueprint.slots) {
    slotMap.set(s.slotId, s);
  }

  // Internal state
  let placements = new Map(); // slotId -> placementRecord
  let undoStack = [];         // LIFO array of slotIds placed in session / restored
  let refundedTxIds = new Set(); // Replay protection against double refunds
  let txCounter = 0;
  let preview = null;         // { slotId, pieceId, rotation, valid, reason, cost, transform }
  let announcedEnclosure = false;
  let announcedCompletion = false;

  const emit = (hookName, payload) => {
    const fn = sceneAdapter && sceneAdapter[hookName];
    if (typeof fn === 'function') {
      return fn(payload);
    }
    return undefined;
  };

  function nextTxId(prefix) {
    txCounter += 1;
    return `${blueprint.parcelId}:${prefix}:${txCounter}`;
  }

  function isEnclosureComplete() {
    for (const s of blueprint.slots) {
      if (s.requiredForEnclosure && !placements.has(s.slotId)) {
        return false;
      }
    }
    // Also require at least one door_module in envelope so hall has physical entry
    return hasEnvelopeDoor();
  }

  function isStructuralShellClosedWithoutDoorCheck() {
    for (const s of blueprint.slots) {
      if (s.requiredForEnclosure && !placements.has(s.slotId)) {
        return false;
      }
    }
    return true;
  }

  function hasEnvelopeDoor() {
    for (const envSlotId of blueprint.envelopeSlotIds) {
      const rec = placements.get(envSlotId);
      if (rec && rec.pieceId === 'door_module') return true;
    }
    return false;
  }

  function isHallComplete() {
    if (!isEnclosureComplete()) return false;
    for (const s of blueprint.slots) {
      if (s.requiredForCompletion && !placements.has(s.slotId)) {
        return false;
      }
    }
    return true;
  }

  function getCurrentStage() {
    for (const stage of STAGES) {
      const stageSlots = blueprint.slots.filter((s) => s.stage === stage && s.requiredForCompletion);
      const allDone = stageSlots.every((s) => placements.has(s.slotId));
      if (!allDone) return stage;
    }
    return 'COMPLETED';
  }

  function countPlacedInStage(stage) {
    let count = 0;
    for (const slotId of placements.keys()) {
      const slot = slotMap.get(slotId);
      if (slot && slot.stage === stage) count += 1;
    }
    return count;
  }

  /**
   * Validates whether `pieceId` can be placed at `slotId` (or optional grid coords check) with `rotation`.
   */
  function validatePlacement({ slotId, pieceId, rotation = null, coords = null } = {}) {
    if (coords) {
      const { x, z } = coords;
      if (
        typeof x !== 'number' ||
        typeof z !== 'number' ||
        !Number.isInteger(x) ||
        !Number.isInteger(z) ||
        x < 0 ||
        z < 0 ||
        x >= blueprint.cols ||
        z >= blueprint.rows
      ) {
        return { ok: false, code: 'OUT_OF_BOUNDS', message: `Coordinates (${x},${z}) outside parcel ${blueprint.parcelId} bounds.` };
      }
    }

    const slot = slotMap.get(slotId);
    if (!slot) {
      return { ok: false, code: 'INVALID_SLOT', message: `Unknown slotId "${slotId}".` };
    }

    // Double-check slot bounds against parcel grid
    if (slot.x < 0 || slot.z < 0 || slot.x >= blueprint.cols || slot.z >= blueprint.rows) {
      return { ok: false, code: 'OUT_OF_BOUNDS', message: `Slot "${slotId}" lies outside parcel grid.` };
    }
    if (coords && (coords.x !== slot.x || coords.z !== slot.z)) {
      return { ok: false, code: 'COORD_SLOT_MISMATCH', message: 'Provided coordinates do not match target snap slot.' };
    }

    const piece = catalog[pieceId];
    if (!piece) {
      return { ok: false, code: 'INVALID_PIECE', message: `Unknown pieceId "${pieceId}".` };
    }

    if (!slot.allowedPieces.includes(pieceId)) {
      return {
        ok: false,
        code: 'INCOMPATIBLE_PIECE_FOR_SLOT',
        message: `Piece "${pieceId}" cannot mount in slot "${slotId}" (allowed: ${slot.allowedPieces.join(', ')}).`
      };
    }

    if (placements.has(slotId)) {
      return { ok: false, code: 'SLOT_OCCUPIED', message: `Slot "${slotId}" is already occupied.` };
    }

    const resolvedRotation = rotation === null || rotation === undefined ? slot.defaultRotation : rotation;
    if (!VALID_ROTATIONS.has(resolvedRotation)) {
      return { ok: false, code: 'INVALID_ROTATION', message: `Rotation must be 0, 90, 180, or 270 degrees.` };
    }
    if (!piece.rotatable && resolvedRotation !== slot.defaultRotation) {
      return { ok: false, code: 'PIECE_NOT_ROTATABLE', message: `Piece "${pieceId}" does not support custom rotation.` };
    }

    // Direct slot prerequisites
    for (const reqSlotId of slot.requiresSlots) {
      if (!placements.has(reqSlotId)) {
        return {
          ok: false,
          code: 'MISSING_PREREQUISITE',
          message: `Slot "${slotId}" requires "${reqSlotId}" to be placed first.`,
          missingSlotId: reqSlotId
        };
      }
    }

    // Envelope door guarantee: prevent sealing the final unoccupied envelope slot without at least one door_module
    if (slot.stage === 'ENVELOPE' && pieceId !== 'door_module' && !hasEnvelopeDoor()) {
      let remainingEnvelopeSlots = 0;
      for (const envId of blueprint.envelopeSlotIds) {
        if (!placements.has(envId)) remainingEnvelopeSlots += 1;
      }
      if (remainingEnvelopeSlots === 1 && blueprint.envelopeSlotIds.includes(slotId)) {
        return {
          ok: false,
          code: 'ENVELOPE_REQUIRES_DOOR',
          message: 'At least one perimeter envelope slot must be a door_module before sealing the hall.'
        };
      }
    }

    // Full enclosure prerequisite (blocks interior floor/lights, utilities/stockroom, and racks until shell is enclosed)
    if (slot.requiresEnclosure) {
      if (!isStructuralShellClosedWithoutDoorCheck()) {
        return {
          ok: false,
          code: 'ENCLOSURE_INCOMPLETE',
          message: `Hall shell (foundation, frame, envelope walls/door, and roof) must be fully enclosed before placing "${pieceId}".`
        };
      }
      if (!hasEnvelopeDoor()) {
        return {
          ok: false,
          code: 'MISSING_ACCESS_DOOR',
          message: 'Hall enclosure requires at least one door_module before interior or rack work.'
        };
      }
    }

    if (slot.requiresDoorInEnvelope && !hasEnvelopeDoor()) {
      return {
        ok: false,
        code: 'MISSING_ACCESS_DOOR',
        message: 'Rack placement requires an installed door_module in the hall envelope.'
      };
    }

    // Neighbor snap rule: within multi-tile contiguous stages (FOUNDATION, ROOF), once at least one piece
    // in that stage exists, the next piece must snap adjacent to an already-placed neighbor in that stage.
    if (slot.snapRule === 'ANY_NEIGHBOR_IF_STAGE_STARTED' && slot.snapNeighbors.length > 0) {
      const placedInStage = countPlacedInStage(slot.stage);
      if (placedInStage > 0) {
        const hasAdjacent = slot.snapNeighbors.some((nId) => placements.has(nId));
        if (!hasAdjacent) {
          return {
            ok: false,
            code: 'NEIGHBOR_SNAP_REQUIRED',
            message: `Piece "${pieceId}" at "${slotId}" must snap adjacent to an existing ${slot.stage.toLowerCase()} piece.`
          };
        }
      }
    }

    // Visual completeness guard: reject pieces without a concrete GLB or architectural section spec
    if (!piece.visualSpec || !piece.visualSpec.kind || piece.visualSpec.kind === 'placeholder') {
      return {
        ok: false,
        code: 'PLACEHOLDER_VISUAL_REJECTED',
        message: `Piece "${pieceId}" has no real GLB or procedural architectural section specification.`
      };
    }

    return {
      ok: true,
      code: 'OK',
      slot,
      piece,
      rotation: resolvedRotation,
      cost: piece.cost,
      transform: computeSlotTransform(blueprint, slot, resolvedRotation)
    };
  }

  /**
   * Starts or updates a ghost/snap preview without debiting cash or mutating placement state.
   */
  function beginPreview({ slotId, pieceId, rotation = null, coords = null } = {}) {
    const check = validatePlacement({ slotId, pieceId, rotation, coords });
    const slot = slotMap.get(slotId) || null;
    const piece = catalog[pieceId] || null;
    const resolvedRotation =
      check.rotation !== undefined
        ? check.rotation
        : rotation !== null && rotation !== undefined
          ? rotation
          : slot
            ? slot.defaultRotation
            : 0;

    let affordable = true;
    if (piece && typeof walletAdapter.canAfford === 'function') {
      affordable = Boolean(walletAdapter.canAfford(piece.cost));
    }

    preview = {
      parcelId: blueprint.parcelId,
      slotId,
      pieceId,
      coords: coords || (slot ? { x: slot.x, z: slot.z } : null),
      rotation: resolvedRotation,
      valid: check.ok && affordable,
      code: check.ok ? (affordable ? 'OK' : 'INSUFFICIENT_FUNDS') : check.code,
      message: check.ok ? (affordable ? 'Ready to confirm' : 'Insufficient site cash') : check.message,
      cost: piece ? piece.cost : 0,
      visualSpec: piece ? piece.visualSpec : null,
      transform: slot ? computeSlotTransform(blueprint, slot, resolvedRotation) : null
    };

    emit('onPreviewUpdate', { ...preview });
    return { ...preview };
  }

  /**
   * Rotates the active preview by +90 degrees (or explicit delta/angle).
   */
  function rotatePreview(deltaDeg = 90) {
    if (!preview) {
      return { ok: false, code: 'NO_ACTIVE_PREVIEW', message: 'No active preview to rotate.' };
    }
    const nextRot = (((preview.rotation + deltaDeg) % 360) + 360) % 360;
    return beginPreview({
      slotId: preview.slotId,
      pieceId: preview.pieceId,
      rotation: nextRot,
      coords: preview.coords
    });
  }

  /**
   * Cancels the active preview cleanly without side effects.
   */
  function cancelPreview() {
    const hadPreview = preview !== null;
    const prevSnapshot = preview ? { ...preview } : null;
    preview = null;
    if (hadPreview) {
      emit('onPreviewClear', { parcelId: blueprint.parcelId, previous: prevSnapshot });
    }
    return { ok: true, cleared: hadPreview };
  }

  /**
   * Explicitly confirms the active preview: re-validates, atomically debits existing site cash,
   * commits placement, invokes Astra's Babylon/Havok scene adapter, and advances stage flags.
   * Rolls back wallet debit if scene adapter throws.
   */
  function confirmPreview() {
    if (!preview) {
      return { ok: false, code: 'NO_ACTIVE_PREVIEW', message: 'Must call beginPreview before confirmPreview.' };
    }

    const candidate = { ...preview };
    const check = validatePlacement({
      slotId: candidate.slotId,
      pieceId: candidate.pieceId,
      rotation: candidate.rotation,
      coords: candidate.coords
    });

    if (!check.ok) {
      return { ok: false, code: check.code, message: check.message };
    }

    const stageBefore = getCurrentStage();
    const txId = nextTxId('debit');

    if (typeof walletAdapter.canAfford === 'function' && !walletAdapter.canAfford(check.cost)) {
      return { ok: false, code: 'INSUFFICIENT_FUNDS', message: 'Insufficient site cash for piece purchase.' };
    }

    let debitResult;
    try {
      debitResult = walletAdapter.debit({
        txId,
        amount: check.cost,
        parcelId: blueprint.parcelId,
        slotId: check.slot.slotId,
        pieceId: check.piece.id
      });
    } catch (err) {
      return { ok: false, code: 'WALLET_DEBIT_ERROR', message: String(err && err.message ? err.message : err) };
    }

    if (!debitResult || debitResult.ok === false) {
      return {
        ok: false,
        code: (debitResult && debitResult.code) || 'INSUFFICIENT_FUNDS',
        message: (debitResult && debitResult.message) || 'Site cash debit declined.'
      };
    }

    const record = Object.freeze({
      parcelId: blueprint.parcelId,
      slotId: check.slot.slotId,
      pieceId: check.piece.id,
      stage: check.slot.stage,
      rotation: check.rotation,
      cost: check.cost,
      purchaseTxId: (debitResult && debitResult.txId) || txId,
      visualSpec: check.piece.visualSpec,
      transform: check.transform
    });

    // Notify Astra's Babylon/Havok adapter before finalizing; if mesh/collider binding fails, refund atomically
    try {
      const adapterAck = emit('onPiecePlaced', {
        parcelId: blueprint.parcelId,
        slot: check.slot,
        piece: check.piece,
        placement: record
      });
      if (adapterAck && adapterAck.ok === false) {
        throw new Error(adapterAck.message || 'SCENE_ADAPTER_REJECTED_VISUAL');
      }
    } catch (err) {
      const rollbackTxId = nextTxId('rollback');
      refundedTxIds.add(record.purchaseTxId);
      walletAdapter.credit({
        txId: rollbackTxId,
        refundOfTxId: record.purchaseTxId,
        amount: record.cost,
        parcelId: blueprint.parcelId,
        slotId: record.slotId,
        pieceId: record.pieceId
      });
      return {
        ok: false,
        code: 'SCENE_BIND_FAILED_ROLLED_BACK',
        message: String(err && err.message ? err.message : err)
      };
    }

    placements.set(record.slotId, record);
    undoStack.push(record.slotId);
    cancelPreview();

    const stageAfter = getCurrentStage();
    if (stageAfter !== stageBefore) {
      emit('onStageChanged', { parcelId: blueprint.parcelId, previousStage: stageBefore, currentStage: stageAfter });
    }

    const enclosedNow = isEnclosureComplete();
    if (enclosedNow && !announcedEnclosure) {
      announcedEnclosure = true;
      emit('onHallReadyForRacks', { parcelId: blueprint.parcelId, enclosureComplete: true });
    }

    const completedNow = isHallComplete();
    if (completedNow && !announcedCompletion) {
      announcedCompletion = true;
      emit('onHallCompleted', {
        parcelId: blueprint.parcelId,
        totalPieces: placements.size,
        readyForCommissionHandoff: true
      });
    }

    return {
      ok: true,
      code: 'PLACED',
      placement: record,
      currentStage: stageAfter,
      enclosureComplete: enclosedNow,
      hallComplete: completedNow
    };
  }

  /**
   * Checks whether removing `slotId` would violate prerequisites or neighbor continuity of remaining pieces.
   */
  function findDependents(targetSlotId) {
    const dependents = [];
    for (const [placedSlotId] of placements.entries()) {
      if (placedSlotId === targetSlotId) continue;
      const placedSlot = slotMap.get(placedSlotId);
      if (!placedSlot) continue;
      if (placedSlot.requiresSlots.includes(targetSlotId)) {
        dependents.push(placedSlotId);
        continue;
      }
      const targetSlot = slotMap.get(targetSlotId);
      if (targetSlot && targetSlot.requiredForEnclosure && placedSlot.requiresEnclosure) {
        dependents.push(placedSlotId);
      }
    }
    return dependents;
  }

  /**
   * Undoes the most recent placement (or an explicit `targetSlotId` if it has no dependents),
   * with strict replay protection so `purchaseTxId` can never be refunded more than once.
   */
  function undoLast({ slotId = null } = {}) {
    let targetSlotId = slotId;
    if (!targetSlotId) {
      while (undoStack.length > 0) {
        const candidate = undoStack[undoStack.length - 1];
        if (placements.has(candidate)) {
          targetSlotId = candidate;
          break;
        }
        undoStack.pop();
      }
    }

    if (!targetSlotId || !placements.has(targetSlotId)) {
      return { ok: false, code: 'NOTHING_TO_UNDO', message: 'No removable placement available to undo.' };
    }

    const dependents = findDependents(targetSlotId);
    if (dependents.length > 0) {
      return {
        ok: false,
        code: 'HAS_DEPENDENT_PIECES',
        message: `Cannot remove "${targetSlotId}" while dependent pieces remain: ${dependents.join(', ')}.`,
        dependents
      };
    }

    const record = placements.get(targetSlotId);
    if (refundedTxIds.has(record.purchaseTxId)) {
      return {
        ok: false,
        code: 'REFUND_REPLAY_BLOCKED',
        message: `Purchase transaction "${record.purchaseTxId}" was already refunded.`
      };
    }

    const stageBefore = getCurrentStage();
    const refundTxId = nextTxId('refund');
    refundedTxIds.add(record.purchaseTxId);

    let creditResult;
    try {
      creditResult = walletAdapter.credit({
        txId: refundTxId,
        refundOfTxId: record.purchaseTxId,
        amount: record.cost,
        parcelId: blueprint.parcelId,
        slotId: record.slotId,
        pieceId: record.pieceId
      });
    } catch (err) {
      refundedTxIds.delete(record.purchaseTxId);
      return { ok: false, code: 'WALLET_CREDIT_ERROR', message: String(err && err.message ? err.message : err) };
    }

    if (!creditResult || creditResult.ok === false) {
      refundedTxIds.delete(record.purchaseTxId);
      return {
        ok: false,
        code: (creditResult && creditResult.code) || 'WALLET_CREDIT_DECLINED',
        message: (creditResult && creditResult.message) || 'Site cash refund declined.'
      };
    }

    placements.delete(targetSlotId);
    const idx = undoStack.lastIndexOf(targetSlotId);
    if (idx !== -1) undoStack.splice(idx, 1);

    announcedEnclosure = isEnclosureComplete();
    announcedCompletion = isHallComplete();

    emit('onPieceRemoved', { parcelId: blueprint.parcelId, removed: record, refundTxId });

    const stageAfter = getCurrentStage();
    if (stageAfter !== stageBefore) {
      emit('onStageChanged', { parcelId: blueprint.parcelId, previousStage: stageBefore, currentStage: stageAfter });
    }

    return {
      ok: true,
      code: 'UNDONE',
      removed: record,
      refundTxId,
      currentStage: stageAfter,
      enclosureComplete: announcedEnclosure,
      hallComplete: announcedCompletion
    };
  }

  /**
   * Produces a stable, deterministic JSON-serializable snapshot scoped strictly to this parcel.
   * Safe to embed under an existing save object (e.g., `save.parcelModules['05B']`) without altering 04A or wallet keys.
   */
  function serializeState() {
    const orderedPlacements = Array.from(placements.values())
      .map((r) => ({
        slotId: r.slotId,
        pieceId: r.pieceId,
        rotation: r.rotation,
        cost: r.cost,
        purchaseTxId: r.purchaseTxId
      }))
      .sort((a, b) => a.slotId.localeCompare(b.slotId));

    return {
      schemaVersion: SCHEMA_VERSION,
      parcelId: blueprint.parcelId,
      grid: { cols: blueprint.cols, rows: blueprint.rows },
      txCounter,
      placements: orderedPlacements,
      undoOrder: [...undoStack],
      refundedTxIds: Array.from(refundedTxIds).sort()
    };
  }

  /**
   * Restores controller state from `serializeState()` output without re-charging site cash,
   * re-validating topological invariants and re-emitting `onPiecePlaced` with `{ restored: true }`
   * so Astra's Babylon/Havok adapter reconstructs all visible meshes and colliders cleanly.
   */
  function hydrateState(snapshot, { replayToScene = true } = {}) {
    if (!snapshot || snapshot.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, code: 'UNSUPPORTED_SCHEMA', message: 'Snapshot schemaVersion mismatch.' };
    }
    if (snapshot.parcelId !== blueprint.parcelId) {
      return { ok: false, code: 'PARCEL_MISMATCH', message: `Snapshot parcel "${snapshot.parcelId}" !== "${blueprint.parcelId}".` };
    }
    if (
      !snapshot.grid ||
      snapshot.grid.cols !== blueprint.cols ||
      snapshot.grid.rows !== blueprint.rows ||
      !Array.isArray(snapshot.placements)
    ) {
      return { ok: false, code: 'INVALID_SNAPSHOT_GRID', message: 'Snapshot grid or placements invalid.' };
    }

    // Build in temporary structures to guarantee atomic restore
    const savedPlacements = new Map(placements);
    const savedUndo = [...undoStack];
    const savedRefunded = new Set(refundedTxIds);
    const savedTxCounter = txCounter;
    const savedAnnouncedEnc = announcedEnclosure;
    const savedAnnouncedComp = announcedCompletion;

    placements = new Map();
    undoStack = [];
    refundedTxIds = new Set(Array.isArray(snapshot.refundedTxIds) ? snapshot.refundedTxIds : []);
    txCounter = Number.isInteger(snapshot.txCounter) ? snapshot.txCounter : 0;
    cancelPreview();

    // Sort incoming placements by stage topological order so prerequisites validate deterministically
    const stageRank = new Map(STAGES.map((s, i) => [s, i]));
    const sortedIncoming = [...snapshot.placements].sort((a, b) => {
      const sa = slotMap.get(a.slotId);
      const sb = slotMap.get(b.slotId);
      const ra = sa ? stageRank.get(sa.stage) : 999;
      const rb = sb ? stageRank.get(sb.stage) : 999;
      if (ra !== rb) return ra - rb;
      // Put door_module first within ENVELOPE so final-slot door rule passes regardless of lexical order
      if (a.pieceId === 'door_module' && b.pieceId !== 'door_module') return -1;
      if (b.pieceId === 'door_module' && a.pieceId !== 'door_module') return 1;
      return String(a.slotId).localeCompare(String(b.slotId));
    });

    // Multi-pass within contiguous neighbor-snap stages (FOUNDATION, ROOF)
    const remaining = [...sortedIncoming];
    const restoredRecords = [];

    while (remaining.length > 0) {
      let progressed = false;
      for (let i = 0; i < remaining.length; i++) {
        const item = remaining[i];
        const check = validatePlacement({
          slotId: item.slotId,
          pieceId: item.pieceId,
          rotation: item.rotation
        });
        if (check.ok) {
          const rec = Object.freeze({
            parcelId: blueprint.parcelId,
            slotId: check.slot.slotId,
            pieceId: check.piece.id,
            stage: check.slot.stage,
            rotation: check.rotation,
            cost: check.cost,
            purchaseTxId: item.purchaseTxId || nextTxId('restored'),
            visualSpec: check.piece.visualSpec,
            transform: check.transform
          });
          placements.set(rec.slotId, rec);
          restoredRecords.push({ slot: check.slot, piece: check.piece, placement: rec });
          remaining.splice(i, 1);
          progressed = true;
          break;
        }
      }

      if (!progressed) {
        const failed = remaining[0];
        const failCheck = validatePlacement({
          slotId: failed.slotId,
          pieceId: failed.pieceId,
          rotation: failed.rotation
        });
        // Rollback in-memory state
        placements = savedPlacements;
        undoStack = savedUndo;
        refundedTxIds = savedRefunded;
        txCounter = savedTxCounter;
        announcedEnclosure = savedAnnouncedEnc;
        announcedCompletion = savedAnnouncedComp;
        return {
          ok: false,
          code: 'CORRUPT_SNAPSHOT_STATE',
          message: `Failed restoring "${failed.slotId}": ${failCheck.code} (${failCheck.message})`
        };
      }
    }

    if (Array.isArray(snapshot.undoOrder) && snapshot.undoOrder.every((id) => placements.has(id))) {
      undoStack = [...snapshot.undoOrder];
    } else {
      undoStack = restoredRecords.map((r) => r.placement.slotId);
    }

    announcedEnclosure = isEnclosureComplete();
    announcedCompletion = isHallComplete();

    if (replayToScene) {
      for (const item of restoredRecords) {
        emit('onPiecePlaced', {
          parcelId: blueprint.parcelId,
          slot: item.slot,
          piece: item.piece,
          placement: item.placement,
          restored: true
        });
      }
    }

    return {
      ok: true,
      code: 'HYDRATED',
      restoredCount: placements.size,
      currentStage: getCurrentStage(),
      enclosureComplete: announcedEnclosure,
      hallComplete: announcedCompletion
    };
  }

  function getProgress() {
    const totalRequired = blueprint.slots.filter((s) => s.requiredForCompletion).length;
    let completedRequired = 0;
    for (const s of blueprint.slots) {
      if (s.requiredForCompletion && placements.has(s.slotId)) completedRequired += 1;
    }
    return {
      parcelId: blueprint.parcelId,
      currentStage: getCurrentStage(),
      placedCount: placements.size,
      totalSlots: blueprint.slots.length,
      completedRequired,
      totalRequired,
      enclosureComplete: isEnclosureComplete(),
      hasAccessDoor: hasEnvelopeDoor(),
      racksUnlocked: isEnclosureComplete(),
      hallComplete: isHallComplete(),
      activePreview: preview ? { ...preview } : null
    };
  }

  function getAvailableSlots({ stage = null } = {}) {
    const list = [];
    for (const slot of blueprint.slots) {
      if (stage && slot.stage !== stage) continue;
      if (placements.has(slot.slotId)) continue;
      const samplePiece = slot.allowedPieces[slot.allowedPieces.length - 1];
      const check = validatePlacement({ slotId: slot.slotId, pieceId: samplePiece, rotation: slot.defaultRotation });
      if (check.ok) {
        list.push(slot);
      }
    }
    return list;
  }

  function getPlacement(slotId) {
    return placements.get(slotId) || null;
  }

  return Object.freeze({
    blueprint,
    catalog,
    validatePlacement,
    beginPreview,
    rotatePreview,
    cancelPreview,
    confirmPreview,
    undoLast,
    serializeState,
    hydrateState,
    getProgress,
    getAvailableSlots,
    getPlacement
  });
}

/**
 * Non-invasive Save Envelope Helpers:
 * Merges/reads per-parcel hall-piece state under `parcelHallPieces[parcelId]`
 * while leaving all existing keys (lot 04A progress, guided stage machine, site cash) untouched.
 */
export function readParcelStateFromSave(existingSaveObj, parcelId = '05B') {
  if (!existingSaveObj || typeof existingSaveObj !== 'object') return null;
  if (!existingSaveObj.parcelHallPieces || typeof existingSaveObj.parcelHallPieces !== 'object') return null;
  return existingSaveObj.parcelHallPieces[parcelId] || null;
}

export function writeParcelStateToSave(existingSaveObj, parcelSnapshot) {
  if (!parcelSnapshot || parcelSnapshot.parcelId === '04A') {
    throw new Error('CANNOT_OVERWRITE_04A_STATE');
  }
  const base = existingSaveObj && typeof existingSaveObj === 'object' ? existingSaveObj : {};
  const prevMap = base.parcelHallPieces && typeof base.parcelHallPieces === 'object' ? base.parcelHallPieces : {};
  return {
    ...base,
    parcelHallPieces: {
      ...prevMap,
      [parcelSnapshot.parcelId]: parcelSnapshot
    }
  };
}

