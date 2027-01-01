/**
 * GAME-PHYSICS-RAPIER-001
 * Procedural geometry specification for a fictional generic Data Hall.
 * Single source of truth consumed by:
 *   1. Three.js r160 scene builder (visual meshes & labels)
 *   2. Rapier 3D physics world (fixed cuboids & solid convex-hull/trimesh wedges)
 *   3. Pure-JS fallback collision backend (when WASM is unavailable)
 *
 * Strictly noncombat architectural traversal elements:
 *   - Main hall & South Cable Annex floor slab
 *   - Perimeter walls + interior partition wall with doorway & overhead lintel
 *   - 9-step staircase (0.16 m rise, 0.44 m run) to North Mezzanine (y = 1.44 m)
 *   - 21.8 deg walkable access ramp to North Mezzanine
 *   - 55.0 deg steep service bank in East Test Bay (exceeds 45 deg climb limit)
 *   - Generic static server rack rows
 */

function makeNorthAscendingWedge({ id, label, category, color, xMin, xMax, zStart, zEnd, baseY = 0, topY }) {
  // zStart > zEnd (ascends northward toward -Z from zStart at baseY up to zEnd at topY)
  const run = Math.abs(zStart - zEnd);
  const rise = topY - baseY;
  const slopeDeg = (Math.atan2(rise, run) * 180) / Math.PI;

  // 6 vertices of a closed right triangular prism
  const vertices = new Float32Array([
    xMin, baseY, zStart, // 0: SW bottom-front
    xMax, baseY, zStart, // 1: SE bottom-front
    xMax, baseY, zEnd,   // 2: NE bottom-back
    xMin, baseY, zEnd,   // 3: NW bottom-back
    xMin, topY,  zEnd,   // 4: NW top-back
    xMax, topY,  zEnd,   // 5: SE/NE top-back
  ]);

  // Outward-facing counter-clockwise triangle indices
  const indices = new Uint32Array([
    // Sloped top face (0 -> 1 -> 5 -> 4)
    0, 1, 5,
    0, 5, 4,
    // Bottom face (0 -> 3 -> 2 -> 1)
    0, 3, 2,
    0, 2, 1,
    // Back vertical face at zEnd (3 -> 4 -> 5 -> 2)
    3, 4, 5,
    3, 5, 2,
    // West side triangle (0 -> 4 -> 3)
    0, 4, 3,
    // East side triangle (1 -> 2 -> 5)
    1, 2, 5,
  ]);

  return Object.freeze({
    id,
    label,
    category,
    color,
    xMin,
    xMax,
    zStart,
    zEnd,
    baseY,
    topY,
    slopeDeg,
    vertices,
    indices,
  });
}

function buildStairBoxes() {
  const steps = [];
  const stepCount = 9;
  const stepRise = 0.16; // 9 * 0.16 = 1.44 m mezzanine height
  const stepRun = 0.44;  // 9 * 0.44 = 3.96 m total run (z = +1.96 -> -2.00)
  const zFirstFront = 1.96;
  const centerX = -0.30;
  const halfWidth = 1.10; // spans x in [-1.40, +0.80]

  for (let i = 0; i < stepCount; i += 1) {
    const topY = Number(((i + 1) * stepRise).toFixed(4));
    const zFront = Number((zFirstFront - i * stepRun).toFixed(4));
    const zBack = Number((zFirstFront - (i + 1) * stepRun).toFixed(4));
    steps.push(
      Object.freeze({
        id: `stair-step-${i + 1}`,
        label: `Stair Step ${i + 1}`,
        category: 'stairs',
        color: i % 2 === 0 ? 0x4b6078 : 0x58708c,
        center: Object.freeze({
          x: centerX,
          y: topY / 2,
          z: (zFront + zBack) / 2,
        }),
        halfExtents: Object.freeze({
          x: halfWidth,
          y: topY / 2,
          z: stepRun / 2,
        }),
      })
    );
  }
  return steps;
}

const BOXES = [
  // Main Data Hall + South Annex continuous concrete floor slab (top at y = 0.00)
  {
    id: 'floor-main',
    label: 'Data Hall Floor Slab',
    category: 'floor',
    color: 0x1e2631,
    center: { x: 0, y: -0.25, z: 0 },
    halfExtents: { x: 10.0, y: 0.25, z: 12.0 },
  },

  // Perimeter Walls (4.20 m height, inner bounds x: [-10, 10], z: [-12, 12])
  {
    id: 'wall-north',
    label: 'North Perimeter Wall',
    category: 'wall',
    color: 0x2d3746,
    center: { x: 0, y: 2.1, z: -12.2 },
    halfExtents: { x: 10.4, y: 2.1, z: 0.2 },
  },
  {
    id: 'wall-south',
    label: 'South Perimeter Wall',
    category: 'wall',
    color: 0x2d3746,
    center: { x: 0, y: 2.1, z: 12.2 },
    halfExtents: { x: 10.4, y: 2.1, z: 0.2 },
  },
  {
    id: 'wall-west',
    label: 'West Perimeter Wall',
    category: 'wall',
    color: 0x323d4d,
    center: { x: -10.2, y: 2.1, z: 0 },
    halfExtents: { x: 0.2, y: 2.1, z: 12.0 },
  },
  {
    id: 'wall-east',
    label: 'East Perimeter Wall',
    category: 'wall',
    color: 0x323d4d,
    center: { x: 10.2, y: 2.1, z: 0 },
    halfExtents: { x: 0.2, y: 2.1, z: 12.0 },
  },

  // Interior Partition Wall at z = 5.50 with centered Doorway (1.60 m wide x 2.40 m high)
  {
    id: 'wall-partition-left',
    label: 'Annex Partition Wall (West Wing)',
    category: 'doorway-wall',
    color: 0x3a4759,
    center: { x: -5.4, y: 2.1, z: 5.5 },
    halfExtents: { x: 4.6, y: 2.1, z: 0.18 },
  },
  {
    id: 'wall-partition-right',
    label: 'Annex Partition Wall (East Wing)',
    category: 'doorway-wall',
    color: 0x3a4759,
    center: { x: 5.4, y: 2.1, z: 5.5 },
    halfExtents: { x: 4.6, y: 2.1, z: 0.18 },
  },
  {
    id: 'wall-doorway-lintel',
    label: 'Annex Doorway Overhead Lintel',
    category: 'doorway-lintel',
    color: 0x4b5c73,
    center: { x: 0.0, y: 3.3, z: 5.5 },
    halfExtents: { x: 0.8, y: 0.9, z: 0.18 },
  },

  // North Mezzanine Platform (top surface y = 1.44 m, spans x: [-6.0, +2.0], z: [-6.5, -2.0])
  {
    id: 'mezzanine-deck',
    label: 'North Mezzanine Deck',
    category: 'mezzanine',
    color: 0x2b394a,
    center: { x: -2.0, y: 0.72, z: -4.25 },
    halfExtents: { x: 4.0, y: 0.72, z: 2.25 },
  },
  // Mezzanine safety parapet curbs (leaving ramp [-4.8, -2.6] and stairs [-1.4, +0.8] landings open)
  {
    id: 'mezzanine-rail-west',
    label: 'Mezzanine West Guardrail',
    category: 'rail',
    color: 0x5c738f,
    center: { x: -5.92, y: 1.94, z: -4.25 },
    halfExtents: { x: 0.08, y: 0.5, z: 2.25 },
  },
  {
    id: 'mezzanine-rail-north',
    label: 'Mezzanine North Guardrail',
    category: 'rail',
    color: 0x5c738f,
    center: { x: -2.0, y: 1.94, z: -6.42 },
    halfExtents: { x: 4.0, y: 0.5, z: 0.08 },
  },
  {
    id: 'mezzanine-rail-east',
    label: 'Mezzanine East Guardrail',
    category: 'rail',
    color: 0x5c738f,
    center: { x: 1.92, y: 1.94, z: -4.25 },
    halfExtents: { x: 0.08, y: 0.5, z: 2.25 },
  },
  {
    id: 'mezzanine-rail-divider',
    label: 'Mezzanine Landing Divider Rail',
    category: 'rail',
    color: 0x5c738f,
    center: { x: -2.0, y: 1.94, z: -2.08 },
    halfExtents: { x: 0.55, y: 0.5, z: 0.08 },
  },

  // Backing plinth behind the 55 deg steep service slope in the East Test Bay
  {
    id: 'steep-slope-plinth',
    label: 'East Service Slope Plinth',
    category: 'plinth',
    color: 0x4a3538,
    center: { x: 5.4, y: 1.0, z: -0.5 },
    halfExtents: { x: 1.2, y: 1.0, z: 0.7 },
  },

  // Generic Noncombat Data Hall Server Cabinet Rows
  {
    id: 'rack-west-a',
    label: 'Server Cabinet Row W-A',
    category: 'rack',
    color: 0x1a222d,
    center: { x: -7.9, y: 1.1, z: 0.2 },
    halfExtents: { x: 0.7, y: 1.1, z: 1.2 },
  },
  {
    id: 'rack-west-b',
    label: 'Server Cabinet Row W-B',
    category: 'rack',
    color: 0x1a222d,
    center: { x: -7.9, y: 1.1, z: 3.2 },
    halfExtents: { x: 0.7, y: 1.1, z: 1.2 },
  },
  {
    id: 'rack-east-a',
    label: 'Server Cabinet Row E-A',
    category: 'rack',
    color: 0x1a222d,
    center: { x: 8.2, y: 1.1, z: -3.6 },
    halfExtents: { x: 0.7, y: 1.1, z: 1.2 },
  },
  {
    id: 'rack-east-b',
    label: 'Server Cabinet Row E-B',
    category: 'rack',
    color: 0x1a222d,
    center: { x: 8.2, y: 1.1, z: -0.4 },
    halfExtents: { x: 0.7, y: 1.1, z: 1.2 },
  },
  {
    id: 'rack-annex-west',
    label: 'South Annex Patch Rack W',
    category: 'rack',
    color: 0x1b2530,
    center: { x: -4.5, y: 1.05, z: 9.4 },
    halfExtents: { x: 1.0, y: 1.05, z: 0.6 },
  },
  {
    id: 'rack-annex-east',
    label: 'South Annex Patch Rack E',
    category: 'rack',
    color: 0x1b2530,
    center: { x: 4.5, y: 1.05, z: 9.4 },
    halfExtents: { x: 1.0, y: 1.05, z: 0.6 },
  },

  ...buildStairBoxes(),
];

const WEDGES = [
  // Walkable 21.8 deg access ramp to North Mezzanine (1.44 m rise over 3.60 m run)
  makeNorthAscendingWedge({
    id: 'ramp-walkable-22deg',
    label: 'Mezzanine Access Ramp (21.8 deg - Walkable)',
    category: 'slope-walkable',
    color: 0x2f6b5e,
    xMin: -4.8,
    xMax: -2.6,
    zStart: 1.6,
    zEnd: -2.0,
    baseY: 0.0,
    topY: 1.44,
  }),

  // Steep 55.0 deg service slope in East Test Bay (2.00 m rise over 1.40 m run - non-climbable)
  makeNorthAscendingWedge({
    id: 'ramp-steep-55deg',
    label: 'East Service Slope (55.0 deg - Non-Climbable)',
    category: 'slope-steep',
    color: 0x7c3f38,
    xMin: 4.2,
    xMax: 6.6,
    zStart: 1.6,
    zEnd: 0.2,
    baseY: 0.0,
    topY: 2.0,
  }),
];

export const HALL_SIGNAGE = Object.freeze([
  { text: '21.8° ACCESS RAMP (WALKABLE)', position: { x: -3.7, y: 2.35, z: 1.6 } },
  { text: 'STAIRS (9 x 16cm RISE)', position: { x: -0.3, y: 2.35, z: 1.96 } },
  { text: '55.0° STEEP SLOPE (BLOCKED >45°)', position: { x: 5.4, y: 2.55, z: 1.6 } },
  { text: 'SOUTH CABLE ANNEX DOORWAY (1.6m x 2.4m)', position: { x: 0.0, y: 2.75, z: 5.28 } },
]);

export const HALL_STATIONS = Object.freeze({
  spawn: { label: 'Main Aisle Spawn', x: -6.12, y: 0.90, z: 4.6, yaw: 0.20 },
  stairs: { label: 'Staircase Base', x: -0.30, y: 0.90, z: 2.85, yaw: 0.0 },
  walkableRamp: { label: '21.8° Ramp Base', x: -3.70, y: 0.90, z: 2.60, yaw: 0.0 },
  steepSlope: { label: '55.0° Steep Slope', x: 5.40, y: 0.90, z: 2.60, yaw: 0.0 },
  doorway: { label: 'Annex Doorway', x: 0.00, y: 0.90, z: 3.60, yaw: Math.PI },
});

export const HALL_LAYOUT = Object.freeze({
  boxes: Object.freeze(BOXES),
  wedges: Object.freeze(WEDGES),
  signage: HALL_SIGNAGE,
  stations: HALL_STATIONS,
});
