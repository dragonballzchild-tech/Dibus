# Implementation Plan: Dibus (YouTube Watcher) V1

Source spec: `SPEC.md` (in the same folder, `ReadMeForAI`; read it for requirements, design tokens and boundaries, they are not repeated here).
Tasks tracked in: `todo.md` (full acceptance criteria and verification per task).

## Overview
Dibus is a static, dark, frosted-glass YouTube watcher hosted free on Vercel. A single search bar accepts links, IDs or queries. Queries go to a small Vercel Function that calls the official YouTube Data API with a server-side key and caches results. Playing a result opens a watch view with the player and a sidebar of that search's results. History, recent chips and the last search live only in the browser, and the History button in the top bar opens a menu of everything searched and watched. The design refresh (T15 to T17: bigger sidebar videos, the title beside the Copy link button where there is room, a big homepage title with a calm background) is built and waiting for live checks; T14 comes last and ends with a clutter audit of every file.

## Architecture Decisions
- **Vanilla JS ES modules, no build step.** Smallest page weight, zero tooling to break, deploys as plain files.
- **Pure logic in small modules** (`parse.js`, `history.js`, `search.js`, `video.js`) so Vitest can test them without a browser. DOM wiring stays thin in `app.js`, `history-menu.js` and `description.js`.
- **One proxy endpoint per kind of lookup** (`GET /api/search?q=` and `GET /api/video?id=`): each validates input, calls the YouTube API, returns a normalized result, caches at the edge. The key never reaches client code.
- **Deploy a skeleton first.** Hosting plus a server function is the main infrastructure risk, so it is exercised in Task 2 before features pile up.
- **Vertical slices.** Each task leaves the site working: play a link, then search, then watch view, then history.
- **Search results are the sidebar data.** The watch view reuses the already fetched list, so it costs no extra quota.
- **More results without burning quota:** one request fetches 50 results (same 100 units as 12). The page reveals 12 at a time on scroll from loaded data, and an explicit `Load more` button fetches the next page (capped at 150 results per search).
- **Result card data:** thumbnail, title, channel, relative published date. Duration is not in `search.list`, so it is left out of V1 (can be added later with `videos.list`, about 1 quota unit per call).
- **Browser storage via one wrapper** (`storage.js`), wrapped in try/catch so private mode or blocked storage degrades gracefully instead of crashing. Everything read back is re-checked.
- **History in two small layers:** `history.js` holds the watched and search lists (200 each) plus the saved last search; `history-menu.js` is the drawer UI. `app.js` records items and renders the chips.
- **History thumbnails cost no quota:** Watched rows load the saved thumbnail, or YouTube's standard image for the id, straight from YouTube's image servers; only API calls use the quota.
- **Share links are plain addresses** (`/?yt=ID&q=words`) built and read by `src/share.js`; opening one re-runs the search through the cached proxy, and skips it when the same search is already saved in the browser.
- **Load speed without a build step:** `modulepreload` hints flatten the script download chain, fonts are preloaded and cached for 30 days (`vercel.json`), and the favicon is an inline SVG so the browser makes no extra request.
- **History menu uses the native `<dialog>` element**, which gives the focus trap basics, Esc and focus return for free; a small Tab loop and an Esc-backs-out-of-confirm rule are added on top. The button is hidden in browsers without `<dialog>`.
- **Description card is self-contained.** `src/description.js` builds its own markup and watches the player frame, so `index.html` is untouched by it and `app.js` makes a single call. The 0-quota search preview shows first; the full text costs 1 unit and is fetched only on a click, then kept in memory for the tab.
- **Design refresh is almost all CSS.** The sidebar cards, the title row, the big homepage title, the page background and the film grain add no image files, no new fonts and no new scripts (the grain is an inline SVG inside the CSS). The only JavaScript is small: `app.js` shows or hides the hero with one line in `syncView` and a `searching` flag, so the page-weight and Lighthouse targets stay safe.
- **Page background is one fixed layer** (`body::before` for the glows and vignette, `body::after` for the grain), so it never scrolls or repaints. Glow strength is capped so the page stays at or below about `#1a120c`, and it is half as strong in the watch view.
- **One last audit.** The final step of the whole plan (inside T14) is a full verification run and a clutter check of every file, so nothing unused ships.

## Dependency Graph
```
T1 scaffold + tokens + fonts
 ├─ T2 deploy skeleton (Vercel)
 │    └─ T4 Google API key + secret (user action)
 │         └─ T5 search proxy function ──┐
 ├─ T3 input parsing + player (?yt=)      │
 │    └──────────────┬───────────────────┘
 │                   T6 search UI (results grid)
 │                    └─ T7 watch view + sidebar
 │                         ├─ T10 recent chips + last-search persistence ─┐
 │                         ├─ T12 copy link with q                        │
 │                         ├─ T13b watch layout ── T13c description ──────┤
 │                         │                          └─ T15 bigger sidebar videos
 │                         │                               └─ T16 title beside Copy link
 │                         │                                    └─ T17 homepage title ──┐
 ├─ T8 clear (×) + "/" shortcut (needs T6)                                              │
 └─ T9 history store (pure logic) ── T11 history menu ─────────────────────────────────┤
                                                      T13 polish + a11y ── T14 README, launch, final audit
```

## Task List

### Phase 1: Foundation
- [x] T1: Scaffold, design tokens, self-hosted fonts
- [x] T2: Deploy the empty skeleton to Vercel
- [ ] T3: Paste a link or ID and play it (`?yt=` supported). Built and unit-tested; live check of the embed-error message pending

### Checkpoint: Foundation
- [ ] `npx vitest run` passes; skeleton is live on a `*.vercel.app` URL; pasting a link plays a video there

### Phase 2: Search and watch view
- [x] T4: Create the Google API key and store it as a secret
- [x] T5: Search proxy function with caching (cache-hit header check still to confirm)
- [x] T6: Search UI: results grid
- [x] T6b: More results: reveal 12 at a time on scroll, plus a `Load more` button (confirmed live)
- [x] T7: Watch view with right-hand results sidebar (confirmed live)

### Checkpoint: Core flow
- [ ] Search "cars", click a result, player + sidebar appear, click another row, it swaps; works on the live URL and on a phone
- [ ] API key not visible in page source or network responses

### Phase 3: History and extras
- [x] T8: Clear (×) button and `/` shortcut (confirmed live)
- [x] T9: History store (pure logic + tests)
- [x] T10: Recent chips and last-search persistence (confirmed live)
- [x] T11: History menu (drawer / sheet) (confirmed live)
- [x] T12: Copy link with the search included (confirmed live)

### Checkpoint: Features complete
- [ ] History, chips, sidebar persistence and shared links all work after reload and in a fresh browser profile

### Phase 4: Polish and description
- [ ] T13: Frosted glass fallbacks, accessibility and performance pass (built and tested; real Lighthouse run on the live site pending)
- [ ] T13b: Watch view layout update. Search bar in the top bar and the `1440px` watch container are live; the title row moved to T16 (local `vitest`/`eslint` run pending)
- [ ] T13c: Video description. Backend found already in the repo; the card (`src/description.js` plus a CSS block and one `app.js` call) is built and pushed; live check pending

### Phase 5: Design refresh (user request, in this order)
- [ ] T15: Sidebar videos about 2x bigger (Option B: vertical cards in the 360 px sidebar). Built and checked in a headless browser; live check pending
- [ ] T16: Video title beside the Copy link and Open on YouTube buttons where the player column is wide enough (768 to 1023 px and from 1180 px), above them otherwise. Built and checked in a headless browser; live check pending
- [ ] T17: Homepage hero (a large DIBUS title above the search bar), a calm page background and a faint film grain (user: try it, set to 0.03). Built and checked in a headless browser; live check, Lighthouse and axe pending

### Checkpoint: Design refresh
- [ ] Watch view and homepage checked at 1440, 1280, 1024, 768 and 375 px; headless browser checks, `npx vitest run`, `npx eslint .` pass
- [ ] Review with the user (compare with the Figma frames) before T14

### Phase 6: Launch (always last)
- [ ] T14: README, final manual checklist, production deploy, and as the very last step a final verification and clutter audit of every file

### Checkpoint: Complete
- [ ] All SPEC.md success criteria met; no clutter left; shared with friends

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Repeat searches may not be cached as expected by Vercel's CDN | High: quota burns faster than planned | T5 sets `Cache-Control: s-maxage` and includes a spike to confirm repeat queries are cache hits on the deployed URL; fallback is a longer `s-maxage` plus the browser-side last-search store |
| Vercel Hobby is for personal, non-commercial use and pauses the account if free limits are exceeded | Low-Med | Site is shared with friends only; about 1M function calls per month are included, and cached hits are not counted as invocations |
| Free quota is about 100 uncached searches/day | Med | Search only on submit (no autocomplete), edge cache, sidebar reuses results, clear "limit reached" message that keeps paste-and-play working. `Load more` is an explicit button (each press costs 100 units) and loading stops at 150 results per search. Descriptions cost 1 unit each and only on a click |
| API key leaks into the repo or client code | High | Key only in Vercel environment variable; `.env.local` in `.gitignore` from T1; T5 and checkpoint verify it is absent from served files |
| Some videos block embedding | Med | T3 detects the failure and shows the "Open on YouTube" fallback |
| `backdrop-filter` is slow or unsupported on low-end phones | Low-Med | Limit glass to a few surfaces plus the History panel; solid fallback via `@supports` and `prefers-reduced-transparency` (done in T13) |
| Google Cloud setup is unfamiliar to the user | Med | T4 is a guided walkthrough in `docs/GOOGLE_API_KEY.md`, current Console steps verified by web search at that time |
| Terms of service: embeds must stay unmodified and link to YouTube | Med | Keep the standard embed, keep Open on YouTube link, no download or ad removal (already in SPEC.md Boundaries) |
| localStorage blocked or full | Low | `storage.js` try/catch; history features degrade silently (checked with blocked storage in a headless browser) |
| Very old browsers without `<dialog>` | Low | History button is hidden there; everything else still works |
| Bigger sidebar videos squeeze the player | Low | The user chose Option B: the sidebar keeps its 360 px width and items become vertical cards, so the player keeps its size; confirm the player width at 1440 and 1280 px |
| Longer sidebar cards make the list scroll a lot more (each card is about 300 px tall, so a laptop shows two to three at a time) | Low | The sidebar already scrolls on its own and keeps the playing video in view; check rapid clicking and scroll position; the thumbnail could be made a little smaller if it feels too long |
| A long title beside the buttons squeezes the buttons or breaks the row | Low-Med | Buttons never shrink; the title takes the leftover width and wraps; the title sits above the buttons wherever the player column is narrow (below 768 px and from 1024 to 1179 px); tested with very long and unbroken titles |
| A big homepage title hurts load time or Lighthouse | Low | CSS only (no image, no new font file); `clamp()` sizing; re-run Lighthouse and axe after T17 |
| The page background or grain distracts, hurts text contrast or slows low-end phones | Low-Med | Two soft glows and a light vignette on one fixed layer, no animation, at or below about `#1a120c` everywhere (the grain adds 1 to 3 steps, accepted by the user), half strength in the watch view; the grain is a static inline SVG tile at 3% and is removed by deleting one rule; re-run the contrast check, axe and Lighthouse after T17 |
| Two `DIBUS` titles (top bar and hero) read as repetition, and two `h1` headings hurt accessibility | Low | The hero title is the page's only `h1` (the old hidden one is removed); wordmark stays in the top bar for navigation (kept, the user's choice) |
| Hero stays hidden or flickers after a cancelled or failed search | Low | `searching` flag in `app.js`; checked: no flicker when searching from results, hero returns for zero results, errors and Back to an empty home |
| Final audit removes something still used | Med | Remove only after a search for every use, then run all tests, lint and the headless checks again |

## Parallelization
- T15, T16 and T17 all touched `style.css` (and T17 `index.html` and `app.js`), so they were built one after another, not at the same time.
- T14's README and docs can be written while the design checks are running, but the final audit must come after every other task.

## Open Questions
- None open. The T17 film grain was tried and kept (on at 0.03, coarse grain, user's choice).
