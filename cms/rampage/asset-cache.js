// Versioned same-origin asset loader with in-flight deduplication and CacheStorage persistence.
// Fails open to standard fetch/GLTFLoader when CacheStorage or manifest is unavailable.
const CACHE_NAME = "odc-rampage-cast-v1";
let manifest = null, manifestReady = null;
const inflightBytes = new Map(), inflightGlb = new Map();

export function setManifest(map) {
  manifest = map && typeof map === "object" ? map : {};
  void evictStale();
}

export function loadManifest(url) {
  if (manifestReady) return manifestReady;
  manifestReady = fetch(url, { credentials: "same-origin" })
    .then(r => r.ok ? r.json() : null)
    .then(j => { setManifest(j?.files || {}); return manifest; })
    .catch(() => { manifest = {}; return manifest; });
  return manifestReady;
}

export function assetUrl(path) {
  const clean = String(path).replace(/^\.\//, "");
  const v = manifest && manifest[clean];
  return v ? clean + "?v=" + v : clean;
}

async function openCache() {
  try {
    if (typeof caches === "undefined" || !location.protocol.startsWith("http")) return null;
    return await caches.open(CACHE_NAME);
  } catch { return null; }
}

async function evictStale() {
  if (!manifest || !Object.keys(manifest).length) return;
  const cache = await openCache();
  if (!cache) return;
  try {
    const valid = new Set(Object.entries(manifest).map(([k, v]) => new URL(k + "?v=" + v, location.href).href));
    for (const req of await cache.keys()) {
      if (!valid.has(req.url)) await cache.delete(req);
    }
  } catch {}
}

export async function fetchAssetBytes(path, { retries = 3 } = {}) {
  if (manifestReady && !manifest) await manifestReady;
  const rel = assetUrl(path);
  const abs = new URL(rel, location.href);
  if (abs.origin !== location.origin) throw new Error("Cross-origin asset refused: " + path);
  const key = abs.href;
  if (inflightBytes.has(key)) return inflightBytes.get(key);
  const p = (async () => {
    const hasHash = abs.searchParams.has("v");
    const cache = hasHash ? await openCache() : null;
    if (cache) {
      try {
        const hit = await cache.match(key);
        if (hit && hit.ok) return await hit.arrayBuffer();
      } catch {}
    }
    let lastErr;
    for (let k = 0; k < retries; k++) {
      try {
        const res = await fetch(key, { credentials: "same-origin" });
        if (!res.ok) throw new Error("HTTP " + res.status + " for " + rel);
        if (cache) {
          try { await cache.put(key, res.clone()); } catch {}
        }
        return await res.arrayBuffer();
      } catch (e) {
        lastErr = e;
        if (k < retries - 1) await new Promise(r => setTimeout(r, 350));
      }
    }
    throw lastErr;
  })().finally(() => inflightBytes.delete(key));
  inflightBytes.set(key, p);
  return p;
}

export function createCachedGLBLoader(gltfLoader) {
  const bytesCache = new Map();
  return async function loadGLB(path) {
    const clean = String(path).replace(/^\.\//, "");
    let bufP = bytesCache.get(clean);
    if (!bufP) {
      bufP = fetchAssetBytes(clean).catch(err => { bytesCache.delete(clean); throw err; });
      bytesCache.set(clean, bufP);
    }
    const buf = await bufP;
    // Slice so each caller receives isolated geometries/materials while zero duplicate fetches occur.
    const parsed = await gltfLoader.parseAsync(buf.slice(0), new URL("cast/", location.href).href);
    return parsed;
  };
}
