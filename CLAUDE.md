# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

RoofRay is a bilingual (English/Bangla) web app that plans rooftop solar on a 3D sample neighbourhood.

## Where to look first
- `ROOFRAY_HANDOFF.md`: state, feature inventory, open issues, browser-check recipe. Its branch and building
  counts can lag: trust `git status` and the newest (last) sections of `ROOFRAY_AUTONOMOUS_RUNBOOK.md`, which
  also holds the checkpoint procedure and open decisions. Original task order: `ROOFRAY_ROADMAP.md`.
- `MISTAKES.md`: past bugs and prevention rules; read before touching the 3D scene, shortcuts or form fields.
- `PRODUCT.md` and `DESIGN.md`: read before any UI or copy change.
- `.agents/skills/roofray-*/SKILL.md`: short guides for persistence, solar physics, 3D geometry and release checks.
- `GEMINI.md` and `.agents/rules/roofray.md` are older. Where they conflict with this file (they ask for the
  paid test scripts), this file wins.

## Git safety
- Work only in this folder. Never touch the docs worktree (`D:\Projects\RoofRay-docs` on the owner's PC).
- Never modify `main`, merge, force-push, rebase, deploy (`npm run deploy`, `wrangler deploy`).
- Never `git reset`, `git clean`, `git restore` on user changes, `git add .`/`-A`, switch branches.
- Never touch stashes: no stash, pop, apply or drop.
- Stage files by name. Commit and push only verified milestones to the current branch.
- Never commit `.env`, `.dev.vars` or secrets; never open or print them.

## Commands
- Dev server: `npm run dev` (port 3000; planner at `/app`). It also serves the advisor API.
- All tests: `npm test`. It stops at the first suite that fails, so later suites have not run.
- One suite (there is no test framework or name filter; call the suite's exported function):
  `npx tsx -e "import('./tests/sunPosition.test.ts').then(m => m.runSunPositionTests())"`
- Worker tests: `npm run test:worker`. Types: `npx tsc --noEmit -p .`. Build: `npm run build`. There is no linter.
- Never run `test:wrangler`, `test:integration`, `test:browser`, `test:gemini`, `test:all`, or any
  browser step that triggers the AI advisor: they can spend real Gemini credits.
- No new dependencies, no `npm install` (`npm ci` on a fresh clone only).

## Architecture

**Two apps, one bundle.** `src/RootApp.tsx` lazy-loads either the planner (`src/App.tsx`, `/app`) or the public
site and docs (`src/site`). Addresses live in `src/router/routes.ts`. The two have separate visual designs.

**Calculation pipeline.** `src/simulation`, `src/optimization` and `src/calculations` are pure TypeScript: no React,
Three.js or store imports. `src/store/useSolarStore.ts` orchestrates them:
1. Inputs: building (`src/data/colony.ts`, which adds 22 houses to the eight in `buildings.ts`), city, and NASA
   POWER weather (`src/services/solarResourceService.ts`), with a labelled clear-sky fallback.
2. `annualAnalysis.ts` ray-traces every roof cell in a Web Worker (`analysis.worker.ts`), or synchronously where
   there is no Worker, as in tests. `calculateLiveShading` does the same for the current moment only.
3. `src/optimization` places panels; `yieldModel.ts` gives each panel's yield from the analysis.
4. `computeDerivedSnapshots` in the store turns yields into energy, money, emissions and the recommendation.
   Every screen and the report read these results; compute a figure once here, not again in a component.

Coefficients and defaults live in `src/config/assumptions.ts`.

**Geometry is shared by physics and drawing.** Scene axes: north = -Z, east = +X, up = +Y; azimuth is clockwise from
north. `src/simulation/roofShape.ts` defines slopes, heights and solids for shading, placement and `src/three`
alike, so a visual roof change is also a physics change. Buildings are deep-frozen constants.

**AI advisor.** `src/server/advisorService.ts` (with retrieval from `src/rag`) has three hosts that must stay in step:
the Cloudflare Worker `src/worker/index.ts` (production), `server/server.ts` (Node) and the middleware in
`vite.config.ts` (dev). The model explains computed results; it never produces figures. The key stays server-side.

**Persistence.** `src/store/projectPersistence.ts` autosaves a versioned project to localStorage, with backups,
rejected copies and conflict detection between tabs.

## Engineering rules
- Test first: a regression test must fail before the fix and pass after.
- Each suite in `tests/*.test.ts` exports `run…Tests()` returning `{passed, failed}` and must be wired into the
  aggregator `src/tests/calculations.test.ts`; an unwired suite never runs.
- Many tests read source, copy and docs as text, so a wording or file move can fail them. Update a test only when
  the behaviour it guards was meant to change; never delete or weaken one to get a pass.
- Physics: no tuning coefficients to match references; reference data only from recorded fixtures
  (`tests/fixtures/solarReferenceData.ts`), never live calls in tests; never invent values.
- Bump `YIELD_MODEL_VERSION` when panel yields change and `ANNUAL_ANALYSIS_VERSION` when the analysis output
  changes shape; otherwise stale saved or cached results are reused.
- After a change to the yield or price model, run `npx tsx scripts/siteFigures.ts` to refresh
  `src/site/figures.json`; `publicClaims.test.ts` also pins the figures quoted in `docs/`.
- Persistence: never silently discard or overwrite a saved project; project data stays separate from UI preferences.
- Every user-facing string needs English and Bangla: planner text in `src/i18n/translations.ts`, site text in `src/site`.
- Ask the user before product decisions (wording, numbers shown to users, UX flows not specified
  in the roadmap). Record open decisions in the runbook instead of guessing.
- Keep reports and tool output short. Report only verified results.
