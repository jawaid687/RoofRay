---
name: roofray-release-verification
description: Use when preparing evidence for a completed RoofRay engineering milestone or verifying the result before an authorized handoff or push.
---

# RoofRay release verification

- **Inspect.** Match the approved scope against the changed-file list. Use `package.json` for command definitions and `AGENTS.md` for the complete milestone gate. Read `ROOFRAY_HANDOFF.md` section D only when setting up a desktop check.
- **Procedure.** Collect the targeted test result and the independent review outcome before final checks. Re-run affected checks after fixes. Keep captured output out of the report unless it identifies a failure. Record the revision or worktree that produced each result.
- **Tests.** Execute the full verification matrix in `AGENTS.md`. For a changed desktop feature, start a fresh Vite instance with a separate browser profile, follow the handoff's Chrome CDP procedure, and block `**/api/ai/**` before navigation. Use DOM interaction for controls, real pointer coordinates for canvas picking, and store reads for assertions. For a skills-only change, validate frontmatter, discovery paths, referenced files, and the exact diff scope. Record browser applicability in the report.
- **Failure conditions.** A mandatory command fails or is skipped, the browser check exercises the wrong revision or path, a verified review finding is unresolved, or the diff includes unrelated files.
- **Completion.** Provide a short pass/fail record and what the desktop check demonstrated. Follow the current task's Git authorization and record the checkpoint after the approved milestone.
