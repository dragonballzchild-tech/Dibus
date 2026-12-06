import { describe, it, expect, vi, beforeEach } from "vitest";
import { loadVideo, cachedVideo, clearVideoCache, descriptionView, videoErrorMessage, VideoError, MAX_CACHED } from "../src/video.js";

const ID = "dQw4w9WgXcQ";
const reply = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const video = { id: ID, title: "T", channel: "C", description: "Full text" };

beforeEach(() => clearVideoCache());

describe("loadVideo", () => {
  it("requests our own endpoint and returns the details", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(video));
    expect(await loadVideo(ID, { fetchImpl })).toEqual(video);
    expect(fetchImpl).toHaveBeenCalledWith(`/api/video?id=${ID}`);
  });

  it("calls once per video: the second request comes from memory", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(video));
    await loadVideo(ID, { fetchImpl });
    await loadVideo(ID, { fetchImpl });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(cachedVideo(ID)).toEqual(video);
  });

  it("shares one call between two requests made at the same time", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(video));
    await Promise.all([loadVideo(ID, { fetchImpl }), loadVideo(ID, { fetchImpl })]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("does not remember a failure, so it can be retried", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(reply({ error: "upstream_error" }, 502)).mockResolvedValueOnce(reply(video));
    await expect(loadVideo(ID, { fetchImpl })).rejects.toMatchObject({ code: "unavailable" });
    expect(cachedVideo(ID)).toBeNull();
    expect(await loadVideo(ID, { fetchImpl })).toEqual(video);
  });

  it.each([
    ["quota", reply({ error: "quota_exceeded" }, 429), "quota_exceeded"],
    ["not found", reply({ error: "video_not_found" }, 404), "video_not_found"],
    ["upstream error", reply({ error: "upstream_error" }, 502), "unavailable"],
    ["html error page", { ok: false, status: 404, json: async () => { throw new Error("not json"); } }, "unavailable"],
    ["ok but wrong shape", reply({ nope: true }), "unavailable"],
  ])("maps %s to %s", async (_name, response, code) => {
    await expect(loadVideo(ID, { fetchImpl: vi.fn().mockResolvedValue(response) })).rejects.toMatchObject({ code });
  });

  it("maps a network failure to network", async () => {
    const error = await loadVideo(ID, { fetchImpl: vi.fn().mockRejectedValue(new TypeError("Failed to fetch")) }).catch((e) => e);
    expect(error).toBeInstanceOf(VideoError);
    expect(error.code).toBe("network");
  });

  it("refuses a bad id without a request", async () => {
    const fetchImpl = vi.fn();
    await expect(loadVideo("nope", { fetchImpl })).rejects.toMatchObject({ code: "unavailable" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("keeps at most MAX_CACHED descriptions, dropping the oldest", async () => {
    const make = (n) => ({ id: String(n).padStart(11, "x"), title: "", channel: "", description: `d${n}` });
    for (let n = 1; n <= MAX_CACHED + 1; n++) {
      await loadVideo(make(n).id, { fetchImpl: vi.fn().mockResolvedValue(reply(make(n))) });
    }
    expect(cachedVideo(make(1).id)).toBeNull();
    expect(cachedVideo(make(MAX_CACHED + 1).id)).not.toBeNull();
  });
});

describe("descriptionView", () => {
  it("prefers the full text", () => {
    expect(descriptionView({ description: "short" }, video)).toEqual({ mode: "full", text: "Full text" });
  });
  it("falls back to the search preview", () => {
    expect(descriptionView({ description: "short" }, null)).toEqual({ mode: "preview", text: "short" });
  });
  it("offers a load button when nothing is known", () => {
    for (const known of [null, undefined, {}, { description: 5 }]) expect(descriptionView(known, null)).toEqual({ mode: "none", text: "" });
  });
  it("knows a video has no description when the search sent an empty one", () => {
    expect(descriptionView({ description: "" }, null)).toEqual({ mode: "empty", text: "" });
  });
  it("still prefers the full text over an empty search description", () => {
    expect(descriptionView({ description: "" }, video)).toEqual({ mode: "full", text: "Full text" });
  });
});

describe("videoErrorMessage", () => {
  it("has a message for every code", () => {
    expect(videoErrorMessage("quota_exceeded")).toContain("limit");
    expect(videoErrorMessage("video_not_found")).toContain("no description");
    expect(videoErrorMessage("network")).toContain("connection");
    expect(videoErrorMessage("anything else")).toContain("Try again");
  });
});
