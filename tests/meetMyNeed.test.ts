/**
 * D4 regression suite: "Meet My Need" must size the system to the smallest panel count whose
 * placed generation meets the annual demand, and must never report an infeasible target as met.
 *
 * Expected values are derived here from the actual engineering calculation, not hard-coded:
 * E(N) = Σ canonical annual kWh of the panels that placeSolarPanels() places for a target of N
 * (same roof geometry, setbacks, obstacles, shading and yield model the optimizer must use).
 * The correct "need" size is N* = min { N : E(N) ≥ annual demand }, or the full roof when no N
 * reaches the demand. Analyses run synchronously from recorded NASA POWER fixtures (no network).
 */

import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { CITY_PRESETS, SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { runAnnualAnalysisSync, convertAnnualOutputToSolarAnalysisResult } from '../src/simulation/annualAnalysis';
import { createPanelYieldContext, PanelYieldContext } from '../src/calculations/yieldModel';
import { parseNasaPowerPayload } from '../src/services/solarResourceService';
import { placeSolarPanels } from '../src/optimization/panelPlacement';
import { runOptimization } from '../src/optimization/optimizationEngine';
import { evaluatePanelSolarPotential, getPanelBounds } from '../src/optimization/manualPlacement';
import { REFERENCE_LOCATIONS, toNasaPayload, ReferenceLocation } from './fixtures/solarReferenceData';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { Building, OptimizationMode, PanelType, PlacedPanel, SolarAnalysisResult } from '../src/types';

export async function runMeetMyNeedTests() {
  console.log('🎯 Starting D4 "Meet My Need" Sizing Test Suite...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  interface Scenario {
    label: string;
    bldg: Building;
    analysis: SolarAnalysisResult;
    ctx: PanelYieldContext;
  }

  function scenario(bldg: Building, loc: ReferenceLocation, withWeather: boolean): Scenario {
    const grid = generateRoofGrid(bldg);
    const output = runAnnualAnalysisSync({
      targetBuilding: bldg,
      allBuildings: INITIAL_BUILDINGS,
      cells: grid.cells,
      latitude: loc.latitude,
      longitude: loc.longitude,
      timezone: loc.timezone,
      panelTiltDeg: SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
      panelAzimuthDeg: loc.latitude >= 0 ? 180 : 0,
    });
    const nasa = withWeather ? parseNasaPowerPayload(toNasaPayload(loc), loc.latitude, loc.longitude) : null;
    return {
      label: `${bldg.id} @ ${loc.id}${withWeather ? '' : ' (clear-sky)'}`,
      bldg,
      analysis: convertAnnualOutputToSolarAnalysisResult(output, bldg, grid.cols, grid.rows),
      ctx: createPanelYieldContext(output, nasa)!,
    };
  }

  const sumKWh = (panels: readonly PlacedPanel[]) => panels.reduce((s, p) => s + (p.annualKWh ?? 0), 0);

  /** Placed generation E(N) and roof capacity, from the placement engine itself. */
  function curve(sc: Scenario, pt: PanelType) {
    const max = placeSolarPanels(sc.bldg, sc.analysis.cells, pt, undefined, undefined, sc.ctx).maxPossiblePanels;
    const E: number[] = [0];
    for (let n = 1; n <= max; n++) {
      E.push(sumKWh(placeSolarPanels(sc.bldg, sc.analysis.cells, pt, n, undefined, sc.ctx).panels));
    }
    return { max, E };
  }
  /** Smallest N meeting the annual demand, or null when the roof cannot meet it. */
  function optimalN(E: number[], annualDemand: number): number | null {
    for (let n = 1; n < E.length; n++) if (E[n] >= annualDemand) return n;
    return null;
  }

  const apex = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-3')!; // neighbour shading + obstacles
  const pt400 = PANEL_TYPES.find((p) => p.wattage === 400)!;
  const phxApex = scenario(apex, REFERENCE_LOCATIONS.phoenix, true);
  const { max, E } = curve(phxApex, pt400);
  assert(max > 10, `Setup: Apex Lofts in Phoenix fits ${max} panels of 400 W`);

  // ------------------------------------------------------------------------------------------
  // Reproduce the reported defect (default demand, Phoenix, Apex Lofts, 400 W)
  // ------------------------------------------------------------------------------------------
  {
    const monthly = apex.defaultMonthlyKWh;
    const nStar = optimalN(E, monthly * 12)!;
    const r = runOptimization(apex, phxApex.analysis, pt400, monthly, 'need', phxApex.ctx);
    const gen = sumKWh(r.placedPanels);
    assert(
      r.placedPanels.length === nStar,
      `Defect: default demand ${monthly * 12} kWh/yr needs ${nStar} panels (E=${E[nStar].toFixed(0)} kWh)`,
      `optimizer placed ${r.placedPanels.length} panels, ${gen.toFixed(0)} kWh/yr (${((gen / (monthly * 12) - 1) * 100).toFixed(1)}% over)`
    );
    assert(E[nStar - 1] < monthly * 12, 'Defect: one panel fewer would not meet the demand (no avoidable overshoot)');
  }

  // ------------------------------------------------------------------------------------------
  // 1. Exact target: demand equal to the generation of k placed panels
  // ------------------------------------------------------------------------------------------
  {
    const k = Math.floor(max / 2);
    const r = runOptimization(apex, phxApex.analysis, pt400, E[k] / 12, 'need', phxApex.ctx);
    assert(r.placedPanels.length === k, `Exact target: demand = E(${k}) places exactly ${k} panels`, `got ${r.placedPanels.length}`);
    assert(r.targetStatus === 'met', 'Exact target: reported as met', `got ${r.targetStatus}`);
    assert(r.projectedAnnualKWh === sumKWh(r.placedPanels), 'Exact target: projected generation equals the placed panels\' sum');
  }

  // ------------------------------------------------------------------------------------------
  // 2. Target between two achievable configurations
  // ------------------------------------------------------------------------------------------
  {
    const k = Math.floor(max / 3);
    const demand = (E[k] + E[k + 1]) / 2;
    const r = runOptimization(apex, phxApex.analysis, pt400, demand / 12, 'need', phxApex.ctx);
    const gen = sumKWh(r.placedPanels);
    assert(r.placedPanels.length === k + 1, `Between configurations: demand between E(${k}) and E(${k + 1}) places ${k + 1} panels`, `got ${r.placedPanels.length}`);
    assert(gen >= demand && gen - demand <= E[k + 1] - E[k], 'Between configurations: demand met with overshoot below one panel step');
    assert(r.targetStatus === 'met', 'Between configurations: reported as met');
  }

  // ------------------------------------------------------------------------------------------
  // 3. Minimum feasible installation
  // ------------------------------------------------------------------------------------------
  {
    const r = runOptimization(apex, phxApex.analysis, pt400, E[1] / 24, 'need', phxApex.ctx);
    assert(r.placedPanels.length === 1, 'Minimum: a demand below one panel\'s output places a single panel', `got ${r.placedPanels.length}`);
    assert(r.targetStatus === 'met' && sumKWh(r.placedPanels) >= E[1] / 2, 'Minimum: reported as met');
  }

  // ------------------------------------------------------------------------------------------
  // 4. Maximum roof capacity
  // ------------------------------------------------------------------------------------------
  {
    const r = runOptimization(apex, phxApex.analysis, pt400, E[max] / 12, 'need', phxApex.ctx);
    assert(r.placedPanels.length === max, `Maximum: demand = E(max) uses all ${max} panels`, `got ${r.placedPanels.length}`);
    assert(r.targetStatus === 'met', 'Maximum: a demand the full roof meets is reported as met', `got ${r.targetStatus}`);
  }

  // ------------------------------------------------------------------------------------------
  // 5. Impossible target
  // ------------------------------------------------------------------------------------------
  {
    const demand = E[max] * 1.5;
    const r = runOptimization(apex, phxApex.analysis, pt400, demand / 12, 'need', phxApex.ctx);
    assert(r.placedPanels.length === max, 'Impossible: the full roof capacity is placed', `got ${r.placedPanels.length}`);
    assert(r.targetStatus === 'exceeds_roof_capacity', 'Impossible: reported as exceeding roof capacity, not as met', `got ${r.targetStatus}`);
    assert(r.targetAnnualKWh === demand && r.projectedAnnualKWh === sumKWh(r.placedPanels) && r.projectedAnnualKWh! < demand, 'Impossible: shortfall values exposed (target vs projected)');
    assert(!/Sized to match/.test(r.description) && /exceeds/i.test(r.description), 'Impossible: description states the shortfall', r.description);
  }

  // ------------------------------------------------------------------------------------------
  // 6. Zero or invalid demand
  // ------------------------------------------------------------------------------------------
  for (const bad of [0, -50, Number.NaN, Number.POSITIVE_INFINITY]) {
    const r = runOptimization(apex, phxApex.analysis, pt400, bad, 'need', phxApex.ctx);
    assert(r.placedPanels.length === 0 && r.targetStatus === 'invalid_target', `Invalid demand ${bad}: no panels placed and target flagged invalid`, `got ${r.placedPanels.length}, ${r.targetStatus}`);
  }

  // ------------------------------------------------------------------------------------------
  // 7. Different panel ratings, shading conditions, locations and weather bases
  // ------------------------------------------------------------------------------------------
  {
    const scenarios: Scenario[] = [];
    // Every building × every reference city (weather-adjusted), plus one clear-sky case
    for (const loc of [REFERENCE_LOCATIONS.dhaka, REFERENCE_LOCATIONS.phoenix, REFERENCE_LOCATIONS.london]) {
      for (const bldg of INITIAL_BUILDINGS) scenarios.push(scenario(bldg, loc, true));
    }
    scenarios.push(scenario(apex, REFERENCE_LOCATIONS.dhaka, false));
    let checked = 0;
    let feasible = 0;
    let infeasible = 0;
    const mismatches: string[] = [];
    const minimality: string[] = [];
    let oldOvershootCases = 0;
    for (const sc of scenarios) {
      for (const pt of PANEL_TYPES) {
        const c = curve(sc, pt);
        if (c.max === 0) continue;
        const demand = sc.bldg.defaultMonthlyKWh * 12;
        const nStar = optimalN(c.E, demand);
        const r = runOptimization(sc.bldg, sc.analysis, pt, sc.bldg.defaultMonthlyKWh, 'need', sc.ctx);
        const expectN = nStar ?? c.max;
        const expectStatus = nStar === null ? 'exceeds_roof_capacity' : 'met';
        if (r.placedPanels.length !== expectN || r.targetStatus !== expectStatus) {
          mismatches.push(`${sc.label} ${pt.wattage}W: got ${r.placedPanels.length}/${r.targetStatus}, expected ${expectN}/${expectStatus}`);
        }
        // Minimum-panel condition on the optimizer's own result, checked directly:
        // feasible → its N panels meet demand and the placed layout for N−1 does not;
        // infeasible → even the full roof (its N = max) stays below demand.
        const n = r.placedPanels.length;
        const genN = sumKWh(r.placedPanels);
        const genNminus1 = n > 1 ? sumKWh(placeSolarPanels(sc.bldg, sc.analysis.cells, pt, n - 1, undefined, sc.ctx).panels) : 0;
        if (r.targetStatus === 'met') {
          feasible++;
          if (!(genN >= demand && genNminus1 < demand)) minimality.push(`${sc.label} ${pt.wattage}W: E(${n})=${genN.toFixed(1)}, E(${n - 1})=${genNminus1.toFixed(1)}, demand ${demand}`);
        } else {
          infeasible++;
          if (!(n === c.max && genN < demand)) minimality.push(`${sc.label} ${pt.wattage}W: infeasible but N=${n}/${c.max}, E=${genN.toFixed(1)}`);
        }
        // Old heuristic (mean probe yield, ceil): count how often it oversized
        const meanYield = c.E[c.max] / c.max;
        const oldN = Math.min(c.max, Math.ceil(demand / meanYield));
        if (nStar !== null && oldN > nStar) oldOvershootCases++;
        checked++;
      }
    }
    assert(mismatches.length === 0, `Ratings & shading: ${checked} building/location/panel combinations sized to N* = min{N : E(N) ≥ demand}`, mismatches.slice(0, 4).join('; '));
    assert(
      minimality.length === 0,
      `Minimum-panel condition: in all ${feasible} feasible cases N panels meet demand and N−1 do not; all ${infeasible} infeasible cases use the full roof and stay below demand`,
      minimality.slice(0, 4).join('; ')
    );
    // The 72 weather-adjusted city × building × rating cases at default demand: 59 feasible, 13 infeasible
    assert(oldOvershootCases > 0, `Ratings & shading: the old mean-yield heuristic oversized ${oldOvershootCases} of these combinations (defect reproduced)`);
  }

  // ------------------------------------------------------------------------------------------
  // 8. Other optimization modes are unchanged (old formulas, recomputed here)
  // ------------------------------------------------------------------------------------------
  {
    const monthly = apex.defaultMonthlyKWh;
    const probe = placeSolarPanels(apex, phxApex.analysis.cells, pt400, undefined, undefined, phxApex.ctx);
    const mean = probe.panels.reduce((s, p) => s + p.annualKWh!, 0) / probe.panels.length;
    const annual = monthly * 12;
    const expected: Record<Exclude<OptimizationMode, 'need'>, number> = {
      max_generation: max,
      lowest_cost: Math.min(max, Math.max(2, Math.min(8, Math.max(2, Math.round((annual * 0.45) / Math.max(10, mean)))))),
      balanced: Math.max(2, Math.min(max, Math.round((annual * 0.88) / Math.max(10, mean)))),
    };
    for (const mode of Object.keys(expected) as Array<Exclude<OptimizationMode, 'need'>>) {
      const r = runOptimization(apex, phxApex.analysis, pt400, monthly, mode, phxApex.ctx);
      const ref = placeSolarPanels(apex, phxApex.analysis.cells, pt400, expected[mode], undefined, phxApex.ctx);
      assert(
        r.placedPanels.length === expected[mode] && JSON.stringify(r.placedPanels) === JSON.stringify(ref.panels),
        `Other modes: ${mode} still places ${expected[mode]} panels exactly as before`,
        `got ${r.placedPanels.length}`
      );
    }
  }

  // ------------------------------------------------------------------------------------------
  // 9. Automatic/manual consistency and store integration
  // ------------------------------------------------------------------------------------------
  {
    const r = runOptimization(apex, phxApex.analysis, pt400, apex.defaultMonthlyKWh, 'need', phxApex.ctx);
    const consistent = r.placedPanels.every((p) => {
      const manual = evaluatePanelSolarPotential(getPanelBounds(p.localX, p.localZ, p.width, p.length), phxApex.analysis.cells, phxApex.ctx, undefined, p.wattage);
      return manual.annualKWh === p.annualKWh;
    });
    assert(consistent, 'Auto/manual: every Meet-My-Need panel has the same kWh the manual evaluator gives for its footprint');

    // Store: Meet My Need via the real layout action, then an infeasible demand
    const phxPreset = CITY_PRESETS.find((c) => c.id === 'phx')!;
    const st = () => useSolarStore.getState();
    const savedMode = st().optimizationMode;
    const savedConsumption = st().monthlyConsumptionKWh;
    __setAnalysisWorkerForTests(null);
    st().selectBuilding(apex.id);
    st().setCityPreset('phx');
    await st().runAnalysisForSelectedBuilding();
    st().setSolarResource(parseNasaPowerPayload(toNasaPayload(REFERENCE_LOCATIONS.phoenix), phxPreset.latitude, phxPreset.longitude));
    st().setOptimizationMode('need');
    st().setMonthlyConsumption(apex.defaultMonthlyKWh);
    await st().generateSolarLayout();
    const storeCtx = st().getPanelYieldContext()!;
    const storeAnalysis = st().getCurrentAnalysis()!;
    const direct = runOptimization(apex, storeAnalysis, st().getCurrentPanelType(), apex.defaultMonthlyKWh, 'need', storeCtx);
    assert(
      st().placedPanels.length === direct.placedPanels.length && st().energyProfile.annualGenerationKWh === sumKWh(st().placedPanels),
      `Store: Meet My Need layout places ${direct.placedPanels.length} panels and totals their canonical kWh`
    );
    assert(st().needTargetShortfall === null, 'Store: a met demand shows no shortfall warning');

    st().setMonthlyConsumption(25000);
    await st().generateSolarLayout();
    const shortfall = st().needTargetShortfall;
    assert(
      !!shortfall && shortfall.targetAnnualKWh === 25000 * 12 && shortfall.projectedAnnualKWh === st().energyProfile.annualGenerationKWh && shortfall.projectedAnnualKWh < shortfall.targetAnnualKWh,
      'Store: an infeasible demand records the shortfall (target vs projected) instead of a success claim',
      JSON.stringify(shortfall)
    );

    // Restore shared store for other suites
    st().clearAllPanels();
    st().setOptimizationMode(savedMode);
    st().setMonthlyConsumption(savedConsumption);
    st().setCityPreset('sf');
  }

  console.log(`\n========================================`);
  console.log(`Meet My Need Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
