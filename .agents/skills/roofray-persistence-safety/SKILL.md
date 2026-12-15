---
name: roofray-persistence-safety
description: Use for RoofRay autosave, restore, migrations, recovery copies, competing tabs, or actions that can replace the active project.
---

# RoofRay persistence safety

- **Inspect.** Start with `src/store/projectPersistence.ts` and the action that can replace the project. For building-switch confirmation, follow `src/store/useBuildingSwitch.ts` from the header, Planner, or scene. Keep `src/store/useSolarStore.ts` reads limited to the relevant mutation and related history handling.
- **Procedure.** Track the open project, persisted active document, and recovery entries separately. Use the existing serialization, validation, and recovery paths. For guarded replacement, exercise an edit inside the autosave debounce and verify the recoverable document before the destructive mutation. Check conflicts both before and after delivery of the storage event.
- **Tests.** Start with `tests/projectPersistence.test.ts` for schema, legacy migration, and reload. Use `tests/projectDataSafety.test.ts` for pending edits, cancellation, backup failure or quota, unavailable storage, and competing writes. Include the relevant undo/redo checks and exercise affected user entry points in a fresh desktop browser session. Use a second tab for real cross-tab checks when that behavior changes.
- **Failure conditions.** An unpersisted edit disappears, another tab's save is overwritten, a recovery copy is lost or silently reordered incorrectly, or a blocked operation still clears the open layout.
- **Completion.** Verify the intended document after reload or recovery, including its building, panel geometry and latest relevant edits. Record the preserved document and any remaining localStorage race or retention limit relevant to the change.
