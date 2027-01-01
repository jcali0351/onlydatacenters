/**
 * GAME-PHYSICS-RAPIER-001
 * Resilient Rapier 3D WebAssembly loader with timeout & explicit fallback handoff.
 */

import { CONFIG } from './config.js';
import { HALL_LAYOUT } from './hallLayout.js';
import { createRapierPhysicsBackend } from './physicsRapier.js';
import { createFallbackPhysicsBackend } from './physicsFallback.js';

function withTimeout(promise, ms, label) {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms} ms`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== null) clearTimeout(timerId);
  });
}

let cachedRapierModule = null;
const bundled = () => import('./rapier-0.19.3.mjs');

/**
 * Dynamically imports and initializes `@dimforge/rapier3d-compat`.
 * Supports both default ESM export and namespace export shapes across Vite, Node, and CDNs.
 */
export async function loadRapierModule({
  timeoutMs = CONFIG.wasmLoadTimeoutMs,
  importer = bundled,
} = {}) {
  if (importer === bundled && cachedRapierModule) {
    return cachedRapierModule;
  }

  if (typeof WebAssembly === 'undefined') {
    throw new Error('WebAssembly is disabled or unsupported in this browser/runtime.');
  }

  const rawMod = await withTimeout(
    importer(),
    timeoutMs,
    'Rapier 3D JS/WASM module import'
  );

  const RAPIER =
    rawMod && typeof rawMod.init === 'function'
      ? rawMod
      : rawMod?.default && typeof rawMod.default.init === 'function'
        ? rawMod.default
        : rawMod;

  if (!RAPIER || typeof RAPIER.init !== 'function' || typeof RAPIER.World !== 'function') {
    throw new Error('Loaded @dimforge/rapier3d-compat module did not expose init() and World.');
  }

  await withTimeout(RAPIER.init(), timeoutMs, 'RAPIER.init() WebAssembly instantiation');
  if (importer === bundled) cachedRapierModule = RAPIER;
  return RAPIER;
}

/**
 * Initializes the Rapier WASM physics world, or falls back cleanly with an explicit reason
 * if WASM download/instantiation fails or `forceFallback` is requested.
 */
export async function createPhysicsWorld({
  forceFallback = false,
  simulatedError = 'Forced fallback mode requested for verification (?fallback=1).',
  layout = HALL_LAYOUT,
  config = CONFIG,
  importer,
} = {}) {
  if (forceFallback) {
    return createFallbackPhysicsBackend(simulatedError, layout, config);
  }

  try {
    const RAPIER = await loadRapierModule({
      timeoutMs: config.wasmLoadTimeoutMs,
      ...(importer ? { importer } : {}),
    });
    return createRapierPhysicsBackend(RAPIER, layout, config);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return createFallbackPhysicsBackend(
      `Rapier 3D WASM failed to load: ${message}`,
      layout,
      config
    );
  }
}
