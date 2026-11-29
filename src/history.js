// What this browser has watched and searched. Pure logic: no DOM, no network.
// Two lists ("watched" and "searches"), newest first, saved only in localStorage.
//
// Entries: watched = { id, title, channel, thumbnail, at }, searches = { query, at }  (`at` = ms since 1970).
// Mutating functions return true when the change was saved and false when storage refused; they never throw.
// Anything read back from storage is checked again, because localStorage can hold junk or be edited by hand.

import { readJson, writeJson, removeKey } from "./storage.js";

export const MAX_ENTRIES = 200; // per list; the oldest entries are dropped
export const MAX_QUERY_LENGTH = 100; // same limit the search proxy enforces

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const KEYS = { watched: "dibus:history:watched", searches: "dibus:history:searches" };

const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
const time = (value) => (Number.isFinite(value) ? value : 0);
const collapse = (value) => value.replace(/\s+/g, " ").trim();

function cleanWatched(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !ID_RE.test(raw.id)) return null;
  const thumbnail = text(raw.thumbnail, 500);
  return {
    id: raw.id,
    title: text(raw.title, 300),
    channel: text(raw.channel, 200),
    thumbnail: thumbnail.startsWith("https://") ? thumbnail : "",
    at: time(raw.at),
  };
}

function cleanSearch(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.query !== "string") return null;
  const query = collapse(raw.query);
  if (!query || query.length > MAX_QUERY_LENGTH) return null;
  return { query, at: time(raw.at) };
}

const CLEANERS = { watched: cleanWatched, searches: cleanSearch };

const isKind = (kind) => typeof kind === "string" && Object.hasOwn(KEYS, kind);

/** What makes two entries "the same": the video id, or the search text ignoring case and extra spaces. */
export function entryKey(kind, entry) {
  if (kind === "watched") return entry?.id ?? "";
  return collapse(entry?.query ?? "").toLowerCase();
}

function load(kind, storage) {
  const stored = readJson(KEYS[kind], { storage, fallback: [] });
  if (!Array.isArray(stored)) return [];
  const seen = new Set();
  const entries = [];
  for (const raw of stored) {
    const entry = CLEANERS[kind](raw);
    if (!entry) continue;
    const key = entryKey(kind, entry);
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push(entry);
  }
  return entries.slice(0, MAX_ENTRIES);
}

function add(kind, entry, storage) {
  if (!entry) return false;
  const key = entryKey(kind, entry);
  const others = load(kind, storage).filter((existing) => entryKey(kind, existing) !== key);
  return writeJson(KEYS[kind], [entry, ...others].slice(0, MAX_ENTRIES), { storage });
}

/** Records a watched video: { id, title, channel, thumbnail }. Watching again moves it to the top. */
export function addWatched(item, { storage, now = Date.now } = {}) {
  return add("watched", cleanWatched({ ...item, at: now() }), storage);
}

/** Records a search. Searching the same words again (any case) moves it to the top. */
export function addSearch(query, { storage, now = Date.now } = {}) {
  return add("searches", cleanSearch({ query, at: now() }), storage);
}

/** The saved entries for "watched" or "searches", newest first. Empty when storage is missing or corrupt. */
export function list(kind, { storage } = {}) {
  return isKind(kind) ? load(kind, storage) : [];
}

/** Removes one entry. `key` is a video id for "watched", or the search text for "searches". */
export function remove(kind, key, { storage } = {}) {
  if (!isKind(kind)) return false;
  const target = kind === "watched" ? String(key ?? "") : collapse(String(key ?? "")).toLowerCase();
  const entries = load(kind, storage);
  const kept = entries.filter((entry) => entryKey(kind, entry) !== target);
  if (kept.length === entries.length) return true; // nothing to remove
  return writeJson(KEYS[kind], kept, { storage });
}

/** Clears one list, or both when `kind` is left out. */
export function clear(kind, { storage } = {}) {
  if (kind === undefined) return [removeKey(KEYS.watched, { storage }), removeKey(KEYS.searches, { storage })].every(Boolean);
  return isKind(kind) ? removeKey(KEYS[kind], { storage }) : false;
}
