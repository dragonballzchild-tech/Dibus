import { describe, it, expect, vi, afterEach } from "vitest";
import handler from "../api/video.js";

const KEY = "SECRET-TEST-KEY-123";
const ID = "dQw4w9WgXcQ";
const call = (path, init) => handler.fetch(new Request(`https://dibus.example${path}`, init));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("GET /api/video", () => {
  it("returns JSON with edge-cache headers and no key", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", KEY);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ items: [{ id: ID, snippet: { title: "T", channelTitle: "C", description: "Hello" } }] }) });
    vi.stubGlobal("fetch", fetchMock);
    const res = await call(`/api/video?id=${ID}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get("id")).toBe(ID);
    const data = await res.json();
    expect(data).toEqual({ id: ID, title: "T", channel: "C", description: "Hello" });
    expect(JSON.stringify(data)).not.toContain(KEY);
  });

  it("returns 400 and no caching for a bad id", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", KEY);
    const res = await call("/api/video?id=nope");
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ error: "bad_video_id" });
  });

  it("returns 500 server_not_configured when the key is missing", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "");
    const res = await call(`/api/video?id=${ID}`);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "server_not_configured" });
  });

  it("rejects other methods and answers HEAD without a body", async () => {
    const post = await call(`/api/video?id=${ID}`, { method: "POST" });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
    vi.stubEnv("YOUTUBE_API_KEY", "");
    const head = await call(`/api/video?id=${ID}`, { method: "HEAD" });
    expect(head.status).toBe(500);
    expect(await head.text()).toBe("");
  });
});
