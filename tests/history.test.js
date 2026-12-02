import { describe, it, expect } from "vitest";
import { readJson, writeJson, removeKey } from "../src/storage.js";
import { addWatched, addSearch, list, remove, clear, entryKey, saveLastSearch, loadLastSearch, MAX_ENTRIES, MAX_SAVED_RESULTS } from "../src/history.js";

// A tiny stand-in for localStorage that lives in memory.
function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  };
}

// Storage that refuses everything, like private mode or a blocked browser setting.
const brokenStorage = () => ({
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("blocked");
  },
  removeItem() {
    throw new Error("blocked");
  },
});

const WATCHED_KEY = "dibus:history:watched";
const SEARCHES_KEY = "dibus:history:searches";
const vid = (n, extra = {}) => ({ id: String(n).padStart(11, "x"), title: `Video ${n}`, channel: "Chan", thumbnail: "https://i.example/t.jpg", ...extra });
const clock = (start = 1000) => {
  let t = start;
  return () => t++;
};

describe("storage wrapper", () => {
  it("round-trips JSON", () => {
    const storage = fakeStorage();
    expect(writeJson("k", { a: [1, 2] }, { storage })).toBe(true);
    expect(readJson("k", { storage })).toEqual({ a: [1, 2] });
  });
  it("returns the fallback for missing or corrupt values", () => {
    const storage = fakeStorage({ bad: "{not json" });
    expect(readJson("missing", { storage, fallback: [] })).toEqual([]);
    expect(readJson("bad", { storage, fallback: 7 })).toBe(7);
  });
  it("never throws when storage is blocked or absent", () => {
    for (const storage of [brokenStorage(), null]) {
      expect(readJson("k", { storage, fallback: "f" })).toBe("f");
      expect(writeJson("k", 1, { storage })).toBe(false);
      expect(removeKey("k", { storage })).toBe(false);
    }
  });
  it("removes a key", () => {
    const storage = fakeStorage({ k: "1" });
    expect(removeKey("k", { storage })).toBe(true);
    expect(storage.data.has("k")).toBe(false);
  });
});

describe("watched list", () => {
  it("starts empty", () => {
    expect(list("watched", { storage: fakeStorage() })).toEqual([]);
  });

  it("adds newest first and stores the details", () => {
    const storage = fakeStorage();
    const now = clock();
    expect(addWatched(vid(1), { storage, now })).toBe(true);
    expect(addWatched(vid(2), { storage, now })).toBe(true);
    const items = list("watched", { storage });
    expect(items.map((e) => e.id)).toEqual([vid(2).id, vid(1).id]);
    expect(items[0]).toEqual({ ...vid(2), at: 1001 });
  });

  it("moves a re-watched video to the top without duplicating it, keeping the latest details", () => {
    const storage = fakeStorage();
    const now = clock();
    addWatched(vid(1), { storage, now });
    addWatched(vid(2), { storage, now });
    addWatched(vid(1, { title: "New title" }), { storage, now });
    const items = list("watched", { storage });
    expect(items.map((e) => e.id)).toEqual([vid(1).id, vid(2).id]);
    expect(items[0].title).toBe("New title");
  });

  it("ignores items without a valid id", () => {
    const storage = fakeStorage();
    for (const bad of [null, undefined, {}, { id: "short" }, { id: "has bad chars!" }, { id: 12345678901 }]) {
      expect(addWatched(bad, { storage })).toBe(false);
    }
    expect(list("watched", { storage })).toEqual([]);
  });

  it("only keeps https thumbnails and tolerates missing fields", () => {
    const storage = fakeStorage();
    addWatched({ id: "aaaaaaaaaaa", thumbnail: "javascript:alert(1)" }, { storage });
    addWatched({ id: "bbbbbbbbbbb" }, { storage });
    const items = list("watched", { storage });
    expect(items.map((e) => e.thumbnail)).toEqual(["", ""]);
    expect(items.map((e) => e.title)).toEqual(["", ""]);
  });

  it("caps the list at 200 and drops the oldest", () => {
    const storage = fakeStorage();
    const now = clock();
    for (let n = 1; n <= MAX_ENTRIES + 5; n++) addWatched(vid(n), { storage, now });
    const items = list("watched", { storage });
    expect(MAX_ENTRIES).toBe(200);
    expect(items).toHaveLength(200);
    expect(items[0].id).toBe(vid(205).id);
    expect(items.at(-1).id).toBe(vid(6).id);
  });

  it("removes one entry by id and leaves the rest", () => {
    const storage = fakeStorage();
    addWatched(vid(1), { storage });
    addWatched(vid(2), { storage });
    expect(remove("watched", vid(1).id, { storage })).toBe(true);
    expect(list("watched", { storage }).map((e) => e.id)).toEqual([vid(2).id]);
    expect(remove("watched", "zzzzzzzzzzz", { storage })).toBe(true); // nothing to remove is fine
    expect(list("watched", { storage })).toHaveLength(1);
  });
});

describe("searches list", () => {
  it("adds newest first and collapses spaces", () => {
    const storage = fakeStorage();
    const now = clock();
    addSearch("  best   cars ", { storage, now });
    addSearch("cats", { storage, now });
    expect(list("searches", { storage })).toEqual([
      { query: "cats", at: 1001 },
      { query: "best cars", at: 1000 },
    ]);
  });

  it("treats the same words in any case as one search and moves it to the top", () => {
    const storage = fakeStorage();
    addSearch("Cars", { storage });
    addSearch("cats", { storage });
    addSearch("  cars  ", { storage });
    expect(list("searches", { storage }).map((e) => e.query)).toEqual(["cars", "cats"]);
  });

  it("ignores empty and too-long queries", () => {
    const storage = fakeStorage();
    for (const bad of ["", "   ", null, undefined, 42, "a".repeat(101)]) expect(addSearch(bad, { storage })).toBe(false);
    expect(addSearch("a".repeat(100), { storage })).toBe(true);
    expect(list("searches", { storage })).toHaveLength(1);
  });

  it("caps the list at 200", () => {
    const storage = fakeStorage();
    for (let n = 1; n <= MAX_ENTRIES + 3; n++) addSearch(`query ${n}`, { storage });
    const items = list("searches", { storage });
    expect(items).toHaveLength(200);
    expect(items[0].query).toBe("query 203");
    expect(items.at(-1).query).toBe("query 4");
  });

  it("removes one search regardless of case and spacing", () => {
    const storage = fakeStorage();
    addSearch("best cars", { storage });
    addSearch("cats", { storage });
    expect(remove("searches", "  BEST   cars ", { storage })).toBe(true);
    expect(list("searches", { storage }).map((e) => e.query)).toEqual(["cats"]);
  });
});

describe("clear", () => {
  it("clears one list and leaves the other", () => {
    const storage = fakeStorage();
    addWatched(vid(1), { storage });
    addSearch("cars", { storage });
    expect(clear("watched", { storage })).toBe(true);
    expect(list("watched", { storage })).toEqual([]);
    expect(list("searches", { storage })).toHaveLength(1);
  });
  it("clears both when no list is named", () => {
    const storage = fakeStorage();
    addWatched(vid(1), { storage });
    addSearch("cars", { storage });
    expect(clear(undefined, { storage })).toBe(true);
    expect(list("watched", { storage })).toEqual([]);
    expect(list("searches", { storage })).toEqual([]);
    expect(storage.data.size).toBe(0);
  });
  it("stays cleared after a 'reload' (a fresh read of the same storage)", () => {
    const storage = fakeStorage();
    addSearch("cars", { storage });
    clear("searches", { storage });
    expect(list("searches", { storage })).toEqual([]);
  });
});

describe("bad storage never crashes", () => {
  it("returns empty lists and false results when storage is blocked", () => {
    const storage = brokenStorage();
    expect(list("watched", { storage })).toEqual([]);
    expect(list("searches", { storage })).toEqual([]);
    expect(addWatched(vid(1), { storage })).toBe(false);
    expect(addSearch("cars", { storage })).toBe(false);
    expect(remove("watched", vid(1).id, { storage })).toBe(true); // nothing stored, nothing to remove
    expect(clear(undefined, { storage })).toBe(false);
  });

  it("reports false when a save is refused (for example storage is full)", () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    expect(addSearch("cars", { storage })).toBe(false);
  });

  it("treats corrupt JSON or the wrong shape as empty, and recovers on the next add", () => {
    for (const junk of ["{not json", "42", '"text"', '{"a":1}', "null"]) {
      const storage = fakeStorage({ [WATCHED_KEY]: junk, [SEARCHES_KEY]: junk });
      expect(list("watched", { storage })).toEqual([]);
      expect(list("searches", { storage })).toEqual([]);
      expect(addSearch("cars", { storage })).toBe(true);
      expect(list("searches", { storage }).map((e) => e.query)).toEqual(["cars"]);
    }
  });

  it("skips bad entries inside an otherwise good list and collapses stored duplicates", () => {
    const stored = [vid(1), null, { id: "bad" }, "x", vid(1, { title: "dup" }), vid(2)];
    const storage = fakeStorage({ [WATCHED_KEY]: JSON.stringify(stored) });
    expect(list("watched", { storage }).map((e) => e.id)).toEqual([vid(1).id, vid(2).id]);
  });

  it("caps an oversized stored list when reading it", () => {
    const stored = Array.from({ length: 300 }, (_, n) => ({ query: `q${n}`, at: n }));
    const storage = fakeStorage({ [SEARCHES_KEY]: JSON.stringify(stored) });
    expect(list("searches", { storage })).toHaveLength(200);
  });

  it("ignores an unknown list name", () => {
    const storage = fakeStorage();
    expect(list("nope", { storage })).toEqual([]);
    expect(remove("nope", "x", { storage })).toBe(false);
    expect(clear("nope", { storage })).toBe(false);
  });
});

describe("entryKey", () => {
  it("is the id for videos and the lower-cased words for searches", () => {
    expect(entryKey("watched", { id: "dQw4w9WgXcQ" })).toBe("dQw4w9WgXcQ");
    expect(entryKey("searches", { query: "  Best   CARS " })).toBe("best cars");
  });
});

describe("last search", () => {
  const result = (n, extra = {}) => ({ id: String(n).padStart(11, "x"), title: `T${n}`, channel: "C", thumbnail: "https://i.example/t.jpg", publishedAt: "2026-01-01T00:00:00Z", ...extra });

  it("saves and loads the query with its results", () => {
    const storage = fakeStorage();
    expect(saveLastSearch({ query: "  best   cars ", results: [result(1), result(2)] }, { storage })).toBe(true);
    expect(loadLastSearch({ storage })).toEqual({ query: "best cars", results: [result(1), result(2)] });
  });

  it("replaces the previous last search", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "cars", results: [result(1)] }, { storage });
    saveLastSearch({ query: "cats", results: [result(2)] }, { storage });
    expect(loadLastSearch({ storage }).query).toBe("cats");
  });

  it("returns null when nothing is saved", () => {
    expect(loadLastSearch({ storage: fakeStorage() })).toBeNull();
  });

  it("does not save an empty search, a bad query or empty results", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "cars", results: [result(1)] }, { storage });
    expect(saveLastSearch({ query: "cats", results: [] }, { storage })).toBe(false);
    expect(saveLastSearch({ query: "", results: [result(2)] }, { storage })).toBe(false);
    expect(saveLastSearch({ query: "a".repeat(101), results: [result(2)] }, { storage })).toBe(false);
    expect(saveLastSearch(undefined, { storage })).toBe(false);
    expect(loadLastSearch({ storage }).query).toBe("cars"); // the earlier one is untouched
  });

  it("drops bad and duplicate results and unsafe thumbnails", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "x", results: [result(1), null, { id: "bad" }, { id: 12345678901 }, result(1, { title: "dup" }), result(2, { thumbnail: "javascript:alert(1)" })] }, { storage });
    const saved = loadLastSearch({ storage });
    expect(saved.results.map((r) => r.id)).toEqual([result(1).id, result(2).id]);
    expect(saved.results[1].thumbnail).toBe("");
  });

  it("keeps at most 150 results", () => {
    const storage = fakeStorage();
    const many = Array.from({ length: 200 }, (_, n) => result(n + 1));
    saveLastSearch({ query: "x", results: many }, { storage });
    expect(MAX_SAVED_RESULTS).toBe(150);
    expect(loadLastSearch({ storage }).results).toHaveLength(150);
  });

  it("treats corrupt or wrong-shaped data as no last search", () => {
    for (const junk of ["{not json", "42", "null", '{"query":"x"}', '{"query":"x","results":[]}', '{"query":"","results":[{"id":"aaaaaaaaaaa"}]}']) {
      expect(loadLastSearch({ storage: fakeStorage({ "dibus:last-search": junk }) })).toBeNull();
    }
  });

  it("never crashes when storage is blocked", () => {
    const storage = brokenStorage();
    expect(saveLastSearch({ query: "x", results: [result(1)] }, { storage })).toBe(false);
    expect(loadLastSearch({ storage })).toBeNull();
  });

  it("is forgotten by clear-everything but not by clearing one list", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "x", results: [result(1)] }, { storage });
    clear("searches", { storage });
    expect(loadLastSearch({ storage })).not.toBeNull();
    clear(undefined, { storage });
    expect(loadLastSearch({ storage })).toBeNull();
  });
});
