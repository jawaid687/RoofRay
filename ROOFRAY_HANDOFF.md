# RoofRay handoff

Read this first; it is self-contained. Development moves from Claude to OpenAI Codex on 2026-12-15.
Rules for agents: `AGENTS.md` (Codex) and `CLAUDE.md` (Claude) say the same thing.
Labels: **VERIFIED** (checked on the date shown), **REPORTED** (earlier record, not rechecked),
**ASSUMPTION**, **PENDING**. Last checkpoint: 2026-12-15 (Asia/Dhaka).

## A. Snapshot
- **What:** RoofRay, a bilingual (English/Bangla) web app that plans rooftop solar on a 3D sample
  neighbourhood: sun and shade simulation, panel layout, energy, money and CO₂ estimates, a printable
  report, and an optional Gemini advisor. The 8 buildings are samples, not real addresses.
- **Repository:** GitHub `jawaid687/roofray`; owner's PC `D:\Projects\RoofRay`.
- **Active branch:** `main` (promoted 2026-12-15 by fast-forward from `release/roofray-desktop-v3.4-rc1`, which was cut directly from verified baseline
  `codex/roofray-essential-desktop-qa` (`d5a21f7`)). Latest application code commit `d17feb9` (canonical recommendation emissions).
- **Live site:** unknown. REPORTED: `MISTAKES.md` on the docs branch names `https://roofray.roofray.workers.dev`.
- **Priority (owner):** desktop/web first. Real-phone testing and mobile polish are deferred.
- **Next decision:** Desktop Release Candidate `release/roofray-desktop-v3.4-rc1` is verified and pushed. Main promotion is done; release claim follow-up and deployment await explicit owner approval.

## B. Git state (VERIFIED 2026-12-15, before this release-candidate checkpoint commit)
- `release/roofray-desktop-v3.4-rc1` branched directly from `codex/roofray-essential-desktop-qa` (`d5a21f7` = `origin/codex/roofray-essential-desktop-qa`).
- `codex/roofray-move-panel-ux` at checkpoint `7cdbb07`.
- `codex/roofray-l2-selected-panel-rotation` at checkpoint `a99e0f2`.
- `codex/roofray-l1-save-notice` at checkpoint `b925794`.
- `codex/roofray-m2-camera-framing` at checkpoint `e3a5b4b`.
- `codex/roofray-engineering-workflow` at `8b1bde2` and `feature/roofray-background-buildings` at `3e8e2c0`.
- `main` = `origin/main` = the release candidate head (fast-forwarded from `54ef52b`, the old main, on 2026-12-15). A `master` branch (`7061915`) also exists locally; do not touch either.
- **Unbroken single-parent linear commit chain (not separate sibling branches):**
  `main` (`54ef52b`) → `pre-docs-cleanup` (`22f8ab5`) → `dual-mode-ux` (`0f0ba83`) → `road-layout` (`7b8a2e5`) →
  `blender-assets-poc` (`b67f3ca`) → `asset-integration` (`e499ab6`) → `tree-instancing` (`4723053`) →
  `background-buildings` (`3e8e2c0`, M1) → `codex/roofray-engineering-workflow` (`8b1bde2`, skills) →
  `codex/roofray-m2-camera-framing` (`e3a5b4b`, M2) → `codex/roofray-l1-save-notice` (`b925794`, L1) →
  `codex/roofray-l2-selected-panel-rotation` (`a99e0f2`, L2) → `codex/roofray-move-panel-ux` (`7cdbb07`, Move Panel UX) →
  `codex/roofray-essential-desktop-qa` (`d5a21f7`, QA repair `d17feb9` + checkpoint) → `release/roofray-desktop-v3.4-rc1`.
  All 22 approved ancestor branches are linearly included in `d5a21f7` with zero missing commits.
- Worktrees: `D:\Projects\RoofRay` (this) and `D:\Projects\RoofRay-docs` (`feature/roofray-live-docs`,
  `2d3df00`, pushed). Never touch the docs worktree. `feature/roofray-live-docs` is the sole non-ancestor branch
  (only its original docs-portal commit `d3bd2d3` is in history, via `pre-docs-cleanup`) and its other 3 Nov 21 commits remain excluded: their commits are superseded duplicates (`d2721ca`, `cee1ec6`, `195a37f`, `22f8ab5`, `e211a6c`)
  and conflict on `MISTAKES.md`, `src/pages/DocsPage.tsx` and `src/pages/docsData.ts`.
- **Only on the owner's PC (not on GitHub):** `.env`, `.dev.vars` and two stashes. Never pop, drop,
  apply or print them.
  - `stash@{0}` `77c416b` (2026-11-21, on `pre-docs-cleanup`): early Cloudflare Worker setup, README,
    MISTAKES, small edits. ASSUMPTION: mostly committed later; not compared.
  - `stash@{1}` `bb8866a` (2026-11-20, on `planner-immersive-ux`): Planner UX redesign, 9 files plus
    3 untracked components (`FloatingViewControls`, `UnifiedTimeline`, `GuidedTour`).
- Check with: `git fetch origin; git status -sb; git stash list; git worktree list; git log --oneline -3`.

## C. Architecture
| Area | Where |
|---|---|
| Stack | React 19, TypeScript strict, Vite 6, Zustand 5, Tailwind 3, Three.js 0.174 with React Three Fiber 9 and drei 10, `@google/genai`. Node 24 on the owner's PC |
| Entry and routing | `index.html`, `src/main.tsx`, `src/App.tsx` (URL parameters, keyboard shortcuts), `src/router/Router.tsx`; addresses in `src/router/routes.ts`; public site and docs in `src/site`, planner at `/app` |
| Main state | `src/store/useSolarStore.ts` (buildings, sun, analysis, panels, undo/redo, demo, money); also `usePreferencesStore` (UI mode, `roofray_ui_preferences`, `?ui=`), `usePlannerStore`, `useReportStore`, `useTabStore`, `simpleFlow.ts`, `uiMode.ts` |
| 3D scene | `src/three/Scene.tsx` (canvas; exposes `window.__three` = scene, camera, renderer), `Neighborhood.tsx` (ground, ring road from `streetLayout.ts`, trees), `BuildingMesh.tsx`, `SolarPanelMesh.tsx`, `PanelGhost.tsx`, `RoofHeatmap.tsx`, `BestSpotsOverlay.tsx`, `SunVisualizer.tsx` (directional light, shadow map 2048, bounds ±55), `SunPath.tsx`, `Compass.tsx`, `CameraController.tsx` + `cameraFraming.ts` (OrbitControls, focus, reset), `TouchGestureLayer.tsx` + `touchGesture.ts` (P2.6.2 touch, do not change) |
| Buildings | `src/data/buildings.ts`: 8 boxes with heights, parapets and 14 roof equipment entries. Panels: `src/data/panelTypes.ts` |
| Solar engine (pure TypeScript) | `src/simulation`: `sunPosition.ts` (NOAA), `roofGrid.ts` (0.8 m cells, 0.8 m edge setback), `shadowRaycaster.ts` (box occluders: buildings, parapets, obstacles), `skyViewFactor.ts` (24×16 rays), `clearSky.ts`, `annualAnalysis.ts` (12 months; runs in `analysis.worker.ts`), `suitability.ts`, `parapets.ts`, `panelOrientation.ts`, `timezone.ts` |
| Weather | `src/services/solarResourceService.ts`: NASA POWER monthly climatology (GHI, diffuse, T2M, T2M_RANGE, WS2M), cache key `nasa_power_v2_`; clear-sky model when unavailable, labelled in the UI |
| Energy and money | `src/calculations`: `yieldModel.ts` (plane-of-array, Martin–Ruiz glass angle, Faiman temperature, 14% system loss), `moduleLosses.ts`, `energy.ts`, `financial.ts`, `emissions.ts`, `recommendation.ts`; constants in `src/config/assumptions.ts`; `src/utils/currency.ts`, `economicsView.ts`, `detailView.ts` |
| Persistence | `src/store/projectPersistence.ts`: versioned project in localStorage `roofray_active_project`; up to 5 backups (`..._backup`), 3 rejected copies (`..._rejected`); save status ok / blocked / paused_demo / paused_other_tab; `SaveStatusNotice.tsx`. UI preferences are stored apart |
| UI | `src/components`: `layout` (Header, ViewportControls, WorkspaceSheet), `panels` (Advanced Studio cards, ManualLayoutPanel, AiAdvisorPanel, FinancialSummary), `planner` (SolarPlanner, SimpleFlow, PlanSummary), `economics` (charts), `analytics/DetailViews.tsx`, `ui` (report modal, demo banner, primitives); the product tour and Help entries are in `src/tour` |
| Localization | `src/i18n/translations.ts` (EN and BN key trees), `useLanguage.ts`, `localize.ts`; Hind Siliguri and Inter fonts from Google Fonts |
| 3D assets | Blender script `assets/blender/build_assets.py` → `public/models/*.glb` (HVAC, water tank, utility room, 3 trees, one unused context building); `src/three/assets/manifest.ts` (sizes, roof placement), `AssetModel.tsx` (procedural fallback), `GltfModel.tsx` (loader on demand); test scene `/asset-lab.html` (`src/lab/assetLab.tsx`) |
| Server | Production: Cloudflare Worker `src/worker/index.ts` (`/api/ai/health`, `/api/ai/solar-advisor`, static assets binding `ASSETS`), `wrangler.jsonc`. Local Node server `server/server.ts` (adds `/api/health*`, `/api/projects`, `server/projectStore.ts`). Vite middleware in `vite.config.ts` |

**Pipelines**
- *Shading:* building data → `buildNeighborhoodOccluders` boxes → for each roof cell and sun position a ray test
  (`calculateLiveShading` for the current time; `runAnnualAnalysisSync` for the 12-month analysis, with sky
  view) → heatmap, suitability, panel placement, per-panel yield. The drawn buildings and GLB models use the
  same positions and sizes; trees are visual only and never shade.
- *Money and report:* panel yields → `energy.ts` (demand offset, export) → `financial.ts` (tariff, cost,
  payback, 20-year value) and `emissions.ts` → Economics tab, Simple "Understand" step, report modal
  (`window.print()` for PDF, "Copy Audit JSON" to the clipboard).
- *AI advisor:* client sends computed results to `/api/ai/solar-advisor`; the server calls Gemini with a small
  reference library. The model never computes figures.

## D. Commands (from `package.json`)
- Install: `npm ci` (only on a fresh clone; never add or update dependencies without the owner).
- Dev server: `npm run dev`; for checks use `npx vite --port <free port> --strictPort` and stop only that
  process by its PID (stopping the shell can leave the node child running).
- App tests: `npm test` (aggregator `src/tests/calculations.test.ts`; each `tests/*.test.ts` exports a
  `run…Tests()` returning `{passed, failed}` and must be wired into the aggregator).
- Worker tests: `npm run test:worker`. Type check: `npx tsc --noEmit -p .`. Build: `npm run build`.
  Also `git diff --check`.
- **Never run** `test:wrangler`, `test:integration`, `test:browser`, `test:gemini`, `test:all`,
  `npm run deploy`, `wrangler deploy`, or any browser step that asks the AI advisor (real Gemini credits).
- Environment variable names only: `GEMINI_API_KEY`, `GEMINI_MODEL` (in `.env` for Node, `.dev.vars` for
  Wrangler), `PORT`, `NODE_ENV`, `ALLOWED_ORIGINS`, `PROJECTS_STORAGE_DIR`. Templates: `.env.example`,
  `.dev.vars.example`. Never open, print or commit the real files.
- **Browser verification:** Playwright is not installed on the owner's PC. Drive installed Chrome
  (`C:/Program Files/Google/Chrome/Application/chrome.exe --headless=new --remote-debugging-port=0`) over
  the DevTools protocol, at 1440×900. In the dev server the page can import `/src/store/useSolarStore.ts`
  to read state, and `window.__three` gives the camera for projecting 3D points to screen clicks. Block
  `/api/ai/*`. Start a fresh dev server after source edits: an old one serves a second copy of the store
  to imported scripts. Clear localStorage between scenarios.
- Blender 5.3.1: `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background
  --factory-startup --python-exit-code 1 --python assets/blender/build_assets.py` (fails if a model is
  over 2% off size).

## E. Feature inventory (regression audit 2026-12-15, desktop 1440, branch at `24ff45f`)
PASS means exercised in the browser with the result checked. "Tests" means covered by automated tests.

| Feature | Code | Status |
|---|---|---|
| 8 buildings, selection by list and by click | `buildings.ts`, `BuildingMesh.tsx`, Header select | PASS; no overlaps, every pair ≥ 2 m apart (tested) |
| Roof equipment and utility rooms as GLB with procedural fallback | `assets/*`, `AssetModel.tsx` | PASS, fallback checked with GLB requests blocked |
| 17 instanced trees, ring road | `Neighborhood.tsx`, `streetLayout.ts` | PASS |
| Building-to-building shadows | `SunVisualizer.tsx`, `shadowRaycaster.ts` | PASS: tower shades 34 Apex cells at the opening time (tested) |
| Camera orbit, pan, zoom, reset (R), focus on selection | `CameraController.tsx`, `cameraFraming.ts` | PASS at `224357a`. Apex startup and selection avoid Meridian. R still opens the site overview. |
| Sun position, time and date sliders, sunrise/noon/sunset, play day/year, speeds | `ViewportControls.tsx`, `SolarAnimator.tsx` | PASS |
| Live/annual/monthly heatmap, shadows, sun path, compass toggles, H key | `RoofHeatmap.tsx`, `ViewportControls.tsx` | PASS |
| Annual analysis, sky view, per-panel shading | `annualAnalysis.ts`, `skyViewFactor.ts` | Runs in browser; sky view and per-panel values checked by tests only |
| NASA weather, clear-sky fallback | `solarResourceService.ts` | PASS (blocked NASA shows the clear-sky label) |
| Automatic layout, panel count, capacity, layout status | `useSolarStore.ts` | PASS |
| Manual Studio: place, select, drag, delete, fill zone, best spots, select all, undo/redo | `ManualLayoutPanel.tsx`, `useSolarStore.ts` | PASS. Move Panel verifies drag preview, blocking, cancellation, Undo and Redo, and reload. L2 verifies Q/E/T. |
| Panel inspect card | `PanelInspectCard.tsx`, `panelInspect.ts` | PASS |
| Autosave, reload restore, share link `?city=&building=&date=&time=` | `projectPersistence.ts`, `App.tsx` | PASS |
| Safe building switch (M1) | `useBuildingSwitch.ts`, `projectPersistence.ts` | PASS at `28b005f`. Header, Planner and 3D selection share the confirmation. Storage failures and cross-tab conflicts leave the layout open. |
| Backups and damaged-save handling | `projectPersistence.ts`, `SaveStatusNotice.tsx` | PASS at `fb82677`. English and Bangla notices distinguish rejected, partial, older fallback and unavailable saves. Backup recovery uses `restoreLatestBackup()`. |
| Simple mode (Discover, Analyze, Design, Understand) and Advanced Studio, switching keeps the layout | `SimpleFlow.tsx`, `uiMode.ts` | PASS |
| Tabs Planner, Manual Studio, Economics, AI Advisor, Why Plan; Help menu; product tour | `ControlPanel.tsx`, `src/tour` | Tour checked in headless Chrome 2026-12-25, not on a real phone |
| Report modal: Print/Save PDF, Copy Audit JSON, Escape closes | `SolarReportModal.tsx` | PASS (print call and JSON checked; saved PDF not inspected) |
| English/Bangla switching | `i18n` | PASS; building names stay English (L3) |
| Tariff, savings, payback, CO₂, currency BDT/USD | `financial.ts`, `emissions.ts` | PASS |
| Guided demo (Help, Run Demo) | `startDemoTour` in `useSolarStore.ts`, `DemoTourOverlay.tsx` | PASS: steps 1–6, ends cleanly |
| Landing and docs pages | `src/site` | PASS |
| AI advisor | `AiAdvisorPanel.tsx`, worker | UNVERIFIED live (never triggered, to avoid cost) |
| Desktop widths 1920, 1280, 1024 | layout | PASS except tab overflow at 1024 (L4) |
| Phone layout and touch (P2.6.2, U4) | `WorkspaceSheet.tsx`, touch files | Built and checked in headless Chrome earlier (REPORTED); no real phone |
| Light theme (U7) | none | DEFERRED, not implemented |

**Current figures (VERIFIED in the browser 2026-12-15):** demo (Dhaka, Apex Lofts, recorded NASA data):
22 panels, 9.9 kW, 11,493 kWh a year, payback 7.2 years; pinned by `tests/publicClaims.test.ts` against
`docs/three-minute-pitch.md` (which says "about 11,500"). Default San Francisco auto layout on Apex:
22 panels, 8.8 kW, 10,997 kWh, payback 10.3 years.

**M1 verification (`28b005f`):** `npm test` passed, including 103 persistence and 63 data-safety checks
and undo/redo. Worker 57/57, TypeScript, production build and diff checks passed. Chrome at 1440×900
verified both dialog actions, empty-roof switching, all interactive selection routes, quota failure,
and a real write from another tab. Apex's 23-panel project and a pending 2,361 kWh/month edit were
recovered byte-for-byte after reload using the existing backup API. Build retains the chunk-size warning.

**M2 verification (`224357a`):** Chrome 1440×900 found Meridian blocking 189 of 337 sampled open roof
points at startup and 84 on selection. After the fix, all 337 fit in frame and none were blocked by
Meridian in either view. The former obstructed point hit the Apex roof, and desktop panel interaction,
orbit, pan, zoom and R reset passed. Recorded live shading, layout and annual yield matched the
pre-fix run. Camera tests 52/52, full app and 57 worker tests, TypeScript, build and diff checks passed.

**L1 verification (`fb82677`):** Fresh Chrome 1440×900 verified corrupt, unsupported, invalid, partial,
older and partially restored older saves, unreadable storage, an empty workspace, and Bangla copy.
Dismissal survived a workspace remount. Backup recovery cleared the visible notice and retained the
rejected original. M1 Stay Here and Save & Switch passed, including a pending edit.
Full app passed with 123 persistence and 63 data-safety checks. Worker 57/57, TypeScript, build and
diff checks passed.

**L2 verification (`7e4876c`):** Fresh Chrome 1440×900 verified manual placement, selection by 3D click
and the Energy per panel table, Q/E/T with and without selection, editable fields, Undo and Redo,
autosave and reload. Rotation kept the center and unrelated panels intact and recalculated yield
for the new footprint. The review caught a stale selection in Reset View and the regression now
passes. Full app passed with 135 persistence and 63 data-safety checks. Worker 57/57, TypeScript,
build and diff checks passed.

**Move Panel UX verification (`6eacf63`):** In a fresh Chrome profile at 1440×900, dragging a panel
from (4, 6.4) to (4, −5) matched the snapped preview and kept the other panel intact. Setback,
obstacle and panel collisions showed the corresponding reason. Escape and release in the original
off-grid slot preserved the layout. One undo entry, Redo, autosave, reload, orbit, pan, zoom and
Reset View passed. The moved panel's annual, monthly and unshaded estimates matched the existing
yield model. Review findings on camera fly-to and off-grid preview agreement were fixed and
rechecked. Full app passed with 146 persistence and 63 data-safety checks. Worker 57/57,
TypeScript, production build and diff checks passed.

**Essential Desktop Regression QA (2026-12-15, CONDITIONALLY READY for a supervised desktop demo)**
The code repair `d17feb9` makes Why Plan use the project emissions result. Dhaka had shown 4,827 kg
CO₂/year in Why Plan and 7,126 kg/year elsewhere. The regression failed for the Dhaka default and
a custom factor before the repair. Independent review found no blocking issues. Chrome verified both
factors in English and Bangla. The compliance statement in `GEMINI.md` was corrected.

Fresh Chrome at 1440×900 verified autosave and reload, both building-switch actions, recovery, quota
failure, damaged-save notices, one real competing-tab write, selected rotation, valid and invalid manual
placement, selected deletion, undo and redo, and panel preservation. Move Panel preview, invalid drop
and cancellation use the exact QA base evidence at `7cdbb07`. Apex had 0 of 337 sampled roof points
blocked by Meridian in both camera views. The engine isolated 34 cells shaded by Meridian at the
opening San Francisco time. Chrome loaded six GLBs. The scene has eight buildings and 14 roof equipment entries.
Orbit, pan, zoom and reset passed.

Chrome at 1280×800 passed Simple through Understand, Advanced with the layout intact, English/Bangla,
clear-sky disclosure, GLB-blocked fallback rendering, landing and documentation. Live NASA POWER returned
12 months with diffuse data. Apex annual analysis produced 396 cells with sky-view factors and 12
monthly beam and diffuse results. The recorded NASA Dhaka demo matched the pitch: 22 panels, 9.9 kW,
11,493 kWh/year and 7.2-year simple payback. The report JSON was read back from the real clipboard and
Chrome rendered a one-page PDF. The OS print dialog was outside the check.

Full app, worker, TypeScript, production build and diff checks passed. App count highlights were 146
persistence, 63 data safety and 18 public claims. The app and worker timing checks passed on an isolated rerun. Worker passed 57/57.
Release conditions include keeping the model assumptions and site-specific compliance limits visible,
and resolving unsupported pitch claims before unrestricted presentation. No critical or high defects remain
in the tested paths.

## F. Unresolved issues (do not mark fixed without a test and a browser check)
**Low**
- **L3** Building names are now Bangla in Bangla (2027-01-01). The PanelGhost rejection detail and some advisor
  text still stay English in Bangla.
- **L4** Fixed: at 1024 px all five tabs fit (browser check 2027-01-01, EN and BN).
- Other known low items: annual-analysis cache key ignores building geometry; bundle 1933 kB plus a 73 kB
  loader chunk; an auto layout before NASA data arrives gives a different panel count (17 vs 21/22 on Apex);
  two tabs saving at the same instant can both pause ("Load latest" recovers); `window.__three` is also set
  in production; a critical `cross-spawn` advisory in a dev helper was reported earlier and was outside
  this QA run. The in-app sources table lists SREDA limits for reference. The planner implements layout
  constraints and estimates; utility eligibility and interconnection require separate review.
- Bangladesh prices and tariff were sourced and approved on 2027-01-01 (see the runbook's last section).
  Still unverified: 120 BDT/USD (display only); elsewhere $0.165/kWh, $1,850/kW + $2,400; export credit 50%; 0.62 / 0.42 kg CO₂/kWh.
  The pitch's unsourced opening claims were cut on 2027-01-01 (owner to confirm the new wording).

**Persistence limit:** Retention is bounded to five backups. Local storage has no atomic cross-tab
compare-and-write. The M1 path checks the active save before and after writing and keeps the layout open
when it detects a conflict. If startup cannot read storage, saving waits for a successful restore or a
reload with accessible storage. Dismissal lasts for the persistence session.

**Camera limit:** The fixed-distance selection can still clip the roof on very narrow canvases.
The reset overview intentionally has the original site-wide viewpoint.

**Rotation limit:** A turn that would violate placement constraints leaves the entire selection in
place without a separate warning.

**Unverified:** live AI advisor answers, exactly simultaneous cross-tab writes, the OS print dialog,
real phones, Safari and Firefox, and field-measured solar yield. Operator-triggered historical backup
restore was verified through the existing API. The interface has no historical backup picker.
Bangla visibly renders, but the root HTML language stays English.

## G. Engineering decisions and invariants
1. Solar physics: NOAA sun position; NASA POWER monthly climatology with beam/diffuse split plus a per-cell
   sky-view raycast; Martin–Ruiz glass angle (a_r 0.16); Faiman temperature (U0 26.9, U1 6.2); 14% system
   loss (replaced PR 0.82). Validated model-to-model against PVGIS 5.3: annual Dhaka −0.8%, Phoenix +1.1%,
   London +2.7%. No tuning coefficients to match references; reference data only from recorded fixtures
   (`tests/fixtures/solarReferenceData.ts`), never live calls in tests; never invent values.
2. Geometry: shading uses boxes from `buildings.ts`; drawn models must fill exactly those boxes. Do not move
   or resize the 8 buildings or their obstacles without approval. The 22 houses along
   the ring road (`colony.ts`) were asked for on 2026-12-25; their shapes come from `simulation/roofShape.ts`.
3. Building moves of 2026-12-14 (`b23db99`): Oakridge (16,−8)→(18,−2), Civic Archive (0,−22)→(1.5,−22),
   Meridian Tower (−16,16)→(−16,13), Foundry (0,32)→(−1,32), Meadowview (36,4)→(36,1); heights unchanged.
   Yearly roof sun change: Apex −9 to −11% (newly shaded), Civic +4 to +5%, others within ±3%; tower 0.
4. Persistence: never silently discard or overwrite a saved project. A save that would replace a project
   with panels keeps a backup first (other building, empty roof, demo, share link, other tab). The demo is
   never autosaved; `?city=` never changes a restored project. Project data stays apart from UI preferences.
   Interactive switches from a populated roof flush current edits and verify a recoverable copy before
   selecting the new building.
5. Camera and input: OrbitControls with min distance 6, max 160, near 0.5, far 600; reset view
   [−54, 48, 62]. Apex startup and selection use the smallest tested clear horizontal turn from their preferred
   views. Keep desktop mouse controls, keyboard shortcuts (Ctrl+Z/Y/A, Q/E/T, Delete, R, H, Space),
   Simple and Advanced modes, EN/BN, and the P2.6.2 touch files unchanged unless asked.
6. Performance (desktop, default view): about 60 fps, 210–230 draw calls, 6–16 k triangles per frame,
   one instanced mesh per tree material. Keep trees instanced and the GLB loader lazy.
7. Money: do not change financial assumptions or tariffs without the owner. Simple mode never quotes fixed
   savings figures.
8. Ask the owner before product decisions (wording, numbers shown to users, UX flows). Record open ones in I.

## H. Next priorities (in this order; each needs the owner's go-ahead)
1. Owner decision on resolving unrestricted-release conditions (confirming financial assumptions and sourcing or cutting unsupported opening pitch claims).
2. Finish unverified saved PDF, simultaneous tab writes and sky-view checks as approved. Run the AI advisor only with
   the owner's permission.
3. L3–L4 remain pending approval: Bangla building names and tab overflow at 1024 px.

## I. Owner decisions
- **Approved:** balanced environment, modern mixed-use, realistic low-poly; ring road and the 8 buildings;
  the active building stays the focus; header label "3D Roof Model"; desktop first; building moves and the
  new demo figures (2026-12-14).
- **M1 approved and complete:** populated-roof switches offer **Save & Switch** and **Stay Here**.
- **M2 approved and complete:** Apex startup and selection framing were corrected in M2 (`224357a`, checkpoint `e3a5b4b`).
- **L1 approved and complete:** restore warnings use the existing dismissible save banner.
- **L2 approved and complete:** Q/E/T and Rotate Panel turn the active selection in place. With no
  active selection, they toggle the next panel's orientation.
- **Move Panel UX approved and complete:** Desktop Select / Move previews the snapped footprint
  and shows the placement rule when a drop is blocked. Escape cancels the drag.
- **Release candidate consolidated (2026-12-15):** `release/roofray-desktop-v3.4-rc1` cut directly from `d5a21f7`
  (`codex/roofray-essential-desktop-qa`); `feature/roofray-live-docs` (`2d3df00`) excluded as superseded/conflicting;
  the Dec 15 Antigravity UI redesign experiment was rejected and deleted.
- **Deferred:** U7 light theme; real-phone testing and mobile polish; outer scenery buildings.
- **Awaiting:** explicit owner approval before deploying. `main` promotion was approved and done (2026-12-15).
- **Open questions:** notice and recovery when saving is held back; legacy 0.15 tariff; whether the demo plan
  should replace the saved project; provisional wording in U4–U6.

## J. Working with the owner
- Plain, short, simple sentences; no jargon. Report only verified results. The owner cares about token use:
  no repeated audits, no subagents unless asked, short outputs.
- Each milestone: failing test → fix → targeted tests → one independent read-only review → fix findings →
  full checks (section D) → commit by file name → push → update this file and the runbook.
- Prohibited: changing or pushing `main`/`master`, merge, force-push, rebase, deploy, `git reset/clean/restore`
  on user changes, `git add .`/`-A`, touching stashes or the docs worktree, printing `.env`/`.dev.vars`,
  `npm install` or new dependencies.

### Resume prompt
> Continue RoofRay (GitHub `jawaid687/roofray`, local `D:\Projects\RoofRay`). Check out
> `release/roofray-desktop-v3.4-rc1`, read `AGENTS.md`, this handoff and the runbook, and confirm
> baseline `d5a21f7` (with repair `d17feb9`) is in history and the tree is clean. The Desktop Release Candidate
> is CONDITIONALLY READY for a supervised desktop demo. Wait for an explicit owner decision before deployment or
> release follow-up. Desktop/web first. Do not merge, deploy, force-push, touch `main`, stashes or
> the docs worktree, or run Gemini scripts. Tell me the next task from section H and wait for my approval.

## Checkpoint rule
Update this file (A, B, E, F, H, I and the date) after each milestone and verified push, before a risky
change or branch switch, and when a session ends. Usage quota cannot be read; never state a percentage.


## Gemini production configuration repair (2026-12-26)
- Live Worker health reported a configured API key and `gemini-2.5-flash`; a sample Solar Buddy question returned MODEL_UNAVAILABLE (provider HTTP 404).
- Google recommends newer models; align both Wrangler production and preview vars with the existing application default `gemini-3.5-flash-lite`. Keep the secret unchanged. Added deterministic model parity assertions to the existing advisor suite.
- Offline configuration regression: both checks failed before and passed after. Full app/build tests were unavailable in the remote connector workspace. Production deployment and generation verification require owner approval.
