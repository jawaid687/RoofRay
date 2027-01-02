import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { calculateEnergyProfile } from '../calculations/energy';
import { calculateFinancials } from '../calculations/financial';
import { calculateEmissions } from '../calculations/emissions';
import { INITIAL_BUILDINGS } from '../data/buildings';
import { PANEL_TYPES } from '../data/panelTypes';
import { generateRoofGrid } from '../simulation/roofGrid';
import { analyzeRoofExposure } from '../simulation/shadowRaycaster';
import { calculateSolarMetrics } from '../simulation/suitability';
import { placeSolarPanels } from '../optimization/panelPlacement';
import { runOptimization } from '../optimization/optimizationEngine';
import { generateSolarRecommendation } from '../calculations/recommendation';
import { runAnnualAnalysisSync } from '../simulation/annualAnalysis';
import { createPanelYieldContext } from '../calculations/yieldModel';
import { CITY_PRESETS } from '../config/assumptions';
import { runYieldModelTests } from '../../tests/yieldModel.test';
import { runLocationConsistencyTests } from '../../tests/locationConsistency.test';
import { runReviewFixesTests } from '../../tests/reviewFixes.test';
import { runNodeServerSafetyTests } from '../../tests/nodeServerSafety.test';
import { runMeetMyNeedTests } from '../../tests/meetMyNeed.test';
import { runPanelOrientationTests } from '../../tests/panelOrientation.test';
import { runParapetShadingTests } from '../../tests/parapetShading.test';
import { runHoverCardPlacementTests } from '../../tests/hoverCardPlacement.test';
import { runSunPositionTests } from '../../tests/sunPosition.test';
import { runFixedBuildingsTests } from '../../tests/fixedBuildings.test';
import { runAnnualAnalysisTests } from '../../tests/annualAnalysis.test';
import { runPlacementTests } from '../../tests/placement.test';
import { runM6AndPerformanceTests } from '../../tests/m6Performance.test';
import { runBangladeshLocalizationTests } from '../../tests/bangladeshLocalization.test';
import { runFinancialConfigTests } from '../../tests/financialConfig.test';
import { runBangladeshTariffTests } from '../../tests/bangladeshTariff.test';
import { runLoanTests } from '../../tests/loan.test';
import { runBackupTests } from '../../tests/backup.test';
import { runQuoteTests } from '../../tests/quote.test';
import { runFriendlyFeaturesTests } from '../../tests/friendlyFeatures.test';
import { runPanelOverlapTests } from '../../tests/panelOverlap.test';
import { runSavedSettingsTests } from '../../tests/savedSettings.test';
import { runRagTests } from '../../tests/ragRetrieval.test';
import { runAiAdvisorTests } from '../../tests/aiAdvisorSchema.test';
import { runNasaResourceTests } from '../../tests/nasaResource.test';
import { runCrossPlatformBrowserTests } from '../../tests/crossPlatformBrowser.test';
import { runSystemDesignTests } from '../../tests/systemDesignHoles.test';
import { runUiCleanlinessAndIconsTests } from '../../tests/uiCleanlinessAndIcons.test';
import { runCameraFocusTests } from '../../tests/cameraFocus.test';
import { runPlannerTests } from '../../tests/planner.test';
import { runDialogA11yTests } from '../../tests/dialogA11y.test';
import { runSharedUiTests } from '../../tests/sharedUi.test';
import { runTourTests } from '../../tests/tour.test';
import { runEconomicsTests } from '../../tests/economics.test';
import { runVisualUiTests } from '../../tests/visualUi.test';
import { runPlannerChoiceTests } from '../../tests/plannerChoices.test';
import { runMobileLayoutTests } from '../../tests/mobileLayout.test';
import { runWorkspaceLayoutTests } from '../../tests/workspaceLayout.test';
import { runUiModeTests } from '../../tests/uiMode.test';
import { runSimpleFlowTests } from '../../tests/simpleFlow.test';
import { runDetailViewTests } from '../../tests/detailView.test';
import { runStreetLayoutTests } from '../../tests/streetLayout.test';
import { runAssetPipelineTests } from '../../tests/assetPipeline.test';
import { runBuildingLayoutTests } from '../../tests/buildingLayout.test';
import { runPublicClaimsTests } from '../../tests/publicClaims.test';
import { runCritiqueLayoutTests } from '../../tests/critiqueLayout.test';
import { runSidePanelTests } from '../../tests/sidePanel.test';
import { runSunTrackTests } from '../../tests/sunTrack.test';
import { runCritiqueCopyTests } from '../../tests/critiqueCopy.test';
import { runCritiqueColorsTests } from '../../tests/critiqueColors.test';
import { runSiteTests } from '../../tests/site.test';
import { runThemeMistTests } from '../../tests/themeMist.test';
import { runColonyTests } from '../../tests/colony.test';
import { runSlopedRoofTests } from '../../tests/slopedRoofs.test';
import { runSkyEnvironmentTests } from '../../tests/skyEnvironment.test';
import { runCritiqueAdaptTests } from '../../tests/critiqueAdapt.test';
import { runCritiqueHardenTests } from '../../tests/critiqueHarden.test';
import { runReportViewTests } from '../../tests/reportView.test';
import { runCritiqueTypeTests, runCritiqueLeftoverTests } from '../../tests/critiqueType.test';
import { runDemoDefaultsTests } from '../../tests/demoDefaults.test';
import { runTouchInteractionTests } from '../../tests/touchInteraction.test';
import { runYieldAccuracyAuditTests } from '../../tests/yieldAccuracyAudit.test';
import { runProjectPersistenceTests } from '../../tests/projectPersistence.test';
import { runProjectDataSafetyTests } from '../../tests/projectDataSafety.test';
import { runSolarReferenceFixtureTests } from '../../tests/solarReferenceFixtures.test';

async function runUnitTests() {
  const sunResults = runSunPositionTests();
  if (sunResults.failed > 0) {
    process.exit(1);
  }

  const bldgResults = runFixedBuildingsTests();
  if (bldgResults.failed > 0) {
    process.exit(1);
  }

  const annualResults = runAnnualAnalysisTests();
  if (annualResults.failed > 0) {
    process.exit(1);
  }

  const placementResults = runPlacementTests();
  if (placementResults.failed > 0) {
    process.exit(1);
  }

  const m6Results = runM6AndPerformanceTests();
  if (m6Results.failed > 0) {
    process.exit(1);
  }

  const bdResults = runBangladeshLocalizationTests();
  if (bdResults.failed > 0) {
    process.exit(1);
  }

  const finResults = runFinancialConfigTests();
  if (finResults.failed > 0) {
    process.exit(1);
  }

  const bdTariffResults = runBangladeshTariffTests();
  if (bdTariffResults.failed > 0) {
    process.exit(1);
  }

  const loanResults = runLoanTests();
  if (loanResults.failed > 0) {
    process.exit(1);
  }

  const backupResults = runBackupTests();
  if (backupResults.failed > 0) {
    process.exit(1);
  }

  const quoteResults = await runQuoteTests();
  if (quoteResults.failed > 0) {
    process.exit(1);
  }

  const friendlyResults = await runFriendlyFeaturesTests();
  if (friendlyResults.failed > 0) {
    process.exit(1);
  }

  const overlapResults = await runPanelOverlapTests();
  if (overlapResults.failed > 0) {
    process.exit(1);
  }

  const savedSettingsResults = runSavedSettingsTests();
  if (savedSettingsResults.failed > 0) {
    process.exit(1);
  }

  const ragResults = runRagTests();
  if (ragResults.failed > 0) {
    process.exit(1);
  }

  const nasaResults = await runNasaResourceTests();
  if (nasaResults.failed > 0) {
    process.exit(1);
  }

  const aiResults = await runAiAdvisorTests();
  if (aiResults.failed > 0) {
    process.exit(1);
  }

  const browserResults = runCrossPlatformBrowserTests();
  if (browserResults.failed > 0) {
    process.exit(1);
  }

  const systemDesignResults = await runSystemDesignTests();
  if (systemDesignResults.failed > 0) {
    process.exit(1);
  }

  const uiCleanlinessResults = runUiCleanlinessAndIconsTests();
  if (uiCleanlinessResults.failed > 0) {
    process.exit(1);
  }

  const dialogA11yResults = runDialogA11yTests();
  if (dialogA11yResults.failed > 0) {
    process.exit(1);
  }

  const sharedUiResults = runSharedUiTests();
  if (sharedUiResults.failed > 0) {
    process.exit(1);
  }

  const yieldModelResults = await runYieldModelTests();
  if (yieldModelResults.failed > 0) {
    process.exit(1);
  }

  const locationResults = await runLocationConsistencyTests();
  if (locationResults.failed > 0) {
    process.exit(1);
  }

  const reviewFixesResults = await runReviewFixesTests();
  if (reviewFixesResults.failed > 0) {
    process.exit(1);
  }

  const nodeServerResults = await runNodeServerSafetyTests();
  if (nodeServerResults.failed > 0) {
    process.exit(1);
  }

  const needResults = await runMeetMyNeedTests();
  if (needResults.failed > 0) {
    process.exit(1);
  }

  const orientationResults = await runPanelOrientationTests();
  if (orientationResults.failed > 0) {
    process.exit(1);
  }

  const parapetResults = runParapetShadingTests();
  if (parapetResults.failed > 0) {
    process.exit(1);
  }

  const cameraFocusResults = await runCameraFocusTests();
  if (cameraFocusResults.failed > 0) {
    process.exit(1);
  }

  const plannerResults = await runPlannerTests();
  if (plannerResults.failed > 0) {
    process.exit(1);
  }

  const tourResults = await runTourTests();
  if (tourResults.failed > 0) {
    process.exit(1);
  }

  const economicsResults = runEconomicsTests();
  if (economicsResults.failed > 0) {
    process.exit(1);
  }

  const visualResults = await runVisualUiTests();
  if (visualResults.failed > 0) {
    process.exit(1);
  }

  const choiceResults = runPlannerChoiceTests();
  if (choiceResults.failed > 0) {
    process.exit(1);
  }

  const touchResults = runTouchInteractionTests();
  if (touchResults.failed > 0) {
    process.exit(1);
  }

  const auditResults = await runYieldAccuracyAuditTests();
  if (auditResults.failed > 0) {
    process.exit(1);
  }

  const persistenceResults = await runProjectPersistenceTests();
  if (persistenceResults.failed > 0) {
    process.exit(1);
  }

  const dataSafetyResults = await runProjectDataSafetyTests();
  if (dataSafetyResults.failed > 0) {
    process.exit(1);
  }

  const fixtureResults = runSolarReferenceFixtureTests();
  if (fixtureResults.failed > 0) {
    process.exit(1);
  }

  const mobileLayoutResults = runMobileLayoutTests();
  if (mobileLayoutResults.failed > 0) {
    process.exit(1);
  }

  const workspaceLayoutResults = runWorkspaceLayoutTests();
  if (workspaceLayoutResults.failed > 0) {
    process.exit(1);
  }

  const uiModeResults = runUiModeTests();
  if (uiModeResults.failed > 0) {
    process.exit(1);
  }

  const simpleFlowResults = runSimpleFlowTests();
  if (simpleFlowResults.failed > 0) {
    process.exit(1);
  }

  const claimResults = await runPublicClaimsTests();
  if (claimResults.failed > 0) {
    process.exit(1);
  }

  const demoDefaultResults = await runDemoDefaultsTests();
  if (demoDefaultResults.failed > 0) {
    process.exit(1);
  }

  const sidePanelResults = runSidePanelTests();
  if (sidePanelResults.failed > 0) {
    process.exit(1);
  }

  const sunTrackResults = runSunTrackTests();
  if (sunTrackResults.failed > 0) {
    process.exit(1);
  }

  const critiqueLayoutResults = runCritiqueLayoutTests();
  if (critiqueLayoutResults.failed > 0) {
    process.exit(1);
  }

  const critiqueCopyResults = runCritiqueCopyTests();
  if (critiqueCopyResults.failed > 0) {
    process.exit(1);
  }

  const critiqueColorsResults = runCritiqueColorsTests();
  if (critiqueColorsResults.failed > 0) {
    process.exit(1);
  }

  const themeMistResults = runThemeMistTests();
  if (themeMistResults.failed > 0) {
    process.exit(1);
  }

  if (runSkyEnvironmentTests().failed > 0) {
    process.exit(1);
  }

  if (runSlopedRoofTests().failed > 0) {
    process.exit(1);
  }

  if (runColonyTests().failed > 0) {
    process.exit(1);
  }

  if ((await runSiteTests()).failed > 0) {
    process.exit(1);
  }

  const critiqueAdaptResults = runCritiqueAdaptTests();
  if (critiqueAdaptResults.failed > 0) {
    process.exit(1);
  }

  const critiqueHardenResults = runCritiqueHardenTests();
  if (critiqueHardenResults.failed > 0) {
    process.exit(1);
  }

  const reportViewResults = runReportViewTests();
  if (reportViewResults.failed > 0) {
    process.exit(1);
  }

  const critiqueTypeResults = runCritiqueTypeTests();
  if (critiqueTypeResults.failed > 0) {
    process.exit(1);
  }

  const leftoverResults = runCritiqueLeftoverTests();
  if (leftoverResults.failed > 0) {
    process.exit(1);
  }

  const streetResults = runStreetLayoutTests();
  if (streetResults.failed > 0) {
    process.exit(1);
  }

  const layoutResults = runBuildingLayoutTests();
  if (layoutResults.failed > 0) {
    process.exit(1);
  }

  const assetResults = runAssetPipelineTests();
  if (assetResults.failed > 0) {
    process.exit(1);
  }

  const detailResults = runDetailViewTests();
  if (detailResults.failed > 0) {
    process.exit(1);
  }

  const hoverCardResults = runHoverCardPlacementTests();
  if (hoverCardResults.failed > 0) {
    process.exit(1);
  }

  console.log('🧪 Starting deterministic unit test suite for RoofRay...\n');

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

  // Test 1: Unit Conversions
  const testAreaM2 = 250;
  const sqft = testAreaM2 * SIMULATION_ASSUMPTIONS.sqMetersToSqFeet;
  assert(Math.abs(sqft - 2690.975) < 0.1, 'Unit Conversion: 250 m² to sqft');

  // Test 2: Grid Generation & Area Integrity
  const testBldg = INITIAL_BUILDINGS[0]; // Apex Lofts: 15m x 18m = 270 m²
  const expectedTotalRoof = testBldg.width * testBldg.length;
  assert(expectedTotalRoof === 270, 'Building dimension check: 15m x 18m = 270 m²');

  const grid = generateRoofGrid(testBldg);
  assert(grid.cells.length > 0, `Grid cells generated: ${grid.cells.length} cells`);

  // Test 3: Shadow Raycasting Simulation
  const analyzedCells = analyzeRoofExposure(testBldg, INITIAL_BUILDINGS, grid.cells);
  assert(analyzedCells.length === grid.cells.length, 'Analyzed cells count matches grid');

  const metrics = calculateSolarMetrics(testBldg, analyzedCells, grid.cols, grid.rows, grid.cellWidth, grid.cellLength);
  assert(metrics.totalRoofArea === 270, 'Metrics: Total roof area matches expected');
  assert(metrics.availableRoofArea + metrics.obstacleArea >= metrics.totalRoofArea - 0.5, 'Area Invariant: Available + Obstacle ~= Total');
  assert(metrics.recommendedInstallationArea <= metrics.availableRoofArea, 'Area Invariant: Recommended <= Available');

  // Test 4: Automatic Panel Placement
  // Panel yields come from the canonical yield model, which needs the annual irradiance analysis
  // (San Francisco preset, installed tilt). No NASA data is injected: clear-sky fallback basis.
  const sf = CITY_PRESETS[0];
  const annualForYield = runAnnualAnalysisSync({
    targetBuilding: testBldg,
    allBuildings: INITIAL_BUILDINGS,
    cells: grid.cells,
    latitude: sf.latitude,
    longitude: sf.longitude,
    timezone: sf.timezone,
    panelTiltDeg: SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
    panelAzimuthDeg: 180,
  });
  const yieldContext = createPanelYieldContext(annualForYield, null)!;
  const panelType = PANEL_TYPES[0]; // 400W
  const placement = placeSolarPanels(testBldg, analyzedCells, panelType, undefined, undefined, yieldContext);
  assert(placement.panels.length > 0, `Panels placed: ${placement.panels.length}`);
  assert(placement.maxPossiblePanels >= placement.panels.length, 'Placed count <= Max possible');

  // Check boundary constraints on placed panels
  let withinBounds = true;
  for (const p of placement.panels) {
    const halfW = testBldg.width / 2;
    const halfL = testBldg.length / 2;
    if (
      p.localX - p.width / 2 < -halfW ||
      p.localX + p.width / 2 > halfW ||
      p.localZ - p.length / 2 < -halfL ||
      p.localZ + p.length / 2 > halfL
    ) {
      withinBounds = false;
    }
  }
  assert(withinBounds, 'All panels strictly reside inside roof perimeter');

  // Test 5: Energy Generation & Coverage
  const monthlyKWh = 800;
  const energy = calculateEnergyProfile(monthlyKWh, placement.panels, panelType);
  assert(energy.annualConsumptionKWh === 9600, 'Energy: Annual consumption is monthly * 12');
  assert(energy.installedCapacityKW > 0, `Energy: Capacity is ${energy.installedCapacityKW} kW`);
  assert(energy.annualGenerationKWh > 0, `Energy: Annual generation is ${energy.annualGenerationKWh} kWh`);

  // Verify per-panel yield sum invariant (PRD FR-8.1)
  const sumPerPanelYield = placement.panels.reduce((sum, p) => sum + (p.annualKWh || 0), 0);
  assert(energy.annualGenerationKWh === sumPerPanelYield, `Energy: Total generation (${energy.annualGenerationKWh} kWh) exactly matches sum of per-panel yields (${sumPerPanelYield} kWh)`);

  const sumPerPanelCapacity = Math.round(placement.panels.reduce((sum, p) => sum + (p.wattage / 1000), 0) * 100) / 100;
  assert(energy.installedCapacityKW === sumPerPanelCapacity, `Energy: Total capacity (${energy.installedCapacityKW} kW) exactly matches sum of per-panel capacities (${sumPerPanelCapacity} kW)`);

  assert(energy.solarCoveragePercent >= 0 && energy.solarCoveragePercent <= 100, 'Energy: Coverage capped at 100%');

  // Test 6: Financial Calculations
  const financial = calculateFinancials(
    energy.installedCapacityKW,
    energy.panelCount,
    panelType,
    energy.annualGenerationKWh,
    energy.annualConsumptionKWh
  );
  assert(financial.totalSystemCost > 0, `Financial: Total system cost is $${financial.totalSystemCost}`);
  assert(financial.annualSavingsUSD > 0, `Financial: Annual savings is $${financial.annualSavingsUSD}`);
  assert(financial.paybackYears !== null && financial.paybackYears > 0, `Financial: Payback is ${financial.paybackYears} years`);

  // Test 7: Emissions
  const emissions = calculateEmissions(energy.annualGenerationKWh);
  assert(emissions.annualCO2ReductionKg > 0, `Emissions: ${emissions.annualCO2ReductionKg} kg CO2/yr`);
  assert(emissions.annualCO2ReductionTonnes > 0, `Emissions: ${emissions.annualCO2ReductionTonnes} tonnes CO2/yr`);

  // Test 8: Optimization Modes
  const optNeed = runOptimization(testBldg, metrics, panelType, monthlyKWh, 'need', yieldContext);
  const optMax = runOptimization(testBldg, metrics, panelType, monthlyKWh, 'max_generation', yieldContext);
  const optLow = runOptimization(testBldg, metrics, panelType, monthlyKWh, 'lowest_cost', yieldContext);
  const optBal = runOptimization(testBldg, metrics, panelType, monthlyKWh, 'balanced', yieldContext);

  assert(optMax.placedPanels.length >= optNeed.placedPanels.length, 'Optimization: Max gen >= Need panels');
  assert(optLow.placedPanels.length <= optMax.placedPanels.length, 'Optimization: Lowest cost <= Max gen panels');
  assert(optBal.placedPanels.length > 0, 'Optimization: Balanced mode placed panels');

  // Test 9: Recommendation Narrative
  const rec = generateSolarRecommendation(testBldg, metrics, energy, financial, emissions, panelType, 'balanced', placement.maxPossiblePanels, placement.panels);
  assert(rec.headline.includes('kW System Recommended'), 'Recommendation: Headline formatted correctly');
  assert(rec.narrative.length > 50, 'Recommendation: Narrative contains substantive explanation');
  assert(rec.keyPoints.length >= 3, 'Recommendation: Key points provide explainability');
  assert(rec.keyPoints.some(kp => kp.includes('Placement Quality') || kp.includes('Placement Risk')), 'Recommendation: Key points include per-panel placement hints');

  console.log(`\n========================================`);
  console.log(`Test Results: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runUnitTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
