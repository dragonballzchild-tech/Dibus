# Dibus V1: Task List

Spec: `SPEC.md` | Plan: `plan.md` (the spec, plan and this task list all live in the `ReadMeForAI` folder and are kept in sync after every task)
Commands: tests `npx vitest run`, local static preview `python3 -m http.server 8000`, lint `npx eslint .`, deploy by pushing to GitHub (Vercel deploys automatically). The server functions are tested on the deployed Vercel URL (https://dibusian.vercel.app).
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
- T12 built: a `Copy link` button (secondary pill with a copy icon) beside `Open on YouTube` copies `https://<site>/?yt=ID&q=<sidebar search>` (only `yt` when there is no search or it is over 100 characters); the label reads `Copied` for 2 seconds and is announced to screen readers; if the clipboard is refused or missing, a prompt shows the link. Opening a link with `q` fills the search bar and re-runs the search through the cached proxy (skipped when the same search is already saved here); `?q=` alone runs the search in the search view; too-long or blank `q` is ignored. New `src/share.js`, 12 new tests in `tests/share.test.js`; 53 unit tests in my scratch copy and lint pass; headless browser runs: 25 new checks (copy, fresh-browser friend, no extra request, errors, prompt fallback, 375 and 320 px) plus the 25 and 54 earlier checks still pass.
- T12 confirmed live by the user.
- T13 built: solid fallbacks for `prefers-reduced-transparency`, all motion off under `prefers-reduced-motion`, Windows high-contrast line colour; a real focus ring on the search bar; bigger tap areas on small text buttons and the footer link; a hidden `h1`, meta description, inline SVG favicon, `modulepreload` hints; the footer from SPEC layout item 5 (it had no task, so it was added here); `vercel.json` caches fonts for 30 days. Checked in my sandbox: Lighthouse mobile (simulated) Performance 94 to 100, Accessibility 100, Best Practices 100, SEO 100 over several runs, 84 KiB transferred with the real fonts; axe-core clean on all 16 page states (desktop and phone); every text and focus-ring colour passes its contrast ratio, including the History panel over a white page; Tab reaches every control with a visible focus indicator in each state; 20 new headless browser checks pass and the earlier 25, 54 and 25 still pass; the new layout matches the old one at three widths. The real Lighthouse run on the live site and a screen-reader spot check are still pending.
- T13b: the search bar now sits in the top bar while watching (centered at ≥ 768 px, a second row below that), the watch container is `1440px` and the player is bigger; these are live. The title was NOT placed beside the Copy link button as the Figma frame shows: the code still has `#video-title` above `.strip-actions`. That row layout is now T16. `node --check src/app.js` passed; `npx vitest run` and `npx eslint .` for T13b are still pending on the user's side.
- T13c: the backend was found already in the repo (`api/video.js`, `lib/video-core.js`, `src/video.js`, `description` forwarded by `lib/search-core.js` and saved by `src/history.js`, with `tests/video-core.test.js`, `tests/video-handler.test.js`, `tests/video.test.js`, `tests/description-fields.test.js`); this file had still listed it as planned. The description card UI was built from the user's Figma frame (node `8-151`): new `src/description.js` (own markup, follows the player frame, one call from `app.js`) plus a CSS block (`.description`, `.pill-ghost`) at the end of `style.css`. Verified in a scratch copy: 42 unit tests pass; 46 headless browser checks at 1000 and 375 px (Load description, Show more and Show less, no call before a click, one call per video, quota error and retry, empty description, a slow load for a video left behind, card hides when watching stops, no sideways overflow, card height equals its content, title strip grows when a long title wraps). The user has pushed the files; live check and the user's `npx vitest run` and `npx eslint .` are pending. The user dropped the channel name and icon idea.
- T13c follow-up (user request): a video with no description now shows "This video has no description." at once with no button. `lib/search-core.js` and `src/history.js` keep an empty description as an empty string (a missing field still means unknown), `descriptionView` has a new "empty" mode, and `src/description.js` shows the message without a click and without a spare gap under it; a pasted link still waits for `Load description` (0 quota on page load) and then shows the same message with no button. Verified in a scratch copy: 42 unit tests pass and 46 headless browser checks pass at 1000 and 375 px. Six files changed (see Task 13c). The user decided the card keeps opening expanded after a load, and the small top-bar wordmark stays in T17.
- Design round (user request): T15 sidebar videos about 2x bigger, T16 title on the same row as Copy link, T17 homepage with a big title above the search bar. All three are built (see below); T14 stays last and ends with a final verification and clutter audit of every file.
- T15 uses Option B and the T17 direction is approved for now (user); T17 also covers the page background (SPEC.md, Design, Page background). Next: the user copies the updated files, runs `npx vitest run` and `npx eslint .`, and checks T13c, T15, T16 and T17 live (desktop and phone, with the real fonts); then the design checkpoint and T14. Still open from before: live Lighthouse and `x-vercel-cache` from T5.
- T15 built (user said go): sidebar videos are vertical cards (`.row` is a column; the thumbnail is 320 px wide at 1024 px and up, 16:9; title 16 px, three lines at most; channel and relative date underneath; `createRow` in `src/app.js` now asks for a 320x180 image and adds the date). Below 1024 px `.sidebar-list` is a grid (`repeat(auto-fill, minmax(min(240px, 100%), 1fr))`); from 1024 px it is one column. Checked in a test page that uses the real `style.css` and the real `createRow` from `app.js` (not the full app), at 1440, 1280, 1024, 768 and 375 px: 56 checks pass (no sideways overflow, 16:9 thumbnails, three-line title clamp, one column at 1024 px and up with the 360 px sidebar, two columns at 768 px and one at 375 px, the list scrolls on its own, picking a row keeps the list scroll, lime line and `aria-current`). `npx vitest run`, `npx eslint .` and the live check are pending on the user's side. Files changed: `style.css`, `src/app.js`. Each card is about 300 px tall, so a laptop shows two to three videos at a time in the sidebar.
- T16 built (user said go): the title-and-actions card (`.strip`) is now one row: the title on the left (`flex: 1 1 0; min-width: 0`, so a long or unbroken title wraps and the card grows), the `Copy link` and `Open on YouTube` pills on the right (`.strip-actions` does not shrink and has `margin-left: auto`, so it stays on the right when the title is hidden for a pasted link), both vertically centred. Under 640 px the card is a column again (title above the buttons). CSS only: `style.css` is the only file changed (`index.html`, `app.js` and `description.js` untouched; the description card still follows `.strip`). Checked in a test page with the real `style.css` and the real markup from `index.html`, at 1440, 1280, 1024, 768, 640, 639 and 375 px with a short, a very long, an unbroken and no title: 168 checks pass (no sideways overflow, buttons stay on one line each, the card is exactly as tall as its content, title and buttons centred on one row at 640 px and up, title above the buttons below 640 px, buttons on the right with no title, the description card sits below without overlap). `npx vitest run`, `npx eslint .` and the live check are pending on the user's side.
- T16 follow-up (user request): the title sits ABOVE the buttons until the player column is wide enough. The one-row layout now applies only from 768 px up to 1023 px (player full width) and from 1180 px (player beside the 360 px sidebar); at 1024 to 1179 px and below 768 px the title is above the buttons. CSS only (`style.css`). Re-checked at 1440, 1280, 1180, 1179, 1100, 1024, 1023, 768, 767, 640 and 375 px with a short, a very long, an unbroken and no title: 244 checks pass.
- T17 built (user said go): a hero on the empty home view: large `DIBUS` title (the page's only `h1`; the old hidden one is gone and the accessible name keeps "a cookie-free YouTube watcher"), the tagline "Watch YouTube without the noise", then the search bar. It hides while a search is running, once results are on screen, and while a video plays, and comes back for zero results, a search error, or Back to an empty home. The page background is one fixed layer (`body::before`: two soft glows and a vignette, no image, no animation, `pointer-events: none`), glow strength capped so every pixel stays at or below about `#1a120c`, and half as strong in the watch view. The hero fades up on load (off under reduced motion). Files changed: `index.html`, `style.css`, `src/app.js` (a `hero` element, a `searching` flag and one line in `syncView`). Checked on the real `index.html`, `style.css` and `app.js` with small stand-in modules and a mocked search: 40 checks pass (one `h1`, title size follows the clamp at 1440, 1024, 768, 375 and 320 px with no sideways overflow, search bar below the hero, hero hides and returns as described above, reduced motion turns the animation off, background layer fixed and inert, brightest background pixel 25/17/12 on home and 20/13/9 in the watch view). The font in that run was a fallback, so look at the real Bebas Neue live. `npx vitest run`, `npx eslint .`, Lighthouse and axe-core on the live site are pending on the user's side.
- T17 film grain (user request: try it): `body::after` adds an extremely faint noise tile (inline SVG `feTurbulence` data URI, so no extra request or image file; opacity 0.03 (user's choice), coarser grain (`baseFrequency` .35, because .8 was too fine to see), noise scaled down; static, inert, no animation). To keep the page at or below about `#1a120c`, the glow strength was lowered a little (home 0.06, watch view 0.03). Re-checked: 40 checks pass; brightest background pixel 26/19/15 on home and 23/17/12 in the watch view, about 1 to 3 steps over the `#1a120c` target, which the user accepted by choosing 0.03. Only `style.css` changed. To switch the grain off, delete the `body::after` rule. Live look pending.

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
- [x] Manual: desktop two-column, phone stacked, rapid row clicking, browser back button returns to the search view (confirmed live by the user)
**Dependencies:** Task 6b
**Files likely touched:** `src/app.js`, `src/view.js`, `tests/view.test.js`, `index.html`, `style.css`
**Estimated scope:** Medium
**Decisions made while building (already folded into the SPEC.md decisions log):**
- The grid is hidden while a video plays; Back returns to the grid at the same scroll position.
- The sidebar lists every loaded result (it grows when `Load more` is pressed in the grid), not only the 12 shown.
- Every video picked (from the grid, the sidebar or a pasted link) adds a browser-history entry, so Back steps through the videos in order and reaches the search view after the first one (user's choice).
- A search made while watching refills the sidebar and the video keeps playing.
- The page is wider in the watch view (up to 1320 px then; 1440 px since T13b) so the player is not cramped next to the sidebar.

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
- [x] Manual: both behaviors on desktop; (×) on a phone (confirmed live by the user)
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
- [x] Manual: open a copied link in a private window (confirmed live by the user)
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

## Phase 4: Polish and description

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

## Task 13b: Watch view layout update (topbar search, wider player, title card)
**Description:** Move the search bar into the center of `.topbar` during watch view, widen the watch container to `1440px` with `0` top margin on `.watch`, and upgrade `.strip` into an auto-sizing card with `#video-title` (Bebas Neue uppercase). The search bar and the wider player are live. The title sits above the buttons in the code, not beside them as in the Figma frame; that part is now Task 16.
**Acceptance criteria:**
- [x] Single `#bar` moves into `.topbar` on `data-view="watch"` (centered at ≥ 768 px, wrapped below on < 768 px) and back to `.page` on `data-view="search"`; `/` shortcut and `(×)` clear keep working
- [x] `.strip` displays `#video-title` via `textContent` when known from `feed.all` or watched history (including after `showFeed` on shared `?yt=&q=` links) and hides it when unknown
- [x] `body[data-view="watch"] .page` is `1440px` with `.sidebar` sticky clearance updated (`top: 84px`)
**Verification:**
- [x] `node --check src/app.js` passes
- [ ] `npx vitest run` and `npx eslint .` pass locally (the user will run them)
- [ ] Manual: check desktop and phone watch view (topbar centering, long wrapping title, unknown pasted link, Back to search view)
**Dependencies:** Task 13
**Files likely touched:** `index.html`, `src/app.js`, `style.css`
**Estimated scope:** Small

## Task 13c: Video description (0-quota snippet + on-demand full description)
**Description:** Show the video's description under the title-and-actions card: the short `search.list` preview at no extra quota first, the full text on request through `GET /api/video?id=` (`videos.list`, 1 quota unit, edge-cached). The backend was already in the repo; this task added the card.
**Settled decisions:**
- **Backend (already built):** `api/video.js` + `lib/video-core.js` with `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`; `id` validated with `^[A-Za-z0-9_-]{11}$`; errors `quota_exceeded` / `upstream_error` / `bad_video_id` / `video_not_found`; the key never leaks. `videos.list` text is not entity-decoded.
- **0-quota preview:** `lib/search-core.js` forwards `description` (left out when empty); `src/history.js` saves it (300-character cap) so the sidebar keeps it after a reload.
- **Raw pasted links / `?yt=ID`:** page load stays at 0 extra quota; the card offers `Load description`, which calls `/api/video` on click and also fills `#video-title` when it was hidden.
- **Rendering and caching:** `textContent` plus `white-space: pre-wrap`, no `innerHTML`, no clickable links; full text kept in an in-memory `Map` for the tab only (100 at most).
- **No description (user):** when the search result already carries an empty description the card shows "This video has no description." at once, with no button and no request; `search.list` empty descriptions are kept as an empty string (a missing field still means unknown). On a pasted link it appears after `Load description`, with no button. After a load the card stays expanded (user: keep it).
- **UI (built from the Figma frame `8-151`):** `src/description.js` builds the card and follows the player frame; the CSS block (`.description`, `.pill-ghost`) goes at the end of `style.css`; `app.js` gets one import and one `createDescription(...)` call.
- **Dropped by the user:** channel name or icon under the player.
**Acceptance criteria:**
- [x] `lib/search-core.js` forwards the truncated `snippet.description` (0 extra quota)
- [x] `GET /api/video?id=` validates the id, calls `videos.list` (`part=snippet`), returns `{ id, title, channel, description }` with `s-maxage=3600`, and passes unit tests with mocked `fetch`
- [x] An in-memory `Map` caches full descriptions per session; `localStorage` only stores the short preview
- [ ] The card matches the Figma design, renders via `textContent` + `white-space: pre-wrap`, and supports `Load description` on raw `?yt=ID` links (live check pending)
**Verification:**
- [x] Unit tests for the video functions and the description fields pass in the scratch copy (42)
- [x] Headless browser checks of the card (46) pass at 1000 and 375 px
- [ ] `npx vitest run` and `npx eslint .` pass on the user's machine
- [ ] Manual (live): `/api/video?id=dQw4w9WgXcQ` returns title, channel and description (confirms plain text, no entity decoding); a search result shows its preview; `Show more` fetches the full text once and a repeat is instant; a raw `?yt=ID` link makes no `/api/video` call until `Load description` is clicked
**Dependencies:** Task 13b
**Files likely touched:** `src/description.js` (new), `style.css`, `src/app.js`, `lib/search-core.js`, `src/history.js`, `src/video.js`, `tests/description-fields.test.js`, `tests/video.test.js` (plus the backend files that already exist)
**Estimated scope:** Medium

### Checkpoint: Description
- [ ] The card works live on desktop and a phone; the user's tests and lint pass
- [ ] Review with human before the design refresh

---

## Phase 5: Design refresh (user request; build in this order, one at a time)

## Task 15: Sidebar videos about 2x bigger
**Description:** Make every video in the watch-view sidebar about twice as big so it is easy to recognise. Option B (chosen by the user): keep the 360 px sidebar, so the player stays large, and turn each item into a vertical card with a full-width thumbnail (320 px wide at 1024 px and up, well over the old 120 px), the title at 16 px (three lines at most), and the channel and relative date underneath. Below 1024 px the stacked list becomes a grid of cards (`repeat(auto-fill, minmax(240px, 1fr))`). Option A (horizontal rows, 240 px thumbnails, sidebar about 520 px wide) was the alternative and was not chosen.
**Acceptance criteria:**
- [x] The user picked Option B (vertical cards), and SPEC.md, plan.md and this file say so
- [x] Each sidebar item is about 2x its old size, with the now-playing lime line, focus ring and `aria-current` unchanged
- [x] The sidebar still sticks while the page scrolls and its list scrolls on its own; picking a row keeps the list and its scroll position (the sticky rule is unchanged old CSS; the list scroll and row pick were checked, page-scroll stickiness still to look at live)
**Verification:**
- [ ] `npx vitest run` and `npx eslint .` pass
- [x] Headless browser checks at 1440, 1280, 1024, 768 and 375 px: player width is acceptable, no sideways overflow, long titles clamp, rapid row clicking works, the playing row stays in view (run on a test page with the real `style.css` and `createRow`, 56 checks)
- [ ] Manual: desktop and phone, with a search of 50 or more results
**Dependencies:** Task 13c
**Files likely touched:** `style.css`, `src/app.js` (`createRow` thumbnail size and markup), `SPEC.md`, `plan.md`, `todo.md`
**Estimated scope:** Medium

## Task 16: Video title on the same row as the Copy link button
**Description:** Change the title-and-actions card under the player so the title is on the left and the `Copy link` and `Open on YouTube` pills are on the right of one row, centred vertically, as in the Figma frame `8-151`. The card keeps hugging its content: a long title wraps onto more lines and the card grows, and the buttons never shrink. The title sits above the buttons until the player column is wide enough (user follow-up): the row layout applies from 768 px to 1023 px and from 1180 px up. When the title is unknown (a pasted link) the buttons stay on the right.
**Acceptance criteria:**
- [x] From 1180 px (and from 768 to 1023 px) the title and both buttons share one row (the live comparison with Figma is still to do)
- [x] A long or unbroken title wraps without squeezing the buttons, and the card is exactly as tall as its content (no fixed height)
- [x] Below 768 px and from 1024 to 1179 px the title is above the buttons; with no known title the buttons sit on the right and nothing looks empty
**Verification:**
- [ ] `npx vitest run` and `npx eslint .` pass
- [x] Headless browser checks at 1440, 1024, 768 and 375 px with a short, a very long and an unbroken title, and with no title: card height equals its content (244 checks, also 1280, 1180, 1179, 1100, 1023, 767 and 640 px)
- [ ] Manual: desktop and phone; the description card below still lines up
**Dependencies:** Task 15
**Files likely touched:** `style.css` (and `index.html` only if the markup order needs a change)
**Estimated scope:** Small

## Task 17: Homepage hero (big title) and page background
**Description:** Replace the plain homepage with a hero: a large `DIBUS` title (Bebas Neue, uppercase, `clamp(72px, 14vw, 168px)`, wide letter-spacing) above the search bar, a one-line small-caps tagline ("Watch YouTube without the noise", text open to change) and a soft warm glow behind it made with CSS only. It shows only on the search view while no results are on screen and hides when results or a video appear. A gentle fade-up on load that is off under `prefers-reduced-motion`. The hero title becomes the page's only `h1` (the old visually hidden one is removed, and the accessible name keeps "a cookie-free YouTube watcher"). The user approved this direction for now. The task also adds the page background: a calm warm glow (two soft radial glows and a light vignette on one fixed, non-scrolling layer, half strength in the watch view, no animation, no image; plus a faint film grain, an inline SVG tile at opacity 0.03, which the user asked to try and kept), described in SPEC.md under Design (Page background).
**Acceptance criteria:**
- [x] The hero shows the large title above the search bar (direction approved by the user for now)
- [x] It hides once results or a video are on screen and comes back on the empty home view (for example after clearing history or opening `/`)
- [ ] No new image or font file (true); the page stays under 150 KB before the first video (to measure live); there is exactly one `h1` (checked)
- [x] The page background does not scroll or repaint (fixed layer), has no animation, stays darker than about `#1a120c`, and is half as strong in the watch view
**Verification:**
- [ ] `npx vitest run` and `npx eslint .` pass
- [ ] Lighthouse mobile Performance and Accessibility are 90 or higher; axe-core is clean on the home, results, watch and History states; contrast passes for the tagline and for text on every glass surface over the new background
- [x] Headless browser checks at 1440, 1024, 768, 375 and 320 px: the title never overflows or wraps badly, reduced-motion turns the animation off (40 checks; fallback font, so look at the real Bebas Neue live)
**Dependencies:** Task 16
**Files likely touched:** `index.html`, `style.css`, `src/app.js` (`syncView` shows or hides the hero)
**Estimated scope:** Medium

### Checkpoint: Design refresh
- [ ] Watch view and homepage checked at 1440, 1280, 1024, 768 and 375 px; all tests, lint and headless browser checks pass
- [ ] Review with human (compare with the Figma frames) before T14

---

## Phase 6: Launch (always the last task)

## Task 14: README, final manual checklist, production deploy, final audit
**Description:** Write `README.md` (setup, local dev, deploy, key rotation, privacy notes: history stays in the browser, queries pass through the proxy to YouTube's API, embeds still contact YouTube, and the Node version needed: Vitest 5 needs Node 22.12 or newer and ESLint 10 needs 20.19 or newer), run the manual checklist from SPEC.md, deploy, and finish with a final verification and clutter audit of every file.
**Acceptance criteria:**
- [ ] A new person can set up and deploy from the README alone
- [ ] Every item in SPEC.md Success Criteria is checked off
- [ ] The final audit (below) is done and its findings are fixed
**Verification:**
- [ ] Full manual checklist on desktop and phone against the production URL
- [ ] **Final audit, the very last step of the whole plan.** Run `npx vitest run` and `npx eslint .`, then open every file in the repo and look for clutter:
  - [ ] Unused code: functions, exports, variables and imports nothing uses (a search for each name), except exports that only tests use on purpose
  - [ ] Unused CSS: rules whose class is not in `index.html` or built in `src/*.js` (for example `.muted`) and rules declared twice (for example `.page`); checked with a headless browser run over every page state
  - [ ] Duplicated constants and helpers (for example the 100-character query limit in three files, the `fail` helper in two lib files): keep or share, and say which
  - [ ] Leftover or stray files: scratch files, test pages, unused fonts, files that `.vercelignore` should exclude; `git status` shows nothing unexpected
  - [ ] Out-of-date comments, docs and the three `ReadMeForAI` files agree with the code (task ticks, file lists, numbers)
  - [ ] Re-run Lighthouse, axe-core, the contrast check and a keyboard walk on the final build
**Dependencies:** Tasks 13, 13c, 15, 16, 17
**Files likely touched:** `README.md`, plus whatever the audit finds
**Estimated scope:** Medium

### Checkpoint: Complete
- [ ] All acceptance criteria met; no clutter left; link ready to share with friends
