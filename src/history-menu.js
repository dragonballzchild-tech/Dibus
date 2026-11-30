// The History menu: a frosted drawer (full-screen sheet on phones) listing what was watched and searched.
// It uses the native <dialog> element, which gives us the focus trap, Esc to close and focus returning
// to the History button. Everything is rendered with textContent, never innerHTML.

import { list, remove, clear } from "./history.js";

const DAY_MS = 86400000;
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** "Today", "Yesterday", or a date like "Nov 12" (with the year, "Nov 12, 2025", when it is not this year). "" for a missing time. */
export function dayLabel(at, now = Date.now()) {
  if (!Number.isFinite(at) || at <= 0) return "";
  const then = new Date(at);
  const today = new Date(now);
  const days = Math.round((startOfDay(today) - startOfDay(then)) / DAY_MS);
  if (days <= 0) return "Today"; // a time in the future (clock changed) also reads as today
  if (days === 1) return "Yesterday";
  const sameYear = then.getFullYear() === today.getFullYear();
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(then);
}

const EMPTY_TEXT = { watched: "Nothing watched yet.", searches: "No searches yet." };

/**
 * Wires up the History button and dialog that are already in index.html.
 * onPlay(id) and onSearch(query) run after the menu closes; onChange() runs after anything is removed.
 */
export function createHistoryMenu({ onPlay, onSearch, onChange }) {
  const button = document.querySelector("#history-btn");
  const dialog = document.querySelector("#history-dialog");
  if (typeof dialog?.showModal !== "function") {
    if (button) button.hidden = true; // very old browsers: hide the button rather than break
    return { open() {}, close() {} };
  }

  const tabs = [...dialog.querySelectorAll('[role="tab"]')];
  const panel = dialog.querySelector("#history-panel");
  const listEl = dialog.querySelector("#history-list");
  const emptyEl = dialog.querySelector("#history-empty");
  const clearBtn = dialog.querySelector("#history-clear");
  const confirmBox = dialog.querySelector("#history-confirm");
  const confirmYes = dialog.querySelector("#history-confirm-yes");
  const confirmNo = dialog.querySelector("#history-confirm-no");
  const closeBtn = dialog.querySelector("#history-close");

  let kind = "watched";
  let confirming = false;

  const labelOf = (entry) => (kind === "watched" ? entry.title || "YouTube video" : entry.query);
  const selectedTab = () => tabs.find((tab) => tab.dataset.kind === kind);
  const itemButtons = () => [...listEl.querySelectorAll(".history-item")];

  function syncFooter(hasAny) {
    clearBtn.hidden = confirming || !hasAny;
    confirmBox.hidden = !confirming;
  }

  function createRow(entry) {
    const label = labelOf(entry);

    const title = document.createElement("span");
    title.className = "history-item-title";
    title.textContent = label;

    const meta = document.createElement("span");
    meta.className = "history-item-meta";
    meta.textContent = [kind === "watched" ? entry.channel : "", dayLabel(entry.at)].filter(Boolean).join(" · ");

    const body = document.createElement("span");
    body.className = "history-item-body";
    body.append(title, meta);

    const open = document.createElement("button");
    open.type = "button";
    open.className = "history-item";
    if (kind === "watched") open.append(createThumb(entry));
    open.append(body);
    open.addEventListener("click", () => {
      dialog.close();
      if (kind === "watched") onPlay(entry.id);
      else onSearch(entry.query);
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "clear history-remove";
    del.setAttribute("aria-label", `Remove “${label}” from history`);
    del.append(createCross());
    del.addEventListener("click", () => {
      const index = itemButtons().indexOf(open);
      remove(kind, kind === "watched" ? entry.id : entry.query);
      onChange();
      render();
      // Keep the keyboard where it was: the next row, or the last one, or the tab when the list is empty.
      const rows = itemButtons();
      (rows[Math.min(index, rows.length - 1)] ?? selectedTab()).focus();
    });

    const li = document.createElement("li");
    li.className = "history-row";
    li.append(open, del);
    return li;
  }

  // Small picture for a watched video. Uses the thumbnail saved with it, or YouTube's standard image address
  // for the video id (for example when only a link was pasted). Loading an image never uses the API quota.
  function createThumb(entry) {
    const img = document.createElement("img");
    img.className = "history-thumb";
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.width = 112;
    img.height = 63;
    img.src = entry.thumbnail || `https://i.ytimg.com/vi/${entry.id}/mqdefault.jpg`;
    return img;
  }

  function createCross() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M6 6l12 12M18 6L6 18");
    svg.append(path);
    return svg;
  }

  function render() {
    const entries = list(kind);
    const other = list(kind === "watched" ? "searches" : "watched");

    for (const tab of tabs) {
      const selected = tab === selectedTab();
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    panel.setAttribute("aria-labelledby", selectedTab().id);

    listEl.replaceChildren(...entries.map(createRow));
    emptyEl.textContent = EMPTY_TEXT[kind];
    emptyEl.hidden = entries.length > 0;
    syncFooter(entries.length > 0 || other.length > 0);
  }

  function setKind(next, { focus = false } = {}) {
    kind = next;
    confirming = false;
    render();
    if (focus) selectedTab().focus();
  }

  function open() {
    confirming = false;
    render();
    dialog.showModal();
    document.documentElement.classList.add("is-locked");
    button.setAttribute("aria-expanded", "true");
    selectedTab().focus();
  }

  button.addEventListener("click", open);
  closeBtn.addEventListener("click", () => dialog.close());

  // Fires however the dialog closes (button, Esc, backdrop click, picking an item).
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("is-locked");
    button.setAttribute("aria-expanded", "false");
    confirming = false;
  });

  // Esc first backs out of the "Clear all?" question, and only then closes the menu.
  dialog.addEventListener("cancel", (event) => {
    if (!confirming) return;
    event.preventDefault();
    confirming = false;
    render();
    clearBtn.focus();
  });

  // Keep Tab and Shift+Tab inside the menu: from the last control back to the first, and the other way round.
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const controls = [...dialog.querySelectorAll('button:not([disabled]):not([tabindex="-1"])')].filter((el) => el.getClientRects().length > 0);
    if (controls.length === 0) return;
    const first = controls[0];
    const last = controls.at(-1);
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !controls.includes(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !controls.includes(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  // A click on the dimmed area outside the panel lands on the <dialog> itself.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Tabs: click, or Left/Right/Home/End like a standard tab list.
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => setKind(tab.dataset.kind));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      let target = null;
      if (step) target = tabs[(index + step + tabs.length) % tabs.length];
      else if (event.key === "Home") target = tabs[0];
      else if (event.key === "End") target = tabs.at(-1);
      if (!target) return;
      event.preventDefault();
      setKind(target.dataset.kind, { focus: true });
    });
  });

  // Clear all: ask first, then wipe both lists (and the saved last search).
  clearBtn.addEventListener("click", () => {
    confirming = true;
    syncFooter(true);
    confirmNo.focus();
  });
  confirmNo.addEventListener("click", () => {
    confirming = false;
    render();
    clearBtn.focus();
  });
  confirmYes.addEventListener("click", () => {
    clear();
    onChange();
    confirming = false;
    render();
    selectedTab().focus();
  });

  return { open, close: () => dialog.close() };
}
