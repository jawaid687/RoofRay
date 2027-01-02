# RoofRay autonomous runbook

Live state. Update after every milestone. Rules: `CLAUDE.md`. Order: `ROOFRAY_ROADMAP.md`.

## Resume procedure
Start with `ROOFRAY_HANDOFF.md` (state, branch, next task). This file keeps the milestone notes.
Per task: failing test first → implement → targeted tests → one independent review → fix verified
findings → `npm test`, `npx tsc --noEmit -p .`, `npm run build`, `git diff --check` → commit by
file name → push → checkpoint.

## Checkpoint procedure
1. When: after each milestone and verified push, before a risky change or branch switch, when a session
   ends, and at any usage-limit or context warning.
2. Check, do not recall: `git status -sb`, `git log --oneline -3`, `git stash list`, last test results.
3. Update `ROOFRAY_HANDOFF.md` (snapshot, completed, Git state, tasks, risks, decisions, date) and the
   milestone notes here. Commit and push the two files by name.
4. On a warning: stop new work, record unfinished files, their risk and the exact next action first.
   Never state a remaining quota percentage.

## Current run
**Desktop Release Candidate (`release/roofray-desktop-v3.4-rc1`, 2026-12-15, CONDITIONALLY READY for a supervised desktop demo)**
Cut directly from verified baseline `codex/roofray-essential-desktop-qa` (`d5a21f7`). Repository-wide Git
audit verified all 22 approved ancestor branches (`main` `54ef52b` through M1 `3e8e2c0`, skills `8b1bde2`,
M2 `e3a5b4b`, L1 `b925794`, L2 `a99e0f2`, Move Panel UX `7cdbb07`, and QA `d5a21f7`) form one single-parent
linear chain with zero missing commits. `feature/roofray-live-docs` (`2d3df00`) remains excluded as a
superseded duplicate with three verified merge conflicts; the Dec 15 Antigravity UI redesign experiment was
rejected and deleted. Minimal documentation hygiene updated `AGENTS.md` to `release/roofray-desktop-v3.4-rc1`,
clarified the linear commit progression in `ROOFRAY_HANDOFF.md`, updated `/docs` test integrity metadata to
the verified repository counts (`1,519` app tests across `40` app sub-suites + `57` worker tests), and aligned
the `/docs` offline health fallback with `wrangler.jsonc` (`gemini-2.5-flash`, `keyConfigured: false`).
Deferred: U7 light theme, real-phone testing, L3–L4, and `main` promotion (requires separate owner approval).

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

- 2026-12-15: Move Panel UX complete at `6eacf63` on `codex/roofray-move-panel-ux`, from L2
  checkpoint `a99e0f2`. Mesh intersections and native camera orbit previously competed for the
  same drag. Desktop moves now use a fixed roof plane and show the snapped footprint and validation
  reason. Escape cancels. A valid drop records one history step and recalculates the moved panel.
- Regression tests failed before implementation. The independent review found that a running
  camera fly-to could continue during a grab and that the original off-grid slot previewed the
  wrong center. Both were fixed and verified in Chrome.
- Fresh Chrome 1440×900 passed 3D selection, valid and rejected drops, setback, obstacle and
  overlap feedback, cancellation, camera fly-to interruption, orbit, pan, zoom, Reset View, other
  panel preservation, Undo and Redo, autosave, reload, and canonical yield and shading comparisons.
- Full app passed (146 persistence, 63 data safety), worker 57/57, TypeScript, production build and
  diff checks passed. Essential Desktop Regression QA is next after owner approval.

- 2026-12-15: L2 complete at `7e4876c` on `codex/roofray-l2-selected-panel-rotation`, from L1 checkpoint
  `b925794`. The keyboard and Rotate Panel button share a selection-aware action. It validates
  rotated footprints together before saving one undo step. The per-panel table uses shared selection.
- The regressions failed before the fix. Review found a retained ID after Reset View could suppress
  the placement toggle. The fix uses the placement toggle when there is no active roof selection.
- Chrome 1440×900 passed 3D placement and selection, panel list selection, Q/E/T, editable fields,
  blocked rotation, Undo and Redo, autosave, reload and Reset View. Full app passed (135 persistence,
  63 data safety), worker 57/57, TypeScript, build and diff checks passed. L3 and L4 await approval.
- 2026-12-15: L1 complete at `fb82677` on `codex/roofray-l1-save-notice`, from M2 checkpoint `e3a5b4b`.
  The save banner distinguishes restore outcomes in English and Bangla. An unreadable startup save
  holds autosave until storage can be checked. Dismissal survives workspace remounts in the same session.
- Failing restore-notice tests preceded the fix. The independent review caught an archive read failure
  that could overwrite older rejected entries and a partial fallback that obscured the older source.
  Both have passing regressions.
- Fresh Chrome 1440×900 verified corrupted, unsupported, invalid, partial and older fallback saves,
  unreadable and empty storage, Bangla, dismissal, and explicit backup recovery. Both M1 switch actions
  passed, and the pending edit survived. Full app passed (123 persistence, 63 data safety), worker
  57/57, TypeScript, build and diff checks passed. L1 is a separate branch. Await owner approval.
- 2026-12-15: M2 complete at `224357a` on `codex/roofray-m2-camera-framing`, from skills commit `8b1bde2`.
  The fixed startup and selection offsets approached Apex from Meridian's side. The fix turns both Apex
  views horizontally while retaining their targets, height, distance and the site overview reset.
- Chrome 1440×900: Meridian blocked 189/337 open roof samples at startup and 84/337 on selection
  before the fix. Both were 0/337 after. The former obstructed point reached Apex. Panel interaction,
  orbit, pan, zoom and R reset passed. The same San Francisco run produced identical live shading,
  panel placement and annual yield before and after.
- Both obstruction regressions failed first and passed after. Independent review found no blockers
  and noted the existing narrow-canvas clipping limit. Camera 52/52, full app, worker 57/57, TypeScript,
  build and diff checks passed. M2 is a separate branch. Await owner approval for further work.
- 2026-12-15: M1 complete in `28b005f` on `feature/roofray-background-buildings`. **Save & Switch** flushes
  pending edits and verifies a recovery copy before moving to the next building. **Stay Here** keeps
  the layout open. Header and Planner selectors and roof/wall clicks use the same guard.
- M1 evidence: regression failed before the fix. Independent review caught backup-read failures and
  duplicate copies, both covered by tests. A repeated switch in Chrome exposed stale recovery order.
  The fix moves the existing copy to the front. `npm test` passed (103 persistence, 63 data safety,
  undo/redo included), worker 57/57, TypeScript, build and diff check passed. Chrome 1440×900 passed
  cancel, confirm, empty roof, exact 23-panel recovery with the pending demand edit, quota failure and
  a real two-tab conflict. Backup recovery uses the existing API.
- 2026-12-15: development moves to OpenAI Codex. `AGENTS.md` added. Regression audit (desktop, `24ff45f`):
  no critical or high issue; open items M1, M2, L1–L4 and the unverified list are in the handoff, section F.
- 2026-12-15: docs branch `feature/roofray-live-docs` pushed (`2d3df00`). Stashes and `.env` files stay
  local; their contents are summarised in the handoff, section D.
- 2026-12-14: stopped after U4 because the owner's usage limit (weekly too) was nearly used up. Resume at U5.
  Browser checks: Playwright is not installed on the owner's PC; drive the installed Chrome or the app's
  built-in browser. Run `npx vite --port <free port> --strictPort` and stop only that process by its PID.
- 2026-12-14 06:16 UTC: master autonomous run authorized (E3→E5, then UI branch feature/roofray-dual-mode-ux, U2→U8).
- 2026-12-14: U8 and final QA done. Result and open points: `ROOFRAY_COMPETITION_READINESS.md`. Nothing left to resume except U7 if the owner asks.
- E3 inputs (Report A): Faiman T_mod = T_a + G_POA/(U0 + U1·v), U0 26.9 W/m²K, U1 6.2 W·s/m³K
  (free-standing c-Si; roof sensitivity U0 20.0, U1 3.2); f_T = 1 + γ(T_mod − 25); T_a from T2M and
  T2M_RANGE; Martin–Ruiz a_r 0.16; 14% system loss replaces PR 0.82; γ per panel type from datasheets.

## Baseline
- 1366 tests pass (`npm test`), 57 worker tests, type check and build clean after the claim corrections (e211a6c).

## Status
| Task | State | Commit | Notes |
|---|---|---|---|
| U1 (A1) persistence | DONE | d211bd3 | Open product decisions below |
| E1 (A2) fixtures | DONE | fdd85c8 | `PHYSICS_REFERENCE_LOCATIONS` |
| E2 NASA request + cache version | DONE | d34ce34 | DIFF, T2M_RANGE, WS2M on `monthly[]`; cache `nasa_power_v2_` + schemaVersion 2 |
| E3 D3 glass angle + temperature + 14% loss | DONE | f9b1f5f | Validation: Dhaka +2.3% annual, Phoenix +2.5% (nRMSE 3.1%), London +9.6% PENDING E4; loss chain within ±5% everywhere; IAM within 0.4 pt of PVGIS l_aoi |
| E4 D2 diffuse split + sky view | DONE | 8d2d394 | vs PVGIS annual: Dhaka −0.8%, Phoenix +1.1% (nRMSE 2.9%), London +2.7% (nRMSE 3.6%) — all bands pass. SVF 24×16 rays, analytic error ≤0.014; bldg-1 analysis 189→242 ms. Dhaka demo shading losses rise (bldg-3 14.3→18.7%, beside 26 m bldg-2) |
| E5 docs and advisor wording | DONE | 22f8ab5 | EN/BN docs, docsData, report disclosure + basis, advisor basis wording, analysis card uses model POA. Per-panel basis/temperature flags not shown in UI yet (U8) |
| U2 quick fixes | DONE | b1eb296 | Single report mount (useReportStore); heatmap quick toggle labels live/annual/monthly; useDialogA11y (focus trap, Escape, focus return) on report + Guide; global shortcuts ignored while a modal or input has focus; fade/pulse keyframes with reduced motion; ~48 new EN/BN keys, 128 English fallbacks removed; report methodology follows yield basis. Browser-checked: Escape/focus return, Backspace in report keeps panels, BN labels |
| S1 data safety + U3 shared UI parts | DONE | see git log | S1: save-status notice (blocked / other tab, Load latest), demo never autosaved, demo stop cancels steps, other-tab pause, ?city= ignored on restored project, backup eviction keeps before_demo. U3: primitives Button/IconButton, Tabs (ControlPanel), Dialog (report, guide), Sheet (unmounted, for U4), PanelDetails shared rows; PanelGhost translated. Stat/OverlayLayer skipped. Browser-checked tabs + other-tab notice |
| U4 mobile layout | DONE | see git log | data-layout sheet/side from window size (portrait <1024 = sheet). Sheet overlays a full-height canvas; picture shifted by camera view offset (half of the half-snap height, constant per screen), roof framing uses the visible part. Sheet: title row (tab name or demo banner, sun button), panel card, sun controls, start card, then tabs. Phone header menu <640. Roof chips: colour key popover + camera reset. Peek 168 px (title row holds a 44 px button). OverlayLayer not built: :has() rules kept for side layouts <1024, inert in the sheet. Browser-checked 360/390/768/844×390/1440 + P2.6.2 touch script. Reviewed and fixed: header menu above the sheet; one ControlPanel instance kept across rotation; primary pointer only drags the sheet |
| U5 preferences + mode switch | DONE | see git log | `usePreferencesStore` (key `roofray_ui_preferences`, `?ui=`), `store/uiMode.ts`, header switch (phone menu). Simple hides Manual Studio, planner Advanced settings and the Manual guide; switching never changes project data. Self-reviewed + browser-checked 360/640/1024; independent review to run together with U6 |
| U6 Simple Mode | DONE | see git log | `planner/SimpleFlow.tsx` + `store/simpleFlow.ts`: Discover, Analyze (auto-runs), Design, Understand over the planner data; wording provisional. Browser-checked 390 and 1440, EN/BN heading |
| U7 theme | DEFERRED | | Owner deferred 2026-12-14; not implemented. Existing theme tokens kept. About 990 fixed colour classes would need converting |
| U8 Advanced Studio detail views | DONE | 5b71607, 0de7348, 297cc5f | `analytics/DetailViews.tsx`, `utils/detailView.ts`; engines now also return no-shading energy by month and yearly cash flow |

## Road layout (2026-12-14, branch `feature/roofray-road-layout`, from `0f0ba83`)
- Streets now ring the buildings (`src/three/streetLayout.ts`, visual only). Not merged.
- Done in `b23db99`: the Oakridge / Civic Archive overlap is fixed and all buildings are at least 2 m apart. Browser
  checks need a dev server started after the last edit.
- Building moves since then raise Apex's shading (the selected-building camera now sees 75% of its roof; handoff M2).
- Follow-up, not done: the annual analysis cache key ignores building geometry (matters only if buildings ever move at runtime).

## Open decisions for the user (do not guess)
- U1: notice when saving is held back, and a way to recover backups?
- U1: ask about a legacy 0.15 tariff, or keep flagging it as unconfirmed?
- U1: should `?city=` change a restored project or only the view?
- U1: should the demo plan replace the saved project?

## Decisions taken autonomously (reversible; owner to confirm)
- E3: London's full-energy band moved to E4 acceptance (Report A bands were measured with the diffuse split). See roadmap.
- E3: catalogue modules are fictional; γ is technology-typical (400 W PERC −0.35 %/K, 450 W N-type −0.30 %/K), others use a provisional generic −0.40 %/K. a_r 0.16 is pvlib's default, not confirmed as PVGIS's value.
- E3: temperature/IAM flags exist on yield results but are not shown in the UI yet (planned for U8).
- E3: WS2M (2 m) used with PVGIS free-standing U0/U1; their reference wind height is unverified.

- E4: Report A's uniform 0.85 sky-view demo bound was a placeholder; replaced by geometry-derived bounds [full sky, layout minimum SVF]. bldg-3's mean SVF is 0.80.
- U2: report header label replaced with "3D Roof Model" (owner approved 2026-12-14, e211a6c).
- U2: still English in Bangla mode: PanelGhost hover card, AI advisor "Applied Tariff"/"N/A", generated text in recommendation.ts/optimizationEngine.ts.
- E4: if NASA diffuse is missing, zero or above GHI for a month, that month uses the clear-sky model's diffuse share (labelled); monthly Erbs not implemented (coefficients unverified).
- S1: save status (ok/blocked/paused_demo/paused_other_tab) on the persistence session; `SaveStatusNotice` (role=status) shows only for blocked/other tab. It offers no backup restore (blocked cannot write the safety copy; other-tab would overwrite that tab's project); `restoreLatestBackup()` exists (keeps current as `before_restore`, refused while paused) for a later recovery UI. `before_restore` copies are evicted first after tab copies. Wording provisional.
- S1: the demo's plan is shown but never auto-saved; the next user edit saves it, with the pre-demo project kept as `before_demo`. Stop/Reset view cancel all remaining demo steps and the sun animation.
- S1: another tab's newer save pauses saving in this tab (no auto-reload); this tab's edits go to backups (`edited_while_paused`, latest only; if that copy fails, status is blocked). The notice offers "Load latest" (restoreNow: loads the other tab's project, resumes saving); dismiss keeps the pause. Known LOW: if two tabs' storage events cross, both may pause; each recovers with Load latest.
- S1: `?city=` is ignored when a project was restored (location/currency are project data); date/time/mode still apply.
- S1: legacy 0.15 tariff stays as written and flagged unconfirmed (unchanged).

- U4 (provisional wording): "Colour key" / "রঙের অর্থ" (map-key chip), "More actions" / "আরও কাজ" (header menu), "Resize panel" / "প্যানেলের উচ্চতা বদলান" (sheet handle). Portrait tablets 640–1023 show both the header reset button and the roof reset chip.

- U5 (provisional): Simple is the default for everyone, including people who already use the app; labels "Simple"/"Advanced" (BN সহজ/উন্নত). At 640–767 px the header hides Home (logo goes home) and the demo button text.

- U6 (provisional): no Good/Fair/Poor roof grade (no agreed thresholds; the usable area and percent are shown instead) and no "Play a day of sun" button yet (the sun controls already do it).

## Known facts
- NASA climatology T2M_MAX is a record extreme, not a mean daily max; T2M_MAX_AVG is a mean of yearly
  monthly maxima. Neither is a typical daily maximum (see fixture header).
- PVGIS l_aoi/l_tg are annual only.

## Blender asset pipeline (branch `feature/roofray-blender-assets-poc`, from `7b8a2e5`)
State 2026-12-15: Phase 1 done; Phase 2A done on `feature/roofray-asset-integration` (from `b67f3ca`).
STOPPED: Phase 2B (trees, background buildings) needs owner approval.
- Blender 5.3.1 (winget), `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`. MCP add-on unused.
- Rebuild: `blender --background --factory-startup --python-exit-code 1 --python assets/blender/build_assets.py`
  (writes `public/models/*.glb` and `assets/blender/roofray_assets.blend`; fails if a model is over 2% off size).
- Assets v1 (original work): `bldg_context_midrise` 948 tris, `tree_street` 260, `roof_hvac` 300,
  `roof_water_tank` 408; 17 to 55 KB each; no textures, Draco or Meshopt.
- Code: `src/three/assets/manifest.ts` (sizes, licence, `placeOnRoof`), `AssetModel.tsx` (fallback,
  shared materials). Conventions: metres, Y up, East +X, North -Z, origin at base centre.
- Phase 2A: the app draws HVAC, water tank and utility room models (`OBSTACLE_ASSETS`) on all 15 roof
  obstacles, procedural shapes as fallback. `roof_utility_room` 96 tris, 8 KB. Other models are test
  scene only (`/asset-lab.html`).
- Analysis geometry stays the boxes from building data (`shadowRaycaster.ts`). Trees are visual only.
- Phase 2A verified: 1424 app tests, 57 worker tests, tsc, build; shading, annual analysis, auto layout
  and energy for all 8 buildings byte-identical to `b67f3ca` in headless Chrome at 1440 and 390 wide;
  touch flows EN/BN; fallback with GLB requests blocked. Not tried on a real phone.
- Cost: main bundle 1926 to 2002 kB (gzip 520 to 542, GLTFLoader); desktop draw calls 774 to 854 and
  triangles 17372 to 28616 over two frames; meshes 226 to 240, materials 233 to 205; 60 fps both.
- Open low items: the app-uses-models test checks source text; bundle could lazy-load the loader.
- Phase 2B done (`0564632`, branch `feature/roofray-tree-instancing`): three tree shapes (`tree_street`,
  `tree_tall`, `tree_small`), one `instancedMesh` per material, 17 trees; loader in `GltfModel.tsx`, loaded
  on demand. Desktop 1440, two frames: draw calls 854 to 776, triangles 28616 to 35304, meshes 240 to
  213; main bundle 2002 to 1933 kB plus 73 kB chunk. Energy results identical.
- Phase 2C done (`650ebfd`): three scenery buildings. Desktop 1440, two frames, against Phase 2B: draw calls
  776 to 874, triangles 35304 to 39560, bundle 1933 to 1935 kB, no new downloads. Solar results identical.
  Browser scripts must use a freshly started dev server: after edits an old one serves a second copy of
  the store to imported scripts.
- Owner disliked the result: reverted in `f9fdb8a`. Next: wait for instructions.

## 2026-12-25: graphical redesign (uncommitted; this copy has no `.git`)
- Economics and Why Plan are charts with hover/tap cards; generating a layout opens Economics; a footer
  button walks Planner → Economics → Solar Buddy → Why Plan; Bangla shows Bangla digits
  (`src/i18n/banglaNumbers.ts`).
- Verified: `npm test`, worker 57/57, `tsc`, build, headless Chrome at 1440×900 and tap at 390×844.
- Later the same day: Economics cards trimmed, ⓘ buttons removed, Advanced drop-downs turned into charts.
- Planner: names-only lists, blank until chosen (`usePlanChoices`), one-page Simple planner, header
  building selector removed, other tabs point to the Planner.
- Advanced Planner steps 1 and 3 stripped down. `SolarAnalysisCard.tsx` is no longer shown (a test still reads it).
- Advanced Planner is two steps; one panel size only (400 W, no chooser); the goal is chosen in step 2 and in Simple mode. Sun card: sliding switch between panel colours and exposure.
- 3D view: compass letters hide behind buildings; colour keys behind an info button on the sun card, which minimises. Old floating-key CSS in index.css is now unused.
- Open: monthly heatmap has no month picker now; chat panel heading still says
  "AI Solar Engineering Assistant"; no real-phone check.

## Planner critique fixes (2026-12-25, branch `dev`, local commits, not pushed)
App checks, worker tests (57), type check and build pass. Checked in headless Chrome only; no real phone.

Open decisions for the owner:
- F38: money is still shown to the taka (e.g. ৳1,21,910). Round it, or label it "about"?
- F21/F33/F40 and the Dhaka default added or changed English and Bangla wording; review it.
- F33: no "switch without saving" button was added.
- F39: 11px text and monospace figures are gone; body text is still mostly 12px, not 14px.
- F27: unit symbols (kW, m²) and building names stay Latin in Bangla.
- Run Demo now always switches to Dhaka and taka (the earlier project is backed up first).
- SF is no longer the default; `ROOFRAY_HANDOFF.md` figures for "Default San Francisco" are outdated.

## Product guides (2026-12-25)
The first-run guide asks for Simple or Advanced, then follows that view. Steps: `src/tour/tourSteps.ts`;
wording: `translations.ts` `tour`.
- Simple: building, preset, goal, Optimize. Optimizing ends the guide on Economics.
- Advanced: the same, then the bill, savings and 20-year view, prices and rates (can be passed over), a quick run through Manual
  Studio, and back to Economics.
- "Prices and rates guide" (Economics and Help, Advanced only) runs the second half by itself. Help keeps
  the full Manual Studio walkthrough.
- The 20-year card also has Finish. Opening Manual Studio or "Change prices and rates" for the first time
  starts that tool's own guide, once per browser (`roofray_tour_seen`), unless a guide already showed it.
- Building, usage and Optimize steps wait for the person and say why. A guide leaves open the tab it ends on.
Raise `TOUR_VERSION` only to offer the guide again to people who already saw it.
Open, for the owner:
- Review the guide wording, the Bangla especially.
- `TOUR_VERSION` was not raised, so browsers that finished or skipped the old tour are not invited again;
  Help still offers the guide. Raising it also needs `remember` in `tourStore.ts` to compare versions.
- The old step on rotating and zooming the 3D view is not in the new guide.
- Guided Tour buttons on the landing and docs pages open the guide (`?guide=true`); `?tour=true` is the demo.
- Run Demo is in Help only, has no key, and waits for the roof check and weather (`docs/run-demo-review.md`).
- Prices typed in one currency are set aside while the other is used (`pricesSetAside`, saved as the optional
  `financialParams.setAside`). A project saved earlier with a dollar price in taka cannot be recognised.

## Solar report redesign (2026-12-25, `ui-tweaks`)
Decided by the owner: one formal A4 page without colour, the statement layout, very little text, for owners
and installers; "about" figures rounded to three digits in the report only (the app shows ৳11,58,999, the
report ৳11,60,000). Logic is in `src/utils/reportView.ts`, the page in `src/components/ui/report/ReportSheet.tsx`.
- A gain is claimed only when the 20-year total is positive. Simple payback and the year the owner stays
  ahead, upkeep included, are shown together.
- A short installer block prints in both modes; Advanced adds gaps, yield, losses, ageing and method, and
  the Copy data button.
- Removed: inverter size (it was kW / 1.2), ROI, capacity factor, coordinates, document id, CO₂, trees, miles.
- Fixed: the old report printed only its first page.

Open, for the owner: the default tariff of ৳10.50 matches no residential slab. BERC review order 2026/01
(4 June 2026) sets 0-50 units at ৳4.63 and 0-75 at ৳5.26 and leaves order 2026/22 otherwise unchanged. The
higher slabs, confirmed on BERC notice 2521 of 3 June 2026: 76-200 ৳8.50, 201-300 ৳9.10,
301-400 ৳9.62, 401-600 ৳15.01, above 600 ৳17.35. The calculation was not changed.

### Checkpoint: stepped electricity rates (2026-12-25, research stopped by the owner)
Status: DECIDED, NOT BUILT. The app still uses the flat ৳10.50. The owner approved replacing it.

Decision:
- Use the official residential rates, in force from June 2026: up to 50 units a month, all at ৳4.63; above that,
  the first 75 at ৳5.26, then 76-200 ৳8.50, 201-300 ৳9.10, 301-400 ৳9.62, 401-600 ৳15.01, above 600 ৳17.35.
  Read on the BERC notices; sources are in `docs/research/bd-residential-tariff-2026.md`. Charging each block at
  its own rate is our reading, backed by one news example, not by an official sentence. Net metering was not finished.
- Apply them only when the price is untouched (`customElectricityTariff` null), the currency is BDT, the city is in
  Bangladesh and the building is `residential`. Everything else keeps the flat default; a typed price stays flat.
- Savings = bill before minus bill after, so solar removes the dearest units first. Do not use units x average rate.
- Treat the building as one meter and say so: flats with their own meters pay lower rates and save less.
- Tell the user when a saved project's untouched default price has changed.

Build order, tests first: rate table with source and date in `assumptions.ts`; a pure function from monthly units
to charge; `financial.ts` (first year AND the 20-year loop; return the average as `tariffPerKWh`); pass building
type and location from `computeDerivedSnapshots` in `useSolarStore.ts`; the price input in `FinancialSummary.tsx`;
then text in both languages, advisor wording, `corpus.ts:69` (2024 rates) and the pitch, whose figures are tested
in `publicClaims.test.ts`.
Rough effect on the demo, not from the app: average about ৳13 a unit, payback about 6 years instead of 7.5.

## Public site rebuilt from scratch (2026-12-25, `ui-tweaks`, uncommitted)
The owner asked for a new landing page, supporting pages and documentation, not based on the old ones, with
decisions made by research instead of questions. The planner was being edited in another session and was left alone.

- Pages: `/`, `/how-it-works`, `/installers`, `/accuracy`, `/about`, `/privacy`, `/docs` with 17 articles, and a
  missing page. English and Bangla. Code is in `src/site`; addresses are in `src/router/routes.ts`.
- `src/pages/LandingPage.tsx`, `DocsPage.tsx` and `docsData.ts` were removed. Their landing texts are still in
  `src/i18n/translations.ts`, unused, because the other session was editing that file.

Decided without asking (reversible; owner to confirm):
- Look: Bangladeshi concrete modernism, after the National Assembly building. The planner keeps its own look. The
  site has one light theme, whatever the planner's theme is. Contract: `.impeccable/surfaces/src-site-siteapp-tsx.md`.
- Every roof drawing uses the planner's own calculation for the Dhaka sample roof. Yearly figures are saved in
  `src/site/figures.json`. After a change to the yield or price model run `npx tsx scripts/siteFigures.ts`;
  `tests/site.test.ts` checks them. The stepped electricity rates, once built, will change them.
- The site states limits openly: 30 sample buildings only, flat ৳10.50 price, no string shading. Its drawings show
  the eight larger buildings; the houses do not change the example roof's figures. `tests/site.test.ts` checks the count.
- Pictures in `public/site` are screenshots of the site's own model (`scripts/site-stills.html`), not AI images.

Known, not changed: `docs/data-sources.md` and `docs/ai-architecture.md` still give the old 70% net-metering cap.

## Model colony (2026-12-25, `ui-tweaks`)
The owner asked for a model colony where every building can be chosen and is part of the solar calculations. This
replaces "no extra buildings outside the ring road" and the "pitched roofs" non-goal.

- `src/data/colony.ts`: the eight buildings (`INITIAL_BUILDINGS`, unchanged) and 22 houses = `COLONY_BUILDINGS`.
- `src/simulation/roofShape.ts`: slopes, heights and solids, used by shading, placement and drawing alike.
- Each slope is analysed at its own tilt and azimuth (`AnnualAnalysisOutput.planes`). Exposure scores compare with
  the best slope of the roof. Panels lie flush, 0.3 m clear of ridges.
- Tree crowns count as solid ellipsoids. All houses and trees stay below the lowest of the eight roofs, so the
  yearly results of the eight are byte-identical to before.
- Snapshots: tags `snapshot/before-3d-redesign` and `snapshot/3d-neighbourhood-v1`.

Decided without asking (reversible; owner to confirm): house default use 650 kWh (one floor) or 950 kWh (two floors),
from the existing presets; the 0.3 m ridge clearance; the names "House 1" to "House 22"; the gate sign "Model Colony".

### Colony layout rearranged (2026-12-25, `ui-tweaks`)
The owner asked for no eye-catching empty space and a layout inspired by a developer's housing colony.

- Six houses along the north road and six along the south, over the full width; ten in the corners of the centre
  block, facing the road; a pond, a lawn and a path as a park between the eight buildings; tree-lined avenues east
  and west with the wall beside them. The four corner greens are gone.
- `tests/colony.test.ts` limits the widest bare circle inside the wall to 4 m in radius.
- The eight buildings did not move and their yearly results are identical. House results changed with their
  surroundings: house 9, now beside Solaris, gets the least sun.
- Houses keep their numbers and designs, but all 22 moved: 7-11 and 18-22 to the centre block, each facing
  a new way; the other twelve along their rows, facing the same way.
- A saved project now records where its building stands (`layout.site`). When that no longer matches, or a house
  plan has no record, the panels are kept and the layout opens as outdated. Moving a building later needs no more.

## Front page plays by default (2026-12-26, `ui-tweaks`)
The owner asked for the animation to play as soon as someone arrives, no circles or triangles around it, and less
empty space at the sides.

- The scene fills the first screen and shows the whole colony. The day loops, December then June, while it is in view.
- Decided without asking: it also plays when the system asks for reduced motion, because only light and shade move.
  The camera stays still for those visitors, and there is a pause button.
- The two doors are full-width pictures, the spots section has a ranking of every open spot, the limits stand in three
  columns, and the closing sun has the colony's skyline. How it works lost its triangle; other inner pages keep theirs.
- Fixed after a browser check at 320 to 2560 px: the tower's note no longer runs off windows under 1,200 px, the day
  controls keep one height on phones, the closing sun stands above its heading at 320 px, and the plan shown without 3D
  fits beside the text. Checked in Chrome only.


## Gemini production configuration repair (2026-12-26)
- Live Worker health reported a configured API key and `gemini-2.5-flash`; a sample Solar Buddy question returned MODEL_UNAVAILABLE (provider HTTP 404).
- Google recommends newer models; align both Wrangler production and preview vars with the existing application default `gemini-3.5-flash-lite`. Keep the secret unchanged. Added deterministic model parity assertions to the existing advisor suite.
- Offline configuration regression: both checks failed before and passed after. Full app/build tests were unavailable in the remote connector workspace. Production deployment and generation verification require owner approval.

## Approved features from "Recommend new RoofRay features" (2027-01-01, branch `claude/project-thread-3adc7g`, PR #19)
The owner approved five features (one more, "plan your own roof", is skipped for now) and "Use both" for the
sourced Bangladesh prices and tariff.

- Demo polish: Bangla names for the eight buildings (`colony.buildingNames`); pitch opening's unsourced figures cut;
  the 1024 px tab overflow (L4) was already gone on main (checked at 1024/1280/1440, EN and BN).
- Prices: Dhaka supplier prices, Sept 2026 (panels ৳22/W, inverter ৳18,400/kW, mounting ৳14,000/kW, ৳40,000 fixed).
  Tariff: BERC LT-A slabs from the June 2026 bill, 5% VAT, netted monthly (`src/calculations/tariff.ts`); export
  ৳10.50/kWh for 3 years. A typed price keeps the flat model. Demo payback 7.5 -> 3.7 years.
- Loan card (`financial.loan`) and backup card (`energyProfile.backup`), both computed in the store.
- Quote sheet (Advanced, report page 2, `financial.costBreakdown`) and share link (`src/store/shareLink.ts`).

Open decisions (decided without asking; owner to confirm):
- After the 3-year incentive, export earns the export share (default 50%) of ৳10.50. No source for later years.
- The ৳10.50 export applies to systems installed by 28 Feb 2027; the app does not check the install date.
- Loan terms and backup settings are saved with the project and carried by share links (2027-01-01); an older project gets the example values.
- A share link that cannot be opened only logs a console warning; there is no on-screen notice yet.
- Bangla building names are transliterations; the pitch opening is new wording.
- The 6-slide pitch deck now says 3.7 years (updated 2027-01-01).


## User-friendly features (owner-approved 2027-01-01; appliance picker skipped; only bill in taka kept)
- Bill in taka: Bangladesh usage step starts in "Bill ৳" mode; `unitsForMonthlyBill` inverts the BERC slab charge (energy charge + VAT only; demand charge and meter rent are not modelled, so a full bill reads slightly high).
- WhatsApp share, Listen (browser voice) and the Small / My use / Full roof cards were built, then removed at the owner's request the same day (the voice was hard to understand; the others were not wanted). Don't re-add without asking.
- Simple first screen: already on main (place, building, use on one page); no further change, to keep text short.
- Open: preset buttons still show kWh in bill mode.

## Full-system review fixes (2027-01-02, branch `claude/project-thread-wjspai`)
The owner asked for a whole-system bug review, then to fix every bug found. Regression suites: `tests/reviewFixes.test.ts`
and `tests/nodeServerSafety.test.ts` (both failed before the fixes).

- A roof result is only reused in the city it was worked out for. Before, picking a building again after a city change
  showed "Checking your roof… 100%" forever and Generate failed.
- Reset view or a building switch while a layout is generating no longer leaves it stuck at "generating", and no longer
  gives the newly chosen building a layout it did not ask for.
- Node server only (`server/server.ts`): X-Forwarded-For is read only with `TRUST_PROXY=1`; the AI daily quota counts only
  valid requests (as on the Worker); listing and deleting projects needs a local caller or `PROJECTS_API_TOKEN`.
  Decided without asking: a Render-style deployment must now set `TRUST_PROXY=1`, or all visitors share one rate limit.
- Layout and Solar Buddy error messages are shown in Bangla in the Bangla app (Solar Buddy uses the server's error code).
- `window.__three` is set only in development builds.
