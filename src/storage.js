// A safe wrapper around localStorage. Private mode, blocked storage or a full disk must never crash the page,
// so every function here catches errors and falls back quietly. Nothing here touches the network.

/** The browser's localStorage, or null when it is missing or blocked (even reading the property can throw). */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Reads and parses a JSON value. Returns `fallback` when missing, unreadable or corrupt. */
export function readJson(key, { storage = defaultStorage(), fallback = null } = {}) {
  try {
    const raw = storage?.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Saves a value as JSON. Returns true when it was saved, false when storage refused. */
export function writeJson(key, value, { storage = defaultStorage() } = {}) {
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Deletes a key. Returns true when it is gone (or never existed), false when storage refused. */
export function removeKey(key, { storage = defaultStorage() } = {}) {
  try {
    if (!storage) return false;
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
