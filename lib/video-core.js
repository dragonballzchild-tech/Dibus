// Video detail logic for the /api/video function: the full description of one video.
// Pure except for the injected fetch. Lives in lib/ (not api/) because every file in api/ becomes its own function.
// One videos.list call costs 1 quota unit (a search costs 100).

import { CACHE_OK, CACHE_NONE, QUOTA_REASONS } from "./search-core.js";

export const MAX_DESCRIPTION_LENGTH = 5000; // YouTube's own limit for a description
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos";

/** The id is required and must look like a YouTube video id. Anything else is rejected. */
export function validateVideoId(raw) {
  if (typeof raw === "string" && VIDEO_ID_RE.test(raw)) return { ok: true, id: raw };
  return { ok: false, error: raw === undefined || raw === null || raw === "" ? "missing_video_id" : "bad_video_id" };
}

export function buildVideoUrl(id) {
  const params = new URLSearchParams({
    part: "snippet",
    id,
    fields: "items(id,snippet(title,channelTitle,description))", // keeps the response small
  });
  return `${VIDEOS_URL}?${params}`;
}

const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");

/**
 * Turns the videos.list response into { id, title, channel, description }, or null when the video is not there.
 * Unlike search.list, videos.list returns plain text, so entities are NOT decoded (a description may
 * legitimately contain "&amp;" as typed). The page shows it with textContent.
 */
export function normalizeVideo(json, id) {
  const items = Array.isArray(json?.items) ? json.items : [];
  const item = items.find((entry) => entry?.id === id);
  if (!item) return null;
  const snippet = item.snippet ?? {};
  return {
    id,
    title: text(snippet.title, 300).trim(),
    channel: text(snippet.channelTitle, 200).trim(),
    description: text(snippet.description, MAX_DESCRIPTION_LENGTH).replace(/\r\n?/g, "\n").trim(),
  };
}

const fail = (status, error) => ({ status, body: { error }, cache: CACHE_NONE });

/**
 * Looks up one video. Returns { status, body, cache } and never throws.
 * Upstream error details are not passed to the browser.
 */
export async function handleVideo({ id: rawId, apiKey, fetchImpl = fetch }) {
  const checked = validateVideoId(rawId);
  if (!checked.ok) return fail(400, checked.error);
  if (!apiKey) return fail(500, "server_not_configured");

  let response;
  try {
    response = await fetchImpl(buildVideoUrl(checked.id), { headers: { "x-goog-api-key": apiKey } });
  } catch {
    return fail(502, "upstream_error");
  }

  let json = null;
  try {
    json = await response.json();
  } catch {
    // fall through: handled below
  }

  if (!response.ok) {
    const reasons = (json?.error?.errors ?? []).map((e) => e?.reason);
    if (response.status === 403 && reasons.some((r) => QUOTA_REASONS.includes(r))) return fail(429, "quota_exceeded");
    return fail(502, "upstream_error");
  }
  if (!json) return fail(502, "upstream_error");

  const video = normalizeVideo(json, checked.id);
  if (!video) return fail(404, "video_not_found"); // private, deleted or unknown: not cached
  return { status: 200, body: video, cache: CACHE_OK };
}
