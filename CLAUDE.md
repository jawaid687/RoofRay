# RoofRay: rules for Claude

Working repo `D:\Projects\RoofRay`. Read `ROOFRAY_HANDOFF.md` first: it names the active branch and
next task. Milestone notes and the checkpoint procedure are in `ROOFRAY_AUTONOMOUS_RUNBOOK.md`; the
original task order is in `ROOFRAY_ROADMAP.md`.

## Git safety
- Work only in this folder. Never touch `D:\Projects\RoofRay-docs` (docs worktree).
- Never modify `main`, merge, force-push, rebase, deploy (`npm run deploy`, `wrangler deploy`).
- Never `git reset`, `git clean`, `git restore` on user changes, `git add .`/`-A`, switch branches.
- Never touch stashes (`stash@{0}`, `stash@{1}`): no stash, pop, apply or drop.
- Stage files by name. Commit and push only verified milestones to this branch.
- Never commit `.env`, `.dev.vars` or secrets; never open or print them.

## Commands
- Tests: `npm test` (aggregator `src/tests/calculations.test.ts`; each suite in `tests/*.test.ts`
  exports `run…Tests()` returning `{passed, failed}` and must be wired into the aggregator).
- Worker: `npm run test:worker`. Types: `npx tsc --noEmit -p .`. Build: `npm run build`.
- Never run `test:wrangler`, `test:integration`, `test:browser`, `test:gemini`, `test:all`, or any
  browser step that triggers the AI advisor: they can spend real Gemini credits.
- No new dependencies, no `npm install`.

## Engineering rules
- Test first: a regression test must fail before the fix and pass after.
- Physics: no tuning coefficients to match references; reference data only from recorded fixtures
  (`tests/fixtures/solarReferenceData.ts`), never live calls in tests; never invent values.
- Persistence (`src/store/projectPersistence.ts`): never silently discard or overwrite a saved
  project; project data stays separate from UI preferences.
- Ask the user before product decisions (wording, numbers shown to users, UX flows not specified
  in the roadmap). Record open decisions in the runbook instead of guessing.
- Keep reports and tool output short. Report only verified results.
