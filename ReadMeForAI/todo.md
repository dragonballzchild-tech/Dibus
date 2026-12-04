# Dibus V1: Task List

Spec: `SPEC.md` | Plan: `plan.md` (the spec, plan and this task list all live in the `ReadMeForAI` folder and are kept in sync after every task)
Commands: tests `npx vitest run`, local static preview `python3 -m http.server 8000`, lint `npx eslint .`, deploy by pushing to GitHub (Vercel deploys automatically). The server function is tested on the deployed Vercel URL (https://dibusian.vercel.app).
No build step exists, so "Build succeeds" means the page loads without console errors.

## Status (updated)
- T1 done. T2 done on **Vercel** (Cloudflare was not usable); the user confirmed the live site works.
- T3 built and unit-tested; real YouTube playback and the embed-error message still need a manual check on the live site.
- T4 done: the user created the key and added it to Vercel; `/api/search?q=cars` returns real results live.
- T5 done (code, tests, live results). Cache-hit header (`x-vercel-cache: HIT`) not yet confirmed by the user.
- T6 done: the user confirmed on the live site that cards appear and link/search both work.
- T6b built: the server fetches 50 results per request with `pageToken`/`nextPageToken`; the page reveals 12 at a time on scroll and offers `Load more` (cap 150). Verified in a headless browser with mocked pages (reveal, Load more, cap, errors, dedupe, stale results, no-IntersectionObserver fallback, tall screens); live check by the user pending.
- T7 built: watch view with the player on the left and a results sidebar on the right (stacked below the player under 1024 px). Verified with `tests/view.test.js` and a headless browser run using mocked search results (view switching, no extra API call, sidebar row swap keeps the list scroll, Back steps through the videos one by one and then restores the grid and its scroll position, layout at 1024/1023 px and on a phone, empty state for plain links, Load more feeding the sidebar). Live check by the user pending.
- T6b and T7 confirmed live by the user.
- T8 built: (×) clear button in the search bar (shown only with text, clears and refocuses) and a global `/` shortcut (ignored while typing, with Ctrl/Cmd/Alt, and inside inputs). Verified in a headless browser (12 checks, including a 375 px width); live check by the user pending.
- T9 built: `src/storage.js` (safe localStorage wrapper) and `src/history.js` (`addWatched`, `addSearch`, `list`, `remove`, `clear`; newest first, duplicates move to the top, cap 200 per list, bad or blocked storage never throws). 26 new tests in `tests/history.test.js` pass and lint is clean (run on a scratch copy with only these files). Nothing uses it on the page yet; T10 wires it in.
- T8 confirmed live by the user. Node.js installed on the user's Mac; `npx vitest run` (121 tests) and `npx eslint .` passed on the full repo after T9.
- T10 built: every search with results and every video played is recorded (`addSearch`, `addWatched`); the search view shows up to 8 recent-search chips and 8 recently-watched chips (each group has a Clear button that wipes that whole list); the last search and its results are saved (`saveLastSearch`, `loadLastSearch`, max 150 results) and restored into the watch-view sidebar after a reload, without a new API call. Back/Forward does not reshuffle history (only picking a video or loading a `?yt=` page records it). 35 history tests pass and lint is clean; headless browser run, 25 checks (chips, dedupe, cap 8, Clear, reload, new tab, fresh profile, blocked storage, 375 px). Live check by the user pending.
- T11 built: the `History` button in the top bar opens a frosted drawer (full-screen sheet under 640 px) built on the native `<dialog>`: `Watched` and `Searches` tabs (Left/Right/Home/End switch tabs), newest first, "Today" / "Yesterday" / "Nov 27" labels, click an item to play or re-run it (the menu closes), per-item remove (×) that keeps the keyboard in place, and `Clear all` with a Yes/Cancel question that wipes both lists and the saved last search. Esc backs out of the question first and then closes; Tab loops inside; focus returns to the button. New `src/history-menu.js` (with the pure `dayLabel` helper), 6 new tests in `tests/history-menu.test.js`; 41 tests and lint pass on the changed files; headless browser run, 47 checks (desktop drawer, phone sheet, keyboard, focus loop, remove, clear all, reload, fresh profile, blocked storage). Live check by the user pending.
- T11 follow-up (user request): Watched rows in the History menu show a small thumbnail (saved thumbnail, else `i.ytimg.com/vi/<id>/mqdefault.jpg`; lazy, no referrer, no API quota). 54 headless browser checks pass; lint clean.
- SPEC.md and plan.md brought in sync with T1 to T11 (project structure, Extras, decisions log, task ticks). They are updated together with this file after every task.
- T10 and T11 confirmed live by the user; the recent chips stay as they are next to the History menu.
- T12 built: a `Copy link` button (secondary pill with a copy icon) beside `Open on YouTube` copies `https://<site>/?yt=ID&q=<sidebar search>` (only `yt` when there is no search or it is over 100 characters); the label reads `Copied` for 2 seconds and is announced to screen readers; if the clipboard is refused or missing, a prompt shows the link. Opening a link with `q` fills the search bar and re-runs the search through the cached proxy (skipped when the same search is already saved here); `?q=` alone runs the search in the search view; too-long or blank `q` is ignored. New `src/share.js`, 12 new tests in `tests/share.test.js`; 53 unit tests in my scratch copy and lint pass; headless browser runs: 25 new checks (copy, fresh-browser friend, no extra request, errors, prompt fallback, 375 and 320 px) plus the 25 and 54 earlier checks still pass. Live check by the user pending.
- T12 confirmed live by the user.
- T13 built: solid fallbacks for `prefers-reduced-transparency`, all motion off under `prefers-reduced-motion`, Windows high-contrast line colour; a real focus ring on the search bar; bigger tap areas on small text buttons and the footer link; a hidden `h1`, meta description, inline SVG favicon, `modulepreload` hints; the footer from SPEC layout item 5 (it had no task, so it was added here); `vercel.json` caches fonts for 30 days. Checked in my sandbox: Lighthouse mobile (simulated) Performance 94 to 100, Accessibility 100, Best Practices 100, SEO 100 over several runs, 84 KiB transferred with the real fonts; axe-core clean on all 16 page states (desktop and phone); every text and focus-ring colour passes its contrast ratio, including the History panel over a white page; Tab reaches every control with a visible focus indicator in each state; 20 new headless browser checks pass and the earlier 25, 54 and 25 still pass; the new layout matches the old one at three widths. The real Lighthouse run on the live site and a screen-reader spot check are still pending.
- T13b built (watch view layout update): moved `#bar` into `.topbar` when `data-view="watch"` (centered via CSS Grid at ≥ 768 px, wrapped to a second row on narrower screens, moved back into `.page` on search view), widened `body[data-view="watch"] .page` to `1440px` with `.watch { margin-top: 0; }` and `.sidebar { top: 84px; max-height: calc(100vh - 108px); }`, and upgraded `.strip` into an auto-sizing `24px`-radius card with `#video-title` (Bebas Neue uppercase via `textContent` from `feed.all` / watched history, hidden when unknown) above `.strip-actions`. `node --check src/app.js` passed; `npx vitest run`, `npx eslint .`, and live desktop/mobile visual + keyboard checks are still pending (the uploaded `node_modules` had macOS-only native binaries).
- T13c planned (video description): architecture and caching decisions settled (0-quota `search.list` snippet in `normalizeItems`/`feed.all`/`saveLastSearch`; dedicated `GET /api/video?id=` via `api/video.js` + `lib/video-core.js` calling `videos.list` with `s-maxage=3600`; `"Load description"` on-click for raw `?yt=ID`/pasted links so page load stays 0-quota and fills `#video-title` too; `textContent` + `white-space: pre-wrap`; in-memory `Map` session cache for full descriptions). UI placement and styling are waiting on the user's Figma design.
- Next: run `npx vitest run` and `npx eslint .` locally for T13b, wait for the user's Figma design for T13c UI placement (backend `api/video.js` + `lib/video-core.js` + `search-core.js` snippet forwarding can be built anytime), verify live (plus Lighthouse and `x-vercel-cache` from T5), then T14 (README, final checklist, production deploy).

---

## Phase 1: Foundation

## Task 1: Scaffold, design tokens, self-hosted fonts
**Description:** Create the repo structure, the dark theme CSS variables from the spec, and self-hosted Bebas Neue and Inter (woff2). Page shows the `DIBUS` wordmark in the frosted top bar on the espresso background.
**Acceptance criteria:**
- [x] `index.html`, `style.css`, `src/app.js`, `fonts/`, `package.json` (vitest, eslint), `.gitignore` (includes `.env.local`, `node_modules`) exist
- [x] All color tokens from SPEC.md are CSS variables; no third-party font or script requests in the Network tab
- [x] Top bar uses the frosted glass recipe with a solid fallback
**Verification:**
- [x] `npx vitest run` runs (even with 0 tests) and `npx eslint .` is clean
- [x] Manual: page loads on desktop and a 375 px viewport, fonts render correctly
**Dependencies:** None
**Files likely touched:** `index.html`, `style.css`, `src/app.js`, `package.json`, `.gitignore`
**Estimated scope:** Medium

## Task 2: Deploy the empty skeleton to Vercel
**Description:** Connect the GitHub repo to Vercel (Framework Preset: Other, no build command) and publish the skeleton, so hosting and server functions are proven before features are built. Originally planned for Cloudflare Pages; moved to Vercel because the user cannot use Cloudflare.
**Acceptance criteria:**
- [x] Site is reachable on a `*.vercel.app` URL showing the Dibus skeleton
- [x] A trivial `api/ping.js` returns `ok` on the deployed URL (removed in T5)
**Verification:**
- [x] Manual: open the live URL on a phone; `/api/ping` returns `ok`
**Dependencies:** Task 1
**Files likely touched:** `api/ping.js`, `.vercelignore`, `package.json`
**Estimated scope:** Small

## Task 3: Paste a link or ID and play it (`?yt=` supported)
**Description:** Implement `parseVideoId` and `classifyInput` (video vs search query), the nocookie player in the rounded 16:9 container, URL updating with `pushState`, loading from `?yt=` on page load, and the embed-error fallback with an "Open on YouTube" pill button.
**Acceptance criteria:**
- [x] watch, `m.youtube`, `youtu.be`, Shorts, Live, embed links, and bare 11-char IDs all resolve to the right ID; invalid input returns null
- [x] `/?yt=<link or ID>` loads the video on page load; pasting in the bar plays it and updates the URL without reload
- [ ] A video that can't be embedded shows the error message and the Open on YouTube link
**Verification:**
- [x] `npx vitest run` passes (parser cases incl. extra params like `&t=30s`, `?si=`, trailing slashes, uppercase host)
- [ ] Manual: test each link type, a bad link, and a known non-embeddable video
**Dependencies:** Task 1
**Files likely touched:** `src/parse.js`, `tests/parse.test.js`, `src/app.js`, `index.html`, `style.css`
**Estimated scope:** Medium

### Checkpoint: Foundation
- [ ] Tests pass, lint clean, live URL plays a pasted link
- [ ] Review with human before proceeding

---

## Phase 2: Search and watch view

## Task 4: Create the Google API key and store it as a secret (guided)
**Description:** Write `docs/GOOGLE_API_KEY.md` and walk the user through it: create a Google Cloud project, enable YouTube Data API v3, create an API key, restrict it to that API, then store it in Vercel (Project Settings → Environment Variables → `YOUTUBE_API_KEY`). Current Console steps are checked via web search when this task starts.
**Acceptance criteria:**
- [x] Key restricted to YouTube Data API v3 only
- [x] Secret set on the Vercel project as an environment variable; no key file is committed (`.env*` is git-ignored)
- [x] The key is never pasted into chat, code, or committed files
**Verification:**
- [x] Manual: `git status` shows no key; a test `curl` through the function (after T5) returns results
**Dependencies:** Task 2
**Files likely touched:** `docs/GOOGLE_API_KEY.md`
**Estimated scope:** Small (mostly user actions)

## Task 5: Search proxy function with caching
**Description:** Implement `GET /api/search?q=` as a Vercel Function: validate the query (non-empty, max 100 chars), call `search.list` (`type=video`; first built with `maxResults=12`, raised to 50 in T6b), normalize to `{id, title, channel, thumbnail, publishedAt}`, set `Cache-Control: s-maxage` headers, and map errors (quota exceeded, upstream failure) to clear JSON errors. Search logic lives in `lib/search-core.js` (outside `api/`, because every file in `api/` becomes its own function) and `api/search.js` is a thin handler. Includes a spike to confirm Vercel's CDN caches repeat queries on the deployed URL.
**Acceptance criteria:**
- [x] Valid query returns normalized results (12 when first built, 50 since T6b); empty or too-long query returns 400
- [x] Quota-exceeded upstream response returns a distinct error code the UI can recognize
- [ ] Repeat of the same query within an hour is served from cache (verified on the deployed URL), or the fallback from the plan is applied (pending: user to check `x-vercel-cache`)
- [x] Response and source contain no API key
**Verification:**
- [x] `npx vitest run` passes (mocked fetch: success, 403 quota, 500, bad input, missing fields)
- [x] `ping.js` removed; live endpoint returns real results (user confirmed)
- [ ] Manual: call the live endpoint twice and confirm the second is a cache hit
**Dependencies:** Tasks 2, 4
**Files likely touched:** `api/search.js`, `lib/search-core.js`, `tests/search-core.test.js`, `api/ping.js` (delete)
**Estimated scope:** Medium

## Task 6: Search UI: results grid
**Description:** Make the single search bar route input through `classifyInput`: links and IDs play, anything else searches. Show the `RESULTS` grid (1 to 4 columns) with loading, empty and error states, including the "Search limit reached for today, paste a link instead" message. Clicking a card plays it.
**Acceptance criteria:**
- [x] Typing a query and pressing Enter shows up to 12 cards; clicking one plays it
- [x] Pasting a link in the same bar plays it instead of searching
- [x] Loading, "Nothing found", network error and quota messages are styled per the spec
- [x] All API text is rendered with `textContent` (no `innerHTML`)
**Verification:**
- [x] `npx vitest run` passes (`search.js` client normalization and error mapping)
- [x] Manual: search on desktop, tap a card, link and search both work (user confirmed live)
**Dependencies:** Tasks 3, 5
**Files likely touched:** `src/search.js`, `tests/search.test.js`, `src/app.js`, `index.html`, `style.css`
**Estimated scope:** Medium

## Task 6b: More results: reveal on scroll and Load more
**Description:** Change the server to fetch 50 results per search and accept an optional `pageToken`, returning `nextPageToken` when YouTube has more. On the page, show the first 12 cards, reveal the next 12 from loaded data as the user scrolls near the bottom, and show a `Load more` button once everything loaded is visible and a next page exists. Cap at 150 results per search.
**Acceptance criteria:**
- [x] `/api/search` requests `maxResults=50`, accepts an optional `pageToken` (validated: letters, digits, `-` and `_`, up to 100 characters), and returns `nextPageToken` (or `null`); a bad token returns 400; the key still never appears in responses
- [x] The grid shows 12 cards first; scrolling near the bottom reveals 12 more with no network request; browsers without `IntersectionObserver` show all loaded results at once
- [x] `Load more` appears only when all loaded results are visible and a next page exists and fewer than 150 are loaded; pressing it fetches the next page, appends results without duplicates, and reveals 12 at a time
- [x] A failed `Load more` shows a message next to the button, keeps existing results, and can be retried
- [x] The end of results shows "End of results" (no more pages) or "That's all for now. Try a more specific search." (cap reached)
- [x] A new search replaces the previous list and resets the reveal count and page token
**Verification:**
- [x] `npx vitest run` passes (pageToken validation, `nextPageToken` pass-through, reveal-in-batches helper, merge-without-duplicates helper, client passes `pageToken`)
- [ ] Manual: search a broad term, scroll to reveal batches, press `Load more` once, confirm the quota use is 200 units for that search in the Google Cloud quota page
**Dependencies:** Task 6
**Files likely touched:** `lib/search-core.js`, `api/search.js`, `src/search.js`, `src/app.js`, `style.css`, `tests/search-core.test.js`, `tests/search-handler.test.js`, `tests/search.test.js`
**Estimated scope:** Medium

## Task 7: Watch view with right-hand results sidebar
**Description:** When a result is clicked, switch to the watch view: player and frosted control strip on the left, scrollable sidebar `RESULTS FOR "<query>"` on the right (stacked below on screens under 1024 px) listing the same results as compact rows. The playing row gets the lime accent line. Clicking a row swaps the video, keeps the list and scroll position, and updates the URL. Plain `?yt=ID` with no prior search shows "Search to fill this list".
**Acceptance criteria:**
- [x] Sidebar uses the already fetched results (no extra network call; checked by counting requests in a headless run, still to confirm in the Network tab live)
- [x] Clicking a sidebar row changes the video without losing the list or scroll position
- [x] Layout switches correctly at the 1024 px breakpoint; empty-sidebar state shows for plain links
**Verification:**
- [x] `npx vitest run` passes (`tests/view.test.js`: sidebar heading text)
- [ ] Manual: desktop two-column, phone stacked, rapid row clicking, browser back button returns to the search view
**Dependencies:** Task 6b
**Files likely touched:** `src/app.js`, `src/view.js`, `tests/view.test.js`, `index.html`, `style.css`
**Estimated scope:** Medium
**Decisions made while building (already folded into the SPEC.md decisions log):**
- The grid is hidden while a video plays; Back returns to the grid at the same scroll position.
- The sidebar lists every loaded result (it grows when `Load more` is pressed in the grid), not only the 12 shown.
- Every video picked (from the grid, the sidebar or a pasted link) adds a browser-history entry, so Back steps through the videos in order and reaches the search view after the first one (user's choice).
- A search made while watching refills the sidebar and the video keeps playing.
- The page is wider in the watch view (up to 1320 px) so the player is not cramped next to the sidebar.

### Checkpoint: Core flow
- [ ] Search, click, watch with sidebar works on the live URL and on a phone
- [ ] View-source and Network responses contain no API key
- [ ] Review with human before proceeding

---

## Phase 3: History and extras

## Task 8: Clear (×) button and `/` shortcut
**Description:** Add the (×) button to the search bar (visible only when it has text) and a global `/` key that focuses the bar unless the user is already typing in an input.
**Acceptance criteria:**
- [x] (×) clears the text and refocuses the input
- [x] `/` focuses the bar and does not insert a "/" character; ignored inside inputs
**Verification:**
- [ ] Manual: both behaviors on desktop; (×) on a phone (headless browser check passed; live check pending)
**Dependencies:** Task 6
**Files likely touched:** `src/app.js`, `index.html`, `style.css`
**Estimated scope:** Small

## Task 9: History store (pure logic + tests)
**Description:** Create `storage.js` (safe localStorage wrapper) and `history.js` with `addWatched`, `addSearch`, `list`, `remove`, `clear`. Newest first, duplicates move to the top, capped at 200 per type, survives corrupted or missing storage.
**Acceptance criteria:**
- [x] Add, dedupe, cap at 200, remove one, clear all behave as specified
- [x] Corrupt JSON or throwing storage does not crash; functions return empty lists
**Verification:**
- [x] `npx vitest run` passes (including simulated storage failure and cap overflow)
**Dependencies:** Task 1
**Files likely touched:** `src/storage.js`, `src/history.js`, `tests/history.test.js`
**Estimated scope:** Small

## Task 10: Recent chips and last-search persistence
**Description:** Record every watched video and search via the history store. Show the last 8 searches and last 8 watched videos as chips on the search view. Save the latest results and query so the watch-view sidebar survives a reload.
**Acceptance criteria:**
- [x] Chips appear after use, persist across reloads, and clicking one runs or plays it
- [x] Reloading the watch view still shows the sidebar from the last search
**Verification:**
- [x] Manual: search, watch, reload, close and reopen the tab; confirm chips and sidebar remain (confirmed live by the user)
**Dependencies:** Tasks 7, 9
**Files likely touched:** `src/app.js`, `src/history.js`, `index.html`, `style.css`
**Estimated scope:** Small
**Decisions made while building (already folded into the SPEC.md decisions log):**
- Chips are text only and appear on the search view, not while a video plays.
- Each group's `Clear` wipes that whole list with no confirmation (a default; easy to change).
- A search is recorded only when it returns results; a video is recorded when picked or when a `?yt=` page first loads, not on Back/Forward.
- The last search (up to 150 results) is restored into the sidebar only; the grid is not restored.

## Task 11: History menu (drawer / sheet)
**Description:** Add the `History` button in the top bar. It opens a frosted panel (right drawer on desktop, full-screen sheet on phones) with `Watched` and `Searches` tabs, relative times, per-item remove (×) and a `Clear all` pill button with a confirmation step.
**Acceptance criteria:**
- [x] Both tabs list items newest first; clicking an item plays or re-runs it and closes the panel
- [x] Remove one and Clear all (with confirm) work and persist after reload
- [x] Panel is keyboard accessible: focus trap, Esc closes, focus returns to the button
**Verification:**
- [x] `npx vitest run` passes (`tests/history-menu.test.js`: date labels)
- [x] Manual: desktop and phone, keyboard-only pass, clear then reload (confirmed live by the user)
**Dependencies:** Tasks 9, 10
**Files likely touched:** `src/history-menu.js`, `src/app.js`, `index.html`, `style.css`, `tests/history-menu.test.js`
**Estimated scope:** Medium
**Decisions made while building (already folded into the SPEC.md decisions log):**
- Built on the native `<dialog>` element; the History button is hidden in browsers without it.
- `Clear all` wipes both lists and the saved last search (Claude's reading of "clear it all"), after a Yes/Cancel question.
- Dates read "Today", "Yesterday", "Nov 27", and "Nov 27, 2025" for earlier years.
- Watched rows show a small thumbnail (user request); Searches rows are text only.
- The panel uses a darker glass tint than other surfaces so text stays readable over thumbnails.
- Opening the menu does not add a browser-history entry, so Back keeps stepping through videos.

## Task 12: Copy link with the search included
**Description:** The Copy link button in the control strip copies `?yt=ID&q=<last query>`. On load, if `q` is present, run that search through the cached proxy to fill the sidebar.
**Acceptance criteria:**
- [x] Copied link includes `q` when a search exists, and only `yt` otherwise
- [x] Opening the link in a fresh browser profile shows the video and the matching sidebar
- [x] `q` is validated (max 100 chars) before use
**Verification:**
- [x] `npx vitest run` passes (link build and parse helpers)
- [ ] Manual: open a copied link in a private window (headless browser check passed; live check pending)
**Dependencies:** Task 7
**Files likely touched:** `src/share.js`, `tests/share.test.js`, `src/app.js`, `index.html`, `style.css`
**Estimated scope:** Small
**Decisions made while building (already folded into the SPEC.md decisions log):**
- The button copies the full address from the page's own origin; `q` is the search whose results fill the sidebar.
- A shared `q` is lower-cased and space-collapsed, like the page's own searches, so it shares cache entries.
- Opening a shared link records that search in the visitor's history and fills the search bar.
- If the same search is already saved in this browser, it is restored with no new request.
- A plain `?q=words` address (no video) runs the search in the search view.
- If the clipboard is refused, a prompt shows the link so it can be copied by hand.

### Checkpoint: Features complete
- [ ] History, chips, sidebar persistence and shared links work after reload and in a fresh profile
- [ ] Review with human before proceeding

---

## Phase 4: Polish and launch

## Task 13: Frosted glass fallbacks, accessibility and performance pass
**Description:** Add `@supports` and `prefers-reduced-transparency` fallbacks, `prefers-reduced-motion` handling, visible focus rings, ARIA labels on icon buttons, and verify contrast on glass surfaces. Run Lighthouse on mobile.
**Acceptance criteria:**
- [ ] Lighthouse mobile Performance and Accessibility are 90 or higher (sandbox runs: Performance 94 to 100, Accessibility 100; the live-site run is pending)
- [x] Text on glass meets 4.5:1 contrast; every control reachable and operable by keyboard
- [x] Page weight before the first video is under 150 KB including fonts (84 KiB transferred in the sandbox with the real fonts)
**Verification:**
- [ ] Lighthouse report saved; manual keyboard and screen-reader spot check (keyboard walk and axe-core done in the sandbox; the live Lighthouse run and a screen-reader check are pending)
**Dependencies:** Tasks 8, 11, 12
**Files likely touched:** `style.css`, `index.html`, `vercel.json`
**Estimated scope:** Medium
**Decisions made while building (already folded into the SPEC.md decisions log):**
- The footer (SPEC layout item 5) had no task, so it was built here: "Dibus. Not affiliated with YouTube." plus a YouTube Terms of Service link.
- The page uses a flex column so the footer sits at the bottom of short pages; the layout was compared with the old one at three widths and matched.
- Fonts are cached for 30 days through a new `vercel.json`; nothing else is cached differently.
- A Content-Security-Policy header was left out on purpose (risky to add without testing against the YouTube embed).
- The video frame's own focus markers come from the YouTube player; the page cannot draw a ring around it.

## Task 13b: Watch view layout update (topbar search, wider player, title + action card)
**Description:** Move the search bar into the center of `.topbar` during watch view, widen the watch container to `1440px` with `0` top margin on `.watch`, and upgrade `.strip` into an auto-sizing Video Title + Actions card (`#video-title` in Bebas Neue uppercase above `.strip-actions`).
**Acceptance criteria:**
- [x] Single `#bar` moves into `.topbar` on `data-view="watch"` (centered at ≥ 768 px, wrapped below on < 768 px) and back to `.page` on `data-view="search"`; `/` shortcut and `(×)` clear keep working
- [x] `.strip` displays `#video-title` via `textContent` when known from `feed.all` or watched history (including after `showFeed` on shared `?yt=&q=` links) and hides it when unknown
- [x] `body[data-view="watch"] .page` is `1440px` with `.sidebar` sticky clearance updated (`top: 84px`)
**Verification:**
- [x] `node --check src/app.js` passes
- [ ] `npx vitest run` and `npx eslint .` pass locally
- [ ] Manual: check desktop and phone watch view (topbar centering, long wrapping title, unknown pasted link, Back to search view)
**Dependencies:** Task 13
**Files likely touched:** `index.html`, `src/app.js`, `style.css`
**Estimated scope:** Small

## Task 13c: Video description (0-quota snippet + on-demand full description)
**Description:** Forward the truncated `snippet.description` (~160 chars) from `search.list` at 0 extra quota, and add a dedicated `GET /api/video?id=<ID>` endpoint (`api/video.js` + `lib/video-core.js`) calling `videos.list` (`part=snippet`, 1 quota unit) with edge caching when the user requests the full description.
**Settled decisions:**
- **Backend:** Dedicated `GET /api/video?id=<11-char ID>` (`api/video.js` + `lib/video-core.js`) with `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`. Validate `id` with `^[A-Za-z0-9_-]{11}$`, map errors (`quota_exceeded` / `upstream_error` / `bad_video_id`), never leak API key.
- **0-quota preview:** Forward `description: decodeEntities(snippet.description).trim()` in `lib/search-core.js` `normalizeItems()`. Keep it in `feed.all` and `saveLastSearch` (`localStorage`).
- **Raw pasted links / `?yt=ID`:** Keep page load at 0 extra quota; show a `"Load description"` button that calls `/api/video` only on click (and also populates `#video-title` if it was hidden).
- **Rendering & caching:** Render with `textContent` and `white-space: pre-wrap` (no `innerHTML`, no linkifying URLs/timestamps in V1). Cache fetched full descriptions in an in-memory `Map` for the current session only (do not persist full text to `localStorage`).
- **UI placement (BLOCKED on user):** User will design the description block and `"Show more"` / `"Show less"` toggle in Figma first before UI wiring.
**Acceptance criteria:**
- [ ] `lib/search-core.js` forwards truncated `snippet.description` (0 extra quota)
- [ ] `GET /api/video?id=` validates video ID, calls `videos.list` (`part=snippet`), returns `{ id, title, channel, description }` with `s-maxage=3600`, and passes unit tests with mocked `fetch`
- [ ] In-memory `Map` caches full descriptions per session; `localStorage` only stores the short snippet
- [ ] UI matches the user's upcoming Figma design, renders via `textContent` + `white-space: pre-wrap`, and supports `"Load description"` on raw `?yt=ID` links (filling `#video-title` too)
**Verification:**
- [ ] `npx vitest run` passes (including `tests/video-core.test.js` and updated `tests/search-core.test.js`)
- [ ] `npx eslint .` passes
- [ ] Manual: search result shows truncated snippet, `"Show more"` fetches full text once (cached on repeat), raw `?yt=ID` stays 0-quota until `"Load description"` is clicked
**Dependencies:** Task 13b, user's Figma design for UI placement
**Files likely touched:** `lib/search-core.js`, `lib/video-core.js`, `api/video.js`, `src/video.js`, `src/app.js`, `index.html`, `style.css`, `tests/search-core.test.js`, `tests/video-core.test.js`
**Estimated scope:** Medium

## Task 14: README, final manual checklist, production deploy
**Description:** Write `README.md` (setup, local dev, deploy, key rotation, privacy notes: history stays in the browser, queries pass through the proxy to YouTube's API, embeds still contact YouTube), run the manual checklist from SPEC.md, and deploy.
**Acceptance criteria:**
- [ ] A new person can set up and deploy from the README alone
- [ ] Every item in SPEC.md Success Criteria is checked off
**Verification:**
- [ ] Full manual checklist on desktop and phone against the production URL
**Dependencies:** Task 13
**Files likely touched:** `README.md`
**Estimated scope:** Small

### Checkpoint: Complete
- [ ] All acceptance criteria met; link ready to share with friends
