// The description card under the player (T13c). It builds its own markup, so index.html does not change,
// and it watches the player frame to know which video is playing, so app.js needs only one call.
// Everything is rendered with textContent (never innerHTML). Full descriptions come from /api/video (1 quota unit),
// and only when the person asks for them (Show more on a search preview, or Load description on a pasted link).

import { cachedVideo, loadVideo, descriptionView, videoErrorMessage } from "./video.js";

const EMBED_ID_RE = /\/embed\/([A-Za-z0-9_-]{11})(?:[/?#]|$)/;
const NO_DESCRIPTION = "This video has no description.";
const idOf = (iframe) => iframe?.src?.match(EMBED_ID_RE)?.[1] ?? null;

/**
 * frame:   the element the player iframe is placed in (#player-frame).
 * known:   (id) => the search result for that video ({ description?, title? }) or null.
 * titleEl: the video title heading; filled in when a loaded video brings a title and none was shown.
 * after:   the element the card is inserted after (the title and buttons strip).
 */
export function createDescription({ frame, known = () => null, titleEl = null, after = null, fetchImpl = fetch }) {
  const card = document.createElement("section");
  card.className = "description";
  card.setAttribute("aria-label", "Video description");
  card.hidden = true;

  const text = document.createElement("p");
  text.className = "description-text";

  const status = document.createElement("p");
  status.className = "description-error";
  status.setAttribute("role", "status");
  status.hidden = true;

  const actions = document.createElement("div");
  actions.className = "description-actions";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pill-ghost";
  actions.append(button);

  card.append(text, status, actions);
  (after ?? frame).after(card);

  let currentId = null;
  let expanded = false;
  let busy = false;

  // True when the text needs more than the two clamped lines. Measured with the clamp on, then put back.
  function overflows() {
    const wasClamped = text.classList.contains("is-clamped");
    text.classList.add("is-clamped");
    const result = text.scrollHeight > text.clientHeight + 1;
    text.classList.toggle("is-clamped", wasClamped);
    return result;
  }

  // The button label depends on what we know: nothing (Load description), a preview (Show more fetches), or the full text.
  function render() {
    const view = descriptionView(known(currentId), cachedVideo(currentId));
    // A video with no description says so at once, with no button, instead of showing an empty card.
    const noDescription = view.mode === "empty" || (view.mode === "full" && !view.text);
    const body = noDescription ? NO_DESCRIPTION : view.text;
    const hasText = body !== "";
    text.textContent = body;
    text.hidden = !hasText;
    text.classList.toggle("is-clamped", hasText && !expanded && !noDescription);

    if (noDescription) {
      button.hidden = true;
    } else if (view.mode === "none") {
      button.textContent = busy ? "Loading…" : "Load description";
      button.hidden = false;
    } else if (view.mode === "preview") {
      button.textContent = busy ? "Loading…" : "Show more";
      button.hidden = false;
    } else {
      button.textContent = expanded ? "Show less" : "Show more";
      // A short full text fits in two lines, so no toggle is needed (measured with the clamp on).
      button.hidden = !overflows();
    }
    card.classList.toggle("has-text", hasText && !button.hidden); // the gap above the button only when there is a button
    button.disabled = busy;
    card.dataset.mode = view.mode;
  }

  function show(id) {
    currentId = id;
    expanded = false;
    busy = false;
    status.hidden = true;
    card.hidden = false;
    render();
  }

  function hide() {
    currentId = null;
    card.hidden = true;
  }

  async function load() {
    const id = currentId;
    busy = true;
    status.hidden = true;
    render();
    try {
      const video = await loadVideo(id, { fetchImpl });
      if (id !== currentId) return; // another video was picked while this one loaded
      if (titleEl && titleEl.hidden && video.title) {
        titleEl.textContent = video.title;
        titleEl.hidden = false;
      }
      expanded = true;
    } catch (error) {
      if (id !== currentId) return;
      status.textContent = videoErrorMessage(error.code);
      status.hidden = false;
    } finally {
      if (id === currentId) {
        busy = false;
        render();
      }
    }
  }

  button.addEventListener("click", () => {
    if (busy) return;
    if (cachedVideo(currentId)) {
      expanded = !expanded;
      render();
    } else {
      load();
    }
  });

  // Follow the player: a new iframe means a new video; an empty frame means the watch view is closed.
  new MutationObserver(() => {
    const id = idOf(frame.querySelector("iframe"));
    if (id === currentId) return;
    if (id) show(id);
    else hide();
  }).observe(frame, { childList: true });

  // The clamp depends on the width, so check again when the card is resized (rotating a phone, resizing the window).
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      if (!card.hidden && cachedVideo(currentId)) render();
    }).observe(card);
  }

  const first = idOf(frame.querySelector("iframe"));
  if (first) show(first);

  return { show, hide };
}
