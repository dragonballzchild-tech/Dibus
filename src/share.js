// Pure helpers for shareable links: /?yt=<video id>&q=<search words>. No DOM access.
// The `q` part lets a friend see the same sidebar: the page re-runs that search through the cached proxy.

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

export const MAX_QUERY_LENGTH = 100; // same limit the search proxy enforces

const collapse = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

/**
 * The link to copy for a video, with the current search when there is one.
 * Returns null when the video id is not valid. A search that is empty or too long is left out.
 */
export function buildShareUrl(origin, id, query = "") {
  if (typeof id !== "string" || !ID_RE.test(id)) return null;
  let url;
  try {
    url = new URL("/", origin);
  } catch {
    return null;
  }
  url.searchParams.set("yt", id);
  const words = collapse(query);
  if (words && words.length <= MAX_QUERY_LENGTH) url.searchParams.set("q", words);
  return url.toString();
}

/** The search words from a page address's query string (`location.search`), or null if missing or unusable. */
export function parseSharedQuery(search) {
  const raw = new URLSearchParams(search ?? "").get("q");
  if (raw === null) return null;
  const words = collapse(raw).toLowerCase(); // same shape as the page's own searches, so they share cache entries
  return words && words.length <= MAX_QUERY_LENGTH ? words : null;
}
