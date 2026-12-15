# RoofRay roadmap

Source: the approved audit reports, Report A (physics, https://claude.ai/artifact/XybJXgrGyeeokQwZ8sVvQC)
and Report B (product and UX, https://claude.ai/artifact/EpHRgrKLCG4636LyHfvQaD), section
"Prioritized implementation plan". Task ids are the reports' ids; the user's names A1 and A2 are U1 and E1.
Each task is one reviewable change with its own tests. Details and formulas are in the reports.

## Engineering track (physics, Report A)
| # | Change | Depends on | Size |
|---|---|---|---|
| E1 | Extended reference fixtures: NASA DIFF, T2M, T2M_MAX, WS2M; PVGIS H(i)_m, l_aoi, l_tg | none | Small |
| E2 | NASA request adds ALLSKY_SFC_SW_DIFF, T2M_RANGE, WS2M; parse them; version the `nasa_power_*` cache key so old 7-day entries are refetched | E1 | Small |
| E3 | D3 in one change: Martin–Ruiz glass angle (a_r 0.16), Faiman module temperature (γ per panel type via new `PanelType.tempCoeffPmaxPerK`), PR 0.82 replaced by 14% system loss; new basis value; invalidate cached analyses without new fields | E2 | Medium |
| E4 | D2 as a pair: NASA beam/diffuse split plus per-cell sky-view hemisphere raycast (never the split alone). Acceptance includes London's full-chain band (annual ±5%, monthly nRMSE < 6%), pending since E3 | E3 | Medium–large |
| E5 | Docs, `src/pages/docsData.ts`, `docs/data-sources.md`, advisor basis wording for the new model | E3, E4 | Small |

Data correction (verified 2026-12-14, recorded in E1): Report A named T2M_MAX for the daily
temperature cycle, but climatology T2M_MAX is a record extreme and T2M_MAX_AVG is not a mean daily
maximum either. Climatology T2M_RANGE matches the mean daily range (London JAN 5.33 vs 5.44 from
daily data, JUL 10.02 vs 10.08), so E2/E3 use T2M and T2M_RANGE (daily max ≈ T2M + RANGE/2).

E3 rules (Report A): test asserts PR 0.82 is gone (double counting); no tuning; validation bands:
annual bias within ±5% Phoenix/London, ±7% Dhaka; monthly nRMSE < 6% Phoenix/London; Dhaka monthly ±30%.
Irradiance checked before energy. Roof-mounted temperature sensitivity case in tests.
Decision (2026-12-14, lead, recorded in runbook): Report A's bands were measured on its prototype,
which already included E4's NASA diffuse split. E3 alone leaves London's clear-sky-split irradiance
gap (+5.4% POA, winter +22–25%), so E3 enforces Dhaka and Phoenix full bands plus a loss-chain check
(E/POA vs PVGIS E/H(i), ±5%) in all cities; London's full band moves to E4 acceptance. No tuning.

## UI/UX track (Report B)
| # | Change | Depends on | Size |
|---|---|---|---|
| U1 | Project persistence: wire save/restore, validate, version | none | Small–medium |
| U2 | Quick fixes: single report mount, monthly-mode label, dialog roles and Escape, undefined animation classes, English strings in Bangla | none | Small |
| U3 | Shared UI parts: Button, Tabs, Dialog, Sheet, Stat, OverlayLayer, PanelDetails | U2 | Medium |
| U4 | Mobile layout: full-height 3D, bottom sheet, overlays into slots | U3 | Medium |
| U5 | Preferences store and header mode switch; Advanced Studio = today's tabs | U1, U3 | Small |
| U6 | Simple Mode: four-step flow, plain EN/BN wording, hidden advanced inputs, "Custom settings in use" line | U5 | Medium–large |
| U7 | Theme: token migration folder by folder in dark, then light values, then `sceneTheme.ts` | U3 | Large |
| U8 | Advanced Studio detail views (per-month weather factor, per-panel monthly kWh, assumptions list) | E3, U5 | Medium |

## Cross-track rules
- E3 and any U task that edits `src/store/useSolarStore.ts` must not be open at the same time.
- Simple Mode copy must not quote fixed savings figures (E3 moves Dhaka about −9%/year).
- Execution order used by the runbook: E2, E3, E4, E5, U2, U3, U4, U5, U6, U7, U8.
- Release candidate status (2026-12-15): E1–E5, U1–U6, S1, and U8 (plus post-roadmap 3D assets, M1, M2, L1, L2, Move Panel UX, and Desktop QA) are consolidated linearly in `release/roofray-desktop-v3.4-rc1` (from `d5a21f7`). U7 (light theme) remains deferred (Dec 15 UI experiment rejected); real-phone testing and L3–L4 remain deferred.
