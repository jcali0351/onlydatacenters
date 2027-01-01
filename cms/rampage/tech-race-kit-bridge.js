// GAME-TECH-RACE-005 — Isolated Measured EIA-310 / ORv3 Physical Kit Bridge for Workbench
// Ownership: Antigravity (isolated new module; zero edits to rampage.js, campaign.js, saves.js,
// hero.js, panel.js, cast/kit.js, or any verbatim Gemini engine/contract/reward files).
//
// Design invariants:
//   1. Uses Fable's five live KIT-001 assets from cms/cast/ (d4b2045) at exact 1:1 physical metres
//      (+X right, +Y up, +Z front) via named snap_* anchors — NEVER rescales kit GLBs with legacy fitBox.
//   2. Keeps EIA-310 (42U, 44.45 mm pitch, 600x1200x2000 mm rack, 438x174x800 mm 4U chassis) and
//      ORv3 (44 OU, 48.0 mm pitch, 600x1068x2286 mm rack, 533.4x174x770 mm 4 OU chassis) strictly
//      separate as distinct physical profiles; cross-standard mounting is always refused via kit.refusal().
//   3. Stateless physical bridge: holds ZERO occupancy state. The verbatim Gemini engine remains the
//      sole authority on occupied slots, rack placements, saves, economics, and contract rewards.
//   4. Lazy kit.js resolution (no auto-fetch outside Workbench) + graceful fallback to existing legacy
//      cms/cast/*.glb models whenever a kit GLB is absent or fails to load.

export const KIT_BRIDGE_VERSION = 'game-tech-race-005.v1';
export const KIT_EXPECTED_VERSION = 'KIT-001';
export const MM = 0.001;

// Exact physical millimetres mirrored from cms/cast/kit.js (verified against live kit.js in tests).
export const KIT_PROFILES = Object.freeze({
  'eia-310': Object.freeze({
    id: 'eia-310',
    standard: 'EIA-310',
    unitPrefix: 'u',
    rack: Object.freeze({
      partKey: 'rack-eia',
      glbUrl: 'cast/kit-rack-eia.glb',
      source: 'cms/cast/kit-rack-eia.glb',
      root: 'kit_rack_eia',
      widthMm: 600.0,
      depthMm: 1200.0,
      heightMm: 2000.0,
      units: 42,
      unitMm: 44.45,
      firstUnitZMm: 66.55,
      railFaceDepthMm: 100.0,
      railDepthMm: 736.6,
      openingMm: 450.85,
      panelMm: 482.6,
      holeCentresMm: 465.12,
      // Derived metres in rack local frame (origin = floor centre of 600x1200mm footprint)
      outerMeters: Object.freeze([0.600, 2.000, 1.200]),
      uPitchM: 0.04445,
      firstUnitYM: 0.06655,
      topUnitYM: Number((0.06655 + 42 * 0.04445).toFixed(5)), // 1.93345 m <= 2.000 m
      frontRailZM: 0.500, // depth/2 - rail_face_depth = 0.600 - 0.100
      rearRailZM: Number((0.500 - 0.7366).toFixed(5)), // -0.2366 m
      openingM: 0.45085,
      panelM: 0.4826,
      cutawayPart: 'part_sides'
    }),
    chassis: Object.freeze({
      partKey: 'chassis-4u-eia',
      glbUrl: 'cast/kit-chassis-4u-eia.glb',
      source: 'cms/cast/kit-chassis-4u-eia.glb',
      root: 'kit_chassis_4u_eia',
      units: 4,
      pitchMm: 177.8,
      panelMm: Object.freeze([482.6, 177.0]),
      bodyMm: Object.freeze([438.0, 174.0, 800.0]),
      wallMm: 1.2,
      innerMm: Object.freeze([435.6, 171.6, 797.6]),
      bodyZMm: 1.9,
      frontMm: -2.0,
      railDepthMm: 736.6,
      gpuSlots: 8,
      gpuPitchMm: 40.64,
      gpuFirstXMm: -188.68,
      gpuSeatZMm: 53.0,
      gpuBayMinMm: 312.0,
      // Derived metres in chassis local frame (origin = snap_mount on front rail contact plane)
      bodyMeters: Object.freeze([0.438, 0.174, 0.800]),
      innerMeters: Object.freeze([0.4356, 0.1716, 0.7976]),
      // Shift applied only on the standalone 4U workbench stage so the 800mm chassis centres at z=0
      benchStageOffsetM: Object.freeze([0, 0, 0.398]),
      cutawayPart: 'part_cover'
    }),
    gpu: Object.freeze({
      partKey: 'gpu-fhfl',
      glbUrl: 'cast/kit-gpu-fhfl.glb',
      source: 'cms/cast/kit-gpu-fhfl.glb',
      root: 'kit_gpu_fhfl',
      standard: 'PCIe',
      lengthMm: 267.0,
      heightMm: 111.15,
      contactsMm: 8.25,
      bracketMm: 120.0,
      tabMm: 11.43,
      slots: 2,
      pitchMm: 40.64,
      thicknessMm: 39.0,
      outerMeters: Object.freeze([0.039, 0.1231, 0.27843])
    })
  }),

  // Strictly separate Open Rack V3 profile (44 OU x 48 mm, 538 mm open bay, 48 V rear busbar).
  // NEVER mixed into 42U EIA-310 racks; exposed for physical profile inspection and refusal validation.
  orv3: Object.freeze({
    id: 'orv3',
    standard: 'ORv3',
    unitPrefix: 'ou',
    rack: Object.freeze({
      partKey: 'rack-orv3',
      glbUrl: 'cast/kit-rack-orv3.glb',
      source: 'cms/cast/kit-rack-orv3.glb',
      root: 'kit_rack_orv3',
      widthMm: 600.0,
      depthMm: 1068.0,
      heightMm: 2286.0,
      units: 44,
      unitMm: 48.0,
      firstUnitZMm: 87.0,
      bayMm: 538.0,
      busbarDepthMm: 800.0,
      outerMeters: Object.freeze([0.600, 2.286, 1.068]),
      uPitchM: 0.048,
      firstUnitYM: 0.087,
      topUnitYM: Number((0.087 + 44 * 0.048).toFixed(5)), // 2.199 m <= 2.286 m
      frontRailZM: 0.534,
      busbarZM: Number((0.534 - 0.800).toFixed(5)), // -0.266 m
      bayM: 0.538,
      cutawayPart: 'part_sides'
    }),
    chassis: Object.freeze({
      partKey: 'chassis-4u-orv3',
      glbUrl: 'cast/kit-chassis-4u-orv3.glb',
      source: 'cms/cast/kit-chassis-4u-orv3.glb',
      root: 'kit_chassis_4u_orv3',
      units: 4,
      pitchMm: 192.0,
      bodyMm: Object.freeze([533.4, 174.0, 770.0]),
      wallMm: 1.2,
      innerMm: Object.freeze([531.0, 171.6, 767.6]),
      bodyZMm: 1.9,
      frontMm: 0.0,
      busbarDepthMm: 800.0,
      gpuSlots: 8,
      gpuPitchMm: 40.64,
      gpuFirstXMm: -228.38,
      gpuSeatZMm: 53.0,
      gpuBayMinMm: 312.0,
      bodyMeters: Object.freeze([0.5334, 0.174, 0.770]),
      innerMeters: Object.freeze([0.531, 0.1716, 0.7676]),
      benchStageOffsetM: Object.freeze([0, 0, 0.385]),
      cutawayPart: 'part_cover'
    }),
    gpu: Object.freeze({
      partKey: 'gpu-fhfl',
      glbUrl: 'cast/kit-gpu-fhfl.glb',
      source: 'cms/cast/kit-gpu-fhfl.glb',
      root: 'kit_gpu_fhfl',
      standard: 'PCIe',
      lengthMm: 267.0,
      heightMm: 111.15,
      contactsMm: 8.25,
      bracketMm: 120.0,
      tabMm: 11.43,
      slots: 2,
      pitchMm: 40.64,
      thicknessMm: 39.0,
      outerMeters: Object.freeze([0.039, 0.1231, 0.27843])
    })
  })
});

export const EIA_PROFILE = KIT_PROFILES['eia-310'];
export const ORV3_PROFILE = KIT_PROFILES.orv3;

export function getKitProfile(profileId = 'eia-310') {
  return KIT_PROFILES[profileId] || null;
}

// Lazy resolver for Fable's cms/cast/kit.js. Never called outside Workbench or explicit tests.
let cachedKitModulePromise = null;
export async function loadKitModule({ moduleCandidates = ['./cast/kit.js', '../cast/kit.js'] } = {}) {
  if (cachedKitModulePromise) return cachedKitModulePromise;
  cachedKitModulePromise = (async () => {
    for (const rel of moduleCandidates) {
      try {
        const mod = await import(new URL(rel, import.meta.url).href);
        if (mod && mod.KIT && typeof mod.mount === 'function' && typeof mod.seat === 'function' && typeof mod.partOf === 'function') {
          return mod;
        }
      } catch {}
    }
    return null;
  })();
  const resolved = await cachedKitModulePromise;
  if (!resolved) cachedKitModulePromise = null;
  return resolved;
}

export function resetKitModuleCache() {
  cachedKitModulePromise = null;
}

// Map engine GPU slot index (0-based) to Fable kit.js named anchor number (1..8).
// For 4-GPU chassis, spaces cards across gpu1, gpu3, gpu5, gpu7 for clear airflow inspection;
// for >4 GPU slots, uses gpu1..gpu8 sequentially.
export function gpuSlotIndexToKitAnchorNumber(slotIndex, totalGpuSlots = 4) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0) return null;
  const maxSlots = EIA_PROFILE.chassis.gpuSlots;
  if (totalGpuSlots <= 4) {
    const mapped = idx * 2 + 1;
    return mapped >= 1 && mapped <= maxSlots ? mapped : null;
  }
  const mapped = idx + 1;
  return mapped >= 1 && mapped <= maxSlots ? mapped : null;
}

export function rackUnitAnchorName(uStart, profileId = 'eia-310') {
  const prof = getKitProfile(profileId);
  if (!prof || !Number.isInteger(uStart)) return null;
  if (uStart < 1 || uStart > prof.rack.units) return null;
  return `${prof.unitPrefix}${String(uStart).padStart(2, '0')}`;
}

// Pure profile-level physical compatibility check mirroring kit.refusal() without requiring loaded 3D nodes.
export function checkProfileMountCompatibility({
  rackProfileId = 'eia-310',
  chassisProfileId = 'eia-310',
  uStart,
  chassisUnits = null
} = {}) {
  const rackProf = getKitProfile(rackProfileId);
  const chassisProf = getKitProfile(chassisProfileId);
  if (!rackProf) return { ok: false, code: 'UNKNOWN_RACK_PROFILE', reason: `Unknown rack profile: ${rackProfileId}` };
  if (!chassisProf) return { ok: false, code: 'UNKNOWN_CHASSIS_PROFILE', reason: `Unknown chassis profile: ${chassisProfileId}` };
  const units = chassisUnits ?? chassisProf.chassis.units;
  if (rackProf.standard !== chassisProf.standard) {
    return {
      ok: false,
      code: 'STANDARD_MISMATCH',
      reason: `${chassisProf.standard} gear does not mount in an ${rackProf.standard} rack`
    };
  }
  if (!Number.isInteger(uStart) || !Number.isInteger(units) || uStart < 1 || uStart + units - 1 > rackProf.rack.units) {
    return {
      ok: false,
      code: 'UNIT_OUT_OF_RANGE',
      reason: `units ${uStart} to ${uStart + units - 1} are not all in a ${rackProf.rack.units} unit rack`
    };
  }
  return {
    ok: true,
    code: 'OK',
    reason: '',
    standard: rackProf.standard,
    anchorName: rackUnitAnchorName(uStart, rackProf.id)
  };
}

// Computes exact measured EIA-310 rack bay pose in kit-rack-eia.glb coordinates
// (origin at floor centre of 600x1200mm footprint; front rail face at z = +0.500m).
// Used for socket indicators, anchor validation, AND legacy non-kit components (switches, PDUs)
// so legacy models align flush with kit-chassis-4u-eia.glb on the real EIA-310 rails.
export function computeEiaRackBayPose(uStart, uSpan, kind, profile = EIA_PROFILE) {
  const R = profile.rack;
  const C = profile.chassis;
  const yBottom = R.firstUnitYM + (uStart - 1) * R.uPitchM;
  const height = kind === 'server'
    ? C.bodyMeters[1] // exact 174.0 mm body inside 177.8 mm 4U pitch
    : Number((uSpan * R.uPitchM - 0.0038).toFixed(5));
  const yCenter = kind === 'server'
    ? Number((yBottom + C.bodyZMm * MM + height / 2).toFixed(5))
    : Number((yBottom + (uSpan * R.uPitchM) / 2).toFixed(5));
  const width = kind === 'server'
    ? C.bodyMeters[0] // exact 438.0 mm body passing 450.85 mm EIA opening
    : kind === 'pdu'
      ? 0.436
      : 0.442; // 1U switch passes cleanly inside 450.85 mm rail opening
  const depth = kind === 'server'
    ? C.bodyMeters[2] // exact 800.0 mm EIA 4U chassis depth (NOT old 0.74m!)
    : kind === 'switch'
      ? 0.360
      : 0.320;
  const frontZ = kind === 'server'
    ? Number((R.frontRailZM - C.frontMm * MM).toFixed(5)) // front = -2mm => +0.502m
    : R.frontRailZM; // flush with front rail face (+0.500m)
  const zCenter = Number((frontZ - depth / 2).toFixed(5));

  return {
    standard: profile.standard,
    profileId: profile.id,
    anchorName: rackUnitAnchorName(uStart, profile.id),
    anchorPosition3d: [0, Number(yBottom.toFixed(5)), R.frontRailZM],
    position3d: [0, yCenter, zCenter],
    rotation3d: [0, 0, 0],
    fitBox: [width, height, depth],
    isKitPart: kind === 'server',
    kitPartKey: kind === 'server' ? C.partKey : null
  };
}

// Computes exact measured interior slot poses inside kit-chassis-4u-eia.glb on the 4U Workbench stage.
// Chassis root sits at benchStageOffsetM = [0, 0, +0.398], placing its 435.6 x 171.6 x 797.6 mm interior
// from z_world = -0.3988m (rear) to z_world = +0.3972m (front), x_world in [-0.2178, +0.2178], y_world in [0.0031, 0.1747].
// GPU slots map directly to kit.js snap_gpu1..snap_gpu8; all other components use the measured non-overlapping
// mid/front/PSU interior zones so existing 11 GLBs fit cleanly inside Fable's measured chassis walls.
export function computeEiaChassisBenchSlotPose(slotType, slotIndex, totalSlotsOfType = 4, profile = EIA_PROFILE) {
  const C = profile.chassis;
  const G = profile.gpu;
  const [ox, oy, oz] = C.benchStageOffsetM;

  if (slotType === 'chassis') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      anchorName: 'mount',
      position3d: [0, Number((C.bodyZMm * MM + C.bodyMeters[1] / 2).toFixed(5)), 0],
      rotation3d: [0, 0, 0],
      fitBox: [...C.bodyMeters], // exact [0.438, 0.174, 0.800]
      isKitPart: true,
      kitPartKey: C.partKey
    };
  }

  if (slotType === 'gpu') {
    const anchorNum = gpuSlotIndexToKitAnchorNumber(slotIndex, totalSlotsOfType) ?? (slotIndex + 1);
    const localX = (C.gpuFirstXMm + (anchorNum - 1) * C.gpuPitchMm) * MM;
    const localY = C.gpuSeatZMm * MM;
    const backMm = C.frontMm + C.bodyMm[2] - C.wallMm; // 796.8 mm behind front rail plane
    const localZ = -backMm * MM; // -0.7968 m
    // Card extends forward (+Z) by lengthMm=267mm and back (-Z) by tabMm=11.43mm, height -8.25..+114.86mm
    const centerZLocal = localZ + (G.lengthMm - G.tabMm) * 0.5 * MM;
    const centerYLocal = localY + (114.86 - G.contactsMm) * 0.5 * MM;
    return {
      standard: profile.standard,
      profileId: profile.id,
      anchorName: `gpu${anchorNum}`,
      kitGpuAnchorNumber: anchorNum,
      anchorPosition3d: [Number((localX + ox).toFixed(5)), Number((localY + oy).toFixed(5)), Number((localZ + oz).toFixed(5))],
      position3d: [Number((localX + ox).toFixed(5)), Number((centerYLocal + oy).toFixed(5)), Number((centerZLocal + oz).toFixed(5))],
      rotation3d: [0, 0, 0],
      fitBox: [...G.outerMeters],
      isKitPart: true,
      kitPartKey: G.partKey
    };
  }

  // Non-kit existing components inside kit-chassis-4u-eia.glb measured inner cavity (zero overlap with rear GPU bay z_local in [-0.808, -0.530])
  const toWorld = (lx, ly, lz) => [Number((lx + ox).toFixed(5)), Number((ly + oy).toFixed(5)), Number((lz + oz).toFixed(5))];

  if (slotType === 'cpu') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      position3d: toWorld(-0.095 + slotIndex * 0.19, 0.044, -0.34),
      rotation3d: [0, 0, 0],
      fitBox: [0.105, 0.028, 0.105],
      isKitPart: false,
      kitPartKey: null
    };
  }
  if (slotType === 'cooling') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      position3d: toWorld(-0.095 + slotIndex * 0.19, 0.106, -0.34),
      rotation3d: [0, 0, 0],
      fitBox: [0.095, 0.068, 0.115],
      isKitPart: false,
      kitPartKey: null
    };
  }
  if (slotType === 'dimm') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      // KIT-002 (GAME-ASSET-FIDELITY-003): the free strip of main board between the two heat sinks, at the chassis's own
      // 7.5 mm memory pitch. The true-size module stands on kit2Seat; the box marks the part of it above the rail zone.
      position3d: toWorld((slotIndex - (totalSlotsOfType - 1) / 2) * 0.0075, 0.036, -0.3545),
      kit2Seat: toWorld((slotIndex - (totalSlotsOfType - 1) / 2) * 0.0075, 0.016, -0.3545),
      rotation3d: [0, Math.PI / 2, 0],
      fitBox: [0.0064, 0.0225, 0.1335],
      isKitPart: false,
      kitPartKey: null
    };
  }
  if (slotType === 'ssd') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      position3d: toWorld(-0.144 + slotIndex * 0.096, 0.052, -0.088),
      rotation3d: [0, 0, 0],
      fitBox: [0.082, 0.032, 0.110],
      isKitPart: false,
      kitPartKey: null
    };
  }
  if (slotType === 'nic') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      position3d: toWorld(0.145, 0.052, -0.46),
      rotation3d: [0, 0, 0],
      fitBox: [0.105, 0.036, 0.115],
      isKitPart: false,
      kitPartKey: null
    };
  }
  if (slotType === 'psu') {
    // Positioned cleanly in right-rear PSU zone (x in [+0.129, +0.201], clear of gpu8 maxX=+0.1153 and inner wall +0.2178)
    return {
      standard: profile.standard,
      profileId: profile.id,
      position3d: toWorld(0.165, 0.048 + slotIndex * 0.052, -0.685),
      rotation3d: [0, 0, 0],
      fitBox: [0.072, 0.040, 0.178],
      isKitPart: false,
      kitPartKey: null
    };
  }
  if (slotType === 'rails') {
    return {
      standard: profile.standard,
      profileId: profile.id,
      position3d: toWorld(0, 0.016, -0.39),
      rotation3d: [0, 0, 0],
      fitBox: [0.410, 0.016, 0.560],
      isKitPart: false,
      kitPartKey: null
    };
  }
  return {
    standard: profile.standard,
    profileId: profile.id,
    position3d: toWorld(0, 0.085, -0.35),
    rotation3d: [0, 0, 0],
    fitBox: [0.10, 0.08, 0.16],
    isKitPart: false,
    kitPartKey: null
  };
}

// Validates all occupied EIA-310 rack placements against the measured 600 x 2000 x 1200 mm kit-rack-eia.glb
// envelope, 44.45 mm unit pitch, 450.85 mm rail opening, front rail alignment (+0.500m / +0.502m), rear clearance,
// and zero 3D AABB collisions.
export function validateEiaRackPlacements(slots, profile = EIA_PROFILE) {
  const R = profile.rack;
  const errors = [];
  const boxes = [];
  const halfCabW = R.outerMeters[0] / 2;
  const halfCabD = R.outerMeters[2] / 2;

  for (const s of slots || []) {
    const u = Number(s.u ?? s.u_start);
    const span = Number(s.uSpan ?? s.u_height);
    const kind = s.kind || s.slotKind || 'server';
    const slotLabel = s.slotId || s.ref_id || `u${u}`;

    if (s.standard && s.standard !== profile.standard) {
      errors.push(`Slot ${slotLabel}: ${s.standard} gear does not mount in an ${profile.standard} rack`);
      continue;
    }
    if (!Number.isInteger(u) || !Number.isInteger(span) || u < 1 || u + span - 1 > R.units) {
      errors.push(`Slot ${slotLabel}: U${u}..U${u + span - 1} exceeds 1..${R.units}`);
      continue;
    }

    const pose = s.position3d && s.fitBox
      ? { position3d: s.position3d, fitBox: s.fitBox }
      : computeEiaRackBayPose(u, span, kind, profile);
    const [cx, cy, cz] = pose.position3d;
    const [w, h, d] = pose.fitBox;
    const minY = cy - h / 2;
    const maxY = cy + h / 2;
    const expectedMinY = R.firstUnitYM + (u - 1) * R.uPitchM;
    const expectedMaxY = R.firstUnitYM + (u - 1 + span) * R.uPitchM;
    const frontZ = cz + d / 2;
    const rearZ = cz - d / 2;
    const expectedFrontZ = kind === 'server'
      ? R.frontRailZM - profile.chassis.frontMm * MM
      : R.frontRailZM;

    if (Math.abs(frontZ - expectedFrontZ) > 0.0025) {
      errors.push(`Slot ${slotLabel}: front face z=${frontZ.toFixed(4)}m misaligned with EIA rail z=${expectedFrontZ.toFixed(4)}m`);
    }
    if (minY < R.firstUnitYM - 0.001 || maxY > R.topUnitYM + 0.001) {
      errors.push(`Slot ${slotLabel}: vertical bounds [${minY.toFixed(4)}, ${maxY.toFixed(4)}] exceed 42U rails [${R.firstUnitYM}, ${R.topUnitYM}]`);
    }
    if (minY < expectedMinY - 0.001 || maxY > expectedMaxY + 0.001) {
      errors.push(`Slot ${slotLabel}: exceeds 1U=${R.uPitchM}m envelope [${expectedMinY.toFixed(4)}, ${expectedMaxY.toFixed(4)}]`);
    }
    if (w > R.openingM + 0.001) {
      errors.push(`Slot ${slotLabel}: body width ${w.toFixed(4)}m exceeds EIA-310 opening ${R.openingM}m`);
    }
    if (Math.abs(cx) + w / 2 > halfCabW || rearZ < -halfCabD + 0.04 || frontZ > halfCabD + 0.001) {
      errors.push(`Slot ${slotLabel}: protrudes outside 600x2000x1200mm EIA rack envelope`);
    }

    const box = { id: slotLabel, minX: cx - w / 2, maxX: cx + w / 2, minY, maxY, minZ: rearZ, maxZ: frontZ };
    for (const prev of boxes) {
      const overlapX = box.minX < prev.maxX - 1e-4 && box.maxX > prev.minX + 1e-4;
      const overlapY = box.minY < prev.maxY - 1e-4 && box.maxY > prev.minY + 1e-4;
      const overlapZ = box.minZ < prev.maxZ - 1e-4 && box.maxZ > prev.minZ + 1e-4;
      if (overlapX && overlapY && overlapZ) {
        errors.push(`3D AABB collision between ${prev.id} and ${box.id}`);
      }
    }
    boxes.push(box);
  }

  return {
    ok: errors.length === 0,
    standard: profile.standard,
    kitVersion: KIT_EXPECTED_VERSION,
    uPitchM: R.uPitchM,
    frontRailZM: R.frontRailZM,
    frontBezelZ: R.frontRailZM,
    cabinetEnvelope: [...R.outerMeters],
    chassisDepthM: profile.chassis.bodyMeters[2],
    checkedCount: boxes.length,
    errors
  };
}

// Validates all occupied 4U chassis interior slots against kit-chassis-4u-eia.glb measured inner dimensions
// (435.6 x 171.6 x 797.6 mm) with zero overlaps between GPUs and legacy interior components.
export function validateEiaChassisInterior(slots, profile = EIA_PROFILE) {
  const C = profile.chassis;
  const [ox, oy, oz] = C.benchStageOffsetM;
  const innerHalfW = C.innerMeters[0] / 2;
  const innerMinY = (C.bodyZMm + C.wallMm) * MM + oy;
  const innerMaxY = (C.bodyZMm + C.bodyMm[1] - C.wallMm) * MM + oy;
  const innerMaxZ = (C.frontMm - C.wallMm) * MM + oz;
  const innerMinZ = (C.frontMm - C.bodyMm[2] + C.wallMm) * MM + oz;

  const errors = [];
  const boxes = [];
  for (const s of slots || []) {
    if (!s || s.slotKind === 'chassis' || s.slotType === 'chassis') continue;
    const [cx, cy, cz] = s.position3d || [0, 0, 0];
    const [w, h, d] = s.fitBox || [0, 0, 0];
    const id = s.slotId || `${s.slotKind}-${s.slotIndex ?? 0}`;
    const minX = cx - w / 2;
    const maxX = cx + w / 2;
    const minY = cy - h / 2;
    const maxY = cy + h / 2;
    const minZ = cz - d / 2;
    const maxZ = cz + d / 2;

    if (minX < -innerHalfW - 0.001 || maxX > innerHalfW + 0.001) {
      errors.push(`Chassis slot ${id}: X [${minX.toFixed(4)}, ${maxX.toFixed(4)}] exceeds inner width ±${innerHalfW.toFixed(4)}m`);
    }
    if (minY < innerMinY - 0.001 || maxY > innerMaxY + 0.001) {
      errors.push(`Chassis slot ${id}: Y [${minY.toFixed(4)}, ${maxY.toFixed(4)}] exceeds inner height [${innerMinY.toFixed(4)}, ${innerMaxY.toFixed(4)}]`);
    }
    // GPU rear bracket tab protrudes 11.43mm over rear lip by PCIe spec; all other components must stay inside inner Z
    const zMinTol = s.slotKind === 'gpu' ? 0.014 : 0.002;
    if (minZ < innerMinZ - zMinTol || maxZ > innerMaxZ + 0.002) {
      errors.push(`Chassis slot ${id}: Z [${minZ.toFixed(4)}, ${maxZ.toFixed(4)}] exceeds inner length [${innerMinZ.toFixed(4)}, ${innerMaxZ.toFixed(4)}]`);
    }

    const box = { id, minX, maxX, minY, maxY, minZ, maxZ };
    for (const prev of boxes) {
      const ox2 = box.minX < prev.maxX - 1e-4 && box.maxX > prev.minX + 1e-4;
      const oy2 = box.minY < prev.maxY - 1e-4 && box.maxY > prev.minY + 1e-4;
      const oz2 = box.minZ < prev.maxZ - 1e-4 && box.maxZ > prev.minZ + 1e-4;
      if (ox2 && oy2 && oz2) {
        errors.push(`Chassis 3D AABB collision between ${prev.id} and ${box.id}`);
      }
    }
    boxes.push(box);
  }
  return {
    ok: errors.length === 0,
    innerMeters: [...C.innerMeters],
    checkedCount: boxes.length,
    errors
  };
}

// =============================================================================
// Direct 3D Kit Operations (Stateless wrappers over Fable's cast/kit.js)
// =============================================================================

export function cloneKitPart(kitMod, gltfScene) {
  if (!kitMod || !gltfScene) return null;
  const clone = gltfScene.clone(true);
  const root = kitMod.partOf(clone);
  root.removeFromParent();
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  return root;
}

export function setKitCutawayVisible(kitRoot, partName, visible) {
  if (!kitRoot || !partName) return false;
  let found = false;
  for (const child of kitRoot.children) {
    if (child.name === partName) {
      child.visible = Boolean(visible);
      found = true;
    }
  }
  return found;
}

export function validateKitNodeMount(kitMod, rackRoot, chassisRoot, uStart) {
  if (!kitMod || !rackRoot || !chassisRoot) {
    return { ok: false, reason: 'Kit module or 3D nodes unavailable' };
  }
  const why = kitMod.refusal(rackRoot, chassisRoot, uStart);
  return { ok: why === '', reason: why };
}

export function mountKitChassisIntoRack(THREE, kitMod, rackRoot, chassisRoot, uStart) {
  if (!THREE || !kitMod || !rackRoot || !chassisRoot) {
    throw new Error('KIT_BRIDGE: THREE, kit module, rack, and chassis nodes are required.');
  }
  return kitMod.mount(THREE, rackRoot, chassisRoot, uStart);
}

export function seatKitGpuInChassis(THREE, kitMod, chassisRoot, gpuRoot, gpuAnchorNum) {
  if (!THREE || !kitMod || !chassisRoot || !gpuRoot) {
    throw new Error('KIT_BRIDGE: THREE, kit module, chassis, and GPU nodes are required.');
  }
  return kitMod.seat(THREE, chassisRoot, gpuRoot, gpuAnchorNum);
}
