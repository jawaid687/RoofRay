---
name: roofray-solar-regression
description: Use when investigating or changing RoofRay sun position, weather inputs, annual analysis, panel yield, or downstream solar figures and claims.
---

# RoofRay solar regression

- **Inspect the failing stage.** Trace sun position and irradiance through `src/simulation/`, weather inputs through `src/services/solarResourceService.ts`, or panel energy through `src/calculations/yieldModel.ts`. Open recorded inputs in `tests/fixtures/solarReferenceData.ts` and the applicable acceptance bands in `ROOFRAY_ROADMAP.md` only when the change needs a model comparison.
- **Procedure.** Compare irradiance before panel energy. Hold location, panel setup, and weather fixture constant between runs. Follow a changed result into its consumers and verify that automatic and manual placement use the same yield path. For missing weather inputs, verify the fallback basis shown to the user.
- **Tests.** Use `tests/sunPosition.test.ts`, `tests/nasaResource.test.ts`, or `tests/annualAnalysis.test.ts` for upstream changes. Run `tests/yieldModel.test.ts` and `tests/yieldAccuracyAudit.test.ts` when yield inputs or calculations change. Add `tests/solarReferenceFixtures.test.ts` for fixture changes and `tests/publicClaims.test.ts` when published demo figures are affected. Run the full repository verification gate after targeted checks.
- **Failure conditions.** A reference band fails, a change is unexplained at the first affected stage, or a fallback supplies a valid-looking estimate with the wrong basis.
- **Completion.** Record the fixture, changed metric, observed delta, and applicable band. Verify the affected display or report in the desktop browser when the change reaches the UI.
