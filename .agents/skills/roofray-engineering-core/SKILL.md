---
name: roofray-engineering-core
description: Use for an approved RoofRay implementation or bug investigation that needs a narrow reproduction, change boundary, and targeted test entry point.
---

# RoofRay engineering core

- **Inspect.** Locate the affected entry point and one layer of direct callers or consumers. Use the imports in `src/tests/calculations.test.ts` to find the smallest existing suite. Open the relevant handoff section for domain context.
- **Procedure.** Reproduce through the normal entry point and trace the unexpected value to its first divergence. Capture the baseline difference and use the same input after the change. Extend a matching suite when it already has the right fixtures.
- **Tests.** Run the owning suite first, then any adjacent suite that shares the changed contract. For an exported suite, invoke its runner with the existing `tsx` loader. For example, the PowerShell command below runs the persistence safety suite from the repository root. Use the full verification gate in `AGENTS.md` for the milestone.

```powershell
node --import tsx --input-type=module -e "const { runProjectDataSafetyTests } = await import('./tests/projectDataSafety.test.ts'); const result = await runProjectDataSafetyTests(); process.exitCode = result.failed ? 1 : 0"
```

- **Failure conditions.** The reproduction misses the normal user path, the proposed fix masks a different cause, or an adjacent caller's contract changes without authorization.
- **Completion.** Record the symptom, root cause, changed paths, and verified outcomes. For failed checks, retain the command, exit code, first actionable assertion or error, and short surrounding context. Expand the log only when needed to debug.
