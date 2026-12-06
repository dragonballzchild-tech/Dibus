// Browser-side helpers for the video description. Talks to our own /api/video; never to YouTube directly.
// No DOM access. Full descriptions are kept in memory for this tab only and are never saved to localStorage.

export class VideoError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
export const MAX_CACHED = 100; // full descriptions kept in memory; the oldest is dropped first

const cache = new Map(); // video id -> { id, title, channel, description }
const pending = new Map(); // video id -> request in flight, so a double click makes one call

/** The full details already fetched in this tab, or null. */
export const cachedVideo = (id) => cache.get(id) ?? null;

export function clearVideoCache() {
  cache.clear();
  pending.clear();
}

const isVideo = (v) => v && typeof v.id === "string" && typeof v.description === "string";

async function requestVideo(id, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(`/api/video?id=${encodeURIComponent(id)}`);
  } catch {
    throw new VideoError("network");
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // handled below
  }

  if (!response.ok) {
    const known = ["quota_exceeded", "video_not_found"];
    throw new VideoError(known.includes(data?.error) ? data.error : "unavailable");
  }
  if (!isVideo(data)) throw new VideoError("unavailable");
  return {
    id: data.id,
    title: typeof data.title === "string" ? data.title : "",
    channel: typeof data.channel === "string" ? data.channel : "",
    description: data.description,
  };
}

/**
 * The full details of one video: { id, title, channel, description }. Costs 1 quota unit the first time,
 * then comes from memory. Throws VideoError(code) on failure.
 */
export async function loadVideo(id, { fetchImpl = fetch } = {}) {
  if (typeof id !== "string" || !ID_RE.test(id)) throw new VideoError("unavailable");
  const hit = cache.get(id);
  if (hit) return hit;
  const inFlight = pending.get(id);
  if (inFlight) return inFlight;

  const request = requestVideo(id, fetchImpl)
    .then((video) => {
      cache.set(id, video);
      if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
      return video;
    })
    .finally(() => pending.delete(id));
  pending.set(id, request);
  return request;
}

/**
 * What the description card should offer.
 * `known` is the search result or history entry for the video (or null); `full` is the cached full details (or null).
 *  - "full": the whole text is available; the card clamps it and toggles Show more / Show less.
 *  - "preview": only the short search preview; Show more fetches the full text.
 *  - "empty": the search already told us the video has no description; nothing to fetch, no button.
 *  - "none": nothing known (a pasted link); the card offers Load description.
 */
export function descriptionView(known, full) {
  if (full) return { mode: "full", text: full.description };
  if (typeof known?.description !== "string") return { mode: "none", text: "" };
  return known.description ? { mode: "preview", text: known.description } : { mode: "empty", text: "" };
}

export function videoErrorMessage(code) {
  switch (code) {
    case "quota_exceeded":
      return "Description limit reached for today. Try again tomorrow.";
    case "video_not_found":
      return "This video has no description available.";
    case "network":
      return "Can’t reach Dibus. Check your connection and try again.";
    default:
      return "Couldn’t load the description. Try again later.";
  }
}
