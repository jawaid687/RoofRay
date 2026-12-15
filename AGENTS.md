# RoofRay: rules for Codex and other agents

Working repo `D:\Projects\RoofRay`, branch `main` (create a task branch from it; never commit to `main` without approval).

## Start
1. Read `ROOFRAY_HANDOFF.md` first (state, architecture, open issues, next task), then `ROOFRAY_ROADMAP.md`.
   Milestone notes: `ROOFRAY_AUTONOMOUS_RUNBOOK.md`. Past mistakes: `MISTAKES.md`.
2. Check `git status -sb`, `git stash list`, `git log --oneline -3`. Report any difference from the handoff.
3. Do only the task the owner approved. Desktop/web first; real-phone testing is deferred.

## How to work
- Preserve existing behaviour. No unrelated refactoring, no new dependencies, no `npm install`.
- Systematic debugging: find the root cause before any fix.
- Test first: a regression test must fail before the fix and pass after (wire new suites into
  `src/tests/calculations.test.ts`).
- Per task: implement → one independent read-only review → fix verified findings → verify with `npm test`,
  `npm run test:worker`, `npx tsc --noEmit -p .`, `npm run build`, `git diff --check`, and a desktop browser
  check of the changed feature.
- Physics: no tuning coefficients; reference data only from recorded fixtures; never invent values.
- Persistence: never silently discard or overwrite a saved project.
- Ask the owner before product decisions (wording, numbers shown to users, UX flows).

## Safety
- Never open, print or commit `.env`, `.dev.vars` or any secret.
- Never stash, pop, apply or drop the existing stashes. Never touch `D:\Projects\RoofRay-docs`.
- Never modify `main`/`master`, merge, rebase, force-push, deploy (`npm run deploy`, `wrangler deploy`), or
  run `git reset`, `git clean`, `git restore` on user changes, `git add .` or `git add -A`.
- Never run `test:wrangler`, `test:integration`, `test:browser`, `test:gemini`, `test:all`, or anything that
  calls the AI advisor (real Gemini credits) without the owner's permission.
- Stop only the processes you started, by their PID.

## Finish
Stage files by name, commit verified task-specific changes, push the feature branch normally, then update
`ROOFRAY_HANDOFF.md` and `ROOFRAY_AUTONOMOUS_RUNBOOK.md` and push them. Keep reports short and verified.
