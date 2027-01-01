// =============================================================================
// SYNTHETIC VISUAL DEV FIXTURE ONLY — NON-AUTHORITATIVE!
// =============================================================================
// Gemini's authoritative 001B / 001C / 002 game rules, economy, save adapter,
// and 12 contracts are NOT present in this remote environment (origin/main 4e16762).
// This file exists STRICTLY to visually develop, screenshot, and QA
// `cms/rampage/tech-race-ui.js` in isolation.
// DO NOT ship this fixture as real gameplay rules; replace `engine` with the
// real Codex-validated Gemini engine adapter upon source handoff.

export const FIXTURE_BANNER =
  'SYNTHETIC VISUAL DEV FIXTURE (NON-AUTHORITATIVE) · UI/3D BRIDGE ONLY · AWAITING GEMINI 001B/001C/002 HANDOFF';

const DEMO_PARTS = {
  mainboard_g5: {
    partId: 'mainboard_g5',
    assetKey: 'mainboard',
    name: 'Dual-Socket Gen5 Mainboard (Demo)',
    category: 'System Board',
    slotKind: 'mainboard',
    demoCost: 240,
    specs: [{ label: 'Socket', value: '2× Server' }, { label: 'Lanes', value: 'PCIe 5.0' }]
  },
  gpu_accel: {
    partId: 'gpu_accel',
    assetKey: 'gpu',
    name: 'HBM AI Accelerator Card (Demo)',
    category: 'Compute GPU',
    slotKind: 'gpu',
    demoCost: 350,
    specs: [{ label: 'Form', value: 'PCIe FHFL' }, { label: 'Ref', value: 'gpu.glb' }]
  },
  dimm_ddr5: {
    partId: 'dimm_ddr5',
    assetKey: 'dimm',
    name: '128 GB ECC RDIMM (Demo)',
    category: 'Memory',
    slotKind: 'dimm',
    demoCost: 85,
    specs: [{ label: 'Type', value: 'DDR5 ECC' }, { label: 'Ref', value: 'dimm.glb' }]
  },
  psu_2400w: {
    partId: 'psu_2400w',
    assetKey: 'psu',
    name: 'Redundant Titanium PSU (Demo)',
    category: 'Power',
    slotKind: 'psu',
    demoCost: 110,
    specs: [{ label: 'Redundancy', value: '1+1' }, { label: 'Ref', value: 'psu.glb' }]
  },
  node_ai_4u: {
    partId: 'node_ai_4u',
    assetKey: 'ai_server',
    name: '4U Assembled AI GPU Node (Demo)',
    category: 'Rack Compute',
    slotKind: 'ai_server',
    uSpan: 4,
    demoCost: 1600,
    specs: [{ label: 'Height', value: '4U' }, { label: 'Ref', value: 'ai_server.glb' }]
  },
  node_cpu_2u: {
    partId: 'node_cpu_2u',
    assetKey: 'server',
    name: '2U Host / Storage Server (Demo)',
    category: 'Rack Compute',
    slotKind: 'server',
    uSpan: 2,
    demoCost: 520,
    specs: [{ label: 'Height', value: '2U' }, { label: 'Ref', value: 'server.glb' }]
  },
  sw_tor_1u: {
    partId: 'sw_tor_1u',
    assetKey: 'switch',
    name: '1U 400G ToR Fabric Switch (Demo)',
    category: 'Network',
    slotKind: 'switch',
    uSpan: 1,
    demoCost: 420,
    specs: [{ label: 'Height', value: '1U' }, { label: 'Ref', value: 'switch.glb' }]
  },
  cdu_inrack_4u: {
    partId: 'cdu_inrack_4u',
    assetKey: 'cdu',
    name: '4U In-Rack Liquid CDU (Demo)',
    category: 'Cooling',
    slotKind: 'cdu',
    uSpan: 4,
    demoCost: 680,
    specs: [{ label: 'Height', value: '4U' }, { label: 'Ref', value: 'cdu.glb' }]
  },
  rack_42u_built: {
    partId: 'rack_42u_built',
    assetKey: 'rack',
    name: 'Assembled 42U AI Rack (Demo)',
    category: 'Cluster Rack',
    slotKind: 'rack',
    demoCost: 4200,
    specs: [{ label: 'Envelope', value: '42U' }, { label: 'Ref', value: 'rack.glb' }]
  },
  plant_cdu: {
    partId: 'plant_cdu',
    assetKey: 'site_cdu',
    name: 'Row Coolant Distribution Unit (Demo)',
    category: 'Facility Cooling',
    slotKind: 'site_cdu',
    demoCost: 2200,
    specs: [{ label: 'Bay', value: 'Row Plant' }, { label: 'Ref', value: 'site-cdu.glb' }]
  },
  plant_switchgear: {
    partId: 'plant_switchgear',
    assetKey: 'switchgear',
    name: 'Medium-Voltage Switchgear (Demo)',
    category: 'Facility Power',
    slotKind: 'switchgear',
    demoCost: 2600,
    specs: [{ label: 'Bay', value: 'Power Lineup' }, { label: 'Ref', value: 'dc-switchgear.glb' }]
  },
  plant_ups: {
    partId: 'plant_ups',
    assetKey: 'ups',
    name: '800V Backup UPS Lineup (Demo)',
    category: 'Facility Power',
    slotKind: 'ups',
    demoCost: 1950,
    specs: [{ label: 'Bay', value: 'Power Backup' }, { label: 'Ref', value: 'dc-ups.glb' }]
  }
};

function makeInitialAssemblies() {
  return {
    chassis_4u: {
      id: 'bench-4u-01',
      kind: 'chassis_4u',
      name: '4U GPU Server Chassis · Bench #1',
      commitLabel: 'Commit 4U AI Server → Inventory',
      slots: [
        { slotId: 'mb-0', label: 'Mainboard Tray', slotKind: 'mainboard', occupied: false, installedPart: null },
        { slotId: 'gpu-0', label: 'PCIe Gen5 Bay 1', slotKind: 'gpu', occupied: false, installedPart: null },
        { slotId: 'gpu-1', label: 'PCIe Gen5 Bay 2', slotKind: 'gpu', occupied: false, installedPart: null },
        { slotId: 'gpu-2', label: 'PCIe Gen5 Bay 3', slotKind: 'gpu', occupied: false, installedPart: null },
        { slotId: 'gpu-3', label: 'PCIe Gen5 Bay 4', slotKind: 'gpu', occupied: false, installedPart: null },
        { slotId: 'dimm-0', label: 'DIMM Bank A1', slotKind: 'dimm', occupied: false, installedPart: null },
        { slotId: 'dimm-1', label: 'DIMM Bank A2', slotKind: 'dimm', occupied: false, installedPart: null },
        { slotId: 'dimm-2', label: 'DIMM Bank B1', slotKind: 'dimm', occupied: false, installedPart: null },
        { slotId: 'dimm-3', label: 'DIMM Bank B2', slotKind: 'dimm', occupied: false, installedPart: null },
        { slotId: 'psu-0', label: 'PSU Bay Left', slotKind: 'psu', occupied: false, installedPart: null },
        { slotId: 'psu-1', label: 'PSU Bay Right', slotKind: 'psu', occupied: false, installedPart: null }
      ]
    },
    rack_42u: {
      id: 'rack-42u-01',
      kind: 'rack_42u',
      name: '42U AI Training Rack · Bay A01',
      capacityUnits: 42,
      commitLabel: 'Commission 42U Rack → Cluster Inventory',
      slots: [
        { slotId: 'u41', label: 'U41 · Top-of-Rack Switch', slotKind: 'switch', u: 41, uSpan: 1, occupied: false, installedPart: null },
        { slotId: 'u37', label: 'U37–U38 · Host Server', slotKind: 'server', u: 37, uSpan: 2, occupied: false, installedPart: null },
        { slotId: 'u29', label: 'U29–U32 · AI Node 3', slotKind: 'ai_server', u: 29, uSpan: 4, occupied: false, installedPart: null },
        { slotId: 'u21', label: 'U21–U24 · AI Node 2', slotKind: 'ai_server', u: 21, uSpan: 4, occupied: false, installedPart: null },
        { slotId: 'u13', label: 'U13–U16 · AI Node 1', slotKind: 'ai_server', u: 13, uSpan: 4, occupied: false, installedPart: null },
        { slotId: 'u05', label: 'U05–U08 · In-Rack CDU', slotKind: 'cdu', u: 5, uSpan: 4, occupied: false, installedPart: null },
        { slotId: 'u01', label: 'U01–U02 · Power Shelf', slotKind: 'psu', u: 1, uSpan: 2, occupied: false, installedPart: null }
      ]
    },
    cluster_row: {
      id: 'cluster-row-a',
      kind: 'cluster_row',
      name: 'Cluster Row A · Hall White-Space',
      commitLabel: 'Commission Cluster Row (Demo)',
      slots: [
        { slotId: 'bay-1', label: 'Row A · Bay 1 (42U)', slotKind: 'rack', occupied: false, installedPart: null },
        { slotId: 'bay-2', label: 'Row A · Bay 2 (42U)', slotKind: 'rack', occupied: false, installedPart: null },
        { slotId: 'bay-3', label: 'Row A · Bay 3 (42U)', slotKind: 'rack', occupied: false, installedPart: null },
        { slotId: 'bay-4', label: 'Row A · Bay 4 (42U)', slotKind: 'rack', occupied: false, installedPart: null },
        { slotId: 'cdu-row', label: 'End-of-Row CDU', slotKind: 'site_cdu', occupied: false, installedPart: null },
        { slotId: 'swg-0', label: 'MV Switchgear Lineup', slotKind: 'switchgear', occupied: false, installedPart: null },
        { slotId: 'ups-0', label: '800V UPS Lineup', slotKind: 'ups', occupied: false, installedPart: null }
      ]
    }
  };
}

export function createSyntheticVisualFixture({ initialCredits = 12000 } = {}) {
  const listeners = new Set();
  let credits = initialCredits;
  let activeStage = 'chassis_4u';
  let seq = 1;
  let builtServers = 0;
  let builtRacks = 0;

  const assemblies = makeInitialAssemblies();
  const inv = new Map([
    ['mainboard_g5', 1],
    ['gpu_accel', 4],
    ['dimm_ddr5', 4],
    ['psu_2400w', 3],
    ['node_ai_4u', 2],
    ['node_cpu_2u', 1],
    ['sw_tor_1u', 1],
    ['cdu_inrack_4u', 1],
    ['rack_42u_built', 2],
    ['plant_cdu', 1],
    ['plant_switchgear', 1],
    ['plant_ups', 1]
  ]);

  const contracts = [
    {
      contractId: 'demo-c1',
      title: 'Demo Contract 1 · Build 4U AI Server',
      status: 'active',
      summary: 'Synthetic visual dev checklist: seat mainboard, >=2 GPUs, >=2 DIMMs, and >=1 PSU, then commit.',
      rewardDisplay: 'DEMO ONLY (non-authoritative)'
    },
    {
      contractId: 'demo-c2',
      title: 'Demo Contract 2 · Commission 42U Rack',
      status: 'available',
      summary: 'Synthetic visual dev checklist: seat ToR switch, CDU, PSU shelf, and >=2 AI GPU nodes into 42U rack.',
      rewardDisplay: 'DEMO ONLY (non-authoritative)'
    }
  ];

  function decorateAssembly(asm) {
    const occupied = asm.slots.filter(s => s.occupied);
    const total = asm.slots.length;
    const diags = [];
    let canCommit = false;

    if (asm.kind === 'chassis_4u') {
      const hasMb = asm.slots.some(s => s.slotKind === 'mainboard' && s.occupied);
      const gpus = asm.slots.filter(s => s.slotKind === 'gpu' && s.occupied).length;
      const dimms = asm.slots.filter(s => s.slotKind === 'dimm' && s.occupied).length;
      const psus = asm.slots.filter(s => s.slotKind === 'psu' && s.occupied).length;
      if (!hasMb) diags.push({ code: 'FIXTURE_NO_MAINBOARD', severity: 'error', message: 'Seat mainboard (mb-0) before installing PCIe GPUs or committing.' });
      if (gpus < 2) diags.push({ code: 'FIXTURE_MIN_GPU', severity: 'warn', message: `Synthetic demo requires >=2 GPUs seated (${gpus}/2).` });
      if (dimms < 2) diags.push({ code: 'FIXTURE_MIN_DIMM', severity: 'warn', message: `Synthetic demo requires >=2 DIMMs seated (${dimms}/2).` });
      if (psus < 1) diags.push({ code: 'FIXTURE_MIN_PSU', severity: 'warn', message: `Synthetic demo requires >=1 PSU seated (${psus}/1).` });
      canCommit = hasMb && gpus >= 2 && dimms >= 2 && psus >= 1;
      return {
        ...asm,
        slots: asm.slots.map(s => ({ ...s, installedPart: s.installedPart ? { ...s.installedPart } : null })),
        telemetry: [
          { id: 'slots', label: 'Sockets Seated', value: `${occupied.length} / ${total}`, tone: canCommit ? 'ok' : 'info', ratio: occupied.length / total },
          { id: 'gpus', label: 'GPU Accelerators', value: `${gpus} / 4`, tone: gpus >= 2 ? 'ok' : 'warn', ratio: gpus / 4 },
          { id: 'mem', label: 'DIMM Channels', value: `${dimms} / 4`, tone: dimms >= 2 ? 'ok' : 'info', ratio: dimms / 4 },
          { id: 'pwr', label: 'PSU Redundancy', value: psus >= 2 ? '1+1 Active' : psus === 1 ? 'Single Feed' : 'Unpowered', tone: psus >= 2 ? 'ok' : psus === 1 ? 'warn' : 'err', ratio: psus / 2 }
        ],
        diagnostics: diags,
        canCommit
      };
    }

    if (asm.kind === 'rack_42u') {
      const nodes = asm.slots.filter(s => s.slotKind === 'ai_server' && s.occupied).length;
      const hasCdu = asm.slots.some(s => s.slotKind === 'cdu' && s.occupied);
      const hasSw = asm.slots.some(s => s.slotKind === 'switch' && s.occupied);
      const uUsed = occupied.reduce((sum, s) => sum + (s.uSpan || 2), 0);
      if (nodes > 0 && !hasCdu) diags.push({ code: 'FIXTURE_CDU_REQUIRED', severity: 'error', message: 'Synthetic demo check: liquid-cooled AI nodes require the U05 CDU.' });
      if (!hasSw) diags.push({ code: 'FIXTURE_TOR_SWITCH', severity: 'warn', message: 'Seat 1U ToR fabric switch at U41 for cluster uplink.' });
      canCommit = nodes >= 2 && hasCdu && hasSw;
      return {
        ...asm,
        slots: asm.slots.map(s => ({ ...s, installedPart: s.installedPart ? { ...s.installedPart } : null })),
        telemetry: [
          { id: 'u', label: 'Rack Occupancy', value: `${uUsed} / 42U`, tone: 'info', ratio: uUsed / 42 },
          { id: 'nodes', label: 'AI GPU Nodes', value: `${nodes} / 3`, tone: nodes >= 2 ? 'ok' : 'warn', ratio: nodes / 3 },
          { id: 'cool', label: 'Liquid CDU', value: hasCdu ? 'Installed' : 'Missing', tone: hasCdu ? 'ok' : 'err', ratio: hasCdu ? 1 : 0 },
          { id: 'net', label: 'Fabric Uplink', value: hasSw ? 'ToR Ready' : 'Open', tone: hasSw ? 'ok' : 'warn', ratio: hasSw ? 1 : 0 }
        ],
        diagnostics: diags,
        canCommit
      };
    }

    // cluster_row
    const racks = asm.slots.filter(s => s.slotKind === 'rack' && s.occupied).length;
    const hasPlantCdu = asm.slots.some(s => s.slotKind === 'site_cdu' && s.occupied);
    const hasSwg = asm.slots.some(s => s.slotKind === 'switchgear' && s.occupied);
    if (racks > 0 && !hasPlantCdu) diags.push({ code: 'FIXTURE_ROW_CDU', severity: 'warn', message: 'Seat end-of-row CDU for full cluster thermal loop.' });
    canCommit = racks >= 2 && hasPlantCdu && hasSwg;
    return {
      ...asm,
      slots: asm.slots.map(s => ({ ...s, installedPart: s.installedPart ? { ...s.installedPart } : null })),
      telemetry: [
        { id: 'racks', label: 'Active Racks', value: `${racks} / 4`, tone: racks >= 2 ? 'ok' : 'info', ratio: racks / 4 },
        { id: 'cdu', label: 'Row Cooling', value: hasPlantCdu ? 'Online' : 'Pending', tone: hasPlantCdu ? 'ok' : 'warn', ratio: hasPlantCdu ? 1 : 0 },
        { id: 'swg', label: 'MV Switchgear', value: hasSwg ? 'Energized' : 'Pending', tone: hasSwg ? 'ok' : 'warn', ratio: hasSwg ? 1 : 0 },
        { id: 'bays', label: 'Hall Bays Used', value: `${occupied.length} / ${total}`, tone: 'info', ratio: occupied.length / total }
      ],
      diagnostics: diags,
      canCommit
    };
  }

  function getState() {
    const asmList = [
      decorateAssembly(assemblies.chassis_4u),
      decorateAssembly(assemblies.rack_42u),
      decorateAssembly(assemblies.cluster_row)
    ];
    const activeAsm = assemblies[activeStage] || assemblies.chassis_4u;
    const inventory = Object.values(DEMO_PARTS)
      .map(p => ({ ...p, qty: inv.get(p.partId) || 0 }))
      .filter(p => p.qty > 0);
    const procurement = Object.values(DEMO_PARTS).map(p => ({
      skuId: 'sku-' + p.partId,
      partId: p.partId,
      assetKey: p.assetKey,
      name: p.name,
      category: p.category,
      slotKind: p.slotKind,
      uSpan: p.uSpan,
      costDisplay: `DEMO ${p.demoCost} cr`,
      stock: 12,
      affordable: credits >= p.demoCost,
      unavailableReason: credits < p.demoCost ? `Need DEMO ${p.demoCost} cr` : undefined,
      specs: p.specs
    }));

    const contractViews = contracts.map(c => {
      if (c.contractId === 'demo-c1') {
        const met = builtServers >= 1;
        return {
          ...c,
          status: met ? 'completed' : c.status,
          requirements: [{ label: 'Commit 1× 4U AI Server', met, progressText: `${builtServers}/1` }]
        };
      }
      const met = builtRacks >= 1;
      return {
        ...c,
        status: met ? 'completed' : c.status,
        requirements: [{ label: 'Commission 1× 42U Rack', met, progressText: `${builtRacks}/1` }]
      };
    });

    return {
      authoritative: false,
      fixtureLabel: FIXTURE_BANNER,
      currencyLabel: 'Demo Budget',
      credits,
      tierLabel: 'Visual Dev Fixture · 3 Tiers',
      activeStage,
      activeAssemblyId: activeAsm.id,
      assemblies: asmList,
      inventory,
      procurement,
      contracts: contractViews
    };
  }

  function emit(type, payload = {}) {
    const snap = getState();
    const ev = { type, payload, state: snap };
    for (const fn of listeners) fn(ev);
    return snap;
  }

  function findAssemblyById(id) {
    return Object.values(assemblies).find(a => a.id === id) || assemblies[activeStage];
  }

  return {
    getState,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    selectStage(stageId) {
      if (!Object.hasOwn(assemblies, stageId)) {
        return { ok: false, code: 'UNKNOWN_STAGE', message: `Stage '${stageId}' is not defined in fixture.` };
      }
      activeStage = stageId;
      const state = emit('state', { stageId, message: `Switched workbench to ${assemblies[stageId].name}.` });
      return { ok: true, code: 'STAGE_SWITCHED', message: `Active stage: ${assemblies[stageId].name}`, state };
    },
    selectAssembly(assemblyId) {
      const asm = findAssemblyById(assemblyId);
      if (!asm) return { ok: false, code: 'UNKNOWN_ASSEMBLY', message: `Assembly '${assemblyId}' not found.` };
      activeStage = asm.kind;
      const state = emit('state', { assemblyId, message: `Selected ${asm.name}.` });
      return { ok: true, state };
    },
    procurePart({ skuId, qty = 1 }) {
      const partId = String(skuId || '').replace(/^sku-/, '');
      const spec = DEMO_PARTS[partId];
      if (!spec) {
        emit('action_rejected', { code: 'UNKNOWN_SKU', message: `Unknown fixture SKU '${skuId}'.` });
        return { ok: false, code: 'UNKNOWN_SKU', message: `Unknown fixture SKU '${skuId}'.` };
      }
      const totalCost = spec.demoCost * Math.max(1, Number(qty) || 1);
      if (credits < totalCost) {
        emit('action_rejected', { code: 'INSUFFICIENT_FUNDS', message: `Demo budget (${credits}) below DEMO ${totalCost} cr.` });
        return { ok: false, code: 'INSUFFICIENT_FUNDS', message: `Demo budget (${credits}) below DEMO ${totalCost} cr.` };
      }
      credits -= totalCost;
      inv.set(partId, (inv.get(partId) || 0) + (Number(qty) || 1));
      const state = emit('part_procured', { partId, skuId, qty, message: `Procured ${spec.name} (DEMO fixture balance: ${credits}).` });
      return { ok: true, code: 'PROCURED', message: `Procured ${spec.name}.`, state };
    },
    installPart({ assemblyId, slotId, partId }) {
      const asm = findAssemblyById(assemblyId);
      const slot = asm?.slots.find(s => s.slotId === slotId);
      const spec = DEMO_PARTS[partId];
      if (!asm || !slot || !spec) {
        return { ok: false, code: 'INVALID_INSTALL', message: 'Invalid assembly, slot, or part ID.' };
      }
      if (slot.occupied) {
        return { ok: false, code: 'SLOT_OCCUPIED', message: `Socket ${slotId} is already occupied.` };
      }
      if (slot.slotKind !== spec.slotKind) {
        return { ok: false, code: 'INCOMPATIBLE_SLOT', message: `${spec.name} (${spec.slotKind}) does not fit ${slot.label} (${slot.slotKind}).` };
      }
      if ((inv.get(partId) || 0) < 1) {
        return { ok: false, code: 'OUT_OF_STOCK', message: `No ${spec.name} available in inventory.` };
      }
      // Deliberate engine rule check: require mainboard seated before installing GPUs/DIMMs in 4U chassis
      if (asm.kind === 'chassis_4u' && (spec.slotKind === 'gpu' || spec.slotKind === 'dimm')) {
        const hasMb = asm.slots.some(s => s.slotKind === 'mainboard' && s.occupied);
        if (!hasMb) {
          emit('action_rejected', { slotId, code: 'MAINBOARD_REQUIRED', message: 'Fixture rule check: seat Mainboard (mb-0) before installing GPUs or DIMMs.' });
          return { ok: false, code: 'MAINBOARD_REQUIRED', message: 'Fixture rule check: seat Mainboard (mb-0) before installing GPUs or DIMMs.' };
        }
      }
      inv.set(partId, (inv.get(partId) || 1) - 1);
      slot.occupied = true;
      slot.installedPart = {
        instanceId: `inst-${seq++}`,
        partId: spec.partId,
        assetKey: spec.assetKey,
        name: spec.name,
        category: spec.category,
        status: 'ok',
        metrics: spec.specs
      };
      const state = emit('part_installed', { assemblyId: asm.id, slotId, partId, message: `Seated ${spec.name} into ${slot.label}.` });
      return { ok: true, code: 'PART_INSTALLED', message: `Seated ${spec.name} into ${slot.label}.`, state };
    },
    removePart({ assemblyId, slotId }) {
      const asm = findAssemblyById(assemblyId);
      const slot = asm?.slots.find(s => s.slotId === slotId);
      if (!asm || !slot || !slot.occupied || !slot.installedPart) {
        return { ok: false, code: 'SLOT_EMPTY', message: `Socket ${slotId} is already empty.` };
      }
      const prev = slot.installedPart;
      inv.set(prev.partId, (inv.get(prev.partId) || 0) + 1);
      slot.occupied = false;
      slot.installedPart = null;
      const state = emit('part_removed', { assemblyId: asm.id, slotId, partId: prev.partId, message: `Returned ${prev.name} from ${slot.label} to inventory.` });
      return { ok: true, code: 'PART_REMOVED', message: `Returned ${prev.name} to inventory.`, state };
    },
    commitAssembly({ assemblyId }) {
      const asm = findAssemblyById(assemblyId);
      if (!asm) return { ok: false, code: 'UNKNOWN_ASSEMBLY', message: 'Assembly not found.' };
      const view = decorateAssembly(asm);
      if (!view.canCommit) {
        return { ok: false, code: 'COMMIT_BLOCKED', message: 'Resolve assembly diagnostics before committing.' };
      }
      if (asm.kind === 'chassis_4u') {
        builtServers++;
        inv.set('node_ai_4u', (inv.get('node_ai_4u') || 0) + 1);
        for (const s of asm.slots) { s.occupied = false; s.installedPart = null; }
        const state = emit('assembly_committed', { assemblyId: asm.id, outputPartId: 'node_ai_4u', message: 'Committed 4U AI Server → added 1× 4U AI GPU Node to inventory (Demo Fixture).' });
        return { ok: true, code: 'COMMITTED_4U', message: 'Committed 4U AI Server → 1× AI GPU Node added to inventory.', state };
      }
      if (asm.kind === 'rack_42u') {
        builtRacks++;
        inv.set('rack_42u_built', (inv.get('rack_42u_built') || 0) + 1);
        for (const s of asm.slots) { s.occupied = false; s.installedPart = null; }
        const state = emit('assembly_committed', { assemblyId: asm.id, outputPartId: 'rack_42u_built', message: 'Commissioned 42U AI Rack → added 1× 42U Rack to cluster inventory (Demo Fixture).' });
        return { ok: true, code: 'COMMITTED_42U', message: 'Commissioned 42U AI Rack → added to cluster inventory.', state };
      }
      const state = emit('assembly_committed', { assemblyId: asm.id, message: 'Cluster Row commissioned in synthetic visual dev fixture.' });
      return { ok: true, code: 'COMMITTED_CLUSTER', message: 'Cluster Row commissioned in synthetic dev fixture.', state };
    },
    acceptContract({ contractId }) {
      const c = contracts.find(x => x.contractId === contractId);
      if (!c) return { ok: false, code: 'UNKNOWN_CONTRACT', message: 'Contract not found.' };
      c.status = 'active';
      const state = emit('contract_updated', { contractId, message: `Accepted ${c.title} (Demo Fixture).` });
      return { ok: true, code: 'CONTRACT_ACCEPTED', message: `Accepted ${c.title}.`, state };
    },
    resetAssembly({ assemblyId }) {
      const asm = findAssemblyById(assemblyId);
      if (!asm) return { ok: false, code: 'UNKNOWN_ASSEMBLY', message: 'Assembly not found.' };
      for (const s of asm.slots) {
        if (s.occupied && s.installedPart) {
          inv.set(s.installedPart.partId, (inv.get(s.installedPart.partId) || 0) + 1);
          s.occupied = false;
          s.installedPart = null;
        }
      }
      const state = emit('state', { assemblyId: asm.id, message: `Cleared ${asm.name} and returned components to inventory.` });
      return { ok: true, code: 'BENCH_CLEARED', message: `Cleared ${asm.name}.`, state };
    }
  };
}
