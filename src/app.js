import { createDescription } from "./description.js";
import { classifyInput, parseVideoId } from "./parse.js";
import { embedUrl, watchUrl, isEmbedError, EMBED_ORIGIN } from "./player.js";
import {
  normalizeQuery,
  searchVideos,
  errorMessage,
  formatRelativeDate,
  nextBatch,
  mergeResults,
  canLoadMore,
  endMessage,
} from "./search.js";
import { sidebarTitle } from "./view.js";
import { addWatched, addSearch, list as listHistory, clear as clearHistory, saveLastSearch, loadLastSearch } from "./history.js";
import { createHistoryMenu } from "./history-menu.js";
import { buildShareUrl, parseSharedQuery } from "./share.js";

const topbar = document.querySelector(".topbar");
const historyBtn = document.querySelector("#history-btn");
const page = document.querySelector(".page");
const hero = document.querySelector("#hero");
const form = document.querySelector("#bar");
const input = document.querySelector("#q");
const clearBtn = document.querySelector("#clear");
const hint = document.querySelector("#hint");
const recent = document.querySelector("#recent");
const recentSearchesGroup = document.querySelector("#recent-searches-group");
const recentSearches = document.querySelector("#recent-searches");
const recentWatchedGroup = document.querySelector("#recent-watched-group");
const recentWatched = document.querySelector("#recent-watched");
const watch = document.querySelector("#watch");
const frame = document.querySelector("#player-frame");
const openLink = document.querySelector("#open-yt");
const copyBtn = document.querySelector("#copy-link");
const copyLabel = document.querySelector("#copy-label");
const copyStatus = document.querySelector("#copy-status");
const videoTitle = document.querySelector("#video-title");
const playerError = document.querySelector("#player-error");
const sidebarHeading = document.querySelector("#sidebar-title");
const sidebarList = document.querySelector("#sidebar-list");
const sidebarEmpty = document.querySelector("#sidebar-empty");
const resultsSection = document.querySelector("#results");
const resultsList = document.querySelector("#results-list");
const sentinel = document.querySelector("#results-sentinel");
const endNote = document.querySelector("#results-end");
const moreError = document.querySelector("#more-error");
const loadMoreBtn = document.querySelector("#load-more");
const loadMoreLabel = document.querySelector("#load-more-label");

// From 1024px the sidebar sits beside the player; below that it is stacked underneath.
const wide = window.matchMedia("(min-width: 1024px)");

let currentId = null;
let searchToken = 0; // lets us ignore a slow search that finishes after a newer one
let showResults = false; // the results grid may be on screen (it is hidden while a video plays)
let searching = false; // a search is in flight, so the hero stays out of the way until it answers
let searchScrollY = 0; // where the search view was scrolled to when a video opened
let hasRecent = false; // there is at least one recent chip to show
const RECENT_LIMIT = 8; // chips per group

function showHint(message) {
  hint.textContent = message;
  hint.hidden = !message;
}

function syncVideoTitle(id) {
  const known = id ? (feed.all.find((item) => item.id === id) ?? listHistory("watched").find((entry) => entry.id === id)) : null;
  videoTitle.textContent = known?.title ?? "";
  videoTitle.hidden = !videoTitle.textContent;
}

// Search view: the results grid. Watch view: the player with the sidebar list next to it.
function syncView() {
  const watching = currentId !== null;
  document.body.dataset.view = watching ? "watch" : "search";
  if (watching) {
    if (form.parentElement !== topbar) topbar.insertBefore(form, historyBtn);
  } else if (form.parentElement !== page) {
    page.insertBefore(form, hint);
  }
  watch.hidden = !watching;
  resultsSection.hidden = watching || !showResults;
  recent.hidden = watching || !hasRecent; // chips live on the search view only
  hero.hidden = watching || showResults || searching; // the big title shows on an empty home view only
}

function play(id, { push = true, record = push } = {}) {
  const previousId = currentId;
  if (previousId === null) searchScrollY = window.scrollY;
  currentId = id;
  playerError.hidden = true;
  showHint("");

  const iframe = document.createElement("iframe");
  iframe.src = embedUrl(id, location.origin);
  iframe.title = "YouTube video player";
  iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.addEventListener("load", () => {
    // Ask the player to report errors (e.g. embedding disabled) back to this page.
    iframe.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), EMBED_ORIGIN);
  });
  frame.replaceChildren(iframe);

  openLink.href = watchUrl(id);

  // Every newly picked video gets its own entry, so Back steps through the videos in order.
  // Done before the view switches: hiding the grid shrinks the page, and the browser
  // saves the scroll position of the entry we are leaving at this moment.
  if (push && id !== previousId) history.pushState({ id }, "", `?yt=${id}`);

  syncView();
  syncVideoTitle(id);
  markPlaying(id, { reveal: true });

  if (record) {
    // Keep the title we already know: from the loaded results, else from an earlier visit.
    const known = feed.all.find((item) => item.id === id) ?? listHistory("watched").find((entry) => entry.id === id) ?? { id };
    addWatched(known);
    renderRecent();
  }
}

function stop() {
  const wasWatching = currentId !== null;
  currentId = null;
  frame.replaceChildren();
  playerError.hidden = true;
  syncVideoTitle(null);
  markPlaying(null);
  syncView();
  if (wasWatching) window.scrollTo(0, searchScrollY); // back to where the grid was
}

// `record` is true only for the first page load, so stepping Back and Forward does not reshuffle the history.
function syncFromUrl({ record = false } = {}) {
  const raw = new URLSearchParams(location.search).get("yt");
  const id = raw ? parseVideoId(raw) : null;
  if (id) play(id, { push: false, record });
  else stop();
}

// What the results are currently showing. `all` is everything fetched; `shown` is how many grid cards are on screen.
const feed = { query: "", all: [], shown: 0, nextPageToken: null, loadingMore: false };

// Reveals more cards (free, from data already fetched) when the bottom of the grid nears the screen.
const observer =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) revealMore();
        },
        { rootMargin: "0px 0px 400px 0px" },
      )
    : null;

function watchSentinel() {
  if (!observer) return;
  observer.unobserve(sentinel); // re-observing makes the browser check again, which keeps filling tall screens
  observer.observe(sentinel);
}

function createCard(item) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card";

  const thumb = document.createElement("img");
  thumb.className = "card-thumb";
  thumb.alt = "";
  thumb.loading = "lazy";
  thumb.referrerPolicy = "no-referrer";
  thumb.width = 320;
  thumb.height = 180;
  if (item.thumbnail) thumb.src = item.thumbnail;

  const title = document.createElement("span");
  title.className = "card-title";
  title.textContent = item.title;

  const meta = document.createElement("span");
  meta.className = "card-meta";
  meta.textContent = [item.channel, formatRelativeDate(item.publishedAt)].filter(Boolean).join(" · ");

  const body = document.createElement("span");
  body.className = "card-body";
  body.append(title, meta);
  card.append(thumb, body);

  card.addEventListener("click", () => {
    play(item.id);
    window.scrollTo(0, 0);
  });

  const li = document.createElement("li");
  li.append(card);
  return li;
}

function appendCards(from, to) {
  const fragment = document.createDocumentFragment();
  for (const item of feed.all.slice(from, to)) fragment.append(createCard(item));
  resultsList.append(fragment);
}

// Sidebar rows, one per loaded result. Built once per list so picking a video only moves the highlight.
const rows = new Map(); // video id -> row button
let playingRow = null;

// A sidebar video is a vertical card: thumbnail across the full width, then the title, then channel and date.
function createRow(item) {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "row";

  const thumb = document.createElement("img");
  thumb.className = "row-thumb";
  thumb.alt = "";
  thumb.loading = "lazy";
  thumb.referrerPolicy = "no-referrer";
  thumb.width = 320;
  thumb.height = 180;
  if (item.thumbnail) thumb.src = item.thumbnail;

  const title = document.createElement("span");
  title.className = "row-title";
  title.textContent = item.title;

  const meta = document.createElement("span");
  meta.className = "row-meta";
  meta.textContent = [item.channel, formatRelativeDate(item.publishedAt)].filter(Boolean).join(" · ");

  const body = document.createElement("span");
  body.className = "row-body";
  body.append(title, meta);
  row.append(thumb, body);

  row.addEventListener("click", () => {
    play(item.id);
    if (!wide.matches) window.scrollTo(0, 0); // stacked layout: bring the player back into view
  });

  rows.set(item.id, row);
  const li = document.createElement("li");
  li.append(row);
  return li;
}

// Scrolls the list (not the page) just enough to show the row.
function keepInView(row) {
  const top = row.offsetTop;
  const bottom = top + row.offsetHeight;
  if (top < sidebarList.scrollTop) sidebarList.scrollTop = top;
  else if (bottom > sidebarList.scrollTop + sidebarList.clientHeight) sidebarList.scrollTop = bottom - sidebarList.clientHeight;
}

function markPlaying(id, { reveal = false } = {}) {
  playingRow?.classList.remove("is-playing");
  playingRow?.removeAttribute("aria-current");
  playingRow = id ? (rows.get(id) ?? null) : null;
  if (!playingRow) return;
  playingRow.classList.add("is-playing");
  playingRow.setAttribute("aria-current", "true");
  if (reveal) keepInView(playingRow);
}

// Fills the sidebar from feed.all. `from` is the first result not yet shown there (0 rebuilds the list).
function updateSidebar(from = 0) {
  if (from === 0) {
    sidebarList.replaceChildren();
    rows.clear();
    playingRow = null;
  }
  const fragment = document.createDocumentFragment();
  for (const item of feed.all.slice(from)) fragment.append(createRow(item));
  sidebarList.append(fragment);

  const empty = feed.all.length === 0;
  sidebarHeading.textContent = sidebarTitle(feed.query);
  sidebarHeading.title = sidebarHeading.textContent;
  sidebarHeading.hidden = empty;
  sidebarList.hidden = empty;
  sidebarEmpty.hidden = !empty;
  markPlaying(currentId);
}

function updateFooter() {
  const allShown = feed.shown >= feed.all.length;
  loadMoreBtn.hidden = !(allShown && canLoadMore(feed.all.length, feed.nextPageToken));
  const note = allShown ? endMessage(feed.all.length, feed.nextPageToken) : "";
  endNote.textContent = note;
  endNote.hidden = !note;
}

function revealMore() {
  if (feed.shown < feed.all.length) {
    const from = feed.shown;
    feed.shown = nextBatch(feed.shown, feed.all.length);
    appendCards(from, feed.shown);
  }
  updateFooter();
  if (feed.shown < feed.all.length) watchSentinel();
}

function showFeed(query, page) {
  feed.query = query;
  feed.all = mergeResults([], page.results);
  feed.nextPageToken = page.nextPageToken;
  feed.loadingMore = false;
  feed.shown = 0;
  resultsList.replaceChildren();
  moreError.hidden = true;
  updateSidebar(0);
  if (currentId !== null) syncVideoTitle(currentId);
  showResults = feed.all.length > 0;
  syncView();

  if (feed.all.length === 0) {
    showHint(`Nothing found for “${query}”. Try different words.`);
    return;
  }
  showHint("");
  // Without IntersectionObserver there is no scroll trigger, so show everything we have.
  feed.shown = observer ? nextBatch(0, feed.all.length) : feed.all.length;
  appendCards(0, feed.shown);
  updateFooter();
  if (feed.shown < feed.all.length) watchSentinel();
}

// Remembers a finished search: the history list, the chips and the results for the sidebar after a reload.
function rememberSearch() {
  if (feed.all.length === 0) return;
  addSearch(feed.query);
  saveLastSearch({ query: feed.query, results: feed.all });
  renderRecent();
}

async function runSearch(rawQuery) {
  const query = normalizeQuery(rawQuery);
  const token = ++searchToken;
  showResults = false;
  searching = true;
  syncView();
  showHint("Searching…");
  try {
    const page = await searchVideos(query);
    if (token === searchToken) {
      searching = false;
      showFeed(query, page);
      rememberSearch();
    }
  } catch (error) {
    if (token === searchToken) {
      searching = false;
      syncView();
      showHint(errorMessage(error.code));
    }
  }
}

// Fetches the next page from YouTube. This costs another search, so it only runs when the user presses the button.
async function loadMore() {
  if (feed.loadingMore || !feed.nextPageToken) return;
  feed.loadingMore = true;
  loadMoreBtn.disabled = true;
  loadMoreLabel.textContent = "Loading…";
  moreError.hidden = true;
  const token = searchToken;
  try {
    const page = await searchVideos(feed.query, { pageToken: feed.nextPageToken });
    if (token !== searchToken) return; // a newer search replaced this list
    const before = feed.all.length;
    feed.all = mergeResults(feed.all, page.results);
    updateSidebar(before);
    saveLastSearch({ query: feed.query, results: feed.all });
    // A page with nothing new means we have reached the end, so stop offering more.
    feed.nextPageToken = feed.all.length > before ? page.nextPageToken : null;
    revealMore();
  } catch (error) {
    if (token === searchToken) {
      moreError.textContent = errorMessage(error.code);
      moreError.hidden = false;
    }
  } finally {
    feed.loadingMore = false;
    loadMoreBtn.disabled = false;
    loadMoreLabel.textContent = "Load more";
  }
}

loadMoreBtn.addEventListener("click", loadMore);

// Recent chips: the last few searches and watched videos, newest first. Click one to run or play it again.
function createChip(label, onClick) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip";
  chip.textContent = label;
  chip.title = label;
  chip.addEventListener("click", onClick);
  const li = document.createElement("li");
  li.append(chip);
  return li;
}

function renderRecent() {
  const searches = listHistory("searches").slice(0, RECENT_LIMIT);
  const watched = listHistory("watched").slice(0, RECENT_LIMIT);

  recentSearches.replaceChildren(
    ...searches.map((entry) =>
      createChip(entry.query, () => {
        input.value = entry.query;
        syncClear();
        runSearch(entry.query);
      }),
    ),
  );
  recentSearchesGroup.hidden = searches.length === 0;

  recentWatched.replaceChildren(
    ...watched.map((entry) =>
      createChip(entry.title || "YouTube video", () => {
        play(entry.id);
        window.scrollTo(0, 0);
      }),
    ),
  );
  recentWatchedGroup.hidden = watched.length === 0;

  hasRecent = searches.length > 0 || watched.length > 0;
  syncView();
}

for (const button of recent.querySelectorAll("[data-clear]")) {
  button.addEventListener("click", () => {
    clearHistory(button.dataset.clear);
    renderRecent();
  });
}

// Copy link: the video plus the search whose results fill the sidebar, so a friend sees the same list.
let copyTimer = 0;

copyBtn.addEventListener("click", async () => {
  const link = buildShareUrl(location.origin, currentId, feed.all.length > 0 ? feed.query : "");
  if (!link) return;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    window.prompt("Copy this link:", link); // no clipboard access (for example an insecure page): let the person copy it by hand
    return;
  }
  copyLabel.textContent = "Copied";
  copyStatus.textContent = "Link copied";
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copyLabel.textContent = "Copy link";
    copyStatus.textContent = "";
  }, 2000);
});

// The (×) button is shown only while the bar has text.
function syncClear() {
  clearBtn.hidden = input.value === "";
}

input.addEventListener("input", syncClear);

clearBtn.addEventListener("click", () => {
  input.value = "";
  syncClear();
  input.focus();
});

// Pressing "/" anywhere jumps to the search bar, unless the person is already typing somewhere.
function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.defaultPrevented || event.isComposing) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingTarget(event.target)) return;
  if (document.querySelector("dialog[open]")) return; // the History menu is open
  event.preventDefault(); // keeps the "/" out of the bar
  input.focus();
  input.select();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = classifyInput(input.value);
  if (result.type === "video") {
    searchToken++; // cancel any search still in flight
    searching = false;
    play(result.id);
  } else if (result.type === "search") {
    runSearch(result.query);
  }
});

window.addEventListener("popstate", () => syncFromUrl());

window.addEventListener("message", (event) => {
  const iframe = frame.querySelector("iframe");
  if (event.origin !== EMBED_ORIGIN || !iframe || event.source !== iframe.contentWindow) return;
  if (isEmbedError(event.data)) playerError.hidden = false;
});

syncClear(); // the browser may restore text into the bar after a reload

// After a reload, bring back the last search so the watch-view sidebar is not empty. The grid stays hidden.
const savedSearch = loadLastSearch();
if (savedSearch) {
  feed.query = savedSearch.query;
  feed.all = savedSearch.results;
  updateSidebar(0);
}

renderRecent();

// The History button in the top bar. Picking an item closes the menu first, then plays or searches.
createHistoryMenu({
  onPlay: (id) => {
    play(id);
    window.scrollTo(0, 0);
  },
  onSearch: (query) => {
    input.value = query;
    syncClear();
    runSearch(query);
  },
  onChange: renderRecent, // keep the chips in step when something is removed
});

createDescription({
  frame,
  titleEl: videoTitle,
  after: document.querySelector(".strip"),
  known: (id) => feed.all.find((item) => item.id === id) ?? null,
});

syncFromUrl({ record: true });

// A shared link (?yt=ID&q=words) or a plain ?q=words: run that search so the sidebar (or the grid) fills in.
// Skipped when the same search was just restored from this browser, which saves a search request.
const sharedQuery = parseSharedQuery(location.search);
if (sharedQuery && sharedQuery !== feed.query) {
  input.value = sharedQuery;
  syncClear();
  runSearch(sharedQuery);
}
