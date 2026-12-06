import { describe, it, expect } from "vitest";
import { normalizeItems } from "../lib/search-core.js";
import { saveLastSearch, loadLastSearch, MAX_SAVED_DESCRIPTION } from "../src/history.js";

function fakeStorage() {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => void data.set(k, String(v)), removeItem: (k) => void data.delete(k) };
}
const raw = (id, description) => ({ id: { videoId: id }, snippet: { title: "T", channelTitle: "C", publishedAt: "2026-01-01T00:00:00Z", thumbnails: {}, ...(description === undefined ? {} : { description }) } });

describe("search results carry the short description", () => {
  it("forwards the preview, decoded and trimmed", () => {
    const [item] = normalizeItems({ items: [raw("dQw4w9WgXcQ", "  Tom &amp; Jerry&#39;s trip  ")] });
    expect(item.description).toBe("Tom & Jerry's trip");
  });
  it("leaves the key out when YouTube sent no description field, so older shapes stay valid", () => {
    const [item] = normalizeItems({ items: [raw("dQw4w9WgXcQ", undefined)] });
    expect(Object.hasOwn(item, "description")).toBe(false);
  });
  it("keeps an empty description as an empty string: the video has none", () => {
    for (const description of ["", "   "]) {
      const [item] = normalizeItems({ items: [raw("dQw4w9WgXcQ", description)] });
      expect(item.description).toBe("");
    }
  });
});

describe("the saved last search keeps the preview", () => {
  const result = (n, extra = {}) => ({ id: String(n).padStart(11, "x"), title: `T${n}`, channel: "C", thumbnail: "https://i.example/t.jpg", publishedAt: "2026-01-01T00:00:00Z", ...extra });

  it("round-trips a description", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "x", results: [result(1, { description: "Preview text" })] }, { storage });
    expect(loadLastSearch({ storage }).results[0].description).toBe("Preview text");
  });
  it("keeps an empty description (the video has none) through a reload", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "x", results: [result(1, { description: "" })] }, { storage });
    const saved = loadLastSearch({ storage }).results[0];
    expect(Object.hasOwn(saved, "description")).toBe(true);
    expect(saved.description).toBe("");
  });
  it("reads an older save without descriptions unchanged", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "x", results: [result(1)] }, { storage });
    expect(loadLastSearch({ storage }).results).toEqual([result(1)]);
  });
  it("caps the length and ignores non-text values", () => {
    const storage = fakeStorage();
    saveLastSearch({ query: "x", results: [result(1, { description: "a".repeat(MAX_SAVED_DESCRIPTION + 40) }), result(2, { description: 42 })] }, { storage });
    const saved = loadLastSearch({ storage }).results;
    expect(saved[0].description).toHaveLength(MAX_SAVED_DESCRIPTION);
    expect(Object.hasOwn(saved[1], "description")).toBe(false);
  });
});
