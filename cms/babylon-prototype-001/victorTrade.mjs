/**
 * GAME-BABYLON-VICTOR-TRADE-012 — Pure ES data & controller adapter
 * Astra owns Babylon.js world, runtime, rendering, wallet, and canonical save state.
 * Zero rendering duplication, zero external dependencies, non-combat NPCs only.
 */

export const VICTOR_CAST_BASE = Object.freeze([
  {
    actorId: 'victor',
    visualId: 'npc_victor_merchant',
    role: 'merchant_tech',
    nonCombat: true,
    invulnerable: true,
    offset: { x: 0, y: 0, z: 0 },
    assetId: 'cms/cast/victor.glb',
    lods: []
  },
  {
    actorId: 'companion_tang',
    visualId: 'npc_victor_companion_tang',
    role: 'entourage',
    nonCombat: true,
    invulnerable: true,
    offset: { x: -1.35, y: 0, z: -1.15 },
    assetId: 'cms/cast/companion-tang.glb',
    lods: ['cms/cast/companion-tang-lod1.glb']
  },
  {
    actorId: 'companion_evening',
    visualId: 'npc_victor_companion_evening',
    role: 'entourage',
    nonCombat: true,
    invulnerable: true,
    offset: { x: 1.35, y: 0, z: -1.15 },
    assetId: 'cms/cast/companion-evening.glb',
    lods: ['cms/cast/companion-evening-lod1.glb']
  }
]);

export const SAFE_BRIEFINGS = Object.freeze({
  cold_manifest: {
    briefingId: 'cold_manifest',
    eventId: 'campaign_009_cold_manifest_briefed',
    category: 'investigation',
    title: 'Cold Manifest Investigation',
    summary: 'Audit tampered freight seal logs and report manifest discrepancies to town port dispatch.'
  },
  safe_passage: {
    briefingId: 'safe_passage',
    eventId: 'campaign_009_safe_passage_briefed',
    category: 'rescue',
    title: 'Safe Passage Rescue',
    summary: 'Escort stranded transit technicians clear of automated hazard zones back to the Babylon hub.'
  }
});

export const CAMPAIGN_SUPPLIER_ID = 'supplier_victor_tech_009';
export const CAMPAIGN_SUPPLIER_EVENT = 'campaign_009_victor_supply_fulfilled';

const PROHIBITED_RE = /(?:^|[^a-z0-9])(contraband_buy|contraband_sell|smuggle|exploit|trafficking|illegal|bribe)(?:$|[^a-z0-9])/i;

export function buildCastRoster(optionalThirdCompanion = null) {
  const roster = VICTOR_CAST_BASE.map((m) => ({ ...m, offset: { ...m.offset }, lods: [...m.lods] }));
  if (optionalThirdCompanion && typeof optionalThirdCompanion.assetId === 'string' && optionalThirdCompanion.assetId.trim()) {
    roster.push({
      actorId: optionalThirdCompanion.actorId || 'companion_suited',
      visualId: optionalThirdCompanion.visualId || 'npc_victor_companion_suited',
      role: 'entourage',
      nonCombat: true,
      invulnerable: true,
      offset: optionalThirdCompanion.offset ? { ...optionalThirdCompanion.offset } : { x: 0, y: 0, z: -2.1 },
      assetId: optionalThirdCompanion.assetId.trim(),
      lods: Array.isArray(optionalThirdCompanion.lods) ? [...optionalThirdCompanion.lods] : []
    });
  }
  return roster;
}

export function createVictorTrade(options = {}) {
  const {
    getCredits,
    debitCredits,
    grantInventory,
    waypoints,
    catalog,
    thirdCompanion = null,
    approachRadius = 3.2,
    exitRadius = 4.6,
    walkSpeedMps = 1.6,
    onStreetSync = () => {},
    onPopupChange = () => {},
    onCampaignEvent = () => {}
  } = options;

  if (typeof getCredits !== 'function' || typeof debitCredits !== 'function' || typeof grantInventory !== 'function') {
    throw new Error('SHARED_WALLET_AND_INVENTORY_CALLBACKS_REQUIRED');
  }
  if (!Array.isArray(waypoints) || waypoints.length === 0) {
    throw new Error('WAYPOINTS_REQUIRED');
  }

  const cast = buildCastRoster(thirdCompanion);
  const itemsBySku = new Map(catalog.map((i) => [i.sku, { ...i }]));
  const stock = Object.fromEntries(catalog.map((i) => [i.sku, i.stock]));
  const confirmedTx = new Set();
  const dispatchedBriefings = new Set();

  let wpIndex = 0;
  let dwellMs = waypoints[0].dwellMs || 0;
  let pos = { x: waypoints[0].x, y: waypoints[0].y, z: waypoints[0].z };
  let popupOpen = false;
  let staged = null;

  function castTransforms() {
    return cast.map((m) => ({
      actorId: m.actorId,
      visualId: m.visualId,
      nonCombat: true,
      invulnerable: true,
      assetId: m.assetId,
      lods: m.lods,
      position: {
        x: Number((pos.x + m.offset.x).toFixed(3)),
        y: Number((pos.y + m.offset.y).toFixed(3)),
        z: Number((pos.z + m.offset.z).toFixed(3))
      }
    }));
  }

  function popupSnapshot(extra = {}) {
    return {
      open: popupOpen,
      mode: 'live_fps_popup',
      pausesWorld: false,
      supplierId: CAMPAIGN_SUPPLIER_ID,
      credits: getCredits(),
      staged: staged ? { ...staged } : null,
      catalog: catalog.map((i) => ({ ...i, stock: stock[i.sku] })),
      briefings: Object.values(SAFE_BRIEFINGS),
      ...extra
    };
  }

  function openPopup() {
    if (!popupOpen) {
      popupOpen = true;
      onPopupChange(popupSnapshot());
    }
    return popupSnapshot();
  }

  function closePopup(reason = 'return_to_street') {
    staged = null;
    if (popupOpen) {
      popupOpen = false;
      onPopupChange(popupSnapshot({ closeReason: reason }));
    }
    return { open: false, reason };
  }

  function stepStreet(deltaMs = 0, playerPos = null) {
    if (playerPos) {
      const dx = pos.x - (playerPos.x || 0);
      const dy = pos.y - (playerPos.y || 0);
      const dz = pos.z - (playerPos.z || 0);
      const d2 = dx * dx + dy * dy + dz * dz;
      if (!popupOpen && d2 <= approachRadius * approachRadius) openPopup();
      else if (popupOpen && d2 > exitRadius * exitRadius) closePopup('walk_away');
    }

    if (!popupOpen && deltaMs > 0) {
      let moveSec = deltaMs / 1000;
      if (dwellMs > 0) {
        const used = Math.min(dwellMs, deltaMs);
        dwellMs -= used;
        moveSec = (deltaMs - used) / 1000;
      }
      if (moveSec > 0) {
        const nextIdx = (wpIndex + 1) % waypoints.length;
        const target = waypoints[nextIdx];
        const dx = target.x - pos.x;
        const dy = target.y - pos.y;
        const dz = target.z - pos.z;
        const dist = Math.hypot(dx, dy, dz);
        const step = walkSpeedMps * moveSec;
        if (dist <= step || dist === 0) {
          pos = { x: target.x, y: target.y, z: target.z };
          wpIndex = nextIdx;
          dwellMs = target.dwellMs || 0;
        } else {
          const r = step / dist;
          pos = { x: pos.x + dx * r, y: pos.y + dy * r, z: pos.z + dz * r };
        }
      }
    }

    const streetState = {
      status: popupOpen ? 'trading' : dwellMs > 0 ? 'dwelling' : 'wandering',
      waypointId: waypoints[wpIndex].id,
      position: { ...pos },
      cast: castTransforms()
    };
    onStreetSync(streetState);
    return streetState;
  }

  function stageOrder({ txId, sku, qty = 1 } = {}) {
    if (!txId || typeof txId !== 'string') return { ok: false, code: 'INVALID_TX_ID' };
    if (PROHIBITED_RE.test(sku || '') || PROHIBITED_RE.test(txId)) throw new Error('PROHIBITED_TRANSACTION');
    if (confirmedTx.has(txId)) return { ok: true, replay: true, code: 'ALREADY_CONFIRMED', txId };
    if (!Number.isInteger(qty) || qty <= 0) return { ok: false, code: 'INVALID_QTY' };

    const item = itemsBySku.get(sku);
    if (!item) return { ok: false, code: 'UNKNOWN_SKU' };
    if ((stock[sku] ?? 0) < qty) return { ok: false, code: 'OUT_OF_STOCK', stock: stock[sku] ?? 0 };

    const total = item.price * qty;
    if (getCredits() < total) return { ok: false, code: 'INSUFFICIENT_CREDITS', required: total, available: getCredits() };

    staged = { txId, sku, componentId: item.componentId, category: item.category, qty, total };
    onPopupChange(popupSnapshot());
    return { ok: true, code: 'STAGED', staged: { ...staged } };
  }

  function confirmOrder(txId) {
    if (!txId || typeof txId !== 'string') return { ok: false, code: 'INVALID_TX_ID' };
    if (confirmedTx.has(txId)) return { ok: true, replay: true, code: 'ALREADY_CONFIRMED', txId };
    if (!staged || staged.txId !== txId) return { ok: false, code: 'NO_MATCHING_STAGED_ORDER' };

    const { sku, componentId, category, qty, total } = staged;
    if ((stock[sku] ?? 0) < qty) {
      staged = null;
      return { ok: false, code: 'OUT_OF_STOCK' };
    }
    if (getCredits() < total) return { ok: false, code: 'INSUFFICIENT_CREDITS' };

    const debit = debitCredits({ txId, amount: total, supplierId: CAMPAIGN_SUPPLIER_ID, sku });
    if (debit === false || (debit && debit.ok === false)) return { ok: false, code: 'DEBIT_REJECTED' };

    stock[sku] -= qty;
    confirmedTx.add(txId);
    staged = null;

    grantInventory({ txId, componentId, sku, category, qty, supplierId: CAMPAIGN_SUPPLIER_ID });
    onCampaignEvent({
      eventId: CAMPAIGN_SUPPLIER_EVENT,
      supplierId: CAMPAIGN_SUPPLIER_ID,
      txId,
      componentId,
      sku,
      qty
    });
    onPopupChange(popupSnapshot());

    return { ok: true, replay: false, code: 'CONFIRMED', txId, sku, componentId, qty, total, remainingStock: stock[sku] };
  }

  function cancelOrder() {
    const cancelled = staged ? { ...staged } : null;
    staged = null;
    onPopupChange(popupSnapshot());
    return { ok: true, code: 'CANCELLED', cancelled };
  }

  function openBriefing(briefingId) {
    if (typeof briefingId !== 'string' || !briefingId.trim()) return { ok: false, code: 'INVALID_BRIEFING' };
    if (PROHIBITED_RE.test(briefingId)) throw new Error('PROHIBITED_TRANSACTION');

    const briefing = Object.hasOwn(SAFE_BRIEFINGS, briefingId) && SAFE_BRIEFINGS[briefingId];
    if (!briefing) return { ok: false, code: 'UNKNOWN_BRIEFING' };

    const replay = dispatchedBriefings.has(briefing.eventId);
    if (!replay) {
      dispatchedBriefings.add(briefing.eventId);
      onCampaignEvent({
        eventId: briefing.eventId,
        supplierId: CAMPAIGN_SUPPLIER_ID,
        briefingId: briefing.briefingId,
        category: briefing.category
      });
    }
    return { ok: true, replay, briefing: { ...briefing } };
  }

  return {
    getCast: () => cast,
    getState: () => ({
      popupOpen,
      waypointId: waypoints[wpIndex].id,
      position: { ...pos },
      stock: { ...stock },
      staged: staged ? { ...staged } : null
    }),
    stepStreet,
    openPopup,
    closePopup,
    stageOrder,
    confirmOrder,
    cancelOrder,
    openBriefing,

  };
}
