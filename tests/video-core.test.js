import { describe, it, expect, vi } from "vitest";
import { validateVideoId, buildVideoUrl, normalizeVideo, handleVideo, MAX_DESCRIPTION_LENGTH } from "../lib/video-core.js";
import { CACHE_OK, CACHE_NONE } from "../lib/search-core.js";

const KEY = "SECRET-TEST-KEY-123";
const ID = "dQw4w9WgXcQ";
const ok = (json, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => json });
const found = (over = {}) => ({ items: [{ id: ID, snippet: { title: "A title", channelTitle: "A channel", description: "Line one\r\nLine two &amp; more", ...over } }] });

describe("validateVideoId", () => {
  it("accepts an 11-character id", () => {
    expect(validateVideoId(ID)).toEqual({ ok: true, id: ID });
    expect(validateVideoId("a-b_c-d_e-1").ok).toBe(true);
  });
  it("reports a missing id and a bad id differently", () => {
    for (const none of [undefined, null, ""]) expect(validateVideoId(none)).toEqual({ ok: false, error: "missing_video_id" });
    for (const bad of ["short", "has bad chars!", "x".repeat(12), "a/b", 42, {}]) expect(validateVideoId(bad)).toEqual({ ok: false, error: "bad_video_id" });
  });
});

describe("buildVideoUrl", () => {
  it("asks for one video's snippet, trims the response and never includes a key", () => {
    const url = new URL(buildVideoUrl(ID));
    expect(url.searchParams.get("part")).toBe("snippet");
    expect(url.searchParams.get("id")).toBe(ID);
    expect(url.searchParams.get("fields")).toContain("description");
    expect(url.searchParams.has("key")).toBe(false);
  });
});

describe("normalizeVideo", () => {
  it("returns id, title, channel and description, and does not decode entities", () => {
    expect(normalizeVideo(found(), ID)).toEqual({ id: ID, title: "A title", channel: "A channel", description: "Line one\nLine two &amp; more" });
  });
  it("tolerates missing fields", () => {
    expect(normalizeVideo({ items: [{ id: ID }] }, ID)).toEqual({ id: ID, title: "", channel: "", description: "" });
  });
  it("caps an over-long description", () => {
    expect(normalizeVideo(found({ description: "a".repeat(MAX_DESCRIPTION_LENGTH + 50) }), ID).description).toHaveLength(MAX_DESCRIPTION_LENGTH);
  });
  it("returns null for an empty list, another video or junk", () => {
    expect(normalizeVideo({ items: [] }, ID)).toBeNull();
    expect(normalizeVideo({ items: [{ id: "aaaaaaaaaaa" }] }, ID)).toBeNull();
    expect(normalizeVideo(null, ID)).toBeNull();
    expect(normalizeVideo({ items: "nope" }, ID)).toBeNull();
  });
});

describe("handleVideo", () => {
  it("returns the video with cache headers and sends the key in a header", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(found()));
    const res = await handleVideo({ id: ID, apiKey: KEY, fetchImpl });
    expect(res.status).toBe(200);
    expect(res.cache).toBe(CACHE_OK);
    expect(res.body.description).toContain("Line one");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).not.toContain(KEY);
    expect(init.headers["x-goog-api-key"]).toBe(KEY);
    expect(JSON.stringify(res)).not.toContain(KEY);
  });

  it("rejects a bad or missing id without calling YouTube", async () => {
    const fetchImpl = vi.fn();
    expect(await handleVideo({ id: "bad", apiKey: KEY, fetchImpl })).toEqual({ status: 400, body: { error: "bad_video_id" }, cache: CACHE_NONE });
    expect((await handleVideo({ id: undefined, apiKey: KEY, fetchImpl })).body.error).toBe("missing_video_id");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a missing key without calling YouTube", async () => {
    const fetchImpl = vi.fn();
    expect(await handleVideo({ id: ID, apiKey: undefined, fetchImpl })).toEqual({ status: 500, body: { error: "server_not_configured" }, cache: CACHE_NONE });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("maps quota errors to 429 quota_exceeded", async () => {
    for (const reason of ["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"]) {
      const res = await handleVideo({ id: ID, apiKey: KEY, fetchImpl: vi.fn().mockResolvedValue(ok({ error: { errors: [{ reason }] } }, 403)) });
      expect(res).toEqual({ status: 429, body: { error: "quota_exceeded" }, cache: CACHE_NONE });
    }
  });

  it("maps other upstream failures, network errors and unreadable bodies to 502", async () => {
    const cases = [ok({ error: { errors: [{ reason: "keyInvalid" }] } }, 400), ok({ error: { errors: [{ reason: "forbidden" }] } }, 403), ok({}, 500)];
    for (const response of cases) {
      expect(await handleVideo({ id: ID, apiKey: KEY, fetchImpl: vi.fn().mockResolvedValue(response) })).toEqual({ status: 502, body: { error: "upstream_error" }, cache: CACHE_NONE });
    }
    expect((await handleVideo({ id: ID, apiKey: KEY, fetchImpl: vi.fn().mockRejectedValue(new Error("boom")) })).status).toBe(502);
    const unreadable = { ok: true, status: 200, json: async () => { throw new Error("bad json"); } };
    expect((await handleVideo({ id: ID, apiKey: KEY, fetchImpl: vi.fn().mockResolvedValue(unreadable) })).status).toBe(502);
  });

  it("returns 404 video_not_found, never cached, when YouTube has no such video", async () => {
    const res = await handleVideo({ id: ID, apiKey: KEY, fetchImpl: vi.fn().mockResolvedValue(ok({ items: [] })) });
    expect(res).toEqual({ status: 404, body: { error: "video_not_found" }, cache: CACHE_NONE });
  });
});
