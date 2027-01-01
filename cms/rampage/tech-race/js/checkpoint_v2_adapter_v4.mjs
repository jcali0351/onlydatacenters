// GAME-TECH-RACE-001F: Strict checkpoint.v2 adapter
// Minimal delta over 001E:
// When rawCheckpoint has an absent/null site entry (siteEntry === null),
// writeTechRaceToCheckpoint preserves it verbatim as null (e.g. [null, null])
// even when passed an initialized default or previously held techRaceExt.
// Portable writeToPortableExport inherits the exact same guarantee.

export const CHECKPOINT_KEY = 'odc.total-demolition.checkpoint.v2';
export const PORTABLE_KIND = 'total-demolition-save';
export const PORTABLE_VERSION = 1;
export const TECH_EXT_KEY = 'tech_race_ext';

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
}

export const SUPPORTED_SCHEMA_VER = '1.0';

export function defaultTechRaceExt() {
  return {
    schema_ver: SUPPORTED_SCHEMA_VER,
    credits: 60000,
    inventory: [],
    servers: {},
    racks: {},
    clusters: {},
    claimed_drops: [],
    events_log: [],
    current_tick: 0,
    noncombat_mode: true,
  };
}

export function validateTechRaceExt(ext) {
  if (!isPlainObject(ext)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext must be a plain non-null object');
  }
  if (ext.schema_ver !== undefined) {
    if (typeof ext.schema_ver !== 'string' || ext.schema_ver !== SUPPORTED_SCHEMA_VER) {
      throw new Error(`UNSUPPORTED_SAVE_VERSION: unsupported tech_race_ext.schema_ver (${String(ext.schema_ver)})`);
    }
  }
  if (!Array.isArray(ext.inventory) || !ext.inventory.every(isPlainObject)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.inventory must be an array of plain objects');
  }
  if (!isPlainObject(ext.servers) || !Object.values(ext.servers).every(isPlainObject)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.servers must be a plain non-null object');
  }
  if (!isPlainObject(ext.racks) || !Object.values(ext.racks).every(isPlainObject)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.racks must be a plain non-null object');
  }
  if (!isPlainObject(ext.clusters) || !Object.values(ext.clusters).every(isPlainObject)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.clusters must be a plain non-null object');
  }
  if (!Array.isArray(ext.claimed_drops) || !ext.claimed_drops.every((k) => typeof k === 'string' && k.length > 0)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.claimed_drops must be an array of non-empty strings');
  }
  if (!Array.isArray(ext.events_log)) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.events_log must be an array');
  }
  if (typeof ext.credits !== 'number' || !Number.isFinite(ext.credits) || ext.credits < 0) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.credits must be a non-negative finite number');
  }
  if (typeof ext.current_tick !== 'number' || !Number.isInteger(ext.current_tick) || ext.current_tick < 0) {
    throw new Error('MALFORMED_SAVE: tech_race_ext.current_tick must be a non-negative integer');
  }
  if (ext.noncombat_mode !== undefined && typeof ext.noncombat_mode !== 'boolean') {
    throw new Error('MALFORMED_SAVE: tech_race_ext.noncombat_mode must be a boolean');
  }
  return ext;
}

function parseEnvelope(raw) {
  let parsed;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('MALFORMED_SAVE: checkpoint JSON is unparseable');
    }
  } else {
    parsed = raw;
  }
  if (!Array.isArray(parsed) || parsed.length !== 2) {
    throw new Error('MALFORMED_SAVE: checkpoint must be a 2-entry [siteJsonString, characterJsonString] array');
  }
  const [siteEntry, characterEntry] = parsed;
  if (siteEntry !== null && typeof siteEntry !== 'string') {
    throw new Error('MALFORMED_SAVE: site entry must be null or JSON string');
  }
  if (characterEntry !== null && typeof characterEntry !== 'string') {
    throw new Error('MALFORMED_SAVE: character entry must be null or JSON string');
  }
  if (characterEntry !== null) {
    let charParsed;
    try {
      charParsed = JSON.parse(characterEntry);
    } catch {
      throw new Error('MALFORMED_SAVE: character entry contains invalid JSON');
    }
    if (!isPlainObject(charParsed)) {
      throw new Error('MALFORMED_SAVE: character JSON must decode to a plain object');
    }
  }
  return [siteEntry, characterEntry];
}

function parseSiteObject(siteEntry) {
  if (siteEntry === null) return {};
  let obj;
  try {
    obj = JSON.parse(siteEntry);
  } catch {
    throw new Error('MALFORMED_SAVE: site entry contains invalid JSON');
  }
  if (!isPlainObject(obj)) {
    throw new Error('MALFORMED_SAVE: site JSON must decode to a plain object');
  }
  return obj;
}

export function loadTechRaceFromCheckpoint(rawCheckpoint) {
  const [siteEntry, characterEntry] = parseEnvelope(rawCheckpoint);
  const siteObj = parseSiteObject(siteEntry);

  let techExt;
  if (Object.prototype.hasOwnProperty.call(siteObj, TECH_EXT_KEY)) {
    if (siteObj[TECH_EXT_KEY] === null) {
      throw new Error('MALFORMED_SAVE: explicit null tech_race_ext is rejected');
    }
    techExt = validateTechRaceExt(structuredClone(siteObj[TECH_EXT_KEY]));
  } else {
    techExt = defaultTechRaceExt();
  }

  return {
    siteObj,
    characterJsonString: characterEntry,
    tech_race_ext: techExt,
  };
}

/**
 * Writes tech_race_ext back into the 2-entry checkpoint envelope.
 * Preserves absent site entry (siteEntry === null) verbatim as null,
 * including when passed an initialized default or previously held state.
 */
export function writeTechRaceToCheckpoint(rawCheckpoint, techRaceExt) {
  const [siteEntry, characterEntry] = parseEnvelope(rawCheckpoint);
  if (siteEntry === null) {
    if (techRaceExt !== null) {
      validateTechRaceExt(techRaceExt);
    }
    return JSON.stringify([null, characterEntry]);
  }
  validateTechRaceExt(techRaceExt);
  const siteObj = parseSiteObject(siteEntry);
  siteObj[TECH_EXT_KEY] = structuredClone(techRaceExt);
  return JSON.stringify([JSON.stringify(siteObj), characterEntry]);
}

/**
 * Minimal persistence hook for integrator's site save/autosave reconstruction.
 * Preserves reset state: if nextSiteObj is null, returns null without injecting tech_race_ext.
 */
export function preserveTechRaceOnSiteSave(nextSiteObj, previousSiteObjOrJson) {
  if (nextSiteObj === null) {
    return null;
  }
  if (!isPlainObject(nextSiteObj)) {
    throw new Error('MALFORMED_SAVE: nextSiteObj must be a plain object or null');
  }
  if (Object.prototype.hasOwnProperty.call(nextSiteObj, TECH_EXT_KEY)) {
    if (nextSiteObj[TECH_EXT_KEY] === null) {
      throw new Error('MALFORMED_SAVE: explicit null tech_race_ext is rejected on save');
    }
    validateTechRaceExt(nextSiteObj[TECH_EXT_KEY]);
    return nextSiteObj;
  }
  if (previousSiteObjOrJson === null || previousSiteObjOrJson === undefined) {
    return nextSiteObj;
  }
  const prevSite = typeof previousSiteObjOrJson === 'string'
    ? parseSiteObject(previousSiteObjOrJson)
    : previousSiteObjOrJson;
  if (!isPlainObject(prevSite)) {
    throw new Error('MALFORMED_SAVE: previous site must be a plain object or JSON string');
  }
  if (Object.prototype.hasOwnProperty.call(prevSite, TECH_EXT_KEY)) {
    if (prevSite[TECH_EXT_KEY] === null) {
      throw new Error('MALFORMED_SAVE: previous site has explicit null tech_race_ext');
    }
    validateTechRaceExt(prevSite[TECH_EXT_KEY]);
    nextSiteObj[TECH_EXT_KEY] = structuredClone(prevSite[TECH_EXT_KEY]);
  }
  return nextSiteObj;
}

/**
 * Portable save export loader with strict safe non-negative integer timestamp check.
 */
export function loadFromPortableExport(portableObj) {
  if (!isPlainObject(portableObj)) {
    throw new Error('MALFORMED_SAVE: portable export must be a plain object');
  }
  if (portableObj.kind !== PORTABLE_KIND || portableObj.v !== PORTABLE_VERSION) {
    throw new Error('UNSUPPORTED_SAVE_VERSION: invalid portable export kind or version');
  }
  if (
    typeof portableObj.when !== 'number' ||
    !Number.isSafeInteger(portableObj.when) ||
    portableObj.when < 0
  ) {
    throw new Error('MALFORMED_SAVE: portable export timestamp (when) must be a safe non-negative integer');
  }
  return {
    when: portableObj.when,
    ...loadTechRaceFromCheckpoint(portableObj.data),
  };
}

/**
 * Portable save export writer preserving kind, v, when, legacy site fields, and character bytes.
 * Preserves absent site entry (data[0] === null) verbatim as null.
 */
export function writeToPortableExport(portableObj, techRaceExt) {
  const loaded = loadFromPortableExport(portableObj);
  const nextRawTuple = JSON.parse(writeTechRaceToCheckpoint(portableObj.data, techRaceExt));
  return {
    kind: PORTABLE_KIND,
    v: PORTABLE_VERSION,
    when: loaded.when,
    data: nextRawTuple,
  };
}
