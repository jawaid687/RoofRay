# RoofRay autonomous runbook

Live state. Update after every milestone. Rules: `CLAUDE.md`. Order: `ROOFRAY_ROADMAP.md`.

## Resume procedure
1. `git branch --show-current` must be `feature/roofray-pre-docs-cleanup`; `git status --short` clean
   (or only the files of the task marked IN PROGRESS below); `git fetch origin feature/roofray-pre-docs-cleanup`
   and confirm local == remote.
2. Find the first task below that is not DONE. If IN PROGRESS, read its notes, run `npm test`, continue.
3. Per task: failing test first → implement → targeted tests → one independent review → fix verified
   findings → `npm test`, `npx tsc --noEmit -p .`, `npm run build`, `git diff --check` → commit by
   file name → push → update this file (commit + push it with the task).

## Baseline
- 1067 tests pass (`npm test`), 57 worker tests, type check and build clean after E2.

## Status
| Task | State | Commit | Notes |
|---|---|---|---|
| U1 (A1) persistence | DONE | d211bd3 | Open product decisions below |
| E1 (A2) fixtures | DONE | fdd85c8 | `PHYSICS_REFERENCE_LOCATIONS` |
| E2 NASA request + cache version | DONE | (this commit) | DIFF, T2M_RANGE, WS2M on `monthly[]`; cache `nasa_power_v2_` + schemaVersion 2 |
| E3 D3 glass angle + temperature + 14% loss | NEXT | | Use T2M + T2M_RANGE, not T2M_MAX |
| E4 D2 diffuse split + sky view | TODO | | |
| E5 docs and advisor wording | TODO | | |
| U2 quick fixes | TODO | | |
| U3 shared UI parts | TODO | | |
| U4 mobile layout | TODO | | |
| U5 preferences + mode switch | TODO | | |
| U6 Simple Mode | TODO | | |
| U7 theme | TODO | | |
| U8 Advanced Studio detail views | TODO | | |

## Open decisions for the user (do not guess)
- U1: notice when saving is held back, and a way to recover backups?
- U1: ask about a legacy 0.15 tariff, or keep flagging it as unconfirmed?
- U1: should `?city=` change a restored project or only the view?
- U1: should the demo plan replace the saved project?

## Known facts
- NASA climatology T2M_MAX is a record extreme, not a mean daily max; T2M_MAX_AVG is a mean of yearly
  monthly maxima. Neither is a typical daily maximum (see fixture header).
- PVGIS l_aoi/l_tg are annual only.
