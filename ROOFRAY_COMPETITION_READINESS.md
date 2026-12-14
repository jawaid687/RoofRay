# RoofRay competition readiness (2026-12-14)

**Verdict: CONDITIONALLY READY.** No known critical or high defect in the app. Before the competition,
decide the two report claims below and try the demo once on a real phone.

## Commits
| Branch | Head | Pushed |
|---|---|---|
| `feature/roofray-dual-mode-ux` (app design) | `297cc5f` (code), then this report | yes, local = GitHub |
| `feature/roofray-pre-docs-cleanup` (engine) | `22f8ab5` | yes, local = GitHub |
| `main` | `54ef52b`, untouched | |

Engine: E3 `f9b1f5f`, E4 `8d2d394`, E5 `22f8ab5`. Design: U2 `b1eb296`, U3 `9d3987f`, U4 `29706c0`,
U5 `938d990`, U6 `c23b734`, review fixes `ae58fd4` `73c6f30`, U8 `5b71607` `0de7348` `297cc5f`.
**U7 (light theme): DEFERRED, not done.** Existing theme tokens are untouched. Nothing merged or deployed.

## Test results (at `297cc5f`)
- `npm test`: 1357 passed, 0 failed. Worker tests: 57 passed. Type check, production build, diff check: clean.
- Not run: integration, Wrangler, browser and Gemini test scripts (they can spend Gemini credits).

## Scientific validation
1 kWp, unshaded, 10° tilt, 14% system loss, recorded NASA POWER data against recorded PVGIS 5.3 results.
This compares two models; it is not a comparison with measured output.

| City | RoofRay kWh/kWp/yr | PVGIS | Annual gap | Monthly nRMSE | Worst month |
|---|---|---|---|---|---|
| Dhaka | 1315 | 1325 | -0.8% | 10.4% | January -18.7% |
| Phoenix | 1726 | 1708 | +1.1% | 2.9% | June +4.1% |
| London | 945 | 920 | +2.7% | 3.6% | January +9.2% |

Say "annual estimate within 3% of PVGIS for three cities". Do not claim monthly accuracy for Dhaka.

## Browser results (installed Chrome, headless; AI endpoints blocked)
- Simple ↔ Advanced: saved project identical before and after. Reload: project and view preference kept.
- Detail tables (desktop 1440×900, phone 360×740): 12 months, one row per panel, 5 roof areas, 20 years;
  no sideways overflow, no console errors.
- Touch (390×844 EN, 360×740 and 320×568 BN, 768×1024 EN): tap to inspect, orbit, pinch, place and fill pass.
  The P2.6.2 gesture files are unchanged.
- Bangla: interface and report are translated; names, units and data-source titles stay in English.
- Found and fixed in these runs: the new detail tab redrawing endlessly, the Bangla report mostly English,
  and the phone panel card's close button off screen.

## Decide before presenting
1. The report says **"VALIDATED DIGITAL TWIN"**. Nothing is validated against a real roof. Suggest "3D roof model".
2. The report says its financial model **conforms to SREDA 2025 and IEEE 1547** rules. I have not verified
   this. Suggest removing the claim.

## Remaining issues
Medium
- Default tariffs, costs and emission factors were not re-checked against their sources in this run.
- At 360×740 in Bangla, the Advanced planner's scrolling area is very short until the panel is dragged up.
- `npm audit`: one critical advisory (`cross-spawn`, pulled in by `@react-three/drei` through `cross-env`;
  a command-line helper, not used by the running web app) and two moderate (`vite`, `postcss-selector-parser`).
  Fixing means updating packages, which I did not do.

Low
- Some Advanced and advisor text, panel category and place names are still English in Bangla.
- On a phone a guide card can cover part of the control it points at.
- If two tabs save at the same instant, both can pause saving; "Load latest" recovers.
- The last small fix (`297cc5f`) was tested but not independently reviewed again.

Not tested: a physical phone, Safari or Firefox, and the AI advisor.
