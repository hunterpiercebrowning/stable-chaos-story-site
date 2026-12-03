# 08 — Vision & Strategy Cutover Plan

Written 2026-12-03. Replaces the layered deck as the gated home page with the single-scroll
"Vision & Strategy" page in `prompts/Stable_Chaos_Vision_Strategy_Website.html`, keeping link
issuance, the gate, tracking, and the admin exactly as they are.

## 1. Decisions (Hunter, 2026-12-03)

| Question | Decision |
|---|---|
| Look | **Port as-is.** Light theme, system font, the source file's tiles and diagrams. Gate and admin keep their dark styling. |
| Old deck and REE demo | **Keep, moved under `/deck`.** New page is `/`. Deck and demo stay gated and reachable by URL; nothing on the new page links to them. |
| Copy | **Apply full house style** (§5). The source file's words are not shipped verbatim. |
| Mobile | **Allowed** on the new page. The deck keeps its desktop-only blocker. |
| Print / PDF button | **Dropped.** |

## 2. What does not change

- `functions/**`, `migrations/**`, `wrangler.toml`, D1, secrets, cookies. **Zero server changes.**
- Every issued link keeps working. `/i/<token>` still redirects to `/`, which is now the new page.
  The cutover is invisible to link holders except for the content.
- The event catalogue (`functions/_lib/events.ts`). No new event types.
- Admin screens, apart from learning the new section titles.

## 3. Design

### 3.1 Routing: two routers picked by path

`src/App.tsx` picks the router by URL:

- path is `/deck` or starts with `/deck/` → `<BrowserRouter basename="/deck">` rendering the
  **deck routes** (today's shell routes plus `/demo/ree-bioseparation`).
- anything else → root `<BrowserRouter>` rendering `/gate`, `/admin`, `/admin/*`, `/` (the new
  page), and `*` → `/`.

Why a basename instead of rewriting paths: the deck builds every URL from `layer.path` in
`content/layers.json` and parses `useLocation().pathname` in `useRoute`. Under a basename all of
that keeps working with **no edits to deck code or content**. Moving between the two surfaces is a
full page load, which is fine because nothing links between them.

Consequence: old deep links such as `/who/starling` now land on the new page. Their `/deck/...`
equivalents work. The root router must not import deck content to redirect them (that would pull
content into the public chunk).

### 3.2 The page: `src/vision/`

- `VisionPage.tsx` (+ per-section components if it reads better) and `vision.css`.
- Lazy-loaded from the routes file, so it is its own chunk.
- `vite.config.ts` `PRIVATE_MODULE` gains `vision`, so the chunk is emitted under
  `assets/private/` and served only behind the gate. **All copy lives in TS/TSX, never in CSS**
  (CSS chunks are emitted publicly, as the deck's already are).
- Global CSS is dark and non-scrolling (`body { overflow: hidden }`, `#root { height: 100% }`, a
  `* { margin: 0; padding: 0 }` reset). The page sets `data-surface="vision"` on `<html>` while
  mounted and removes it on unmount; `vision.css` uses that to restore document scrolling, a white
  background, `color-scheme: light`, and smooth scrolling. Every other rule is scoped under
  `.vision` so nothing leaks into the gate or admin. The source file's bare element selectors
  (`aside`, `nav a`, `section`, `h1`, `table`, `button`) must all be scoped, and the margins the
  global reset removes must be restated.
- The source has three stacked style blocks where later ones override earlier ones. Port the
  **computed result**, not the layers. Unused rules (`.question`, `.choices`, `textarea`, `.bar`,
  `#alignment`, `#status`, `.tools`, `table`, `.foundation`, `.principle`) are dropped.
- Logo: the base64 PNG embedded twice in the source is decoded once to
  `public/assets/logos/sc-logo-color.png` (`/assets/logos/` is already public).
- Nav: plain `<a href="#s01">` hash links. Active item from `useActiveSection()`.
- No print button. Responsive rules from the source are kept.

### 3.3 Tracking: sections are nodes

Contract file: `src/vision/sections.ts` (already written). The page is one layer, `vision`; each
section is a node, `vision-home`, `vision-s01` … `vision-s09`.

| When | Event | Fields |
|---|---|---|
| Page mounts | `layer_view` | `layerId: 'vision'` |
| A section becomes active | `node_focus` | `layerId: 'vision'`, `nodeId`, `via: 'scroll' \| 'nav'` |
| It stops being active, tab hides, or page unloads | `node_blur` | `layerId`, `nodeId`, `dwellMs` |
| Every 30 s while visible | `heartbeat` (existing) | current `layerId` / `nodeId` via `setContextGetter` |

Because these are the deck's event types, `/api/track`, the D1 schema, and the admin's
"top nodes" focus-count and dwell table work unchanged. Dwell must only accumulate while the tab
is visible, and a hidden tab must close the open section so a backgrounded tab does not bank hours.

`src/vision/useActiveSection.ts` measures the active section on scroll and feeds
`src/vision/sectionTracker.ts`, the pure state machine that emits these events.

### 3.4 Admin

`src/admin/format.ts` resolves titles through the deck data only. Add the vision catalogue as a
fallback so `nodeTitle('vision-s03')` → `03 · What We Believe`, `layerTitle('vision')` and
`nodeLayerTitle('vision-s03')` → `Vision & Strategy`. Deck ids keep resolving, so historical
timelines still read correctly.

## 4. Workstreams

Run A and B in parallel in the same tree on branch `vision-cutover`. Agents do not commit.

**A — the page.** Owns `src/vision/VisionPage.tsx`, `src/vision/vision.css`, any
`src/vision/sections/*` components, and `public/assets/logos/sc-logo-color.png`. Ports layout,
diagrams, and copy (house-styled per §5). Consumes `useActiveSection()` and `sections.ts`; edits
neither.

**B — wiring.** Owns `src/App.tsx`, `src/routes.tsx`, `vite.config.ts`,
`src/vision/useActiveSection.ts`, `src/admin/format.ts`, `src/lib/track.ts` if needed, and tests
(`src/vision/*.test.ts`, additions to `src/admin/admin.test.ts`). Also `README.md` route notes.

**C — independent verification** (after A and B). Fresh agent, given the source file and the
diff, not our conclusions: word-level copy diff against the source with every difference
justified by §5; build output check that the vision chunk is under `assets/private/` and no copy
is in a public file; local run with wrangler + seeded link to walk gate → `/` → `/deck` →
`/admin` and confirm events in local D1; headless screenshots at 1440 and 390 wide beside the
source file.

## 5. Copy house style (apply to all new copy)

- **No em dashes.** Colons, commas, periods.
- **Oxford comma** everywhere ("technology, science, engineering, and the global economy").
- **`&` only** in Title Case titles, headings, labels, and proper names ("Science & Engineering",
  "Business Systems & Services"), and in abbreviations like `R&D`. In sentence-case prose and
  sentence-case list lines use `and` ("Proprietary products and technologies", "Prototype and
  test").
- **"Growth Curve"**, never "Growth Curve Bio", in visible copy.
- **Taglines take no terminal period**: the hero "A collection that compounds" and its repeat
  under STABLE CHAOS in the model diagram. The closing sentence "That is what we mean by a
  collection that compounds." is a sentence and keeps its period.
- Sentence-case blurbs and body sentences end with a period. Fragment lists inside diagram tiles
  (one item per line) take none.
- Otherwise the words are the source's. No rewriting, trimming, or added copy.

## 6. Cutover steps

1. ✅ Staged REE demo work committed on `simple` (`6338f22`), tagged **`simple-v1`**, branch
   `vision-cutover` cut. Nothing pushed.
2. ✅ Built A + B, verified C, all four gates clean (§8).
3. ✅ Committed on `vision-cutover`. Nothing pushed.
4. **Hunter:** review locally (`npm run dev:api` + `npm run dev`, open a seeded `/i/<token>`).
5. **Hunter's go:** push `vision-cutover` to origin for a Pages preview deployment (preview D1, so
   no real links are touched) and walk it.
6. **Hunter's go:** fast-forward `simple` to `vision-cutover`, push `simple`, push tag
   `simple-v1`. Pages deploys production.
7. Verify live with `?cb=$RANDOM`: `/gate` renders, a real link opens the new page, `/deck` still
   opens the deck, `/admin` shows `Vision & Strategy` section events for the test session. Check
   content type and body, never status (Pages returns 200 for anything).
8. Append the dated deployment note to `03-progress.md` under `## Post-build — Deploy`.

**Rollback:** `git revert` the cutover commits on `simple` and push (no force push needed). The
server and the data are untouched by the cutover, so rollback is content-only and tracking keeps
recording throughout.

## 7. Known trade-offs

- The build keeps the deck's 19 MB of backgrounds and three.js. None of it loads on the new page.
- `opens` in admin still counts every page load.
- An investor on a phone can read the new page but still hits the blocker at `/deck`.
- Old root-level deck deep links resolve to the new page, not the deck.

## 8. Build log (2026-12-03)

Built by two parallel agents (page port; wiring) and checked by a third that was given the source
file and the diff, not the builders' conclusions. Gates at the end: typecheck, lint, 162 tests,
build, all clean.

**Changed after the plan was written**

- **Settle threshold.** A section counts as viewed only after it has been active for 0.8 s
  (`SETTLE_MS`). A sidebar click that smooth-scrolls past four sections records the destination
  only. `dwellMs` runs from the moment the section became active; the event's `ts` is up to 0.8 s
  late. A quick A → B → A return continues A as one visit.
- **Scroll measurement, not IntersectionObserver.** The source file's observer band (10% to 30%
  down the viewport) can never contain the short last section, so "09" was never highlighted and
  would never have been tracked; the reviewer caught it. The active section is now the last one
  whose top has passed 30% down the viewport, or the last section when the document is scrolled to
  the bottom. This also removes the source's stickiness after a small reverse scroll.
- **Hash on load.** The page is a lazy chunk, so `/#s05` used to land at the top. The hook now
  scrolls to the hash target on mount.
- **Tab title** is set to `Stable Chaos | Vision & Strategy` by the page while mounted, so the
  public gate keeps the generic title.

**Verified**

- Copy: DOM text of both pages diffed word by word. 62 differences, all explained by §5 or the
  removed Print button (49 Oxford commas, 7 `&` → `and`, 2 Growth Curve, 2 tagline periods).
- Layout: position, size, and computed style of all 397 elements compared at true 1440, 850, and
  390 px. Same document height at 1440; the only differences are text re-wraps from the copy edits
  and the missing Print button. No horizontal overflow at 390 or 320.
- Access: 27 distinctive phrases absent from every public file; the page and section chunks are
  under `assets/private/` and redirect to the gate without a cookie. The gate, admin, and deck CSS
  chunks are byte-identical to a build of `simple-v1`.
- Runtime (wrangler + local D1 + headless Chrome): gate redirect, link redemption, section events
  with correct pairing, dwell, `via`, heartbeat, hide and show; `/deck` navigation, node focus and
  the REE demo under the basename; admin timeline and top-sections table with titles, no raw ids.
- After the scroll fix: "09" activates at the bottom and by nav click at 1440×900, 390×844, and
  1920×1200; `/#s05` opens and reloads in place.

**Open, for Hunter**

- Two copy calls: the biology map group headings use "and" ("Health and everyday life"), being
  sentence case; "Operate, Improve & Develop" and "Shared Scientific, Engineering & Manufacturing
  Capabilities" keep `&` with no Oxford comma, matching deck copy.
- "Maintain greater organizational control over data, information, and its use." reads slightly
  oddly with the Oxford comma. Left as the rule dictates.
- Under `wrangler pages dev`, roughly one beacon in three sent on the 5 s flush interval returned
  500 from wrangler's proxy ("Network connection lost"), on the deck as well, so it predates this
  work and looks like a local dev-proxy artifact. **Check event completeness on the Pages preview
  before going live**, since beacons do not retry.
- `/` paints dark for a moment before the page chunk loads (`index.html` is dark for the gate).
- The focus ring on the light page is the app's green ring: visible, low contrast.
- Not tested: real Safari or iOS (Chrome with mobile emulation only), print layout.
- Local D1 holds test links ("Cutover test", "Review", "Review E2E", "Review E2E 2", "Fix verify").
