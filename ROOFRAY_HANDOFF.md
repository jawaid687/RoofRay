# RoofRay handoff

Read this first. It is self-contained; open the linked files only for detail. Labels: **VERIFIED**
(checked on the date shown), **REPORTED** (from earlier records, not rechecked), **ASSUMPTION**, **PENDING**.
Last checkpoint: 2026-12-15 (Asia/Dhaka).

## A. Snapshot
- **What:** RoofRay, a bilingual (English/Bangla) web app that plans rooftop solar on a 3D
  neighbourhood: sun and shade simulation, panel layout, energy, money and carbon estimates, report,
  and an optional Gemini advisor. All buildings are sample buildings, not real addresses.
- **Status:** VERIFIED feature branches are pushed; nothing is merged into `main` by this work.
  Deployment: not performed by this work; what is live online is unknown (REPORTED: `MISTAKES.md`
  on the docs branch names `https://roofray.roofray.workers.dev`).
- **Active branch:** `feature/roofray-background-buildings`.
- **Latest verified code commit:** `b23db99`. Documentation commits (this file) sit on top of it.
- **Next task:** none approved. Owner to review the building layout fix.
- **Priority (owner, 2026-12-15):** desktop/web first. Real-phone testing and mobile polish are
  deferred until the website is functionally and visually complete.

## B. Architecture
| Area | Where |
|---|---|
| Frontend: React 19, TypeScript strict, Vite, Zustand, Tailwind | `src/components`, `src/store`, `src/router`, `src/pages` (docs pages) |
| 3D: Three.js with React Three Fiber and drei | `src/three` (`Scene`, `Neighborhood`, `BuildingMesh`, `streetLayout.ts`) |
| Buildings and rooftop obstacles (8 buildings, 15 obstacles) | `src/data/buildings.ts` |
| Blender to GLB assets | `assets/blender/build_assets.py`, `roofray_assets.blend`, `public/models`, `src/three/assets`, test scene `/asset-lab.html` |
| Sun, shade, sky view, annual analysis (web worker) | `src/simulation` (pure TypeScript, box occluders) |
| Weather: NASA POWER climatology, clear-sky model as fallback | `src/services/solarResourceService.ts`, `src/simulation/clearSky.ts` |
| Energy, money, emissions | `src/calculations`, constants in `src/config` |
| Persistence (localStorage, versioned, backups) | `src/store/projectPersistence.ts`; view preference is separate |
| Report (browser print) and dialogs; project state can be exported and imported as JSON in code | `src/components` (`useReportStore`), `useSolarStore` |
| Modes: Simple (four steps) and Advanced Studio; EN/BN | `usePreferencesStore`, `store/uiMode.ts`, `components/planner`, `src/i18n` |
| Server: Cloudflare Worker (production), Node server and Vite middleware | `src/worker/index.ts`, `server/`, `vite.config.ts`, `wrangler.jsonc` |

## C. Completed work
All commits below are VERIFIED (2026-12-15) as ancestors of `15c9200`, present on GitHub, and not in
`main`. Test counts and reviews in the last two columns are REPORTED unless dated 2026-12-15.

| Milestone | Commits | Notes, tests, review |
|---|---|---|
| Yield engine, parapet shading, orientation fixes | `2012ec7`..`a839919` | Before this record. |
| Visuals, Cloudflare setup, onboarding, planner, economics, touch (P2.x) | `ed77e5a`..`d35ecf9` | `38ecff6`, `d35ecf9` |
| Audit fixes D2, D3, D7, D8 | `9869c15` | |
| A1 (U1) project persistence | `d211bd3` | Open decisions in I |
| A2 (E1) reference fixtures | `fdd85c8` | `tests/fixtures/solarReferenceData.ts` |
| E2–E5 solar model and docs | `d34ce34`, `f9b1f5f`, `8d2d394`, `22f8ab5` | Model-to-model annual vs PVGIS 5.3: Dhaka −0.8%, Phoenix +1.1%, London +2.7% |
| U2–U6 dual-mode UX | `b1eb296`, `9d3987f`, `29706c0`, `938d990`, `c23b734`, `73c6f30` | U4–U6 wording is provisional |
| U7 light theme | none | DEFERRED, not implemented |
| U8 detail tables, final QA, claim and pitch corrections | `297cc5f`, `e211a6c`, `0f0ba83` | `ROOFRAY_COMPETITION_READINESS.md` |
| Road layout: ring road around the buildings | `7b8a2e5` | 1385 tests, independent review |
| Phase 1: Blender PoC (building, tree, HVAC, tank) | `b67f3ca` | 1418 tests, independent review, findings fixed |
| Phase 2A: HVAC, tank, utility room in the app | `15c9200` | 2026-12-15: 1424 tests, 57 worker, tsc, build, review and fixes; shading, annual analysis, layout and energy byte-identical to `b67f3ca` |
| Phase 2B: instanced trees (3 shapes, 12 street + 5 garden), loader on demand | `0564632` | 2026-12-15: 1447 tests, 57 worker, tsc, build, review and fixes; energy results byte-identical to `e499ab6` |

The branches are one straight line: `main` → `pre-docs-cleanup` (22f8ab5) → `dual-mode-ux` (0f0ba83) →
`road-layout` (7b8a2e5) → `blender-assets-poc` (b67f3ca) → `asset-integration` (e499ab6) →
`tree-instancing` (4723053) → `background-buildings`. Merging the last one
brings in everything above.

## D. Git state (VERIFIED 2026-12-15)
- Branch `feature/roofray-background-buildings`: code `b23db99` plus a documentation commit, pushed, clean.
- `main` = `origin/main` = `54ef52b`.
- Worktrees: `D:\Projects\RoofRay` (this) and `D:\Projects\RoofRay-docs`
  (`feature/roofray-live-docs`, `2d3df00`, clean). Never touch the docs worktree.
- `feature/roofray-live-docs` (`2d3df00`) is pushed to GitHub and in sync (2026-12-15). Its 3 commits
  (`525025b` mistake log and `_redirects` removal, `eab730c` team section removed from docs, `2d3df00`
  Bangla docs) are still not merged into the active branch.
- **Only on the owner's PC (not on GitHub):** `.env`, `.dev.vars` and two stashes. Do not pop, drop or
  apply them without approval.
  - `stash@{0}` `77c416b`, 2026-11-21, backup-before-docs-integration (on `pre-docs-cleanup`), 17 files:
    early Cloudflare Worker setup (`src/worker/index.ts`, `wrangler.jsonc`, `worker-configuration.d.ts`,
    `.dev.vars.example`, `scripts/workerTest.ts`, `scripts/wranglerDevTest.ts`, `package.json`),
    `README.md`, `MISTAKES.md`, `.gitignore`, `.agents/skills/belt/SKILL.md`, small edits to `App.tsx`,
    `ViewportControls.tsx`, `CameraGuidanceToast.tsx`, `advisorService.ts`, `useSolarStore.ts`,
    `tests/m6Performance.test.ts`. ASSUMPTION: much of it was committed later; not compared.
  - `stash@{1}` `bb8866a`, 2026-11-20, Planner UX redesign (on `planner-immersive-ux`): 9 changed files
    (`translations.ts`, `ControlPanel.tsx`, `browserTest.js`, `LocationTimeCard.tsx`, `App.tsx`,
    `Header.tsx`, `useSolarStore.ts`, `SunVisualizer.tsx`, `BuildingMesh.tsx`) and 3 untracked files
    (`FloatingViewControls.tsx`, `UnifiedTimeline.tsx`, `GuidedTour.tsx`).
- Check again with: `git status -sb; git stash list; git worktree list; git log --oneline -3`.

## E. Tasks, in the approved order
- **Completed:** everything in C.
- **In progress:** none.
- **Building layout fix (`b23db99`):** moved Oakridge to (18, -2), Civic Archive to (1.5, -22), Meridian Tower
  to (-16, 13), Foundry to (-1, 32), Meadowview to (36, 1). Every pair at least 2 m apart (tested); ring
  road unchanged. The tower shades 34 Apex cells at the opening time. Apex yearly sun -10% (SF), -7%
  (Dhaka); demo now 22 panels, 9.9 kW, about 11,500 kWh, 7.2 years. Saved layouts recompute.
- **Phase 2C removed (`f9fdb8a`):** three scenery buildings were built (`650ebfd`), and the owner disliked them
  outside the ring road, both as custom Blender models and in the eight buildings' style. Reverted. Do not
  add outer buildings again without a new request. Later: shrubs, street furniture, antennas.
- **Blocked:** none.
- **Deferred:** U7 light theme; real-phone testing and mobile polish.

## F. Invariants
1. Solar accuracy: no tuning to match references; reference data only from recorded fixtures.
2. Never silently discard or overwrite a saved project; project data stays apart from UI preferences.
3. Do not change financial assumptions or tariffs without the owner.
4. Do not move or resize the 8 buildings or their obstacles without approval.
5. Visual models must fill exactly the boxes the shading engine uses. Trees stay visual only.
6. Keep Simple and Advanced modes, desktop mouse controls, EN/BN and P2.6.2 touch files
   (`TouchGestureLayer.tsx`, `touchGesture.ts`) working and unchanged unless asked.
7. No unrelated refactoring; no new dependencies or `npm install` without approval.
8. Test first: a regression test fails before the fix.

## G. Testing
Run: `npm test`, `npm run test:worker`, `npx tsc --noEmit -p .`, `npm run build`, `git diff --check`.
**Never run** `test:wrangler`, `test:integration`, `test:browser`, `test:gemini`, `test:all`, or anything
that triggers the AI advisor (real Gemini credits). Never `npm run deploy` or `wrangler deploy`.

VERIFIED on `b23db99` (2026-12-15): 1450 app tests and 57 worker tests pass, type check and build clean.
Browser: headless installed Chrome at 1440 and 390 wide with `/api/ai/*` blocked; dev server
`npx vite --port <free> --strictPort` (stop only the process you started). Playwright is not installed
on the owner's PC.
Limits: no physical phone, Safari or Firefox; AI advisor untested; one asset test only checks source text.
Blender 5.3.1 (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`), rebuild with
`blender --background --factory-startup --python-exit-code 1 --python assets/blender/build_assets.py`.

## H. Risks and known issues
- **Critical:** none known in the app.
- **High:** none known in the app. REPORTED: `npm audit` shows one critical advisory (`cross-spawn` via
  `@react-three/drei` → `cross-env`, a command-line helper not used by the web app); not updated.
- **Medium:** financial assumptions are unverified (Bangladesh ৳10.50/kWh, ৳85,000/kW, ৳25,000 fixed,
  120 BDT/USD; elsewhere $0.165/kWh, $1,850/kW + $2,400; export credit 50%; 0.62 / 0.42 kg CO₂/kWh),
  and some code labels naming SREDA, BPDB or NREL are unverified. The pitch script's opening market
  claims have no source. Oakridge and Civic Archive footprints overlap by 1 × 3 units. The only copy of
  the two stashes is on one PC.
- **Low:** some Advanced and advisor text is still English in Bangla; annual-analysis cache key ignores
  building geometry; app bundle is 1933 kB plus a 73 kB loader chunk; scene triangles rose with the trees;
  an auto layout run before NASA data arrives places a different panel count (17 vs 21 on Apex), seen
  in browser scripts, older than this work; a phone guide card can cover its
  target; two tabs saving at the same instant can both pause ("Load latest" recovers); `GEMINI.md` and
  the in-app sources table still list SREDA limits the app does not check.

## I. Owner decisions
- **Approved:** balanced environment, modern mixed-use, realistic low-poly; keep the ring road and the
  8 buildings; active building stays the focus; U7 deferred; header label "3D Roof Model"; desktop first.
- **Awaiting:** start of Phase 2B; moving Oakridge about 1.5 units (changes shading figures); merging
  and deploying.
- **Open product questions:** notice and recovery when saving is held back; legacy 0.15 tariff; whether
  `?city=` changes a restored project; whether the demo replaces the saved project; provisional wording
  in U4–U6.

## J. Resume instructions
1. Read this file, then `CLAUDE.md`. Only as needed: `ROOFRAY_AUTONOMOUS_RUNBOOK.md` (milestone notes),
   `ROOFRAY_ROADMAP.md`, `ROOFRAY_COMPETITION_READINESS.md`, `MISTAKES.md` (past mistakes), `GEMINI.md`
   (older architecture notes; this file wins where they differ).
2. `git fetch origin`, work on `feature/roofray-background-buildings` (or a new branch from it), confirm
   `b23db99` is an ancestor of HEAD and the tree is clean. If not, stop and report.
3. Do only the task the owner approves. Files for the last task: `src/three/Neighborhood.tsx`,
   `streetLayout.ts`, `assets/AssetModel.tsx`, `assets/manifest.ts`, `tests/assetPipeline.test.ts`,
   `tests/streetLayout.test.ts`.
4. Run the commands in G.
5. Prohibited: changing or pushing `main`, merge, force-push, rebase, deploy, `git reset/clean/restore`,
   `git add .`, touching stashes or the docs worktree, printing `.env` or `.dev.vars`.

### Resume prompt (copy into a new Claude or ChatGPT session)
> Continue the RoofRay project (GitHub `jawaid687/roofray`; on the owner's PC at `D:\Projects\RoofRay`).
> Check out `feature/roofray-background-buildings` and read `ROOFRAY_HANDOFF.md` and `CLAUDE.md` before
> anything else. Verify that `b23db99` is in the history and the working tree is clean; report any
> difference. Desktop/web comes first; skip phone testing. Do not merge, deploy, force-push, touch
> `main`, stashes or the docs worktree, or run Gemini test scripts. Do not repeat earlier audits. Tell me
> the next pending task from the handoff and wait for my approval before building. Keep the handoff
> updated as described in the runbook. If you cannot access the files, say so and do not guess.

## Checkpoint rule
Update this file (A, C, D, E, H, I and the date) after each milestone and verified push, before a risky
change or branch switch, when a session ends, and at any usage-limit or context warning. On a warning:
stop new work, record unfinished changes and their risk, last passing tests and the exact next action,
then give the owner a short report with: summary, verified state, remaining roadmap, risks and
decisions, and the resume prompt. Usage quota cannot be read; never state a percentage.
