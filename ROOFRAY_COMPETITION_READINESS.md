# RoofRay competition readiness (2026-12-14)

**Verdict: CONDITIONAL.** It stays conditional until the app has been tried on a real phone. No known
critical or high defect in the app itself.

## Commits
| Branch | Head | Pushed |
|---|---|---|
| `feature/roofray-dual-mode-ux` (app design) | latest code and pitch `431ce81`; the branch head is the later commit that holds this report | yes |
| `feature/roofray-pre-docs-cleanup` (engine) | `22f8ab5` | yes, local = GitHub |
| `main` | `54ef52b`, untouched | |

Engine: E3 `f9b1f5f`, E4 `8d2d394`, E5 `22f8ab5`. Design: U2 `b1eb296`, U3 `9d3987f`, U4 `29706c0`,
U5 `938d990`, U6 `c23b734`, review fixes `ae58fd4` `73c6f30`, U8 `5b71607` `0de7348` `297cc5f`,
claim corrections `e211a6c`.
**U7 (light theme): DEFERRED, not done.** Existing theme tokens are untouched. Nothing merged or deployed.

## Test results (at `431ce81`)
- `npm test`: 1373 passed, 0 failed. Worker tests: 57 passed. Type check, production build, diff check: clean.
- Not run: integration, Wrangler, browser and Gemini test scripts (they can spend Gemini credits).

## PVGIS comparison (model-to-model annual, not real-world validation)
1 kWp, unshaded, 10° south, recorded NASA POWER inputs against recorded PVGIS 5.3 results. Both are
models. Nothing has been compared with a metered system.

| City | RoofRay kWh/kWp/yr | PVGIS | Annual difference |
|---|---|---|---|
| Dhaka | 1315 | 1325 | -0.8% |
| Phoenix | 1726 | 1708 | +1.1% |
| London | 945 | 920 | +2.7% |

Safe wording: "annual model estimates within 3% of PVGIS for three cities". Monthly agreement is not
claimed: Dhaka's months differ by up to about 19%.

## Browser results (before the claim corrections; installed Chrome, headless; AI endpoints blocked)
- Simple ↔ Advanced: saved project identical before and after. Reload: project and view preference kept.
- Detail tables (desktop 1440×900, phone 360×740): 12 months, one row per panel, 5 roof areas, 20 years;
  no sideways overflow, no console errors.
- Touch (390×844 EN, 360×740 and 320×568 BN, 768×1024 EN): tap to inspect, orbit, pinch, place and fill pass.
  The P2.6.2 gesture files are unchanged.
- Bangla: interface and report are translated; names, units and data-source titles stay in English.
- Found and fixed in these runs: the new detail tab redrawing endlessly, the Bangla report mostly English,
  and the phone panel card's close button off screen.

## Claims corrected
- "VALIDATED DIGITAL TWIN" is now "3D Roof Model" (English and Bangla).
- Removed: the financial model "conforms to" SREDA 2025 and IEEE 1547; public pages saying the app applies
  or checks SREDA load and transformer limits.

## Remaining risks
Unverified financial assumptions (none re-checked against a source; payback and savings depend on them)
- Bangladesh: tariff ৳10.50/kWh, installed cost ৳85,000/kW, fixed fee ৳25,000, 120 BDT per USD.
- Elsewhere: tariff $0.165/kWh, installed cost $1,850/kW plus $2,400.
- Exported power credited at 50%, panel ageing 0.5% a year, upkeep 1% of cost a year, over 20 years.
  No tariff rise, inflation or loan interest.
- Grid emission factors 0.62 (Bangladesh) and 0.42 (elsewhere) kg CO₂/kWh.
- The code labels some of these as SREDA, BPDB or NREL figures; those labels are unverified too.

Pitch script (corrected)
- Its demo figures are reproducible: choose Dhaka, click Run Demo, default building. 26 panels of 400 W,
  10.4 kW, about 11,800 kWh a year, 7.5-year simple payback at ৳10.50/kWh. A test checks them against the
  engine on recorded NASA POWER data. The browser gave the same with live data.
- No emission factor figure and no internal test counts.
- Its opening problem statement (two-week survey, over $1,000, 30% to 50% shading loss) has no source here.
  Check or cut it before presenting.

Other material that may contradict the app (not edited)
- Some documents say 0.637 kg CO₂/kWh; the app assumes 0.62, which is not independently verified.
- Some documents still give the superseded 70% sanctioned-load limit and old test counts.
- The in-app tutorial says advisor citations are "verified" and include IEEE; not checked.

Software
- `npm audit`: one critical advisory (`cross-spawn`, pulled in by `@react-three/drei` through `cross-env`;
  a command-line helper, not used by the running web app) and two moderate (`vite`, `postcss-selector-parser`).
  Fixing means updating packages, which was not done.

Medium
- At 360×740 in Bangla, the Advanced planner's scrolling area is very short until the panel is dragged up.

Low
- Some Advanced and advisor text, panel category and place names are still English in Bangla.
- On a phone a guide card can cover part of the control it points at.
- If two tabs save at the same instant, both can pause saving; "Load latest" recovers.
- The in-app data sources table and `GEMINI.md` still list the SREDA limits; the app does not check them.

Not tested: a physical phone, Safari or Firefox, and the AI advisor.
