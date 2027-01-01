import type { TourChoiceId, TourStepId, TourWait } from '../tour/tourSteps';
export type Language = 'en' | 'bn';

export interface PlannerStepText {
  title: string;
  description: string;
}

export interface TourStepText {
  title: string;
  body: string;
  /** Used instead of body on touch screens. */
  touchBody?: string;
  /** Used while the step's own target is not on screen yet. */
  pendingBody?: string;
}

export interface TranslationSchema {
  // Navigation
  nav: {
    landingTitle: string;
    switchLanguageTitle: string;
    switchLanguageLabel: string;
    landingLabel: string;
    launchStudioTitle: string;
    launchStudioLabel: string;
    toggleDocsMenu: string;
    toggleDocsNav: string;
    toggleMenu: string;
    clearSearch: string;
    copyAnchor: string;
    githubRepo: string;
    sunScrubber: string;
    home: string;
    features: string;
    howItWorks: string;
    aiTech: string;
    impact: string;
    docs: string;
    launchApp: string;
    backToHome: string;
    resetCamera: string;
    runDemo: string;
    activeBuilding: string;
    help: string;
    exportReport: string;
  };
  // Landing Page
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    ctaPrimary: string;
    ctaSecondary: string;
    stat1Label: string;
    stat1Value: string;
    stat2Label: string;
    stat2Value: string;
    stat3Label: string;
    stat3Value: string;
    simulatedEphemerisBadge: string;
    heroEngineTitle: string;
    heroEngineDesc: string;
    launchStudio: string;
    startTour: string;
    diurnalBadge: string;
    netMeteringBadge: string;
  };
  problemSolution: {
    badge: string;
    title: string;
    subtitle: string;
    p1Title: string;
    p1Desc: string;
    s1Title: string;
    s1Desc: string;
    p2Title: string;
    p2Desc: string;
    s2Title: string;
    s2Desc: string;
    p3Title: string;
    p3Desc: string;
    s3Title: string;
    s3Desc: string;
    p4Title: string;
    p4Desc: string;
    s4Title: string;
    s4Desc: string;
    problemPrefix: string;
    solutionPrefix: string;
    problemBadge: string;
    solutionBadge: string;
  };
  features: {
    badge: string;
    title: string;
    subtitle: string;
    f1Title: string;
    f1Desc: string;
    f2Title: string;
    f2Desc: string;
    f3Title: string;
    f3Desc: string;
    f4Title: string;
    f4Desc: string;
    f5Title: string;
    f5Desc: string;
    f6Title: string;
    f6Desc: string;
    f7Title: string;
    f7Desc: string;
  };
  workflow: {
    badge: string;
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
  };
  aiTech: {
    badge: string;
    title: string;
    subtitle: string;
    groundingTitle: string;
    groundingDesc: string;
    ragTitle: string;
    ragDesc: string;
    deterministicTitle: string;
    deterministicDesc: string;
    noHallucinationTitle: string;
    noHallucinationDesc: string;
  };
  impact: {
    badge: string;
    title: string;
    subtitle: string;
    bdTitle: string;
    bdDesc: string;
    globalTitle: string;
    globalDesc: string;
    netMeteringTitle: string;
    netMeteringDesc: string;
    co2Title: string;
    co2Desc: string;
  };
  cta: {
    headline: string;
    description: string;
    button: string;
  };
  footer: {
    description: string;
    product: string;
    documentation: string;
    community: string;
    disclaimer: string;
    copyright: string;
    github: string;
    footerFeatures: string;
    footerWorkflow: string;
    footerAiTech: string;
    footerGithub: string;
    targetTrack: string;
  };
  // App UI
  app: {
    plannerTab: string;
    manualTab: string;
    analyticsTab: string;
    rationaleTab: string;
    aiAdvisorTab: string;
    skipToPlanner: string;
    documentTitle: string;
    sceneLabel: string;
    workspaceTabs: string;
    uiModeLabel: string;
    uiModeSimple: string;
    uiModeAdvanced: string;
    switchToSimple: string;
    switchToAdvanced: string;
    /** U4 phone layout: the sheet's handle, the header menu button and the map-key chip. */
    sheetHandle: string;
    hidePanel: string;
    showPanel: string;
    moreActions: string;
    legendChip: string;
    illustrativeNotice: string;
    weatherInformedBadge: string;
    clearSkyBadge: string;
    currencyToggle: string;
    tariffLabel: string;
    costPerKWLabel: string;
    paybackLabel: string;
    systemCostLabel: string;
    annualSavingsLabel: string;
    co2OffsetLabel: string;
    exportReport: string;
  };
  controlPanel: {
    locationHeader: string;
    buildingHeader: string;
    analysisHeader: string;
    panelsHeader: string;
    demandHeader: string;
    optimizationHeader: string;
    section1: string;
    section2: string;
    section3: string;
    section4: string;
    section5: string;
    section6: string;
    engineeringAssumptions: string;
    assumptionsDesc: string;
  };
  locationTime: {
    cityNames: Record<string, string>;
    title: string;
    cityPreset: string;
    dateTime: string;
    sunPosition: string;
    elevation: string;
    azimuth: string;
    solarNoon: string;
    sunriseSunset: string;
    summerSolstice: string;
    winterSolstice: string;
    equinox: string;
    customCoordinates: string;
    latitude: string;
    longitude: string;
    timezone: string;
    apply: string;
    diurnalPlayback: string;
    speed: string;
    simple: string;
    bdDivisionsLabel: string;
    globalSitesLabel: string;
    customLocation: string;
    simulatedArchetypeNotice: string;
    latLabel: string;
    lonLabel: string;
    tzLabel: string;
    applyCoordinates: string;
    cardinalNorth: string;
    cardinalNorthEast: string;
    cardinalEast: string;
    cardinalSouthEast: string;
    cardinalSouth: string;
    cardinalSouthWest: string;
    cardinalWest: string;
    cardinalNorthWest: string;
    springEquinoxBtn: string;
    summerSolsticeBtn: string;
    autumnEquinoxBtn: string;
    winterSolsticeBtn: string;
    playYearBtn: string;
    pauseYearBtn: string;
    playDayBtn: string;
    pauseDayBtn: string;
    speedPrefix: string;
    localTimeOfDay: string;
    polarDayBadge: string;
    polarNightBadge: string;
    daylightBadge: string;
    civilTwilightBadge: string;
    nightBadge: string;
    riseMarker: string;
    setMarker: string;
    astronomicalReadout: string;
    utcPrefix: string;
    solarElevationTitle: string;
    geomSuffix: string;
    solarAzimuthTitle: string;
    sunriseSunsetTitle: string;
    solarNoonDayLenTitle: string;
    sunNeverSets: string;
    sunNeverRises: string;
    dayLenHoursMinutes: string;
    heatmapModeTitle: string;
    roofLitNow: string;
    liveMode: string;
    annualMode: string;
    monthlyMode: string;
    selectMonthLabel: string;
    litCellsLabel: string;
    shadedCellsLabel: string;
    obstaclesCellsLabel: string;
    months: string[];
    monthsShort: string[];
    cardinalDirections: {
      North: string;
      'North-East': string;
      East: string;
      'South-East': string;
      South: string;
      'South-West': string;
      West: string;
      'North-West': string;
    };
    seasonPresets: {
      springEquinox: string;
      summerSolstice: string;
      autumnEquinox: string;
      winterSolstice: string;
      mar20: string;
      jun21: string;
      sep22: string;
      dec21: string;
    };
    pauseAnnual: string;
    playYear: string;
    pauseDay: string;
    playDay: string;
    daylight: string;
    civilTwilight: string;
    night: string;
    solarElevation: string;
    solarAzimuth: string;
    solarNoonDayLen: string;
    selectMonth: string;
    monthNames: string[];
    monthNamesShort: string[];
  };
  buildingInspector: {
    title: string;
    targetBuilding: string;
    dimensions: string;
    roofArea: string;
    usableArea: string;
    obstacles: string;
    setbackNotice: string;
    fixedGeometry: string;
    noBuildingSelected: string;
    widthX: string;
    lengthZ: string;
    heightY: string;
    worldPosition: string;
    obstacleBufferLabel: string;
    noObstacles: string;
    hvacType: string;
    waterTankType: string;
    stairwellType: string;
    parapetType: string;
    buffer05m: string;
    obstacleTypes: {
      hvac: string;
      water_tank: string;
      stairwell: string;
      parapet: string;
      [key: string]: string;
    };
  };
  solarAnalysis: {
    title: string;
    runAnalysis: string;
    analyzing: string;
    recommendedArea: string;
    annualInsolation: string;
    exposureScore: string;
    obstacleFootprint: string;
    nasaClimatology: string;
    clearSkyNotice: string;
    offlineNotice: string;
    viewHeatmap: string;
    rerunAnalysis: string;
    reanalyzePotential: string;
    staleAnalysisTitle: string;
    analyzingProgress: string;
    cancel: string;
    webWorkerTitle: string;
    webWorkerDesc: string;
    roofSuitability: string;
    clearSkyEstimate: string;
    viable: string;
    monthlyInsolation: string;
    clickBarInspect: string;
    monthBarHint: string;
    satelliteClimatology: string;
    allSkyInsolation: string;
    cloudAttenuation: string;
    weatherInformedYield: string;
    weatherAdjustedMethodNote: string;
    roofIrradiationClearSkyNote: string;
    sourceDistinctionNotice: string;
    bestContiguousZone: string;
    excShort: string;
    goodShort: string;
    shadedShort: string;
    obsShort: string;
    inspectToggle: string;
    hideToggle: string;
    queryingNasa: string;
    nasaOfflineTitle: string;
    nasaOfflineDesc: string;
    subtextRecommendedArea: string;
    subtextAnnualInsolation: string;
    subtextExposureScore: string;
    subtextObstacleFootprint: string;
    contiguousZoneDesc: string;
    hide: string;
    inspect: string;
    contiguousZoneSubtext: string;
    clearSkySubtext: string;
    daylightFactorSubtext: string;
    obstacleSubtext: string;
  };
  panelConfig: {
    title: string;
    moduleSpec: string;
    wattage: string;
    dimensions: string;
    efficiency: string;
    warranty: string;
    tiltAngle: string;
    orientation: string;
    portrait: string;
    landscape: string;
    demoConfigBadge: string;
    effLabel: string;
    perModule: string;
    activeModulesLabel: string;
    maxPossibleSuffix: string;
    demoConfigs: string;
    activeModules: string;
    max: string;
  };
  energyDemand: {
    title: string;
    monthlyConsumption: string;
    annualConsumption: string;
    installedCapacity: string;
    annualGeneration: string;
    gridCoverage: string;
    surplusExport: string;
    apartment: string;
    townhouse: string;
    familyHome: string;
    commercial: string;
    presetsLabel: string;
    kwhPerMonth: string;
    kwhPerYear: string;
    billMode: string;
    unitsMode: string;
    billHelp: string;
    billError: string;
    presets: {
      apartment: string;
      townhouse: string;
      familyHome: string;
      commercial: string;
    };
  };
  optimization: {
    title: string;
    mode: string;
    balanced: string;
    balancedDesc: string;
    maxGeneration: string;
    maxGenerationDesc: string;
    lowestCost: string;
    lowestCostDesc: string;
    meetDemand: string;
    meetDemandDesc: string;
    runOptimization: string;
    optimizing: string;
    clearPanels: string;
    strategyBadge: string;
    demandMatchBadge: string;
    maxYieldBadge: string;
    budgetCapexBadge: string;
    recommendedBadge: string;
    prerequisiteTitle: string;
    prerequisiteDesc: string;
    layoutOutdatedTitle: string;
    layoutOutdatedDesc: string;
    regenerateLayout: string;
    reoptimizeLayout: string;
    layoutSuccessTitle: string;
    layoutSuccessFeedback: string;
    badges: {
      demandMatch: string;
      maxYield: string;
      budgetCapex: string;
      recommended: string;
    };
    outdatedTitle: string;
    outdatedDesc: string;
    layoutGeneratedSuccess: string;
    needTargetExceedsRoof: string;
  };
  details: {
    short: Record<'sunlight' | 'cloud' | 'heat' | 'energy' | 'shade' | 'saved' | 'upkeep' | 'averages' | 'noWeather' | 'constant' | 'inverter' | 'gaps' | 'loss' | 'tilt' | 'price' | 'export' | 'ageing' | 'upkeepYear' | 'inverterCost' | 'co2' | 'glass' | 'heatModel' | 'quote' | 'pick' | 'total', string>;
    titles: { monthly: string; panels: string; roof: string; cashFlow: string; assumptions: string; };
    month: string;
    sun: string;
    cloudLoss: string;
    cellTemp: string;
    energy: string;
    shadeLoss: string;
    monthlyNote: string;
    clearSkyNote: string;
    diffuseNote: string;
    panel: string;
    energyPerYear: string;
    roofPart: string;
    area: string;
    areaExcellent: string;
    areaGood: string;
    areaLowSun: string;
    areaObstacle: string;
    areaTotal: string;
    roofNote: string;
    year: string;
    savings: string;
    upkeep: string;
    cumulative: string;
    cashFlowNote: string;
    source: string;
    co2Source: string;
    assumptions: string[];
  };
  simple: {
    discover: { title: string; description: string };
    analyze: { title: string; description: string };
    design: { title: string; description: string };
    understand: { title: string; description: string };
    savingsPerYear: string;
    payback: string;
    lifetimeSavings: string;
    co2PerYear: string;
    kgValue: string;
    systemLine: string;
    usableRoof: string;
    sunKey: string;
    checking: string;
    tryAgain: string;
    panelLine: string;
    savePlan: string;
    askAboutPlan: string;
    customInUse: string;
    editAssumptions: string;
  };
  planner: {
    stepOf: string;
    completed: string;
    steps: {
      location: PlannerStepText;
      energy: PlannerStepText;
    };
    back: string;
    continue: string;
    advancedSettings: string;
    advancedLocationHint: string;
    customCoordinatesHelp: string;
    sunHelp: string;
    heatmapHelp: string;
    roofDetails: string;
    building: string;
    chooseBuilding: string;
    roofSummary: string;
    obstacleCount: string;
    analysisTitle: string;
    analysisHelp: string;
    analysisDetails: string;
    analysisStaleNote: string;
    analysisErrorTitle: string;
    expert: {
      timezonePlaceholder: string;
      ephemeris: string;
      playDayHint: string;
      dayLength: string;
      cells: string;
      customCity: string;
      world: string;
      sqFt: string;
      heightShort: string;
      cancelHint: string;
      successFallback: string;
      excellentTip: string;
      goodTip: string;
      poorTip: string;
      obstacleTip: string;
      queryingNasa: string;
      multiYear: string;
      vsClearSky: string;
      cloudFactor: string;
      clearSky: string;
      method: string;
      screeningNote: string;
      offlineTitle: string;
      offlineDesc: string;
      zoneDesc: string;
    };
    storeMessages: {
      customEmissionSource: string;
      analysisDone: string;
      analysisCached: string;
      analysisActive: string;
      workerFailed: string;
      analysisFailed: string;
    };
    buildingTypes: Record<string, string>;
    buildingDescriptions: Record<string, string>;
    obstacleNames: Record<string, string>;
    usageHelp: string;
    quickPresets: string;
    panelHelp: string;
    goalHelp: string;
    noPanels: string;
    layoutSummary: string;
    review: {
      title: string;
      location: string;
      building: string;
      usage: string;
      usageValue: string;
      panel: string;
      goal: string;
      analysis: string;
      analysisReady: string;
      analysisMissing: string;
      analysisStale: string;
      analysisRunning: string;
      notSelected: string;
      edit: string;
      runAnalysis: string;
    };
    errors: {
      building: string;
      consumption: string;
      latitude: string;
      longitude: string;
      timezone: string;
    };
  };
  manualLayout: {
    title: string;
    clickToPlace: string;
    tools: string;
    rotate: string;
    undo: string;
    redo: string;
    delete: string;
    fillZone: string;
    collisionWarning: string;
    setbackWarning: string;
    selectMove: string;
    moveReady: string;
    moveOriginalSlot: string;
    moveCancelHint: string;
    moveCancelled: string;
    placePanel: string;
    gridSnapBadge: string;
    delButton: string;
    clearButton: string;
    smartPlacementTitle: string;
    hideSpots: string;
    showBestSpots: string;
    smartPlacementDesc: string;
    suggestNextPanel: string;
    arraySummaryTitle: string;
    modulesCount: string;
    totalCapacityLabel: string;
    avgExposureLabel: string;
    stringMismatchWarningTitle: string;
    stringMismatchNotice: string;
    selectedPanelTitle: string;
    deselectBtn: string;
    localPositionLabel: string;
    orientationLabel: string;
    annualExposureLabel: string;
    annualGenerationLabel: string;
    shortcutsTitle: string;
    rotateShortcut: string;
    removeShortcut: string;
    undoShortcut: string;
    redoShortcut: string;
    selectAllShortcut: string;
    dragShortcut: string;
    selectBuildingPrompt: string;
    gridSnap: string;
    clearAll: string;
    smartSolarPlacement: string;
    smartSolarDesc: string;
    suggestNext: string;
    rooftopArraySummary: string;
    moduleSingular: string;
    modulePlural: string;
    totalCapacity: string;
    avgExposure: string;
    stringMismatchTitle: string;
    lowExposureWarning: string;
    mismatchWarning: string;
    selectedPanel: string;
    deselect: string;
    localPosition: string;
    annualExposure: string;
    annualGeneration: string;
    rotate90: string;
    removePanel: string;
    undoAction: string;
    redoAction: string;
    selectAllAction: string;
    moveSlotAction: string;
  };
  visual: {
    tall: string;
    wide: string;
    turn: string;
    power: string;
    sunlight: string;
    lessSun: string;
    minimize: string;
    need: string;
    maxPower: string;
    lowCost: string;
    bestValue: string;
    chooseLocation: string;
    chooseBoth: string;
    planFirst: string;
    openPlanner: string;
    samples: string;
    width: string;
    length: string;
    height: string;
    roofArea: string;
    obstacles: string;
    paybackIn: string;
    payingBack: string;
    profit: string;
    notBill: string;
    upkeep: string;
    titles: Record<'savings' | 'payback' | 'net' | 'co2' | 'coverage' | 'cost' | 'paying' | 'cashFlow' | 'breakdown' | 'monthly' | 'gap' | 'yearly' | 'panels' | 'trees' | 'system' | 'placed' | 'yearlyEnergy' | 'sunny' | 'roof' | 'room' | 'shade' | 'reasons' | 'estimate' | 'weather' | 'noWeather' | 'outdated' | 'shortNeed', string>;
    notes: Record<'system' | 'placed' | 'sunny' | 'roof' | 'room' | 'coverage' | 'shade', string>;
    yearNote: string;
    why: string;
    leftOut: string;
    details: string;
    savings: string;
    payback: string;
    net: string;
    co2: string;
    coverage: string;
    fromGrid: string;
    estimate: string;
    cashFlow: string;
    yearly: string;
    monthly: string;
    gap: string;
    panels: string;
    roof: string;
    excellent: string;
    good: string;
    low: string;
    blocked: string;
    other: string;
    trees: string;
    used: string;
    free: string;
    shade: string;
    settings: string;
    next: string;
    back: string;
    panel: string;
    system: string;
    reason: string;
    limit: string;
    tech: string;
    breakdown: string;
    empty: string;
  };
  economics: {
    annualSavings: string;
    perMonth: string;
    estimateNote: string;
    installationCost: string;
    paybackShort: string;
    yearsValue: string;
    netBenefit: string;
    investmentTitle: string;
    capacityCost: string;
    fixedFee: string;
    systemFacts: string;
    paybackTitle: string;
    paybackFormula: string;
    paybackBeyond: string;
    paybackUnavailable: string;
    paybackCaveat: string;
    savedSoFar: string;
    yearTick: string;
    yearLabel: string;
    paybackReadoutToGo: string;
    paybackReadoutAhead: string;
    lifetimeTitle: string;
    grossSavings: string;
    lessInstallation: string;
    lessUpkeep: string;
    netLoss: string;
    lifetimeAssumptions: string;
    lifetimeUnavailable: string;
    energyTitle: string;
    yearlySolar: string;
    yearlyUse: string;
    yearlySurplus: string;
    yearlyShortfall: string;
    solarGeneration: string;
    yourUse: string;
    chartScale: string;
    monthHint: string;
    monthSurplus: string;
    monthShortfall: string;
    monthGenerationOnly: string;
    monthsSummary: string;
    useNote: string;
    useUnavailable: string;
    monthlyUnavailable: string;
    showTable: string;
    month: string;
    solarColumn: string;
    useColumn: string;
    differenceColumn: string;
    carbon: string;
    explainTitle: string;
    explainInvestment: string;
    explainSavings: string;
    explainPayback: string;
    explainNet: string;
    explainEnergy: string;
    noEscalation: string;
    billNow: string;
    billWithSolar: string;
    billNote: string;
    billNoteSlab: string;
    exportSourceSlab: string;
    loanTitle: string;
    loanPayment: string;
    loanSavings: string;
    loanKeep: string;
    loanExtra: string;
    loanNote: string;
    loanTerms: string;
    loanRate: string;
    loanYears: string;
    loanDown: string;
    backupTitle: string;
    backupHours: string;
    backupDetail: string;
    backupRefill: string;
    backupNote: string;
    backupSettings: string;
    backupBattery: string;
    backupLoad: string;
    /** Short labels for the price settings. */
    fields: Record<'price' | 'cost' | 'fee' | 'export' | 'rate' | 'years' | 'yearsUnit' | 'down' | 'battery' | 'load' | 'wattUnit' | 'co2' | 'sourcesBD' | 'sourcesGlobal', string>;
    resetHint: string;
    costSourceBD: string;
    costSourceGlobal: string;
    exportSourceBD: string;
    exportSourceGlobal: string;
    gridSourceBD: string;
    gridSourceGlobal: string;
    months: string[];
    monthsShort: string[];
  };
  financialSummary: {
    title: string;
    currency: string;
    capex: string;
    annualSavings: string;
    payback: string;
    twentyYearNet: string;
    roi: string;
    carbonAbated: string;
    assumptionsToggle: string;
    electricityTariff: string;
    costPerKW: string;
    baseCost: string;
    exportCredit: string;
    emissionFactor: string;
    resetDefaults: string;
    disclaimer: string;
    projectionsUnavailableTitle: string;
    projectionsUnavailableDesc: string;
    goToPlanner: string;
    layoutOutdatedTitle: string;
    layoutOutdatedDesc: string;
    activeModulesSubtext: string;
    capacityFactorSubtext: string;
    turnkeyInstallSubtext: string;
    tariffSubtext: string;
    twentyYearNetSubtext: string;
    treesPlantedSubtext: string;
    demandCoverageTitle: string;
    generationLabel: string;
    yieldBasisWeatherAdjusted: string;
    yieldBasisClearSky: string;
    yieldBasisClearSkyLoading: string;
    yieldBasisMixed: string;
    yieldBasisUnavailable: string;
    demandLabel: string;
    gridExportNotice: string;
    netMeteringCreditNotice: string;
    hideToggle: string;
    configureToggle: string;
    electricityTariffInputLabel: string;
    turnkeyCostInputLabel: string;
    basePermittingInputLabel: string;
    exportCreditInputLabel: string;
    gridEmissionInputLabel: string;
    flatTariffDesc: string;
    slabTariffDesc: string;
    benchmarkDesc: string;
    interconnectionFeeDesc: string;
    exportPolicyDesc: string;
    emissionFactorDesc: string;
    assumptionsDisclosureTitle: string;
    flatTariffDisclosure: string;
    simplifiedPaybackDisclosure: string;
    simulationEstimateDisclosure: string;
    sourcePrefix: string;
    engineeringAssumptionsTitle: string;
    engineeringAssumptionsText: string;
    emptyTitle: string;
    emptyDesc: string;
    outdatedTitle: string;
    outdatedDesc: string;
    atTariffSubtext: string;
    years: string;
    demandCoverage: string;
    gridExportLabel: string;
    netMeteringCreditLabel: string;
    wholesaleRateLabel: string;
    hideConfig: string;
    showConfig: string;
    basePermitFee: string;
    exportCreditRate: string;
    gridEmissionFactor: string;
    disclosuresTitle: string;
    paybackDisclosure: string;
  };
  recommendation: {
    emptyTitle: string;
    emptyDesc: string;
    goToPlanner: string;
    outdatedTitle: string;
    outdatedDesc: string;
    systemRecommendationTitle: string;
    keySelectionFactors: string;
    spatialExclusionsTitle: string;
    installationComplianceTitle: string;
    noPlanTitle: string;
    noPlanDesc: string;
    systemRecommendation: string;
    keyFactors: string;
    spatialExclusions: string;
    technicalCompliance: string;
  };
  aiAdvisor: {
    openReportTitle: string;
    copyResponse: string;
    retryInquiry: string;
    copySourceLink: string;
    sendTitle: string;
    title: string;
    subtitle: string;
    promptPlaceholder: string;
    generateEvaluation: string;
    generating: string;
    keyNotConfigured: string;
    setupGuide: string;
    ragCitations: string;
    summary: string;
    recommendations: string;
    advantages: string;
    risks: string;
    assumptions: string;
    nextSteps: string;
    quickPrompt1: string;
    quickPrompt2: string;
    quickPrompt3: string;
    quickPrompt4: string;
    selectBuildingPrompt: string;
    selectBuildingDesc: string;
    fullReport: string;
    consultationError: string;
    keySetupRequired: string;
    keySetupDesc: string;
    executiveSummary: string;
    engineeringRecommendations: string;
    keyAdvantages: string;
    risksLimitations: string;
    citationsGrounding: string;
    welcomeTitle: string;
    welcomeDesc: string;
    suggestedViability: string;
    suggestedPlacement: string;
    suggestedShading: string;
    suggestedNetMetering: string;
    suggestedUsRegs: string;
    suggestedBdNetMetering: string;
    suggestedAuRegs: string;
    suggestedUkRegs: string;
    financialDisclosure: string;
    financialDisclosureText: string;
    annualEnergyCoverage: string;
    chatInputPlaceholder: string;
    analyzing: string;
    newChat: string;
    clearChat: string;
    clearConfirm: string;
    copy: string;
    copied: string;
    retry: string;
    scrollToBottom: string;
    activeBuildingBadge: string;
    inquiryLocationBadge: string;
    followUpBd1: string;
    followUpBd2: string;
    followUpBd3: string;
    followUpUs1: string;
    followUpUs2: string;
    followUpUs3: string;
    followUpGeneral1: string;
    followUpGeneral2: string;
    followUpGeneral3: string;
    panels: string;
    sun: string;
    notAnalyzed: string;
    annualCoverage: string;
    startNewChat: string;
    groundedNotice: string;
    locationQuestions: string;
    advantagesRisksTitle: string;
    advantagesTitle: string;
    risksTitle: string;
    financialPerformanceTitle: string;
    totalCapitalCost: string;
    annualBillSavings: string;
    estimatedPayback: string;
    twentyYearNetBenefit: string;
    projectRoi: string;
    cancel: string;
    dismiss: string;
    otherPlace: string;
    statSystem: string;
    statSun: string;
    statCost: string;
    statCoverage: string;
    yearsValue: string;
    appliedTariff: string;
    nextAndAssumptions: string;
    openSource: string;
    composerHint: string;
    keyStepGet: string;
    keyStepAdd: string;
    keyStepRestart: string;
  };
  /** The model colony: house names and roof kinds. */
  colony: {
    locale: string;
    house: string;
    buildings: string;
    houses: string;
    /** Names of the eight buildings, by id. English matches the names in buildings.ts. */
    buildingNames: Partial<Record<string, string>>;
    roof: string;
    roofs: Record<'flat' | 'gable' | 'hip' | 'cross' | 'gambrel' | 'shed', string>;
    east: string;
    west: string;
  };
  /** Installer's quote sheet, the report's second page in Advanced mode. */
  listen: {
    play: string;
    stop: string;
    taka: string;
    dollars: string;
    summary: string;
    summaryNoPayback: string;
  };
  sizes: {
    title: string;
    small: string;
    medium: string;
    full: string;
    use: string;
    current: string;
    perMonth: string;
  };
  quote: {
    title: string;
    intro: string;
    item: string;
    qty: string;
    unit: string;
    amount: string;
    panels: string;
    inverter: string;
    mounting: string;
    installation: string;
    total: string;
    pricesNote: string;
    typedNote: string;
    finance: string;
    loanLine: string;
    loanPayment: string;
    loanSavings: string;
    loanNet: string;
    backup: string;
    backupLine: string;
    backupNote: string;
    shareLink: string;
    shareCopied: string;
    whatsapp: string;
    waSummary: string;
  };
  report: {
    title: string;
    print: string;
    copy: string;
    copied: string;
    close: string;
    heading: string;
    gain: string;
    gainNote: string;
    loss: string;
    lossNote: string;
    noPlan: string;
    noYield: string;
    noPrice: string;
    outdated: string;
    weatherLoading: string;
    clearSky: string;
    bill: string;
    billNow: string;
    billSolar: string;
    billSave: string;
    nearZero: string;
    billNote: string;
    billNoteSlab: string;
    exportSlab: string;
    cost: string;
    install: string;
    upkeep: string;
    inverter: string;
    back: string;
    today: string;
    years20: string;
    paidBack: string;
    ahead: string;
    notBack: string;
    roof: string;
    keyPanels: string;
    keyEquipment: string;
    north: string;
    power: string;
    panels: string;
    made: string;
    share: string;
    monthly: string;
    next: string;
    step1: string;
    step2: string;
    step3: string;
    installer: string;
    system: string;
    panelSize: string;
    position: string;
    facing: string;
    south: string;
    northward: string;
    shade: string;
    roofSize: string;
    surplus: string;
    ofPrice: string;
    gaps: string;
    gapsValue: string;
    perKw: string;
    losses: string;
    ageing: string;
    aYear: string;
    method: string;
    methodWeather: string;
    methodClear: string;
    foot: string;
    checkedBy: string;
    signature: string;
    date: string;
  };
  demoTour: {
    closeBanner: string;
    status1: string;
    status2: string;
    status4: string;
    title: string;
    next: string;
    previous: string;
    finish: string;
    exit: string;
    stepOf: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    step5: string;
    step6: string;
    step: string;
  };
  panelYield: {
    title: string;
    on: string;
    off: string;
    ofBestPanel: string;
    switchPanels: string;
    switchRoof: string;
    bestPanel: string;
    hint: string;
    cardTitle: string;
    energy: string;
    shadingLoss: string;
    savingsShare: string;
    dayOfYear: string;
    timeOfDay: string;
    total: string;
    dateSweepHint: string;
    ghostInvalid: string;
    ghostLowExposure: string;
    ghostPortrait: string;
    ghostLandscape: string;
    ghostAnnualExposure: string;
    ghostAnnualYield: string;
    ghostSunlightNow: string;
    ghostTapToPlace: string;
    ghostClickToPlace: string;
    ghostBlocked: string;
    ghostSetbackRule: string;
    ghostSlopeRule: string;
    ghostObstacleRule: string;
    ghostOverlapRule: string;
  };
  heatmapLegend: {
    livePass: string;
    annualExposure: string;
    monthlyInsolation: string;
    instantRaycast: string;
    clearSkyEstimate: string;
    litBySun: string;
    inShadow: string;
    rooftopObstacle: string;
    unobstructed: string;
    occluded: string;
    blocked: string;
    monthlyAvg: string;
    runAnalysisPrompt: string;
    shadedLow: string;
    moderate: string;
    peakSun: string;
    annualAvg: string;
    excellentExposure: string;
    goodExposure: string;
    poorExposure: string;
    liveShadingPass: string;
    insolation: string;
    runAnalysis: string;
    annualAverage: string;
    poorShaded: string;
    obstacleZone: string;
    recommendedZone: string;
  };
  viewportControls: {
    simulationDate: string;
    toggleHeatmapMode: string;
    toggleHeatmap: string;
    hideHeatmapTitle: string;
    showHeatmapTitle: string;
    toggleShadows: string;
    hideShadowsTitle: string;
    showShadowsTitle: string;
    toggleSunPath: string;
    hideSunPathTitle: string;
    showSunPathTitle: string;
    toggleCompass: string;
    hideCompassTitle: string;
    showCompassTitle: string;
    elevationTitle: string;
    azimuthTitle: string;
    noaaSunModel: string;
    elevLabel: string;
    azLabel: string;
    jumpSunrise: string;
    jumpNoon: string;
    jumpSunset: string;
    risePrefix: string;
    noonPrefix: string;
    setPrefix: string;
    liveShadingLabel: string;
    annualLabel: string;
    heatmapLabel: string;
    shadowsLabel: string;
    sunPathLabel: string;
    compassLabel: string;
    /** North, east, south, west: one letter each, drawn in the 3D view. */
    compassPoints: string[];
    playDayTitle: string;
    pauseDayTitle: string;
    playYearTitle: string;
    pauseYearTitle: string;
    speedPrefix: string;
    pause: string;
    playDay: string;
    playYear: string;
    settings: string;
    elev: string;
    az: string;
    rise: string;
    noon: string;
    set: string;
    liveShading: string;
    annual: string;
    heatmap: string;
    shadows: string;
    sunPath: string;
    compass: string;
  };
  tour: {
    inviteTitle: string;
    inviteBody: string;
    inviteStart: string;
    inviteSkip: string;
    previous: string;
    next: string;
    skip: string;
    close: string;
    finish: string;
    progress: string;
    replay: string;
    manualReplay: string;
    pricesReplay: string;
    /** Shown while a step waits for the person. */
    waiting: Record<TourWait, string>;
    retry: string;
    choices: Record<TourChoiceId, { label: string; hint: string }>;
    steps: Record<TourStepId, TourStepText>;
  };
  saveNotice: {
    blocked: string;
    otherTab: string;
    rejected: string;
    unsupported: string;
    partial: string;
    olderSave: string;
    olderPartial: string;
    storageUnavailable: string;
    loadLatest: string;
    dismiss: string;
  };
  savedPlans: {
    title: string;
    panels: string;
    failed: string;
  };
  buildingSwitch: {
    title: string;
    description: string;
    saveAndSwitch: string;
    stayHere: string;
    saveFailed: string;
  };
  common: {
    perYear: string;
    kwhPerYear: string;
    loading: string;
    error: string;
    success: string;
    meters: string;
    sqMeters: string;
    sqFeet: string;
    years: string;
    kwh: string;
    kw: string;
    tonnesCO2: string;
  };
}

export const translations: Record<Language, TranslationSchema> = {
  en: {
    nav: {
      landingTitle: 'Return to Public Landing Page',
      switchLanguageTitle: 'Switch Language (English / বাংলা)',
      switchLanguageLabel: 'Switch Language',
      landingLabel: 'Public Landing Page',
      launchStudioTitle: 'Launch Interactive 3D Solar Studio',
      launchStudioLabel: 'Launch 3D Studio',
      toggleDocsMenu: 'Toggle Documentation Menu',
      toggleDocsNav: 'Toggle Documentation Navigation',
      toggleMenu: 'Toggle Navigation Menu',
      clearSearch: 'Clear Search',
      copyAnchor: 'Copy Section Anchor',
      githubRepo: 'GitHub Repository',
      sunScrubber: 'Simulated Sun Time Scrubber',
      home: 'Home',
      features: 'Features',
      howItWorks: 'How It Works',
      aiTech: 'AI Technology',
      impact: 'Impact',
      docs: 'Documentation',
      launchApp: 'Launch Solar App',
      backToHome: '← Back to Home',
      resetCamera: 'Reset Camera',
      runDemo: 'Run Demo',
      activeBuilding: 'Active Building:',
      help: 'Help',
      exportReport: 'Report',
    },
    hero: {
      badge: 'International AI Builders Congress 2026 • Idea to Unicorn',
      headline: 'Turn Every Rooftop Into a Smarter Solar Opportunity.',
      subheadline:
        'Explore rooftop solar potential, simulate shading in real-time 3D, optimize panel placement, and receive grounded AI solar recommendations with RoofRay.',
      ctaPrimary: 'Explore Solar Planner',
      ctaSecondary: 'Take the Guided Tour',
      stat1Label: 'Raycasting Resolution',
      stat1Value: '0.8m Grid',
      stat2Label: 'Solar Calculation Engine',
      stat2Value: 'NOAA Ephemeris',
      stat3Label: 'AI Grounding',
      stat3Value: 'SREDA & NREL RAG',
      simulatedEphemerisBadge: '3D RAYCASTING & LIVE SOLAR EPHEMERIS',
      heroEngineTitle: 'Real-Time Shading & Solar Potential Engine',
      heroEngineDesc: 'Discretized 0.8m rooftop raycast grid, NOAA astronomical sun ephemeris, automated panel layout, and Gemini-grounded advisory.',
      launchStudio: 'Launch Interactive 3D Studio',
      startTour: 'Start Automated Tour',
      diurnalBadge: 'Live Diurnal Solar Engine',
      netMeteringBadge: 'SREDA & BPDB Net-Metering Compatible',
    },
    problemSolution: {
      badge: 'Challenges & Technological Solution',
      title: 'Bridging the Rooftop Solar Planning Gap',
      subtitle:
        'Traditional solar planning is opaque, slow, and prone to costly shading errors. RoofRay replaces manual guesswork with physics-accurate raycasting and grounded AI intelligence.',
      p1Title: 'Rooftop Planning is Difficult',
      p1Desc: 'Calculating azimuth, tilt angles, obstacle setbacks, and inter-panel spacing requires specialized CAD expertise.',
      s1Title: 'Interactive 3D Simulation',
      s1Desc: 'RoofRay provides an intuitive 3D canvas with real-time shadow casting, obstacle collision checks, and 0.8m grid raytracing.',
      p2Title: 'Shading Severely Penalizes Yield',
      p2Desc: 'Surrounding skyscrapers, parapets, and rooftop water tanks cause unseen shading that drastically cuts annual power generation.',
      s2Title: 'Annual Clear-Sky & Weather Analysis',
      s2Desc: 'Simulate annual solar exposure across all 12 months with NOAA solar vectors, identifying optimal solar harvest zones.',
      p3Title: 'Sub-Optimal Panel Placement',
      p3Desc: 'Arbitrary panel positioning leads to high shade degradation and violates fire safety setbacks.',
      s3Title: 'Multi-Objective Layout Optimization',
      s3Desc: 'Automated placement engines rank roof coordinates by solar yield, balancing capital budget, demand offset, and layout efficiency.',
      p4Title: 'Opaque Financial Decisions',
      p4Desc: 'Homeowners and businesses struggle to verify payback periods, net-metering benefits, and true ROI without trustworthy figures.',
      s4Title: 'Transparent Economics & Solar Buddy',
      s4Desc: 'Configurable local grid tariffs (BDT / USD), verifiable carbon offsets, and Solar Buddy, an assistant grounded in official SREDA guidelines.',
      problemPrefix: 'Problem',
      solutionPrefix: 'RoofRay Solution',
      problemBadge: 'Problem',
      solutionBadge: 'RoofRay Solution',
    },
    features: {
      badge: 'Platform Capabilities',
      title: 'Engineered for Precision & Explainability',
      subtitle: 'A unified suite of 3D spatial simulation, astronomical computation, and grounded AI advisory.',
      f1Title: 'Interactive 3D Solar Visualization',
      f1Desc: 'Web-based Three.js digital twin with dynamic diurnal sunlight and true astronomical ephemeris.',
      f2Title: 'Real-Time Shadow Simulation',
      f2Desc: 'Hardware-accelerated raycasting projects exact real-time shadows from towers, parapets, and rooftop utilities.',
      f3Title: 'Annual Solar Suitability Analysis',
      f3Desc: 'Multi-month solar insolation analysis maps roof suitability into prime, moderate, and shaded zones.',
      f4Title: 'Intelligent Panel Placement',
      f4Desc: 'Automated packing and spatial validation enforcing fire safety setbacks (0.8m) and obstacle buffers.',
      f5Title: 'Solar Energy Estimation',
      f5Desc: 'Deterministic energy calculation modeling panel tilt, azimuth, efficiency derating, and annual kWh yields.',
      f6Title: 'Financial and ROI Analysis',
      f6Desc: 'Configurable utility tariffs (BDT ৳ / USD $), turnkey installation costs, net-metering export credits, and 20-year net benefit projections.',
      f7Title: 'Solar Buddy with Grounded RAG',
      f7Desc: 'Server-side LLM synthesis grounded in physical simulation data and authoritative SREDA/NREL technical corpus.',
    },
    workflow: {
      badge: 'Step-by-Step Workflow',
      title: 'How RoofRay Operates',
      subtitle: 'From astronomical solar modeling to bankable investment advisory in four cohesive steps.',
      step1Title: '1. Select Location & Roof',
      step1Desc: 'Choose from 8 Bangladesh divisions or global coordinate presets. Inspect 3D roof dimensions and obstacles.',
      step2Title: '2. Simulate Sun & Shadows',
      step2Desc: 'Execute 0.8m grid raycasting across 12 monthly sun vectors to map unshaded solar harvest zones.',
      step3Title: '3. Optimize Panel Layout',
      step3Desc: 'Generate automated panel arrangements matching energy demand, maximizing yield, or minimizing initial CapEx.',
      step4Title: '4. Analyze ROI & Consult AI',
      step4Desc: 'Review transparent financial returns, payback timelines, and consult Solar Buddy.',
    },
    aiTech: {
      badge: 'Responsible AI Architecture',
      title: 'Physics-Grounded Solar Intelligence',
      subtitle: 'Solar Buddy never guesses engineering numbers; it interprets verified physical calculations with regulatory grounding.',
      groundingTitle: 'Deterministic Physics Grounding',
      groundingDesc: 'Solar raycasting, NOAA sun ephemeris, and physical panel derating establish an unalterable single source of truth.',
      ragTitle: 'Regulatory RAG Retrieval',
      ragDesc: 'Synthesizes recommendations using official SREDA Net Metering Guidelines 2025 and BPDB utility tariffs.',
      deterministicTitle: 'Single Source of Truth',
      deterministicDesc: 'All numerical outputs (kW, kWh, BDT/USD, payback) originate from deterministic algorithms, not generative hallucinations.',
      noHallucinationTitle: 'Explainable Advice & Citations',
      noHallucinationDesc: 'Every AI advisory card cites authoritative technical publications and provides transparent assumptions.',
    },
    impact: {
      badge: 'National & Global Impact',
      title: 'Accelerating Clean Energy Adoption',
      subtitle: 'Empowering urban planners, commercial real estate developers, and homeowners with bankable solar insights.',
      bdTitle: 'Bangladesh Clean Energy Vision',
      bdDesc: 'Supporting national renewable energy targets across Dhaka, Chattogram, and regional industrial rooftop corridors.',
      globalTitle: 'Universal Geographic Engine',
      globalDesc: 'NOAA ephemeris engine computes precise sun vectors for any latitude and longitude from the equator to polar zones.',
      netMeteringTitle: 'SREDA Net-Metering Reference',
      netMeteringDesc: 'The AI advisor\'s reference library includes the SREDA 2025 guidelines. Savings estimates do not check load, transformer or phase limits.',
      co2Title: 'Verifiable Carbon Abatement',
      co2Desc: 'Calculated using official Department of Environment grid emission factors (0.62 kg CO2/kWh for Bangladesh).',
    },
    cta: {
      headline: 'Ready to Discover Your Rooftop Solar Potential?',
      description: 'Experience real-time 3D solar simulation, automated layout optimization, and grounded engineering advisory.',
      button: 'Launch RoofRay Studio',
    },
    footer: {
      description: 'RoofRay is an AI-powered 3D solar rooftop planning and simulation platform developed for the International AI Builders Congress 2026.',
      product: 'Product',
      documentation: 'Documentation',
      community: 'Community',
      disclaimer: 'RoofRay provides engineering simulation estimates. Commercial procurement requires professional on-site structural engineering verification and utility interconnection approval.',
      copyright: 'RoofRay. Built for the International AI Builders Congress 2026. All rights reserved.',
      github: 'GitHub Repository',
      footerFeatures: 'Features',
      footerWorkflow: 'How It Works',
      footerAiTech: 'AI Architecture',
      footerGithub: 'GitHub Repository',
      targetTrack: 'Target Track: Idea to Unicorn • ClimateSphere AI',
    },
    app: {
      plannerTab: 'Planner',
      manualTab: 'Manual Studio',
      analyticsTab: 'Economics',
      rationaleTab: 'Why Plan',
      aiAdvisorTab: 'Solar Buddy',
      documentTitle: 'RoofRay — AI-Powered 3D Solar Rooftop Planning & Recommendation Platform',
      skipToPlanner: 'Skip to planner',
      sceneLabel: '3D view of the sample buildings and their roofs',
      workspaceTabs: 'Workspace sections',
      uiModeLabel: 'View mode',
      uiModeSimple: 'Simple',
      uiModeAdvanced: 'Advanced',
      switchToSimple: 'Switch to Simple view',
      switchToAdvanced: 'Switch to Advanced Studio',
      sheetHandle: 'Resize panel',
      hidePanel: 'Hide side panel',
      showPanel: 'Show side panel',
      moreActions: 'More actions',
      legendChip: 'Colour key',
      illustrativeNotice: 'Illustrative Archetypes: 3D buildings provide demonstration geometry for raycast testing. Choosing a city updates true sun coordinates.',
      weatherInformedBadge: 'NASA POWER Satellite Data',
      clearSkyBadge: 'Clear-Sky Raycasting',
      currencyToggle: 'Currency',
      tariffLabel: 'Electricity Tariff',
      costPerKWLabel: 'Turnkey Cost / kW',
      paybackLabel: 'Simple Payback',
      systemCostLabel: 'Total System Cost',
      annualSavingsLabel: 'Annual Bill Savings',
      co2OffsetLabel: 'Annual CO2 Abatement',
      exportReport: 'Download Solar Report',
    },
    controlPanel: {
      locationHeader: '1. Location, Time & Sun Ephemeris',
      buildingHeader: '2. Selected Building & Roof Geometry',
      analysisHeader: '3. Raycast Sunlight & Shading Analysis',
      panelsHeader: '4. Solar Panel Hardware Configuration',
      demandHeader: '5. Electricity Consumption Target',
      optimizationHeader: '6. Optimization Strategy & Layout',
      section1: '1. Location & Sun Simulation',
      section2: '2. Building & Rooftop Inspector',
      section3: '3. Solar Potential Analysis',
      section4: '4. Solar Module Specification',
      section5: '5. Target Electricity Demand',
      section6: '6. Optimization Objective',
      engineeringAssumptions: 'Engineering Assumptions & Rationale',
      assumptionsDesc: 'Calculations utilize deterministic 3D raycasting, NOAA solar position ephemeris, and regional tariff models. All projections represent clear-sky or weather-informed estimates.',
    },
    locationTime: {
      cityNames: { sf: 'San Francisco', dhaka: 'Dhaka', chattogram: 'Chattogram', sylhet: 'Sylhet', rajshahi: 'Rajshahi', khulna: 'Khulna', barishal: 'Barishal', rangpur: 'Rangpur', mymensingh: 'Mymensingh', phx: 'Phoenix', nyc: 'New York', lon: 'London', syd: 'Sydney', equator: 'Quito (Equator)', cancer: 'Tropic of Cancer Marker', tromso: 'Tromsø' },
      title: 'Astronomical Location & Time',
      cityPreset: 'City Selection',
      dateTime: 'Date & Time',
      sunPosition: 'NOAA Sun Position',
      elevation: 'Elevation Angle',
      azimuth: 'Azimuth Angle',
      solarNoon: 'Solar Noon',
      sunriseSunset: 'Sunrise / Sunset',
      summerSolstice: 'Summer Solstice',
      winterSolstice: 'Winter Solstice',
      equinox: 'Equinox',
      customCoordinates: 'Custom Coordinates',
      latitude: 'Latitude (°N)',
      longitude: 'Longitude (°E)',
      timezone: 'Timezone',
      apply: 'Apply Coordinates',
      diurnalPlayback: '24-Hour Diurnal Sun Cycle',
      speed: 'Playback Speed',
      simple: 'Simple',
      bdDivisionsLabel: 'Bangladesh Divisions (Verified Coordinates)',
      globalSitesLabel: 'Global Reference Sites',
      customLocation: 'Custom Location',
      simulatedArchetypeNotice: 'Simulated building archetypes demonstrate raycast shading. Selecting a city updates astronomical solar coordinates.',
      latLabel: 'Latitude (-90 to +90)',
      lonLabel: 'Longitude (-180 to +180)',
      tzLabel: 'IANA Timezone (DST-aware)',
      applyCoordinates: 'Apply Custom Coordinates',
      cardinalNorth: 'North',
      cardinalNorthEast: 'North-East',
      cardinalEast: 'East',
      cardinalSouthEast: 'South-East',
      cardinalSouth: 'South',
      cardinalSouthWest: 'South-West',
      cardinalWest: 'West',
      cardinalNorthWest: 'North-West',
      springEquinoxBtn: 'Mar 20\nEquinox',
      summerSolsticeBtn: 'Jun 21\nSolstice',
      autumnEquinoxBtn: 'Sep 22\nEquinox',
      winterSolsticeBtn: 'Dec 21\nSolstice',
      playYearBtn: 'Play Year (365-Day Cycle)',
      pauseYearBtn: 'Pause Annual Cycle',
      playDayBtn: 'Play Day',
      pauseDayBtn: 'Pause',
      speedPrefix: 'Speed:',
      localTimeOfDay: 'Local Time of Day',
      polarDayBadge: 'Midnight Sun (Polar Day)',
      polarNightBadge: 'Polar Night (0h Sun)',
      daylightBadge: 'Daylight',
      civilTwilightBadge: 'Civil Twilight',
      nightBadge: 'Night',
      riseMarker: 'Rise',
      setMarker: 'Set',
      astronomicalReadout: 'Astronomical Readout',
      utcPrefix: 'UTC:',
      solarElevationTitle: 'Solar Elevation',
      geomSuffix: 'geom',
      solarAzimuthTitle: 'Solar Azimuth',
      sunriseSunsetTitle: 'Sunrise / Sunset',
      solarNoonDayLenTitle: 'Solar Noon / Day Len',
      sunNeverSets: 'Sun never sets (24h)',
      sunNeverRises: 'Sun never rises',
      dayLenHoursMinutes: 'h',
      heatmapModeTitle: 'Heatmap Analysis Mode',
      roofLitNow: 'Roof Lit Now',
      liveMode: 'Live',
      annualMode: 'Annual',
      monthlyMode: 'Monthly',
      selectMonthLabel: 'Select Evaluation Month:',
      litCellsLabel: 'Lit:',
      shadedCellsLabel: 'Shaded:',
      obstaclesCellsLabel: 'Obstacles:',
      months: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ],
      monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      cardinalDirections: {
        North: 'North',
        'North-East': 'North-East',
        East: 'East',
        'South-East': 'South-East',
        South: 'South',
        'South-West': 'South-West',
        West: 'West',
        'North-West': 'North-West',
      },
      seasonPresets: {
        springEquinox: 'Spring Equinox',
        summerSolstice: 'Summer Solstice',
        autumnEquinox: 'Autumn Equinox',
        winterSolstice: 'Winter Solstice',
        mar20: 'Mar 20',
        jun21: 'Jun 21',
        sep22: 'Sep 22',
        dec21: 'Dec 21',
      },
      pauseAnnual: 'Pause Year',
      playYear: 'Play Year',
      pauseDay: 'Pause Day',
      playDay: 'Play Day',
      daylight: 'Daylight',
      civilTwilight: 'Civil Twilight',
      night: 'Night',
      solarElevation: 'Solar Elevation Angle',
      solarAzimuth: 'Solar Azimuth Angle',
      solarNoonDayLen: 'Solar Noon & Day Length',
      selectMonth: 'Select Month',
      monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    },
    buildingInspector: {
      title: 'Building & Roof Geometry',
      targetBuilding: 'Active Building',
      dimensions: 'Dimensions',
      roofArea: 'Total Roof Area',
      usableArea: 'Usable Installation Area',
      obstacles: 'Rooftop Obstacles',
      setbackNotice: '0.8m perimeter fire setback and 0.5m obstacle clearances enforced.',
      fixedGeometry: 'Fixed Geometry',
      noBuildingSelected: 'Select a building in the 3D neighborhood to inspect roof geometry.',
      widthX: 'X (Width)',
      lengthZ: 'Z (Length)',
      heightY: 'Y (Height)',
      worldPosition: 'World Coordinates',
      obstacleBufferLabel: '0.5m safety buffer',
      noObstacles: 'No rooftop obstacles present on this roof.',
      hvacType: 'HVAC Unit',
      waterTankType: 'Water Tank',
      stairwellType: 'Stairwell Access',
      parapetType: 'Roof Parapet',
      buffer05m: '0.5m buffer',
      obstacleTypes: {
        hvac: 'HVAC',
        water_tank: 'Water Tank',
        stairwell: 'Stairwell',
        parapet: 'Parapet',
        utility_room: 'utility room',
        skylight: 'skylight',
        chimney: 'chimney',
      },
    },
    solarAnalysis: {
      title: '3D Solar & Shading Analysis',
      runAnalysis: 'Run Annual Solar Analysis',
      analyzing: 'Simulating Solar Raycasting...',
      recommendedArea: 'Recommended Area',
      annualInsolation: 'Annual Solar Insolation',
      exposureScore: 'Average Daylight Score',
      obstacleFootprint: 'Obstacle Footprint',
      nasaClimatology: 'NASA POWER Satellite Climatology',
      clearSkyNotice: 'Pure geometric raycasting simulation using NOAA sun ephemeris.',
      offlineNotice: 'NASA service offline. Pure clear-sky raycasting running with zero interruption.',
      viewHeatmap: 'Switch Heatmap Mode',
      rerunAnalysis: 'Re-run Annual Analysis',
      reanalyzePotential: 'Re-analyze Solar Potential',
      staleAnalysisTitle: 'Analysis is out of date: re-analysis required.',
      analyzingProgress: 'Analyzing 12 Monthly Sun Vectors',
      cancel: 'Cancel',
      webWorkerTitle: 'Web Worker Solar Raycast Simulation',
      webWorkerDesc: 'Off-thread raycasting across 12 representative monthly solar ephemeris samples.',
      roofSuitability: 'Roof Solar Suitability',
      clearSkyEstimate: 'Clear-Sky Model',
      viable: 'Viable',
      monthlyInsolation: 'Monthly Solar Irradiance (kWh/m²)',
      clickBarInspect: 'Click any monthly bar to inspect the 3D rooftop heatmap for that period.',
      monthBarHint: 'Show this month on the 3D heatmap',
      satelliteClimatology: 'Satellite Climatology Resource (NASA POWER)',
      allSkyInsolation: 'All-Sky Solar Irradiance',
      cloudAttenuation: 'Cloud Cover Attenuation',
      weatherInformedYield: 'Weather-Informed Yield Estimate',
      weatherAdjustedMethodNote: "Roof average of the plane-of-array light the energy model uses: NASA POWER direct and diffuse sunlight, reduced by each cell's shading and sky view (module losses not applied).",
      roofIrradiationClearSkyNote: "Clear-sky model only, NASA POWER weather data not used. Roof average of the plane-of-array light, reduced by each cell's shading and sky view.",
      sourceDistinctionNotice: 'Source & Methodology Notice:',
      bestContiguousZone: 'Best Contiguous Installation Zone',
      excShort: 'Exc',
      goodShort: 'Good',
      shadedShort: 'Shaded',
      obsShort: 'Obs',
      inspectToggle: 'Inspect',
      hideToggle: 'Hide',
      queryingNasa: 'Querying NASA POWER satellite irradiance database...',
      nasaOfflineTitle: 'NASA POWER Service Offline / Unavailable',
      nasaOfflineDesc: 'External satellite climatology could not be retrieved. The application continues running pure astronomical clear-sky raycasting simulation with zero interruption.',
      subtextRecommendedArea: 'Contiguous unshaded zone',
      subtextAnnualInsolation: 'Clear-sky estimate',
      subtextExposureScore: '12-month daylight factor',
      subtextObstacleFootprint: 'Physical HVAC & tanks',
      contiguousZoneDesc: 'Identified prime rectangular zone with unobstructed solar exposure.',
      hide: 'Hide',
      inspect: 'Inspect',
      contiguousZoneSubtext: 'Contiguous unshaded zone',
      clearSkySubtext: 'Clear-sky estimate',
      daylightFactorSubtext: '12-month daylight factor',
      obstacleSubtext: 'Physical HVAC & tanks',
    },
    panelConfig: {
      title: 'Solar Panel Hardware Configuration',
      moduleSpec: 'Select Solar Module',
      wattage: 'Rated Wattage',
      dimensions: 'Dimensions',
      efficiency: 'Efficiency',
      warranty: 'Warranty',
      tiltAngle: 'Tilt Angle (°)',
      orientation: 'Array Orientation',
      portrait: 'Portrait (Vertical)',
      landscape: 'Landscape (Horizontal)',
      demoConfigBadge: 'Standard Configurations',
      effLabel: 'Eff',
      perModule: '/module',
      activeModulesLabel: 'Active Panels',
      maxPossibleSuffix: 'max possible',
      demoConfigs: 'Industry Standard Modules',
      activeModules: 'Active Placed Panels',
      max: 'max',
    },
    energyDemand: {
      title: 'Electricity Consumption Target',
      monthlyConsumption: 'Monthly Consumption',
      annualConsumption: 'Annual Demand',
      installedCapacity: 'System Capacity',
      annualGeneration: 'Annual Generation',
      gridCoverage: 'Demand Offset Coverage',
      surplusExport: 'Grid Export Surplus',
      apartment: 'Apartment',
      townhouse: 'Townhouse',
      familyHome: 'Family Home',
      commercial: 'Commercial',
      presetsLabel: 'Consumption Presets',
      kwhPerMonth: 'kWh/month',
      kwhPerYear: 'kWh/year',
      billMode: 'Bill ৳',
      unitsMode: 'Units',
      billHelp: 'Your usual monthly electricity bill.',
      billError: 'Enter a bill between {min} and {max}.',
      presets: {
        apartment: 'Apartment',
        townhouse: 'Townhouse',
        familyHome: 'Family Home',
        commercial: 'Commercial',
      },
    },
    optimization: {
      title: 'Panel Placement Optimization',
      mode: 'Optimization Strategy',
      balanced: 'Best Value / Balanced',
      balancedDesc: 'Ranks rooftop cells to balance capital budget, energy offset, and optimal yield.',
      maxGeneration: 'Maximum Energy Generation',
      maxGenerationDesc: 'Populates all viable roof area to harvest maximum annual kilowatt-hours.',
      lowestCost: 'Lowest Initial Investment',
      lowestCostDesc: 'Places only the highest-yielding panels to minimize total capital expenditure.',
      meetDemand: 'Demand Matching',
      meetDemandDesc: 'Sizes array to offset approximately 100% of annual electricity consumption.',
      runOptimization: 'Generate Solar Layout',
      optimizing: 'Optimizing Panel Layout...',
      clearPanels: 'Clear Array',
      strategyBadge: 'Strategy',
      demandMatchBadge: 'Demand Match',
      maxYieldBadge: 'Max Yield',
      budgetCapexBadge: 'Budget CapEx',
      recommendedBadge: 'Recommended',
      prerequisiteTitle: 'Analyze the rooftop before generating a solar layout.',
      prerequisiteDesc: 'Raycast solar exposure metrics are required to determine optimal panel placement and exclude shaded roof zones.',
      layoutOutdatedTitle: 'Layout Outdated',
      layoutOutdatedDesc: 'Solar analysis or building settings have changed. Regenerate to update panel placement.',
      regenerateLayout: 'Regenerate Solar Layout',
      reoptimizeLayout: 'Re-optimize Layout',
      layoutSuccessTitle: 'Layout Generated Successfully',
      layoutSuccessFeedback: 'Automated solar layout generated based on selected strategy.',
      badges: {
        demandMatch: 'Demand Match',
        maxYield: 'Max Yield',
        budgetCapex: 'Budget CapEx',
        recommended: 'Recommended',
      },
      outdatedTitle: 'Layout Outdated',
      outdatedDesc: 'Settings changed. Re-run optimization to update layout.',
      layoutGeneratedSuccess: 'Optimized Layout Active',
      needTargetExceedsRoof: 'Demand not fully met: the whole usable roof produces {projected} of {target} kWh/yr ({pct}%).',
    },
    details: {
      short: {
        sunlight: 'Sunlight',
        cloud: 'Lost to cloud',
        heat: 'Panel heat',
        energy: 'Energy made',
        shade: 'Lost to shade',
        saved: 'Saved each year',
        upkeep: 'Upkeep each year',
        averages: 'Monthly averages, not a forecast',
        noWeather: 'No weather data: best-case figures',
        constant: 'Prices held the same',
        inverter: 'Tall bar: new inverter',
        gaps: 'Kept {margin} m from edges, {buffer} m from objects',
        loss: 'System losses',
        tilt: 'Panel tilt',
        price: 'Price per kWh',
        export: 'Paid for extra power',
        ageing: 'Ageing a year',
        upkeepYear: 'Upkeep a year',
        inverterCost: 'Inverter in year 10',
        co2: 'CO₂ per kWh',
        glass: 'Glass angle loss',
        heatModel: 'Heat model',
        quote: 'Get an installer quote before deciding',
        pick: 'Tap a bar to find that panel',
        total: 'Whole roof',
      },
      titles: { monthly: 'Month by month', panels: 'Energy per panel', roof: 'Which parts of the roof are used', cashFlow: '20-year cash flow', assumptions: 'Assumptions and sources' },
      month: 'Month',
      sun: 'Sun kWh/m²',
      cloudLoss: 'Cloud loss %',
      cellTemp: 'Cell °C',
      energy: 'Energy kWh',
      shadeLoss: 'Shade loss %',
      monthlyNote: 'Sun is sunlight on flat ground. Weather values are long-term monthly averages, not a forecast.',
      clearSkyNote: 'No weather data: these are clear-sky model values without clouds or temperature, so energy is an upper estimate.',
      diffuseNote: '* The split between direct and scattered light comes from the clear-sky model for this month.',
      panel: 'Panel',
      energyPerYear: 'kWh a year',
      roofPart: 'Roof area',
      area: 'm²',
      areaExcellent: 'Excellent sun',
      areaGood: 'Good sun',
      areaLowSun: 'Low sun (automatic layout skips it)',
      areaObstacle: 'Covered by obstacles (not used)',
      areaTotal: 'Whole roof',
      roofNote: 'Good sun means at least {good}% of unshaded sunlight, excellent at least {excellent}%. Panels also keep {margin} m from the roof edge and {buffer} m from obstacles.',
      year: 'Year',
      savings: 'Savings',
      upkeep: 'Upkeep',
      cumulative: 'Running total',
      cashFlowNote: 'The running total starts below zero by the installation cost. Prices are held constant.',
      source: 'Sunlight data: {source}',
      co2Source: 'Grid CO₂ factor source: {source}',
      assumptions: [
        '{loss}% system loss: inverter, wiring, mismatch, dirt and ageing',
        'Panels tilted {tilt}° towards the equator',
        'Glass-angle loss coefficient {iam} (provisional)',
        'Cell temperature from the Faiman model (U0 {u0}, U1 {u1})',
        'Electricity price {tariff} per kWh; exported energy credited at {export}%',
        'Panels lose {degradation}% output a year; upkeep 1% of cost a year; inverter 12% of cost in year 10',
        'CO₂ avoided: {co2} kg per kWh',
        'Costs and prices are default estimates unless you changed them. Get an installer quote before deciding.',
      ],
    },
    simple: {
      discover: { title: 'Discover', description: 'Choose your city and building.' },
      analyze: { title: 'Analyze', description: 'See how much of the roof suits solar.' },
      design: { title: 'Design', description: 'Tell us your monthly electricity use, then design your system.' },
      understand: { title: 'Understand', description: 'What the system could produce and save.' },
      savingsPerYear: 'Savings per year',
      payback: 'Pays for itself in',
      lifetimeSavings: 'Savings over 20 years',
      co2PerYear: 'CO₂ avoided per year',
      kgValue: '{kg} kg',
      systemLine: '{panels} panels, about {kwh} kWh of electricity a year.',
      usableRoof: '{area} m² of this roof is usable for solar ({percent}%).',
      sunKey: 'On the roof, brighter areas get more sun over a year.',
      checking: 'Checking your roof… {progress}%',
      tryAgain: 'Try again',
      panelLine: 'Uses {watts} W panels. Advanced Studio has other sizes.',
      savePlan: 'Save or print my plan',
      askAboutPlan: 'Ask about my plan',
      customInUse: 'Some settings differ from the standard ones. Advanced Studio shows them.',
      editAssumptions: 'Edit assumptions in Advanced Studio',
    },
    planner: {
      stepOf: 'Step {current} of {total}',
      completed: 'Completed',
      steps: {
        location: { title: 'Location & building', description: 'Choose where you are and which roof to plan.' },
        energy: { title: 'Energy requirements', description: 'Tell us how much electricity you use.' },
      },
      back: 'Back',
      continue: 'Continue',
      advancedSettings: 'Advanced settings',
      advancedLocationHint: 'Exact coordinates, date and time, heatmap view and roof details. The defaults suit most people.',
      customCoordinatesHelp: 'Use this if your city is not listed. Time zones use names such as Asia/Dhaka.',
      sunHelp: 'Moves the sun in the 3D view. Annual estimates always cover the whole year.',
      heatmapHelp: 'Chooses what the roof colours show in the 3D view.',
      roofDetails: 'Roof details',
      building: 'Building',
      chooseBuilding: 'Choose a building',
      roofSummary: '{width} m × {length} m roof, {area} m²',
      obstacleCount: 'Rooftop obstacles: {count}',
      analysisTitle: 'Rooftop sun analysis',
      analysisHelp: 'Checks how much sun each part of the roof gets. A layout needs this first.',
      analysisDetails: 'Analysis details',
      analysisStaleNote: 'The location or settings changed. Run the analysis again to update shading.',
      analysisErrorTitle: 'The analysis could not finish',
      expert: {
        timezonePlaceholder: 'e.g. America/Los_Angeles, Europe/London',
        ephemeris: 'NOAA Ephemeris',
        playDayHint: 'Play diurnal 24-hour sun cycle',
        dayLength: '{h}h {m}m',
        cells: 'cells',
        customCity: 'Custom',
        world: 'World',
        sqFt: 'sq ft',
        heightShort: 'h',
        cancelHint: 'Cancel running analysis',
        successFallback: 'Annual solar potential analyzed successfully.',
        excellentTip: 'Excellent: {area} m²',
        goodTip: 'Good: {area} m²',
        poorTip: 'Poor/Shaded: {area} m²',
        obstacleTip: 'Obstacle: {area} m²',
        queryingNasa: 'Querying NASA LaRC satellite irradiance database...',
        multiYear: 'Multi-year satellite observation',
        vsClearSky: 'vs clear-sky',
        cloudFactor: 'Historical cloud derating factor',
        clearSky: 'clear-sky',
        method: 'Raycast geometric shading (NOAA) & 30-yr satellite climatology ({source}).',
        screeningNote: 'Estimates for planning and feasibility screening.',
        offlineTitle: 'Satellite Climatology Offline',
        offlineDesc: 'Operating in astronomical clear-sky raycasting mode.',
        zoneDesc: 'Identified rectangular zone ({width}m × {length}m) with average {exposure}% solar exposure unblocked by obstacles.',
      },
      storeMessages: {
        customEmissionSource: 'Value entered by you',
        analysisDone: 'Analysis completed in {ms} ms — {pct}% viable ({kwh} kWh/m²/yr clear-sky).',
        analysisCached: 'Cached annual analysis loaded ({ms} ms) — {pct}% viable.',
        analysisActive: 'Analysis active ({ms} ms) — {pct}% viable.',
        workerFailed: 'Annual solar analysis failed',
        analysisFailed: 'Solar analysis failed.',
      },
      buildingTypes: {
        residential: 'residential',
        commercial: 'commercial',
        mixed_use: 'mixed use',
        industrial: 'industrial',
      },
      buildingDescriptions: {
        'bldg-3': '3-story residential complex located northwest of Meridian Tower. Demonstrates partial shading along its southern boundary.',
        'bldg-2': '8-story commercial glass tower casting prominent dynamic shadows across neighboring low-rise roofs.',
        'bldg-1': 'Corporate office with a broad rectangular roof and minimal obstruction, ideal for high solar yield demonstration.',
        'bldg-4': 'R&D facility with large unobstructed southern exposure ideal for commercial solar optimization modes.',
        'bldg-5': 'Municipal public archive with high sun clearance throughout midday.',
        'bldg-6': 'Multi-family residential building with rooftop water containment systems.',
        'bldg-7': 'Medical health clinic with flat unobstructed rooftop quadrants.',
        'bldg-8': 'Low-rise suburban residential cluster with low power footprint.',
      },
      obstacleNames: {
        'obs-3-1': 'Roof Penthouse & Stairwell',
        'obs-3-2': 'Central HVAC Chiller',
        'obs-3-3': 'Emergency Water Tank',
        'obs-2-1': 'Elevator Machine Room',
        'obs-2-2': 'Commercial Air Handling Unit',
        'obs-1-1': 'Dual AC Compressor',
        'obs-1-2': 'Utility Penthouse',
        'obs-4-1': 'Lab Exhaust & HVAC Unit',
        'obs-4-2': 'Stairwell Access Hatch',
        'obs-5-1': 'Archive Climate Unit',
        'obs-6-1': 'Elevator Shaft',
        'obs-6-2': 'Domestic Water Storage',
        'obs-7-1': 'Sterile Air Filtration Unit',
        'obs-8-1': 'Heat Pump Array',
      },
      usageHelp: 'Your average monthly use, as printed on your electricity bill.',
      quickPresets: 'Not sure? Start from a typical home or business',
      panelHelp: 'Higher wattage means more power from each panel.',
      goalHelp: 'What the layout should aim for.',
      noPanels: 'No panels fit this roof with these settings.',
      layoutSummary: '{panels} panels, {kw} kW system',
      review: {
        title: 'Your plan',
        location: 'Location',
        building: 'Building',
        usage: 'Electricity use',
        usageValue: '{monthly} kWh a month ({annual} a year)',
        panel: 'Solar panel',
        goal: 'Goal',
        analysis: 'Sun analysis',
        analysisReady: 'Done',
        analysisMissing: 'Not run yet',
        analysisStale: 'Out of date',
        analysisRunning: 'Running, {progress}%',
        notSelected: 'Not selected',
        edit: 'Edit',
        runAnalysis: 'Run analysis',
      },
      errors: {
        building: 'Choose a building to continue.',
        consumption: 'Enter a monthly use between 100 and 25,000 kWh.',
        latitude: 'Latitude must be a number between -90 and 90.',
        longitude: 'Longitude must be a number between -180 and 180.',
        timezone: 'Unknown time zone "{value}". Example: Asia/Dhaka.',
      },
    },
    manualLayout: {
      title: 'Manual Studio',
      clickToPlace: 'Click on unobstructed roof grid slots to place or adjust solar panels.',
      tools: 'Layout Tools',
      rotate: 'Rotate Panel (Q/E/T)',
      undo: 'Undo (Ctrl+Z)',
      redo: 'Redo (Ctrl+Y)',
      delete: 'Delete Panel (Del)',
      fillZone: 'Fill Selected Zone',
      collisionWarning: 'Panel overlaps an obstacle or another module.',
      setbackWarning: 'Panel violates the 0.8m perimeter safety setback.',
      selectMove: 'Select / Move',
      moveReady: 'Release to move. Esc to cancel.',
      moveOriginalSlot: 'Original position. No change.',
      moveCancelHint: 'Esc to cancel.',
      moveCancelled: 'Move canceled.',
      placePanel: 'Place Panel',
      gridSnapBadge: '0.5m grid snap',
      delButton: 'Del',
      clearButton: 'Clear All',
      smartPlacementTitle: 'Smart Solar Placement',
      hideSpots: 'Hide Spots',
      showBestSpots: 'Show Best Spots',
      smartPlacementDesc: 'Raytraces available rooftop slots ranked by unobstructed annual kilowatt-hours.',
      suggestNextPanel: 'Suggest Next Panel (Greedy Optimal)',
      arraySummaryTitle: 'Rooftop Array Summary',
      modulesCount: 'modules',
      totalCapacityLabel: 'Total Capacity',
      avgExposureLabel: 'Average Exposure',
      stringMismatchWarningTitle: 'String Mismatch Warning:',
      stringMismatchNotice: 'Some modules experience significantly lower exposure due to parapet or obstacle shadows. Consider micro-inverters or relocating affected panels.',
      selectedPanelTitle: 'Selected Panel',
      deselectBtn: 'Deselect',
      localPositionLabel: 'Local Position:',
      orientationLabel: 'Orientation:',
      annualExposureLabel: 'Annual Exposure:',
      annualGenerationLabel: 'Annual Generation:',
      shortcutsTitle: 'Interactive Shortcuts',
      rotateShortcut: 'Rotate 90°',
      removeShortcut: 'Remove panel',
      undoShortcut: 'Undo',
      redoShortcut: 'Redo',
      selectAllShortcut: 'Select all',
      dragShortcut: 'Move slot',
      selectBuildingPrompt: 'Select a building in the 3D scene to start placing solar panels.',
      gridSnap: '0.5m Snap',
      clearAll: 'Clear All Panels',
      smartSolarPlacement: 'Smart Solar Placement',
      smartSolarDesc: 'Analyzes annual exposure and obstacle shadows to pinpoint the most productive unshaded location.',
      suggestNext: 'Place at Best Location',
      rooftopArraySummary: 'Rooftop Array Summary',
      moduleSingular: 'module',
      modulePlural: 'modules',
      totalCapacity: 'Total Capacity',
      avgExposure: 'Avg Exposure',
      stringMismatchTitle: 'String Mismatch Warning',
      lowExposureWarning: '{count} panel(s) have <60% exposure.',
      mismatchWarning: 'panel(s) are >20% below string average. Consider micro-inverters or moving them.',
      selectedPanel: 'Selected Panel',
      deselect: 'Deselect',
      localPosition: 'Local Position',
      annualExposure: 'Annual Exposure',
      annualGeneration: 'Est. Annual Generation',
      rotate90: 'Rotate 90°',
      removePanel: 'Remove',
      undoAction: 'Undo',
      redoAction: 'Redo',
      selectAllAction: 'Select All',
      moveSlotAction: 'Move Slot',
    },
    visual: {
      tall: 'Tall',
      wide: 'Wide',
      turn: 'Turn',
      power: 'Power',
      sunlight: 'Sun on panels',
      lessSun: '{count} panels get less sun',
      minimize: 'Minimise',
      need: 'Cover my use',
      maxPower: 'Most power',
      lowCost: 'Lowest cost',
      bestValue: 'Best value',
      chooseLocation: 'Choose a location',
      chooseBoth: 'Choose a building to start',
      planFirst: 'Finish your plan in the Planner first',
      openPlanner: 'Go to Planner',
      samples: 'Sample buildings, not real addresses',
      width: 'Width',
      length: 'Length',
      height: 'Height',
      roofArea: 'Roof area',
      obstacles: 'Things on the roof',
      upkeep: 'Upkeep',
      paybackIn: 'Pays back in {years} years',
      payingBack: 'Still paying back',
      profit: 'Profit',
      notBill: 'Estimate, not a bill',
      titles: {
        savings: 'Yearly savings',
        payback: 'Payback time',
        net: '20-year profit',
        co2: 'CO₂ cut a year',
        coverage: 'Solar share',
        cost: 'Setup cost',
        paying: 'Paying it back',
        cashFlow: 'Money over 20 years',
        breakdown: 'Where money goes',
        monthly: 'Made and used',
        gap: 'Extra or short',
        yearly: 'Energy over 20 years',
        panels: 'Energy per panel',
        trees: 'Same as trees',
        system: 'System size',
        placed: 'Panels',
        yearlyEnergy: 'Energy a year',
        sunny: 'Usable roof',
        roof: 'Your roof',
        room: 'Panels fitted',
        shade: 'Lost to shade',
        reasons: 'Why this plan',
        estimate: 'Estimate only',
        weather: 'NASA weather data',
        noWeather: 'Weather not applied',
        outdated: 'Out of date',
        shortNeed: 'Below your need',
      },
      notes: {
        system: 'Total panel power',
        placed: 'On your roof',
        sunny: 'Good for panels',
        roof: 'Sun on each part',
        room: 'Coloured ones are placed',
        coverage: 'From your own roof',
        shade: 'Per panel, lower is better',
      },
      yearNote: 'Counted over a whole year, with export credit.',
      why: 'Why this plan',
      leftOut: 'Left out',
      details: 'Details',
      savings: 'Saved each year',
      payback: 'Time to earn back the cost',
      net: 'Profit after 20 years',
      co2: 'Carbon avoided each year',
      coverage: 'Electricity covered by solar',
      fromGrid: 'Still from the grid',
      estimate: 'These are estimates, not a bill',
      cashFlow: 'Money in hand, year by year',
      yearly: 'Solar energy, year by year',
      monthly: 'Solar made and used, month by month',
      gap: 'Extra or short, month by month',
      panels: 'Energy from each panel',
      roof: 'How your roof can be used',
      excellent: 'Excellent sun',
      good: 'Good sun',
      low: 'Low sun',
      blocked: 'Blocked by objects',
      other: 'Edges and other',
      trees: 'Like planting trees',
      used: 'Panels placed',
      free: 'Room for more panels',
      shade: 'Sun lost to shade',
      settings: 'Change prices and rates',
      next: 'Next',
      back: 'Back',
      panel: 'Panel',
      system: 'System size',
      reason: 'Why this plan',
      limit: 'Left out',
      tech: 'How it is built',
      breakdown: 'Where the 20-year money goes',
      empty: 'Make a plan first',
    },
    economics: {
      annualSavings: 'Estimated annual savings',
      perMonth: 'About {amount} a month on average',
      estimateNote: 'An estimate, not a bill: electricity savings plus export credit at {tariff} per kWh.',
      installationCost: 'Installation cost',
      paybackShort: 'Payback',
      yearsValue: '{years} years',
      netBenefit: '20-year net benefit',
      investmentTitle: 'Your investment',
      capacityCost: '{capacity} kW at {rate} per kW',
      fixedFee: 'Fixed permit and metering fee',
      systemFacts: '{capacity} kW system, {panels} panels, {generation} kWh a year (capacity factor {factor}%).',
      paybackTitle: 'Payback period',
      paybackFormula: '{cost} installation ÷ {savings} a year = {years} years.',
      paybackBeyond: 'At {savings} a year, {cost} takes {years} years to recover, longer than the 20-year view.',
      paybackUnavailable: 'There is no payback period: the yearly savings are too small to recover the cost at these settings.',
      paybackCaveat: 'Simple payback repeats the first year’s savings. It leaves out panel ageing, upkeep, price changes and financing.',
      savedSoFar: 'Savings added up',
      yearTick: 'Year {year}',
      yearLabel: 'Year {year}: {saved} saved',
      paybackReadoutToGo: 'Year {year}: {saved} saved, {amount} still to recover.',
      paybackReadoutAhead: 'Year {year}: {saved} saved, {amount} beyond the installation cost.',
      lifetimeTitle: 'Over {years} years',
      grossSavings: 'Total bill savings',
      lessInstallation: 'Installation',
      lessUpkeep: 'Maintenance and inverter replacement',
      netLoss: 'At these settings the system does not earn back its cost within 20 years.',
      lifetimeAssumptions: 'Includes {degradation}% a year panel ageing, {om} a year maintenance and {inverter} for a new inverter in year 10. No price rises or financing.',
      lifetimeUnavailable: '20-year figures need an electricity tariff and an installation cost above zero.',
      energyTitle: 'Solar generation and your use',
      yearlySolar: 'Solar per year',
      yearlyUse: 'Your use per year',
      yearlySurplus: 'Yearly surplus',
      yearlyShortfall: 'Yearly shortfall',
      solarGeneration: 'Solar generation',
      yourUse: 'Your electricity use',
      chartScale: 'Top of chart: {max} kWh in a month.',
      monthHint: 'Point at or tap a month to see its figures.',
      monthSurplus: '{month}: {generation} kWh solar, {use} kWh used, {difference} kWh surplus.',
      monthShortfall: '{month}: {generation} kWh solar, {use} kWh used, {difference} kWh short.',
      monthGenerationOnly: '{month}: {generation} kWh solar.',
      monthsSummary: 'Solar is higher than your use in {ahead} months and not higher in {behind}.',
      useNote: 'Your use is the {use} kWh a month you entered, repeated for every month. Real use changes with the seasons.',
      useUnavailable: 'No monthly electricity use is entered, so only generation is shown.',
      monthlyUnavailable: 'Monthly generation is not available for every panel. Run the solar analysis and regenerate the layout.',
      showTable: 'Show monthly figures',
      month: 'Month',
      solarColumn: 'Solar',
      useColumn: 'Use',
      differenceColumn: 'Difference',
      carbon: 'Avoids about {tonnes} t of CO₂ a year, like planting {trees} trees.',
      explainTitle: 'What these figures mean',
      explainInvestment: 'The one-off price of the system: a fixed fee plus a rate for each kW installed.',
      explainSavings: 'What your electricity costs could fall by in the first year. Generation up to your yearly use is valued at the full tariff, and anything above it earns {ratio}% of the tariff.',
      explainPayback: 'How many years of first-year savings add up to the installation cost.',
      explainNet: 'Total savings over 20 years minus installation, maintenance and one inverter replacement. This is what you keep, not the total savings.',
      explainEnergy: 'Surplus is solar you do not use at the time; shortfall comes from the grid. Money is worked out from yearly totals, so sunny months offset lean ones. Hour-by-hour use is not modelled.',
      noEscalation: 'Electricity price rises and inflation are not included.',
      billNow: 'Monthly bill now (estimate)',
      billWithSolar: 'With solar (estimate)',
      billNote: 'Average month at {rate} per kWh. Fixed charges and VAT are not included.',
      billNoteSlab: 'BERC slab rates with VAT, about {rate} per kWh.',
      loanTitle: 'With a loan',
      loanPayment: 'Loan a month',
      loanSavings: 'Bill savings a month',
      loanKeep: '{amount} left after savings',
      loanExtra: '{amount} more than savings',
      loanNote: 'Example loan: {rate}% a year over {years} years, {down}% paid up front. Ask your bank for its terms. Interest in all: {interest}.',
      loanTerms: 'Change loan terms',
      loanRate: 'Interest, % a year',
      loanYears: 'Years',
      loanDown: 'Paid up front, %',
      backupTitle: 'Power-cut backup',
      backupHours: '{hours} hours',
      backupDetail: '{battery} kWh battery, {load} W',
      backupRefill: 'Runs fans, lights, a fridge and a router. An average day of sun here makes {solar} kWh, about {refills} battery refills.',
      backupNote: 'Needs a hybrid inverter and a battery, which are not in the setup cost. Assumes {usable}% of the battery is usable and a {eff}% efficient inverter.',
      backupSettings: 'Change backup settings',
      backupBattery: 'Battery, kWh',
      backupLoad: 'Essentials, W',
      fields: {
        price: 'Electricity price',
        cost: 'Cost per kW',
        fee: 'Fixed fee',
        export: 'Export share',
        rate: 'Loan interest',
        years: 'Loan term',
        yearsUnit: 'years',
        down: 'Down payment',
        battery: 'Battery',
        load: 'Essentials',
        wattUnit: 'W',
        co2: 'Grid CO₂',
        sourcesBD: 'Sources: BERC, Dhaka suppliers, DoE/SREDA',
        sourcesGlobal: 'Sources: US EIA, NREL, IEA',
      },
      exportSourceSlab: 'Export earns ৳10.50 per kWh to Feb 2030 (Net Metering Guidelines 2025); after that, this share of ৳10.50',
      resetHint: 'Restore the default figures for this currency',
      costSourceBD: 'Dhaka supplier prices, Sept 2026',
      costSourceGlobal: 'NREL PV cost benchmark',
      exportSourceBD: 'SREDA net metering policy',
      exportSourceGlobal: 'Utility buyback rate',
      gridSourceBD: 'DoE / SREDA 2023 grid factor (Bangladesh)',
      gridSourceGlobal: 'IEA global baseline 2022',
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    },
    financialSummary: {
      title: 'Financial Projections & Economics',
      currency: 'Currency',
      capex: 'Turnkey Installation CapEx',
      annualSavings: 'Annual Utility Bill Savings',
      payback: 'Estimated Payback Period',
      twentyYearNet: '20-Year Net Benefit',
      roi: 'Project ROI',
      carbonAbated: 'Annual Carbon Reduction',
      assumptionsToggle: 'Financial & Emission Assumptions',
      electricityTariff: 'Electricity Tariff',
      costPerKW: 'Turnkey Cost / kW',
      baseCost: 'Base Interconnection Fee',
      exportCredit: 'Export Credit Rate (% of tariff)',
      emissionFactor: 'Grid Emission Factor',
      resetDefaults: 'Reset to Defaults',
      disclaimer: 'Calculations represent engineering simulation estimates and do not constitute formal commercial financing agreements.',
      projectionsUnavailableTitle: 'Financial Projections Unavailable',
      projectionsUnavailableDesc: 'Generate a solar layout to view financial projections, capex estimations, payback periods, and utility tariff savings.',
      goToPlanner: 'Go to Rooftop Planner',
      layoutOutdatedTitle: 'Layout Outdated with Current Settings',
      layoutOutdatedDesc: 'Financial projections below reflect the last generated layout. Regenerate in Rooftop Planner to update calculations.',
      activeModulesSubtext: 'active panels',
      capacityFactorSubtext: 'Capacity factor:',
      turnkeyInstallSubtext: 'Turnkey + install',
      tariffSubtext: 'At applied utility tariff',
      twentyYearNetSubtext: '20-Year Net Benefit',
      treesPlantedSubtext: 'trees planted',
      demandCoverageTitle: 'Electricity Demand Coverage',
      generationLabel: 'Generation:',
      yieldBasisWeatherAdjusted: 'Weather-adjusted estimate (NASA POWER monthly climatology)',
      yieldBasisClearSky: 'Clear-sky estimate, no weather adjustment (NASA POWER data unavailable)',
      yieldBasisClearSkyLoading: 'Clear-sky estimate for now: loading NASA POWER weather data. Figures update when it arrives.',
      yieldBasisMixed: 'Mixed basis: some panels are not weather-adjusted or not estimated',
      yieldBasisUnavailable: 'No yield estimate yet: run the solar analysis',
      demandLabel: 'Demand:',
      gridExportNotice: 'grid export',
      netMeteringCreditNotice: 'Net Metering Credit at applied rollover rate',
      hideToggle: 'Hide',
      configureToggle: 'Configure',
      electricityTariffInputLabel: 'Electricity Tariff',
      turnkeyCostInputLabel: 'Turnkey Cost / kW',
      basePermittingInputLabel: 'Base Permitting & Meter Fee',
      exportCreditInputLabel: 'Export Credit Rate (% of tariff)',
      gridEmissionInputLabel: 'Grid Emission Factor (kg CO2/kWh)',
      flatTariffDesc: 'Flat Tariff Model (Configurable)',
      slabTariffDesc: 'BERC slab rates, June 2026 bill, 5% VAT included. Type a price to use one flat rate instead.',
      benchmarkDesc: 'Regional PV Cost Benchmark',
      interconnectionFeeDesc: 'Fixed interconnection and metering expense',
      exportPolicyDesc: 'Net Metering Rollover Policy',
      emissionFactorDesc: 'Verified Grid Emission Factor',
      assumptionsDisclosureTitle: 'Financial Assumptions & Boundaries (Engineering Disclosure):',
      flatTariffDisclosure: 'Flat Tariff Model: Calculations utilize a flat single-rate utility tariff. Progressive multi-slab utility billing structures are not simulated.',
      simplifiedPaybackDisclosure: 'Simplified Payback: Metrics do not model financing interest, cost of capital discount rates, annual PV degradation (~0.5%/yr), or inverter replacement at Year 10–12.',
      simulationEstimateDisclosure: 'Simulation Estimate: Financial projections are indicative planning models and do not represent guaranteed cash flows.',
      sourcePrefix: 'Source:',
      engineeringAssumptionsTitle: 'Engineering Assumptions',
      engineeringAssumptionsText: 'Calculated from NASA POWER monthly sunlight (a labelled clear-sky estimate when NASA data is unavailable) with shading, glass-angle and module-temperature losses and a 14% system loss, the applicable grid tariff, and a turnkey installation benchmark. Self-consumed electricity offsets retail utility tariffs directly.',
      emptyTitle: 'Economics Pending',
      emptyDesc: 'Generate or manually place solar panels on the rooftop to calculate turnkey capital expenditure, annual savings, and payback period.',
      outdatedTitle: 'Projections Need Refresh',
      outdatedDesc: 'Rooftop array layout or financial settings have changed. Re-run optimization or refresh to update projections.',
      atTariffSubtext: 'at tariff',
      years: 'years',
      demandCoverage: 'Demand Coverage',
      gridExportLabel: 'Annual Grid Export',
      netMeteringCreditLabel: 'Net Metering Credit',
      wholesaleRateLabel: 'wholesale rate',
      hideConfig: 'Hide',
      showConfig: 'Configure',
      basePermitFee: 'Base Permitting & Interconnection Fee',
      exportCreditRate: 'Export Credit Buyback Rate (% of retail)',
      gridEmissionFactor: 'Grid Emission Factor (kg CO₂/kWh)',
      disclosuresTitle: 'Engineering & Financial Disclosures',
      paybackDisclosure: 'Simple payback = net system cost ÷ first-year annual electricity savings. Does not account for panel degradation (typically 0.5%/yr) or loan financing interest.',
    },
    recommendation: {
      emptyTitle: 'No solar plan has been generated yet',
      emptyDesc: 'Analyze the rooftop and generate a solar layout to see why RoofRay recommends the configuration.',
      goToPlanner: 'Go to Rooftop Planner',
      outdatedTitle: 'Rationale Reflects Previous Layout',
      outdatedDesc: 'Optimization settings or building dimensions were modified. Regenerate in Rooftop Planner to update the technical rationale.',
      systemRecommendationTitle: 'System Recommendation & Engineering Rationale',
      keySelectionFactors: 'Key Selection Factors',
      spatialExclusionsTitle: 'Spatial Exclusions & Shading Analysis',
      installationComplianceTitle: 'Installation Specifications & Compliance',
      noPlanTitle: 'No Plan Generated Yet',
      noPlanDesc: 'Run the solar optimization in the Planner tab or manually place panels to see engineering rationale.',
      systemRecommendation: 'System Recommendation',
      keyFactors: 'Key Selection Factors',
      spatialExclusions: 'Spatial Exclusions & Shading Analysis',
      technicalCompliance: 'Technical Compliance & Performance Highlights',
    },
    aiAdvisor: {
      openReportTitle: 'Open the printable report',
      copyResponse: 'Copy Response',
      retryInquiry: 'Retry Inquiry',
      copySourceLink: 'Copy source link',
      sendTitle: 'Send (Enter)',
      title: 'AI Solar Engineering Advisor',
      subtitle: 'Physics-grounded 3D raycast interpretation with SREDA, IEEE, and IEC regulatory grounding.',
      promptPlaceholder: 'Ask specific engineering questions (e.g., net-metering limits, payback period, shading mitigation)...',
      generateEvaluation: 'Generate Advisory Report',
      generating: 'Synthesizing Engineering Recommendations...',
      keyNotConfigured: 'Gemini API key is not configured on the server.',
      setupGuide: 'Obtain an API key from aistudio.google.com and configure GEMINI_API_KEY in your server .env environment.',
      ragCitations: 'Verified Standards & Regulatory References',
      summary: 'Executive Summary',
      recommendations: 'Engineering & Layout Recommendations',
      advantages: 'Key System Advantages',
      risks: 'Shading & Technical Risk Disclosures',
      assumptions: 'Assumptions',
      nextSteps: 'Next steps',
      quickPrompt1: 'Analyze my rooftop solar viability & investment payback',
      quickPrompt2: 'Does shading from neighboring buildings impact my annual yield?',
      quickPrompt3: 'Verify Bangladesh SREDA 2025 net metering and capacity limits',
      quickPrompt4: 'Suggest optimal panel tilt angle, orientation, and safety setbacks',
      selectBuildingPrompt: 'Select a Building to Begin',
      selectBuildingDesc: 'Choose a building in the Planner tab to consult Solar Buddy.',
      fullReport: 'Report',
      consultationError: 'Consultation Error',
      keySetupRequired: 'The AI advisor is not set up',
      keySetupDesc: 'It runs on the server and needs a Gemini API key.',
      executiveSummary: 'Executive Advisory Synthesis',
      engineeringRecommendations: 'Recommendations',
      keyAdvantages: 'Key Advantages',
      risksLimitations: 'Risks & Technical Limitations',
      citationsGrounding: 'Sources',
      welcomeTitle: 'Ask about your roof',
      welcomeDesc: 'Plain answers on panels, shade, savings and grid rules.',
      suggestedViability: 'Is solar worth it on this roof?',
      suggestedPlacement: 'Where should the panels go?',
      suggestedShading: 'What is shading my roof?',
      suggestedNetMetering: 'How does net metering work here?',
      suggestedUsRegs: 'How does California NEM 3.0 pay for exports?',
      suggestedBdNetMetering: 'Can I get net metering under SREDA 2025?',
      suggestedAuRegs: 'What are the STC rebates and CEC rules?',
      suggestedUkRegs: 'How do the SEG and G98/G99 rules work?',
      financialDisclosure: 'Financial Transparency & Simulation Disclosure',
      financialDisclosureText: 'Estimates use one flat tariff and yearly totals. Your real savings depend on when you use power and on your utility’s rates.',
      annualEnergyCoverage: 'Share of your yearly use',
      chatInputPlaceholder: 'Ask about your roof…',
      analyzing: 'Reading your roof data…',
      newChat: 'New chat',
      clearChat: 'Clear Conversation',
      clearConfirm: 'Start over? This chat will be cleared.',
      copy: 'Copy',
      copied: 'Copied!',
      retry: 'Try again',
      scrollToBottom: 'Latest',
      activeBuildingBadge: 'Active 3D Context Synchronized',
      inquiryLocationBadge: 'Inquiry Target Location',
      followUpBd1: 'Explain net metering and load limits',
      followUpBd2: 'Show 20-year savings',
      followUpBd3: 'What meter does BPDB require?',
      followUpUs1: 'Explain NEM 3.0 export credits',
      followUpUs2: 'Show 20-year savings',
      followUpUs3: 'What does Title 24 require?',
      followUpGeneral1: 'How much does shade cost me?',
      followUpGeneral2: 'Show 20-year savings',
      followUpGeneral3: 'How much roof clearance is needed?',
      panels: 'panels',
      sun: 'sun',
      notAnalyzed: 'Not Analyzed',
      annualCoverage: 'annual coverage',
      startNewChat: 'New chat',
      groundedNotice: 'Numbers come from your 3D roof simulation. The AI only explains them.',
      locationQuestions: 'Try asking',
      advantagesRisksTitle: 'Benefits and risks',
      advantagesTitle: 'Benefits',
      risksTitle: 'Risks',
      financialPerformanceTitle: 'Costs and savings',
      totalCapitalCost: 'Installation cost',
      annualBillSavings: 'Savings per year',
      estimatedPayback: 'Pays back in',
      twentyYearNetBenefit: '20-year net savings',
      projectRoi: 'Return on investment',
      cancel: 'Cancel',
      dismiss: 'Dismiss',
      otherPlace: 'Your question mentions {asked}. This plan is for {current}.',
      statSystem: 'System',
      statSun: 'Sun',
      statCost: 'Cost',
      statCoverage: 'Covers',
      yearsValue: '{n} years',
      appliedTariff: 'Tariff used',
      nextAndAssumptions: 'Next steps and assumptions',
      openSource: 'Open source',
      composerHint: 'Enter to send, Shift+Enter for a new line',
      keyStepGet: 'Get a free key at',
      keyStepAdd: 'Add to .env:',
      keyStepRestart: 'Restart RoofRay',
    },
    colony: {
      locale: 'en-US',
      house: 'House {n}',
      buildings: 'Buildings',
      houses: 'Houses',
      buildingNames: {
        'bldg-1': 'Oakridge Business Center',
        'bldg-2': 'Meridian Commercial Tower',
        'bldg-3': 'Apex Lofts & Residences',
        'bldg-4': 'Solaris Innovation Hub',
        'bldg-5': 'Civic Archive & Library',
        'bldg-6': 'The Foundry Urban Condos',
        'bldg-7': 'Kite Ridge Clinic',
        'bldg-8': 'Meadowview Townhomes',
      },
      roof: 'Roof',
      roofs: { flat: 'Flat', gable: 'Gable', hip: 'Hip', cross: 'L-shaped gable', gambrel: 'Barn style', shed: 'Single slope' },
      east: 'East',
      west: 'West',
    },
    listen: {
      play: 'Listen',
      stop: 'Stop',
      taka: 'taka',
      dollars: 'dollars',
      summary: 'Your {kw} kilowatt solar system costs {cost}. It saves {saving} a month and pays for itself in {years} years.',
      summaryNoPayback: 'Your {kw} kilowatt solar system costs {cost}. It saves {saving} a month.',
    },
    sizes: {
      title: 'Compare sizes',
      small: 'Small',
      medium: 'My use',
      full: 'Full roof',
      use: 'Use this',
      current: 'In use',
      perMonth: '{amount} a month',
    },
    quote: {
      title: 'Quote sheet',
      intro: 'For the installer: the parts and prices behind the estimate. Not a binding quotation.',
      item: 'Item',
      qty: 'Quantity',
      unit: 'Unit price',
      amount: 'Amount',
      panels: 'Solar panels, {watt} W',
      inverter: 'Inverter, kW',
      mounting: 'Mounting and protection, kW',
      installation: 'Installation and net meter',
      total: 'Total',
      pricesNote: 'Mid-range Dhaka supplier prices, September 2026. Check current prices before quoting.',
      typedNote: 'From the prices you typed: {perKw} per kW plus {base}.',
      finance: 'Paying for it',
      loanLine: 'Loan of {principal} at {rate}% a year over {years} years',
      loanPayment: 'Monthly payment',
      loanSavings: 'Monthly bill savings',
      loanNet: 'Left each month',
      backup: 'Backup in a power cut',
      backupLine: '{battery} kWh battery, {load} W of essentials: about {hours} hours',
      backupNote: 'Hybrid inverter and battery are not in the total above.',
      shareLink: 'Copy plan link',
      shareCopied: 'Link copied',
      whatsapp: 'WhatsApp',
      waSummary: '☀️ RoofRay solar plan: {building}, {city}\n{kw} kW, {panels} panels\nCost {cost}\nSaves {saving} a month\nPays back in {years} years',
    },
    report: {
      title: 'Solar report',
      print: 'Print / Save PDF',
      copy: 'Copy data',
      copied: 'Copied',
      close: 'Close report',
      heading: 'Rooftop solar estimate',
      gain: 'Solar could save you about {net} in 20 years',
      gainNote: 'After installation, upkeep and a new inverter.',
      loss: 'At these prices, solar costs about {net} more than it saves in 20 years',
      lossNote: 'A lower quotation or a different number of panels could change this.',
      noPlan: 'No panels yet. Make a plan first, then open this report.',
      noYield: 'Some panels have no electricity estimate. Check the roof again, then open this report.',
      noPrice: 'Enter an electricity price and an installation cost, then open this report.',
      outdated: 'Your settings changed after this plan was made. Update the plan before you print.',
      weatherLoading: 'Weather data is still loading. Wait a moment before you print.',
      clearSky: 'Weather data was missing, so real savings will probably be lower.',
      bill: 'Your monthly bill',
      billNow: 'Now',
      billSolar: 'With solar',
      billSave: 'You save',
      nearZero: 'almost {zero}',
      billNote: 'Yearly average with net metering. Fixed charges and VAT are extra.',
      billNoteSlab: 'Yearly average, BERC slab rates, VAT and net metering. Demand charge extra.',
      exportSlab: '৳10.50/kWh to 2030, then {pct}%',
      cost: 'What you pay',
      install: 'Installation, once',
      upkeep: 'Upkeep, each year',
      inverter: 'New inverter, year 10',
      back: 'When you get it back',
      today: 'Today',
      years20: '20 years',
      paidBack: '{n} years: installation paid back',
      ahead: 'Year {n}: ahead, upkeep included',
      notBack: 'Not within 20 years at these prices.',
      roof: 'Your roof',
      keyPanels: 'Panels',
      keyEquipment: 'Already on the roof',
      north: 'N',
      power: 'Your electricity',
      panels: 'Panels',
      made: 'Units (kWh) a year',
      share: 'Share of your yearly use',
      monthly: 'Units each month. You use {use}.',
      next: 'What to do next',
      step1: 'Compare with your bill: {use} units a month at {tariff} each.',
      step2: 'Get written prices from two installers.',
      step3: 'Ask about roof strength, warranty and net metering.',
      installer: 'For your installer',
      system: 'System',
      panelSize: 'Panel size',
      position: 'Position',
      facing: '{direction}, {tilt}° tilt',
      south: 'South',
      northward: 'North',
      shade: 'Shade loss',
      roofSize: 'Roof',
      surplus: 'Surplus credit',
      ofPrice: '{pct}% of price',
      gaps: 'Gaps',
      gapsValue: 'Edges {edge} m, equipment {gap} m',
      perKw: 'Yield',
      losses: 'System losses',
      ageing: 'Panel ageing',
      aYear: '{n}% a year',
      method: 'Method',
      methodWeather: 'NASA weather, 3D shade',
      methodClear: 'Clear sky, 3D shade',
      foot: 'An estimate from a sample 3D building, not a quotation. Weather, shade and prices can change it.',
      checkedBy: 'Checked on site by',
      signature: 'Signature',
      date: 'Date',
    },
    demoTour: {
      closeBanner: 'Close Tour Banner',
      status1: 'Target building active: {building}...',
      status2: 'Simulating diurnal sun path & shadow casting for {building}...',
      status4: 'Calibrating {kwh} kWh monthly demand & 400W panels...',
      title: 'RoofRay demo',
      next: 'Next Step',
      previous: 'Previous Step',
      finish: 'Finish Tour',
      exit: 'Exit Tour',
      stepOf: 'Step',
      step1: 'Active building selected in 3D scene.',
      step2: 'Simulating diurnal sun path & shadow casting.',
      step3: 'Checking which parts of the roof get shade.',
      step4: 'Calibrating monthly consumption demand & hardware specifications.',
      step5: 'Placing panels to cover this electricity use.',
      step6: 'Done. Here are the estimated savings and payback.',
      step: 'Step',
    },
    panelYield: {
      title: 'Panel output colours',
      on: 'ON',
      off: 'OFF',
      ofBestPanel: 'Yearly output compared with the best panel',
      switchPanels: 'Panel output',
      switchRoof: 'Roof sun',
      bestPanel: 'best panel',
      hint: 'Hover a panel for kWh, shading loss and savings.',
      cardTitle: 'Panel yield',
      energy: 'Energy',
      shadingLoss: 'Shading loss',
      savingsShare: 'Savings share',
      dayOfYear: 'Day of year',
      timeOfDay: 'Time of day',
      total: 'Total',
      dateSweepHint: 'Drag to sweep the date and watch the sun path and roof shadows change',
      ghostInvalid: 'Invalid Placement',
      ghostLowExposure: 'Low Exposure Warning',
      ghostPortrait: 'portrait',
      ghostLandscape: 'landscape',
      ghostAnnualExposure: 'Annual Exposure:',
      ghostAnnualYield: 'Annual Yield:',
      ghostSunlightNow: 'Sunlight Now:',
      ghostTapToPlace: 'Tap to place',
      ghostClickToPlace: 'Click to place • Q / E rotate',
      ghostBlocked: 'Placement blocked at this spot.',
      ghostSetbackRule: 'Keep panels ≥ 0.8m from perimeter.',
      ghostSlopeRule: 'Keep the panel on one slope, off ridges and edges.',
      ghostObstacleRule: 'Maintain ≥ 0.5m obstacle buffer.',
      ghostOverlapRule: 'Overlaps existing solar panel.',
    },
    heatmapLegend: {
      livePass: 'Live Shading Pass',
      annualExposure: 'Annual Solar Exposure',
      monthlyInsolation: 'Insolation',
      instantRaycast: 'Instant Raycast',
      clearSkyEstimate: 'Clear-sky estimate',
      litBySun: 'Lit by Sun',
      inShadow: 'In Shadow',
      rooftopObstacle: 'Rooftop Obstacle',
      unobstructed: 'Unobstructed',
      occluded: 'Occluded',
      blocked: 'Blocked',
      monthlyAvg: 'Monthly Avg:',
      runAnalysisPrompt: 'Run analysis',
      shadedLow: 'Shaded (Low)',
      moderate: 'Moderate',
      peakSun: 'Peak Sun',
      annualAvg: 'Annual Average:',
      excellentExposure: 'Excellent Exposure',
      goodExposure: 'Good Exposure',
      poorExposure: 'Poor / Shaded',
      liveShadingPass: 'Live Shading Pass',
      insolation: 'Insolation',
      runAnalysis: 'Run Analysis',
      annualAverage: 'Annual Average',
      poorShaded: 'Shaded (< 60%)',
      obstacleZone: 'Obstacle Zone',
      recommendedZone: 'Recommended Zone',
    },
    viewportControls: {
      simulationDate: 'Active Simulation Date',
      toggleHeatmapMode: 'Toggle Heatmap Mode',
      toggleHeatmap: 'Toggle Heatmap',
      hideHeatmapTitle: 'Hide Rooftop Solar Heatmap',
      showHeatmapTitle: 'Show Rooftop Solar Heatmap',
      toggleShadows: 'Toggle Shadows',
      hideShadowsTitle: 'Hide Shadows',
      showShadowsTitle: 'Show Shadows',
      toggleSunPath: 'Toggle Sun Path',
      hideSunPathTitle: 'Hide 3D Sun Path',
      showSunPathTitle: 'Show 3D Sun Path',
      toggleCompass: 'Toggle Compass',
      hideCompassTitle: 'Hide Compass',
      showCompassTitle: 'Show Compass',
      elevationTitle: 'Solar elevation angle above horizon',
      azimuthTitle: 'Solar azimuth relative to North',
      noaaSunModel: 'Sun position',
      elevLabel: 'Elev:',
      azLabel: 'Az:',
      jumpSunrise: 'Jump to Sunrise',
      jumpNoon: 'Jump to Solar Noon',
      jumpSunset: 'Jump to Sunset',
      risePrefix: 'Rise',
      noonPrefix: 'Noon',
      setPrefix: 'Set',
      liveShadingLabel: 'Live Shading',
      annualLabel: 'Annual',
      heatmapLabel: 'Heatmap',
      shadowsLabel: 'Shadows',
      sunPathLabel: 'Sun Path',
      compassLabel: 'Compass',
      compassPoints: ['N', 'E', 'S', 'W'],
      playDayTitle: 'Play diurnal 24-hour sun cycle',
      pauseDayTitle: 'Pause diurnal animation',
      playYearTitle: 'Play seasonal solstice & equinox cycle',
      pauseYearTitle: 'Pause annual cycle',
      speedPrefix: 'Speed:',
      pause: 'Pause',
      playDay: 'Play Day',
      playYear: 'Play Year',
      settings: 'View settings',
      elev: 'Elev',
      az: 'Az',
      rise: 'Rise',
      noon: 'Noon',
      set: 'Set',
      liveShading: 'Live Shading',
      annual: 'Annual',
      heatmap: 'Heatmap',
      shadows: 'Shadows',
      sunPath: 'Sun Path',
      compass: 'Compass',
    },
    tour: {
      inviteTitle: 'Plan your first roof',
      inviteBody: 'A step-by-step guide. You choose the simple or the advanced view first.',
      inviteStart: 'Start guide',
      inviteSkip: 'Skip',
      previous: 'Previous',
      next: 'Next',
      skip: 'Skip guide',
      close: 'Close',
      finish: 'Finish',
      progress: '{current} of {total}',
      replay: 'Step-by-step guide',
      manualReplay: 'Manual Studio walkthrough',
      pricesReplay: 'Prices and rates guide',
      retry: 'Try again',
      waiting: {
        roof: 'Choose a building to continue.',
        usage: 'Enter 100 to 25,000 kWh, or pick a preset.',
        checking: 'Checking the roof. The button turns on when this is done.',
        checkFailed: 'The roof check did not finish.',
        placing: 'Placing the panels…',
        noPanels: 'No panels fit. Go back and choose another goal or building.',
        layout: 'Press the highlighted button to continue.',
      },
      choices: {
        simple: { label: 'Simple', hint: 'Building, usage and goal. RoofRay does the rest.' },
        advanced: { label: 'Advanced', hint: 'Also set prices and rates, and move panels by hand.' },
        prices: { label: 'Set my prices and rates', hint: 'Electricity price, installation cost and export credit.' },
        skipPrices: { label: 'Skip to Manual Studio', hint: 'Leave the prices as they are for now.' },
      },
      steps: {
        mode: {
          title: 'How do you want to plan?',
          body: 'Choose a view to start. You can switch at any time and keep your layout.',
        },
        roof: {
          title: 'Choose a building',
          body: 'Pick one from this list. RoofRay then checks its roof for sun and shade.',
        },
        usage: {
          title: 'Pick a preset',
          body: 'Choose the one closest to you, or type the monthly kWh from your bill.',
        },
        goal: {
          title: 'Choose your goal',
          body: 'It decides how many panels are placed and which spots they take.',
        },
        design: {
          title: 'Optimize the layout',
          body: 'Press this button to place the panels. Economics then opens with the results.',
        },
        bill: {
          title: 'Your monthly bill',
          body: 'An average month before and after solar. Fixed charges and VAT are not included.',
        },
        results: {
          title: 'See what it pays back',
          body: 'Yearly savings, setup cost, payback time and 20-year profit. All of them are estimates.',
        },
        lifetime: {
          title: 'Money over 20 years',
          body: 'Red years are still paying back, green years are profit. The prices behind this can be yours.',
        },
        tariff: {
          title: 'Electricity price',
          body: 'What you pay for one kWh. Copy it from your bill; the savings update at once.',
        },
        cost: {
          title: 'Installation cost',
          body: 'The price of one kW installed. Use an installer’s quote if you have one.',
        },
        credit: {
          title: 'Credit for exported power',
          body: 'The share of the electricity price you get back for solar power sent to the grid.',
        },
        place: {
          title: 'Place and move panels',
          body: 'Choose Place, then click the roof. Use Select to drag a panel elsewhere.',
          touchBody: 'Choose Place, then tap the roof. Use Select to drag a panel elsewhere.',
          pendingBody: 'Choose a building in the Planner to use these tools.',
        },
        turn: {
          title: 'Turn panels',
          body: 'Switch tall or wide to fit more. Q, E or T turns selected panels.',
          touchBody: 'Switch tall or wide to fit more panels around rooftop obstacles.',
          pendingBody: 'Choose a building in the Planner to use these tools.',
        },
        suggest: {
          title: 'Get a suggestion',
          body: 'Add a panel in the next good free spot, or show the best spots.',
          pendingBody: 'Choose a building in the Planner to use these tools.',
        },
        undo: {
          title: 'Change your mind safely',
          body: 'Undo, redo or clear the roof. Every change can be taken back.',
          pendingBody: 'Choose a building in the Planner to use these tools.',
        },
        output: {
          title: 'Test the output',
          body: 'Panel count, power and sunlight update with every change. Economics recalculates the energy and savings.',
          pendingBody: 'Choose a building in the Planner to use these tools.',
        },
        review: {
          title: 'Now explore your figures',
          body: 'Look around Economics. To change the layout, open Manual Studio here at any time.',
        },
      },
    },
    saveNotice: {
      blocked: 'Your changes are not being saved: browser storage is full or blocked. Your last saved version is unchanged.',
      otherTab: 'This project changed in another tab. Changes here are not being saved; they are kept as a backup. Load the latest version to continue.',
      rejected: 'RoofRay couldn’t open the saved project.',
      unsupported: 'This saved project needs a newer version of RoofRay.',
      partial: 'RoofRay could open only part of the saved project. One or more panels could not be restored.',
      olderSave: 'RoofRay couldn’t open the latest save. It opened an older saved project instead.',
      olderPartial: 'RoofRay couldn’t open the latest save. It opened an older saved project, but one or more panels could not be restored.',
      storageUnavailable: 'Browser storage is unavailable. RoofRay couldn’t check for a saved project. Reload the page to try again.',
      loadLatest: 'Load latest',
      dismiss: 'Dismiss',
    },
    savedPlans: {
      title: 'Saved plans',
      panels: '{n} panels',
      failed: 'Could not open that plan.',
    },
    buildingSwitch: {
      title: 'Switch buildings?',
      description: 'Your layout will be saved for when you come back.',
      saveAndSwitch: 'Save & Switch',
      stayHere: 'Stay Here',
      saveFailed: 'Your layout could not be saved for this switch. It is still open here.',
    },
    common: {
      perYear: '/yr',
      kwhPerYear: 'kWh/yr',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      meters: 'm',
      sqMeters: 'm²',
      sqFeet: 'sq ft',
      years: 'years',
      kwh: 'kWh',
      kw: 'kW',
      tonnesCO2: 't CO₂/yr',
    },
  },
  bn: {
    nav: {
      landingTitle: 'পাবলিক ল্যান্ডিং পেজে ফিরুন',
      switchLanguageTitle: 'ভাষা পরিবর্তন করুন (English / বাংলা)',
      switchLanguageLabel: 'ভাষা পরিবর্তন করুন',
      landingLabel: 'পাবলিক ল্যান্ডিং পেজ',
      launchStudioTitle: 'ইন্টারঅ্যাক্টিভ থ্রি-ডি সোলার স্টুডিও চালু করুন',
      launchStudioLabel: 'থ্রি-ডি স্টুডিও চালু করুন',
      toggleDocsMenu: 'ডকুমেন্টেশন মেনু খুলুন বা বন্ধ করুন',
      toggleDocsNav: 'ডকুমেন্টেশন সূচিপত্র খুলুন বা বন্ধ করুন',
      toggleMenu: 'নেভিগেশন মেনু খুলুন বা বন্ধ করুন',
      clearSearch: 'অনুসন্ধান মুছুন',
      copyAnchor: 'অংশের লিংক কপি করুন',
      githubRepo: 'গিটহাব রিপজিটরি',
      sunScrubber: 'সিমুলেটেড সূর্যের সময় স্লাইডার',
      home: 'হোম',
      features: 'বৈশিষ্ট্যসমূহ',
      howItWorks: 'কীভাবে কাজ করে',
      aiTech: 'এআই প্রযুক্তি',
      impact: 'প্রভাব ও সম্ভাবনা',
      docs: 'ডকুমেন্টেশন',
      launchApp: 'অ্যাপ চালু করুন',
      backToHome: '← হোমে ফিরে যান',
      resetCamera: 'ক্যামেরা রিসেট',
      runDemo: 'ডেমো দেখুন',
      activeBuilding: 'সক্রিয় ভবন:',
      help: 'সহায়তা',
      exportReport: 'রিপোর্ট',
    },
    hero: {
      badge: 'ইন্টারন্যাশনাল এআই বিল্ডার্স কংগ্রেস ২০২৬ • আইডিয়া টু ইউনিকর্ন',
      headline: 'প্রতিটি ছাদকে রূপান্তর করুন পরিবেশবান্ধব সৌরশক্তিতে।',
      subheadline:
        'রূফরে প্ল্যাটফর্মের মাধ্যমে আপনার ছাদের সৌরবিদ্যুৎ উৎপাদনের সম্ভাবনা জানুন, রিয়েল-টাইম থ্রি-ডি ছায়া বিশ্লেষণ করুন, সোলার প্যানেল স্থাপন অপ্টিমাইজ করুন এবং নির্ভরযোগ্য এআই প্রকৌশলগত সুপারিশ গ্রহণ করুন।',
      ctaPrimary: 'সোলার প্ল্যানার শুরু করুন',
      ctaSecondary: 'গাইড দেখে শুরু করুন',
      stat1Label: 'রে-কাস্টিং রেজোলিউশন',
      stat1Value: '০.৮ মিটার গ্রিড',
      stat2Label: 'সৌর গণনা ইঞ্জিন',
      stat2Value: 'নোয়া (NOAA) পজিশন',
      stat3Label: 'এআই গ্রাউন্ডিং',
      stat3Value: 'শ্রেডা ও এনআরইএল র্যাগ',
      simulatedEphemerisBadge: '৩ডি রে-কাস্টিং এবং লাইভ সৌর অবস্থান',
      heroEngineTitle: 'রিয়েল-টাইম ছায়া বিশ্লেষণ ও সৌর সম্ভাবনা ইঞ্জিন',
      heroEngineDesc: '০.৮ মিটার গ্রিড রে-কাস্টিং, নোয়া জ্যোতির্বিজ্ঞান সূর্য অবস্থান, স্বয়ংক্রিয় প্যানেল বিন্যাস এবং জেমিনি সোলার বন্ধু।',
      launchStudio: 'ইন্টারেক্টিভ ৩ডি স্টুডিও চালু করুন',
      startTour: 'স্বয়ংক্রিয় ট্যুর শুরু করুন',
      diurnalBadge: 'লাইভ দৈনিক সৌর ইঞ্জিন',
      netMeteringBadge: 'স্রেডা ও বিপিডিবি নেট-মিটারিং উপযোগী',
    },
    problemSolution: {
      badge: 'সমস্যা ও প্রযুক্তিগত সমাধান',
      title: 'ছাদের সৌর পরিকল্পনার জটিলতা দূরীকরণ',
      subtitle:
        'প্রথাগত সৌর পরিকল্পনা ধীরগতির এবং ছায়ার কারণে ভুল গণনার ঝুঁকি থাকে। রূফরে ফিজিক্স-নির্ভর থ্রি-ডি রে-কাস্টিং এবং যাচাইকৃত এআই দিয়ে এই সমাধান নিশ্চিত করে।',
      p1Title: 'ছাদের পরিকল্পনা জটিল',
      p1Desc: 'সৌর প্যানেলের কোণ, দিক, ছাদের বাধা এবং সেফটি বাফার নির্ণয় করতে বিশেষ সিএডি দক্ষতার প্রয়োজন হয়।',
      s1Title: 'ইন্টারেক্টিভ থ্রি-ডি সিমুলেশন',
      s1Desc: 'রিয়েল-টাইম ছায়া তৈরি, বাধার সাথে সংঘর্ষ পরীক্ষা এবং ০.৮ মিটার গ্রিড রে-ট্রেসিং বিশিষ্ট সহজ থ্রি-ডি পরিবেশ।',
      p2Title: 'ছায়ার কারণে বিদ্যুৎ উৎপাদন হ্রাস',
      p2Desc: 'পাশের বহুতল ভবন, পানির ট্যাংক ও সিঁড়িঘরের ছায়া বার্ষিক বিদ্যুৎ উৎপাদনে বড় ধরনের লোকসান ঘটায়।',
      s2Title: '১২ মাসের বার্ষিক সৌর বিশ্লেষণ',
      s2Desc: 'নোয়া অ্যাস্ট্রোনমিক্যাল ভেক্টরের মাধ্যমে ১২ মাসের সার্বিক সৌর অবস্থান হিসাব করে সেরা ফলন এলাকা চিহ্নিত করে।',
      p3Title: 'অদক্ষ প্যানেল বিন্যাস',
      p3Desc: 'সঠিক পরিকল্পনা ছাড়া প্যানেল বসালে কম রোদ পাওয়া যায় এবং অগ্নিনির্বাপক চলাচলের নিয়ম ভঙ্গ হয়।',
      s3Title: 'মাল্টি-অবজেক্টিভ অপ্টিমাইজেশন',
      s3Desc: 'বাজেট, চাহিদা মেটানো বা সর্বোচ্চ উৎপাদন—তিনটি লক্ষ্য অনুযায়ী স্বয়ংক্রিয়ভাবে সেরা স্থানে প্যানেল বসানোর ইঞ্জিন।',
      p4Title: 'অস্পষ্ট আর্থিক ও বিনিয়োগ হিসাব',
      p4Desc: 'সঠিক ট্যারিফ ও খরচ ছাড়া বিনিয়োগ উঠে আসার সময়কাল (Payback) ও নিট-মিটারিং সঞ্চয় যাচাই করা কঠিন।',
      s4Title: 'স্বচ্ছ অর্থনীতি ও সোলার বন্ধু',
      s4Desc: 'বাংলাদেশি টাকা (৳) বা ডলারে কাস্টম ট্যারিফ নির্ধারণ, নিট সঞ্চয় হিসাব এবং শ্রেডা নির্দেশিকা ভিত্তিক এআই পরামর্শ।',
      problemPrefix: 'সমস্যা',
      solutionPrefix: 'রূফরে সমাধান',
      problemBadge: 'সমস্যা',
      solutionBadge: 'রূফরে সমাধান',
    },
    features: {
      badge: 'প্ল্যাটফর্মের সক্ষমতা',
      title: 'নির্ভুলতা ও স্বচ্ছতার জন্য প্রকৌশলীকৃত',
      subtitle: 'থ্রি-ডি স্থানিক সিমুলেশন, জ্যোতির্বিজ্ঞান গণনা ও নির্ভরযোগ্য এআই বিজ্ঞ পরামর্শের সমন্বয়।',
      f1Title: 'ইন্টারেক্টিভ থ্রি-ডি সৌর দৃশ্যমানতা',
      f1Desc: 'থ্রি.জেএস ও ওয়েবজিএল চালিত ডিজিটাল টুইন যেখানে সূর্যের ২৪ ঘণ্টার অবস্থান অনুযায়ী আলোর পরিবর্তন দেখা যায়।',
      f2Title: 'রিয়েল-টাইম ছায়া সিমুলেশন',
      f2Desc: 'হার্ডওয়্যার-ত্বরান্বিত রে-কাস্টিং পাশের বড় ভবন ও ছাদের পানির ট্যাংক থেকে পড়া ছায়া সরাসরি দেখায়।',
      f3Title: 'বার্ষিক সৌর উপযোগিতা বিশ্লেষণ',
      f3Desc: '১২ মাসের শত শত সূর্যের অবস্থান বিশ্লেষণ করে ছাদের অংশগুলোকে চমৎকার, ভালো ও দুর্বল অঞ্চলে ভাগ করে।',
      f4Title: 'বুদ্ধিমান প্যানেল প্লেসমেন্ট',
      f4Desc: '০.৮ মিটার ফায়ার সেফটি বাউন্ডারি ও ০.৫ মিটার বাধার দূরত্ব নিশ্চিত করে স্বয়ংক্রিয় বা ম্যানুয়াল প্যানেল বসানো।',
      f5Title: 'সৌর বিদ্যুৎ উৎপাদন প্রাক্কলন',
      f5Desc: 'প্রতিটি প্যানেলের পিক সান আওয়ার, টিল্ট কোণ ও ছায়ার স্কোর যোগ করে নিশ্চিত বার্ষিক কিলোওয়াট-ঘণ্টা হিসাব।',
      f6Title: 'আর্থিক ও বিনিয়োগ বিশ্লেষণ (ROI)',
      f6Desc: 'টাকা (৳) বা ডলারে বিদ্যুৎ বিলের সঞ্চয়, টার্নকি ইনস্টলেশন খরচ, নেট-মিটারিং সুবিধা এবং ২০ বছরের নিট লাভ হিসাব।',
      f7Title: 'এআই সোলার অ্যাডভাইজর ও নলেজ র্যাগ',
      f7Desc: 'সার্ভার-সাইড এআই যা সরাসরি সিমুলেশন ডেটা এবং শ্রেডা (SREDA) ও বিপিডিবি (BPDB) নীতিমালার উপর ভিত্তি করে পরামর্শ দেয়।',
    },
    workflow: {
      badge: 'চার ধাপের কর্মপদ্ধতি',
      title: 'রূফরে যেভাবে কাজ করে',
      subtitle: 'সূর্যের অবস্থানের হিসাব থেকে শুরু করে বিনিয়োগ প্রতিবেদন পাওয়া পর্যন্ত সম্পূর্ণ প্রক্রিয়া।',
      step1Title: '১. অবস্থান ও ছাদ নির্বাচন',
      step1Desc: 'বাংলাদেশের ৮টি বিভাগীয় শহর বা বৈশ্বিক অবস্থান থেকে শহর বেছে নিন এবং ছাদের আয়তন ও বাধাগুলো পরীক্ষা করুন।',
      step2Title: '২. রোদ ও ছায়া বিশ্লেষণ',
      step2Desc: 'রে-কাস্টিং বিশ্লেষণ চালিয়ে ছাদের হিটম্যাপ দেখুন এবং দিনের বিভিন্ন সময়ে ছায়ার গতিবিধি লক্ষ্য করুন।',
      step3Title: '৩. প্যানেল বিন্যাস অপ্টিমাইজ',
      step3Desc: 'সর্বোচ্চ উৎপাদন, কম খরচ বা ভারসাম্যপূর্ণ মোডে স্বয়ংক্রিয়ভাবে প্যানেল সাজান অথবা নিজের সুবিধামতো বসান।',
      step4Title: '৪. আর্থিক ফলাফল ও এআই পরামর্শ',
      step4Desc: 'বিদ্যুৎ উৎপাদন, বিনিয়োগ উঠে আসার সময়কাল, কার্বন হ্রাস এবং সোলার বন্ধুর কৌশলগত প্রতিবেদন দেখুন।',
    },
    aiTech: {
      badge: 'দায়িত্বশীল এআই আর্কিটেকচার',
      title: 'পদার্থবিজ্ঞান-নির্ভর সৌর বুদ্ধিমত্তা',
      subtitle: 'আমাদের সোলার বন্ধু অনুমাননির্ভর কোনো হিসাব করে না; এটি যাচাইকৃত সিমুলেশন ডেটার ব্যাখ্যা প্রদান করে।',
      groundingTitle: 'সুনির্দিষ্ট ফিজিক্স ইঞ্জিন',
      groundingDesc: 'নোয়া (NOAA) ও থ্রি.জেএস রে-কাস্টিং সূর্যের উন্নতি কোণ, ছায়া এবং প্রতিটি প্যানেলের কিলোওয়াট উৎপাদন নিশ্চিত করে।',
      ragTitle: 'নলেজ রিট্রিভাল (RAG)',
      ragDesc: 'শ্রেডা নেট-মিটারিং নীতিমালা, বিপিডিবি বিদ্যুৎ ট্যারিফ এবং এনআরইএল নলেজবেস থেকে তথ্য সংগ্রহ করে পরামর্শ দেওয়া হয়।',
      deterministicTitle: 'একক সত্যের উৎস',
      deterministicDesc: 'এলএলএম (LLM) কেবল গণনা করা বাস্তব সংখ্যাগুলো গ্রহণ করে। এটি কোনো মনগড়া সংখ্যা তৈরি করে না।',
      noHallucinationTitle: 'ব্যাখ্যাযোগ্য পরামর্শ ও রেফারেন্স',
      noHallucinationDesc: 'প্রতিটি পরামর্শের সাথে আর্থিক অনুমান, প্রযুক্তিগত ঝুঁকি, সুবিধা এবং রেফারেন্সের তথ্য স্পষ্টভাবে উল্লেখিত থাকে।',
    },
    impact: {
      badge: 'জাতীয় ও বৈশ্বিক প্রভাব',
      title: 'পরিচ্ছন্ন জ্বালানি রূপান্তরে সহায়ক',
      subtitle: 'পরিকল্পনাবিদ, বাণিজ্যিক প্রতিষ্ঠান ও সাধারণ নাগরিকদের জন্য নির্ভরযোগ্য সৌর বিশ্লেষণ।',
      bdTitle: 'বাংলাদেশের পরিচ্ছন্ন জ্বালানি লক্ষ্যমাত্রা',
      bdDesc: 'ঢাকা, চট্টগ্রাম এবং দেশের অন্যান্য শিল্পাঞ্চলের ছাদগুলোকে কাজে লাগিয়ে জাতীয় গ্রিডের চাপ কমানো।',
      globalTitle: 'আন্তর্জাতিক উপযোগিতা',
      globalDesc: 'বিষুবরেখা থেকে শুরু করে মেরু অঞ্চল পর্যন্ত পৃথিবীর যেকোনো অক্ষাংশ ও দ্রাঘিমাংশে কার্যকর সৌর হিসাব।',
      netMeteringTitle: 'শ্রেডা নেট-মিটারিং তথ্যসূত্র',
      netMeteringDesc: 'সোলার বন্ধুর তথ্যভাণ্ডারে স্রেডা ২০২৫ নির্দেশিকা আছে। সাশ্রয়ের হিসাবে লোড, ট্রান্সফরমার বা ফেজ সীমা যাচাই করা হয় না।',
      co2Title: 'কার্বন নিঃসরণ হ্রাস',
      co2Desc: 'পরিবেশ অধিদপ্তরের জাতীয় গ্রিড কম্বাইন্ড মার্জিন (০.৬২ কেজি CO₂/kWh, ২০২১–২০২৩ মেয়াদ) অনুযায়ী গাছ লাগানো ও যানবাহন চলাচলের সমতুল্য হিসাব।',
    },
    cta: {
      headline: 'আপনার ছাদেই রয়েছে পরিচ্ছন্ন শক্তির সম্ভাবনা।',
      description: 'থ্রি-ডি ছায়া সিমুলেশন, স্বয়ংক্রিয় প্যানেল অপ্টিমাইজেশন এবং সোলার বন্ধুর মাধ্যমে আজই পরিকল্পনা শুরু করুন।',
      button: 'রূফরে দিয়ে পরিকল্পনা শুরু করুন',
    },
    footer: {
      description: 'রূফরে একটি এআই-চালিত থ্রি-ডি সৌর পরিকল্পনা ও সিমুলেশন প্ল্যাটফর্ম, যা ইন্টারন্যাশনাল এআই বিল্ডার্স কংগ্রেস ২০২৬-এর জন্য নির্মিত।',
      product: 'প্রোডাক্ট',
      documentation: 'ডকুমেন্টেশন',
      community: 'কমিউনিটি',
      disclaimer: 'রূফরে প্রযুক্তিগত সিমুলেশন প্রদান করে। সৌর প্রকল্প বাস্তবায়নের পূর্বে পেশাদার স্ট্রাকচারাল অডিট ও বিদ্যুৎ বিতরণ কর্তৃপক্ষের অনুমতি আবশ্যক।',
      copyright: 'রূফরে (RoofRay)। এআই বিল্ডার্স কংগ্রেস ২০২৬-এর জন্য নির্মিত। সর্বস্বত্ব সংরক্ষিত।',
      github: 'গিটহাব রিপোজিটরি',
      footerFeatures: 'বৈশিষ্ট্যসমূহ',
      footerWorkflow: 'কীভাবে কাজ করে',
      footerAiTech: 'এআই আর্কিটেকচার',
      footerGithub: 'গিটহাব রিপোজিটরি',
      targetTrack: 'লক্ষ্য ট্র্যাক: আইডিয়া টু ইউনিকর্ন • ক্লাইমেটস্ফিয়ার এআই',
    },
    app: {
      plannerTab: 'প্ল্যানার',
      manualTab: 'ম্যানুয়াল স্টুডিও',
      analyticsTab: 'অর্থনীতি',
      rationaleTab: 'কেন এই পরিকল্পনা',
      aiAdvisorTab: 'সোলার বন্ধু',
      documentTitle: 'RoofRay — ছাদের সৌর বিদ্যুৎ পরিকল্পনা (৩ডি)',
      skipToPlanner: 'প্ল্যানারে যান',
      sceneLabel: 'নমুনা ভবন ও ছাদের ৩ডি দৃশ্য',
      workspaceTabs: 'কাজের বিভাগ',
      uiModeLabel: 'দেখার ধরন',
      uiModeSimple: 'সহজ',
      uiModeAdvanced: 'উন্নত',
      switchToSimple: 'সহজ ভিউতে যান',
      switchToAdvanced: 'অ্যাডভান্সড স্টুডিওতে যান',
      sheetHandle: 'প্যানেলের উচ্চতা বদলান',
      hidePanel: 'পাশের প্যানেল লুকান',
      showPanel: 'পাশের প্যানেল দেখান',
      moreActions: 'আরও কাজ',
      legendChip: 'রঙের অর্থ',
      illustrativeNotice: 'দৃষ্টান্তমূলক মডেল: থ্রি-ডি ভবনগুলো রে-কাস্টিং পরীক্ষার জন্য সিমুলেটেড আর্কিটাইপ। শহর নির্বাচনে সূর্যের পথ ও রোদ আপডেট হয়।',
      weatherInformedBadge: 'নাসা পাওয়ার ওয়েদার ডেটা',
      clearSkyBadge: 'ক্লিয়ার-স্কাই রে-কাস্টিং',
      currencyToggle: 'মুদ্রা',
      tariffLabel: 'বিদ্যুৎ ট্যারিফ',
      costPerKWLabel: 'টার্নকি খরচ / কিলোওয়াট',
      paybackLabel: 'বিনিয়োগ ফেরতের সময়',
      systemCostLabel: 'প্রাথমিক স্থাপন ব্যয়',
      annualSavingsLabel: 'বার্ষিক বিদ্যুৎ বিল সাশ্রয়',
      co2OffsetLabel: 'কার্বন নিঃসরণ হ্রাস',
      exportReport: 'সোলার রিপোর্ট ডাউনলোড',
    },
    controlPanel: {
      locationHeader: '১. ভৌগোলিক অবস্থান, সময় ও সৌর গতিপথ',
      buildingHeader: '২. নির্বাচিত ভবন ও ছাদের জ্যামিতিক গঠন',
      analysisHeader: '৩. রে-কাস্ট সূর্যালোক ও ছায়া বিশ্লেষণ',
      panelsHeader: '৪. সোলার প্যানেল হার্ডওয়্যার কনফিগারেশন',
      demandHeader: '৫. বিদ্যুৎ ব্যবহারের লক্ষ্যমাত্রা',
      optimizationHeader: '৬. সর্বোত্তম বিন্যাস নির্ধারণ ও পরিকল্পনা',
      section1: '১. ভৌগোলিক অবস্থান ও সূর্য সিমুলেশন',
      section2: '২. ভবন ও ছাদ পরিদর্শন',
      section3: '৩. সৌর সম্ভাব্যতা বিশ্লেষণ',
      section4: '৪. সোলার প্যানেল স্পেসিফিকেশন',
      section5: '৫. লক্ষ্য বিদ্যুৎ চাহিদা',
      section6: '৬. অপ্টিমাইজেশন লক্ষ্য',
      engineeringAssumptions: 'প্রকৌশলগত অনুমান ও ব্যাখ্যা',
      assumptionsDesc: 'গণনাগুলো গাণিতিক ৩ডি রে-কাস্টিং, নোয়া (NOAA) সৌর অবস্থান এবং আঞ্চলিক ট্যারিফ মডেল ব্যবহার করে। সমস্ত প্রাক্কলন বাস্তবসম্মত পরিষ্কার আকাশ বা আবহাওয়া-ভিত্তিক অনুমান।',
    },
    locationTime: {
      cityNames: { sf: 'সান ফ্রান্সিসকো', dhaka: 'ঢাকা', chattogram: 'চট্টগ্রাম', sylhet: 'সিলেট', rajshahi: 'রাজশাহী', khulna: 'খুলনা', barishal: 'বরিশাল', rangpur: 'রংপুর', mymensingh: 'ময়মনসিংহ', phx: 'ফিনিক্স', nyc: 'নিউ ইয়র্ক', lon: 'লন্ডন', syd: 'সিডনি', equator: 'কিটো (বিষুবরেখা)', cancer: 'কর্কটক্রান্তি চিহ্ন', tromso: 'ট্রমসো' },
      title: 'জ্যোতির্বিজ্ঞান অবস্থান ও সময়',
      cityPreset: 'শহর নির্বাচন',
      dateTime: 'তারিখ ও সময়',
      sunPosition: 'সূর্যের অবস্থান (নোয়া)',
      elevation: 'উন্নতি কোণ',
      azimuth: 'দিক কোণ',
      solarNoon: 'সৌর দুপুর',
      sunriseSunset: 'সূর্যোদয় / সূর্যাস্ত',
      summerSolstice: 'গ্রীষ্মের দীর্ঘতম দিন',
      winterSolstice: 'শীতের ক্ষুদ্রতম দিন',
      equinox: 'বিষুব (দিন-রাত সমান)',
      customCoordinates: 'কাস্টম স্থানাঙ্ক',
      latitude: 'অক্ষাংশ (°উ)',
      longitude: 'দ্রাঘিমাংশ (°পূ)',
      timezone: 'সময় অঞ্চল',
      apply: 'স্থানাঙ্ক প্রয়োগ করুন',
      diurnalPlayback: '২৪ ঘণ্টার সৌর সিমুলেশন',
      speed: 'গতিবেগ',
      simple: 'সহজ',
      bdDivisionsLabel: 'বাংলাদেশ বিভাগসমূহ (যাচাইকৃত স্থানাঙ্ক)',
      globalSitesLabel: 'বৈশ্বিক ও রেফারেন্স সাইট',
      customLocation: 'কাস্টম অবস্থান',
      simulatedArchetypeNotice: '৩ডি ভবনগুলো রে-কাস্ট শেডিং প্রদর্শন করে। শহর নির্বাচনে সৌর স্থানাঙ্ক আপডেট হয়।',
      latLabel: 'অক্ষাংশ (-৯০ থেকে +৯০)',
      lonLabel: 'দ্রাঘিমাংশ (-১৮০ থেকে +১৮০)',
      tzLabel: 'আইএএনএ টাইমজোন (ডিএসটি সমর্থন)',
      applyCoordinates: 'কাস্টম স্থানাঙ্ক প্রয়োগ করুন',
      cardinalNorth: 'উত্তর',
      cardinalNorthEast: 'উত্তর-পূর্ব',
      cardinalEast: 'পূর্ব',
      cardinalSouthEast: 'দক্ষিণ-পূর্ব',
      cardinalSouth: 'দক্ষিণ',
      cardinalSouthWest: 'দক্ষিণ-পশ্চিম',
      cardinalWest: 'পশ্চিম',
      cardinalNorthWest: 'উত্তর-পশ্চিম',
      springEquinoxBtn: '২০ মার্চ\nবিষুব',
      summerSolsticeBtn: '২১ জুন\nঅয়নান্ত',
      autumnEquinoxBtn: '২২ সেপ্টে\nবিষুব',
      winterSolsticeBtn: '২১ ডিসে\nঅয়নান্ত',
      playYearBtn: '৩৬৫ দিনের বার্ষিক চক্র চালু করুন',
      pauseYearBtn: 'বার্ষিক চক্র থামান',
      playDayBtn: 'দিনের চক্র দেখুন',
      pauseDayBtn: 'থামান',
      speedPrefix: 'গতি:',
      localTimeOfDay: 'স্থানীয় সময়',
      polarDayBadge: 'মধ্যরাতের সূর্য (পোলার ডে)',
      polarNightBadge: 'পোলার নাইট (সূর্যহীন)',
      daylightBadge: 'দিনের আলো',
      civilTwilightBadge: 'গোধূলি আলো',
      nightBadge: 'রাত',
      riseMarker: 'উদয়',
      setMarker: 'অস্ত',
      astronomicalReadout: 'জ্যোতির্বৈজ্ঞানিক পরিমাপ',
      utcPrefix: 'ইউটিসি (UTC):',
      solarElevationTitle: 'সূর্যের উন্নতি কোণ',
      geomSuffix: 'জ্যামিতিক',
      solarAzimuthTitle: 'সৌর দিক কোণ (অ্যাজিমুথ)',
      sunriseSunsetTitle: 'সূর্যোদয় / সূর্যাস্ত',
      solarNoonDayLenTitle: 'সৌর দুপুর / দিনের দৈর্ঘ্য',
      sunNeverSets: 'সূর্য অস্ত যায় না (২৪ ঘণ্টা)',
      sunNeverRises: 'সূর্য উদিত হয় না',
      dayLenHoursMinutes: 'ঘণ্টা',
      heatmapModeTitle: 'হিটম্যাপ বিশ্লেষণ মোড',
      roofLitNow: 'বর্তমানে আলোকিত ছাদ',
      liveMode: 'লাইভ',
      annualMode: 'বার্ষিক',
      monthlyMode: 'মাসিক',
      selectMonthLabel: 'মূল্যায়নের মাস নির্বাচন করুন:',
      litCellsLabel: 'আলোকিত:',
      shadedCellsLabel: 'ছায়াযুক্ত:',
      obstaclesCellsLabel: 'প্রতিবন্ধকতা:',
      months: [
        'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
        'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
      ],
      monthsShort: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
      cardinalDirections: {
        North: 'উত্তর',
        'North-East': 'উত্তর-পূর্ব',
        East: 'পূর্ব',
        'South-East': 'দক্ষিণ-পূর্ব',
        South: 'দক্ষিণ',
        'South-West': 'দক্ষিণ-পশ্চিম',
        West: 'পশ্চিম',
        'North-West': 'উত্তর-পশ্চিম',
      },
      seasonPresets: {
        springEquinox: 'বসন্ত বিষুব',
        summerSolstice: 'গ্রীষ্ম সংক্রান্তি',
        autumnEquinox: 'শরৎ বিষুব',
        winterSolstice: 'শীত সংক্রান্তি',
        mar20: '২০ মার্চ',
        jun21: '২১ জুন',
        sep22: '২২ সেপ্টে',
        dec21: '২১ ডিসে',
      },
      pauseAnnual: 'বছর থামান',
      playYear: 'বছর চালান',
      pauseDay: 'দিন থামান',
      playDay: 'দিন চালান',
      daylight: 'দিনের আলো',
      civilTwilight: 'গোধূলি',
      night: 'রাত',
      solarElevation: 'সৌর উন্নতি কোণ',
      solarAzimuth: 'সৌর দিগংশ কোণ',
      solarNoonDayLen: 'দ্বিপ্রহর ও দিনের দৈর্ঘ্য',
      selectMonth: 'মাস নির্বাচন করুন',
      monthNames: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
      monthNamesShort: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
    },
    buildingInspector: {
      title: 'ভবনের জ্যামিতিক গঠন ও ছাদ',
      targetBuilding: 'সক্রিয় ভবন',
      dimensions: 'পরিমাপ',
      roofArea: 'ছাদের মোট আয়তন',
      usableArea: 'ব্যবহারযোগ্য আয়তন',
      obstacles: 'ছাদের প্রতিবন্ধকতা',
      setbackNotice: '০.৮ মিটার ফায়ার সেফটি ও ০.৫ মিটার বাধার নিরাপদ দূরত্ব নিশ্চিত।',
      fixedGeometry: 'নির্দিষ্ট জ্যামিতি',
      noBuildingSelected: 'ছাদের জ্যামিতি পরীক্ষা করতে ৩ডি দৃশ্যে একটি ভবন নির্বাচন করুন।',
      widthX: 'এক্স (প্রস্থ)',
      lengthZ: 'জেড (দৈর্ঘ্য)',
      heightY: 'ওয়াই (উচ্চতা)',
      worldPosition: 'বিশ্ব স্থানাঙ্ক',
      obstacleBufferLabel: '০.৫ মিটার বাফার',
      noObstacles: 'এই ছাদে কোনো প্রতিবন্ধকতা নেই।',
      hvacType: 'এইচভিএসি ইউনিট',
      waterTankType: 'পানির ট্যাংক',
      stairwellType: 'সিঁড়িঘর প্রবেশদ্বার',
      parapetType: 'ছাদের সীমানা প্রাচীর',
      buffer05m: '০.৫মি বাফার',
      obstacleTypes: {
        hvac: 'এইচভিএসি (HVAC)',
        water_tank: 'পানির ট্যাংক',
        stairwell: 'সিঁড়িঘর',
        parapet: 'প্যারাফেট',
        utility_room: 'ইউটিলিটি রুম',
        skylight: 'স্কাইলাইট',
        chimney: 'চিমনি',
      },
    },
    solarAnalysis: {
      title: 'সৌর বিকিরণ ও ছায়া বিশ্লেষণ',
      runAnalysis: 'বার্ষিক সৌর বিশ্লেষণ শুরু করুন',
      analyzing: 'সৌর রশ্মি সিমুলেট হচ্ছে...',
      recommendedArea: 'সুপারিশকৃত এলাকা',
      annualInsolation: 'সৌর বিকিরণের পরিমাণ',
      exposureScore: 'গড় সূর্যালোক স্কোর',
      obstacleFootprint: 'বাধার আয়তন',
      nasaClimatology: 'নাসা পাওয়ার স্যাটেলাইট ক্লাইমেটোলজি',
      clearSkyNotice: 'নোয়া সূত্র অনুযায়ী ক্লিয়ার-স্কাই জ্যামিতিক সিমুলেশন।',
      offlineNotice: 'নাসা সার্ভিস অফলাইন। পিউর রে-কাস্টিং চলছে।',
      viewHeatmap: 'সৌর হিটম্যাপ পরিবর্তন',
      rerunAnalysis: 'বার্ষিক বিশ্লেষণ পুনরায় চালান',
      reanalyzePotential: 'সৌর সম্ভাবনা পুনরায় বিশ্লেষণ করুন',
      staleAnalysisTitle: 'বিশ্লেষণটি পুরোনো হয়ে গেছে: পুনরায় বিশ্লেষণ প্রয়োজন।',
      analyzingProgress: '১২ মাসের বিশ্লেষণ চলছে',
      cancel: 'বাতিল',
      webWorkerTitle: 'ওয়েব ওয়ার্কার সৌর সিমুলেশন',
      webWorkerDesc: '১২টি প্রতিনিধিত্বমূলক দিন ও ক্লিয়ার-স্কাই বিকিরণ মডেলে অফ-থ্রেড রে-কাস্টিং।',
      roofSuitability: 'ছাদের সৌর উপযোগিতা',
      clearSkyEstimate: 'পরিষ্কার আকাশ অনুমান',
      viable: 'কার্যোপযোগী',
      monthlyInsolation: 'মাসিক সৌর বিকিরণ (kWh/m²)',
      clickBarInspect: '৩ডি ছাদের হিটম্যাপে সেই মাসটি পরীক্ষা করতে যেকোনো বারে ক্লিক করুন।',
      monthBarHint: '৩ডি হিটম্যাপে এই মাসটি দেখুন',
      satelliteClimatology: 'স্যাটেলাইট জলবায়ু সম্পদ (নাসা পাওয়ার)',
      allSkyInsolation: 'অল-স্কাই সৌর বিকিরণ',
      cloudAttenuation: 'মেঘের বাধা (হ্রাস)',
      weatherInformedYield: 'আবহাওয়া-নির্ভর উৎপাদন অনুমান',
      weatherAdjustedMethodNote: 'প্যানেলের তলে পড়া আলোর ছাদ-গড়, যা বিদ্যুৎ উৎপাদন মডেলে ব্যবহৃত হয়: নাসা পাওয়ার-এর সরাসরি ও বিক্ষিপ্ত সূর্যালোক, প্রতিটি কোষের ছায়া ও আকাশ-দৃশ্যমানতা অনুযায়ী কমানো (মডিউলের ক্ষতি ধরা হয়নি)।',
      roofIrradiationClearSkyNote: 'শুধু পরিষ্কার আকাশের মডেল, নাসা পাওয়ার-এর আবহাওয়া উপাত্ত ব্যবহৃত হয়নি। প্যানেলের তলে পড়া আলোর ছাদ-গড়, প্রতিটি কোষের ছায়া ও আকাশ-দৃশ্যমানতা অনুযায়ী কমানো।',
      sourceDistinctionNotice: 'উৎস ও পার্থক্য বিজ্ঞপ্তি:',
      bestContiguousZone: 'সেরা অবিচ্ছিন্ন স্থাপন অঞ্চল',
      excShort: 'চমৎকার',
      goodShort: 'ভালো',
      shadedShort: 'ছায়াযুক্ত',
      obsShort: 'প্রতিবন্ধকতা',
      inspectToggle: 'বিস্তারিত',
      hideToggle: 'লুকান',
      queryingNasa: 'নাসা স্যাটেলাইট বিকিরণ তথ্য অনুসন্ধান করা হচ্ছে...',
      nasaOfflineTitle: 'নাসা পাওয়ার সার্ভিস অফলাইন / অনুপলব্ধ',
      nasaOfflineDesc: 'বাহ্যিক স্যাটেলাইট ডেটা পাওয়া যায়নি। কোনো বাধা ছাড়াই সরাসরি জ্যোতির্বৈজ্ঞানিক ক্লিয়ার-স্কাই রে-কাস্টিং সিমুলেশন চলছে।',
      subtextRecommendedArea: 'অবিচ্ছিন্ন ছায়ামুক্ত অঞ্চল',
      subtextAnnualInsolation: 'পরিষ্কার আকাশ মডেলের হিসাব',
      subtextExposureScore: '১২ মাসের দিনের আলোর অনুপাত',
      subtextObstacleFootprint: 'ছাদের যন্ত্রপাতি ও পানির ট্যাংক',
      contiguousZoneDesc: 'বাধা ও ছায়ামুক্ত সেরা আয়তাকার স্থাপন অঞ্চল চিহ্নিত করা হয়েছে।',
      hide: 'লুকান',
      inspect: 'পরিদর্শন',
      contiguousZoneSubtext: 'সংলগ্ন ছায়ামুক্ত এলাকা',
      clearSkySubtext: 'পরিষ্কার আকাশ প্রাক্কলন',
      daylightFactorSubtext: '১২ মাসের সূর্যালোক গুণক',
      obstacleSubtext: 'এইচভিএসি ও পানির ট্যাংক',
    },
    panelConfig: {
      title: 'সোলার প্যানেল হার্ডওয়্যার কনফিগারেশন',
      moduleSpec: 'মডিউল নির্বাচন',
      wattage: 'উৎপাদন ক্ষমতা',
      dimensions: 'পরিমাপ',
      efficiency: 'কার্যক্ষমতা',
      warranty: 'ওয়ারেন্টি',
      tiltAngle: 'টিল্ট কোণ (°)',
      orientation: 'দিক বিন্যাস',
      portrait: 'লম্বালম্বি (Portrait)',
      landscape: 'আড়াআড়ি (Landscape)',
      demoConfigBadge: 'স্ট্যান্ডার্ড কনফিগারেশন',
      effLabel: 'দক্ষতা',
      perModule: '/মডিউল',
      activeModulesLabel: 'সক্রিয় মডিউল',
      maxPossibleSuffix: 'সর্বোচ্চ সম্ভব',
      demoConfigs: 'আন্তর্জাতিক মানের মডিউল',
      activeModules: 'সক্রিয় স্থাপিত প্যানেল',
      max: 'সর্বোচ্চ',
    },
    energyDemand: {
      title: 'বিদ্যুৎ ব্যবহারের লক্ষ্যমাত্রা',
      monthlyConsumption: 'মাসিক ব্যবহার',
      annualConsumption: 'বার্ষিক ব্যবহার',
      installedCapacity: 'সিস্টেমের বিদ্যুৎ উৎপাদন ক্ষমতা',
      annualGeneration: 'বার্ষিক বিদ্যুৎ উৎপাদন',
      gridCoverage: 'বার্ষিক বিদ্যুৎ চাহিদা পূরণের হার',
      surplusExport: 'গ্রিডে উদ্বৃত্ত বিদ্যুৎ',
      apartment: 'অ্যাপার্টমেন্ট',
      townhouse: 'টাউনহাউস',
      familyHome: 'পারিবারিক বাড়ি',
      commercial: 'বাণিজ্যিক ভবন',
      presetsLabel: 'বিদ্যুৎ ব্যবহারের প্রিসেট',
      kwhPerMonth: 'কিলোওয়াট-ঘণ্টা/মাস',
      kwhPerYear: 'কিলোওয়াট-ঘণ্টা/বছর',
      billMode: 'বিল ৳',
      unitsMode: 'ইউনিট',
      billHelp: 'আপনার সাধারণ মাসিক বিদ্যুৎ বিল।',
      billError: '{min} থেকে {max} এর মধ্যে বিল লিখুন।',
      presets: {
        apartment: 'অ্যাপার্টমেন্ট',
        townhouse: 'টাউনহাউস',
        familyHome: 'পারিবারিক বাড়ি',
        commercial: 'বাণিজ্যিক ভবন',
      },
    },
    optimization: {
      title: 'সর্বোত্তম বিন্যাস নির্ধারণ',
      mode: 'অপ্টিমাইজেশনের কৌশল',
      balanced: 'ভারসাম্যপূর্ণ / সেরা মান',
      balancedDesc: 'খরচ ও সর্বোচ্চ উৎপাদনের মধ্যে সমন্বয় রেখে সেরা স্থানে প্যানেল বসায়।',
      maxGeneration: 'সর্বোচ্চ বিদ্যুৎ উৎপাদন',
      maxGenerationDesc: 'ছাদের সর্বোচ্চ রোদযুক্ত অংশে সর্বাধিক সংখ্যক প্যানেল স্থাপন করে।',
      lowestCost: 'সর্বনিম্ন প্রাথমিক খরচ',
      lowestCostDesc: 'কম খরচে বেশি রিটার্ন নিশ্চিত করে প্রয়োজনীয় সংখ্যক প্যানেল বসায়।',
      meetDemand: 'চাহিদা অনুযায়ী সাজান',
      meetDemandDesc: 'ব্যবহারকারীর মাসিক চাহিদার প্রায় ১০০% পূরণ উপযোগী সিস্টেম সাজায়।',
      runOptimization: 'স্বয়ংক্রিয় বিন্যাস তৈরি',
      optimizing: 'বিন্যাস অপ্টিমাইজ হচ্ছে...',
      clearPanels: 'প্যানেল মুছুন',
      strategyBadge: 'কৌশল',
      demandMatchBadge: 'চাহিদা মাফিক',
      maxYieldBadge: 'সর্বোচ্চ ফলন',
      budgetCapexBadge: 'বাজেট ক্যাপেক্স',
      recommendedBadge: 'সুপারিশকৃত',
      prerequisiteTitle: 'সোলার লেআউট তৈরির আগে ছাদ বিশ্লেষণ করুন।',
      prerequisiteDesc: 'ছায়াযুক্ত অঞ্চল বাদ দিয়ে সর্বোত্তম প্যানেল স্থাপনের জন্য রে-কাস্ট সূর্যালোক বিশ্লেষণ প্রয়োজন।',
      layoutOutdatedTitle: 'লেআউট আপডেট প্রয়োজন',
      layoutOutdatedDesc: 'সৌর বিশ্লেষণ বা ভবনের সেটিং পরিবর্তন করা হয়েছে। নতুন প্যানেল বিন্যাস পেতে পুনরায় তৈরি করুন।',
      regenerateLayout: 'সোলার লেআউট পুনরায় তৈরি করুন',
      reoptimizeLayout: 'পুনরায় অপ্টিমাইজ করুন',
      layoutSuccessTitle: 'সফলভাবে লেআউট তৈরি হয়েছে',
      layoutSuccessFeedback: 'নির্বাচিত কৌশলের ভিত্তিতে স্বয়ংক্রিয় সোলার প্যানেল বিন্যাস সম্পন্ন হয়েছে।',
      badges: {
        demandMatch: 'চাহিদা সমন্বয়',
        maxYield: 'সর্বোচ্চ উৎপাদন',
        budgetCapex: 'সাশ্রয়ী বাজেট',
        recommended: 'প্রস্তাবিত',
      },
      outdatedTitle: 'বিন্যাস আপডেট প্রয়োজন',
      outdatedDesc: 'প্যারামিটার পরিবর্তিত হয়েছে। বিন্যাস আপডেট করতে পুনরায় অপ্টিমাইজ করুন।',
      layoutGeneratedSuccess: 'অপ্টিমাইজড বিন্যাস কার্যকর',
      needTargetExceedsRoof: 'চাহিদা পুরোপুরি মেটানো যায়নি: পুরো ব্যবহারযোগ্য ছাদ বছরে {target} কিলোওয়াট-ঘণ্টার মধ্যে {projected} কিলোওয়াট-ঘণ্টা ({pct}%) উৎপাদন করে।',
    },
    details: {
      short: {
        sunlight: 'রোদ',
        cloud: 'মেঘে ক্ষতি',
        heat: 'প্যানেলের তাপ',
        energy: 'উৎপন্ন বিদ্যুৎ',
        shade: 'ছায়ায় ক্ষতি',
        saved: 'প্রতি বছর সাশ্রয়',
        upkeep: 'প্রতি বছর রক্ষণাবেক্ষণ',
        averages: 'মাসিক গড়, পূর্বাভাস নয়',
        noWeather: 'আবহাওয়ার তথ্য নেই: সর্বোচ্চ অনুমান',
        constant: 'দাম অপরিবর্তিত ধরা',
        inverter: 'লম্বা দণ্ড: নতুন ইনভার্টার',
        gaps: 'কিনারা থেকে {margin} মি, বাধা থেকে {buffer} মি দূরে',
        loss: 'সিস্টেম ক্ষতি',
        tilt: 'প্যানেলের ঢাল',
        price: 'প্রতি kWh দাম',
        export: 'বাড়তি বিদ্যুতের মূল্য',
        ageing: 'বছরে বার্ধক্য',
        upkeepYear: 'বছরে রক্ষণাবেক্ষণ',
        inverterCost: '১০ম বছরে ইনভার্টার',
        co2: 'প্রতি kWh-এ CO₂',
        glass: 'কাচের কোণে ক্ষতি',
        heatModel: 'তাপ মডেল',
        quote: 'সিদ্ধান্তের আগে ইনস্টলারের দাম নিন',
        pick: 'প্যানেল খুঁজতে দণ্ডে চাপুন',
        total: 'পুরো ছাদ',
      },
      titles: { monthly: 'মাসভিত্তিক হিসাব', panels: 'প্রতি প্যানেলের বিদ্যুৎ', roof: 'ছাদের কোন অংশ ব্যবহৃত হচ্ছে', cashFlow: '২০ বছরের আয়-ব্যয়', assumptions: 'অনুমান ও তথ্যসূত্র' },
      month: 'মাস',
      sun: 'রোদ kWh/m²',
      cloudLoss: 'মেঘে ক্ষতি %',
      cellTemp: 'সেল °C',
      energy: 'বিদ্যুৎ kWh',
      shadeLoss: 'ছায়ায় ক্ষতি %',
      monthlyNote: 'রোদ হলো সমতল জমিতে পড়া সূর্যালোক। আবহাওয়ার মান দীর্ঘমেয়াদি মাসিক গড়, পূর্বাভাস নয়।',
      clearSkyNote: 'আবহাওয়ার তথ্য নেই: এগুলো মেঘ ও তাপমাত্রা ছাড়া পরিষ্কার আকাশের মডেলের মান, তাই বিদ্যুতের হিসাব সর্বোচ্চ সীমা।',
      diffuseNote: '* এই মাসে সরাসরি ও বিচ্ছুরিত আলোর ভাগ পরিষ্কার আকাশের মডেল থেকে নেওয়া।',
      panel: 'প্যানেল',
      energyPerYear: 'বছরে kWh',
      roofPart: 'ছাদের অংশ',
      area: 'm²',
      areaExcellent: 'চমৎকার রোদ',
      areaGood: 'ভালো রোদ',
      areaLowSun: 'কম রোদ (স্বয়ংক্রিয় বিন্যাস এখানে প্যানেল বসায় না)',
      areaObstacle: 'বাধায় ঢাকা (ব্যবহৃত নয়)',
      areaTotal: 'পুরো ছাদ',
      roofNote: 'ভালো রোদ মানে ছায়াহীন রোদের অন্তত {good}%, চমৎকার অন্তত {excellent}%। প্যানেল ছাদের কিনারা থেকে {margin} মিটার ও বাধা থেকে {buffer} মিটার দূরে থাকে।',
      year: 'বছর',
      savings: 'সাশ্রয়',
      upkeep: 'রক্ষণাবেক্ষণ',
      cumulative: 'মোট হিসাব',
      cashFlowNote: 'মোট হিসাব শুরু হয় স্থাপন খরচের সমান ঋণাত্মক থেকে। দাম অপরিবর্তিত ধরা হয়েছে।',
      source: 'সূর্যালোকের তথ্য: {source}',
      co2Source: 'গ্রিড CO₂ গুণকের সূত্র: {source}',
      assumptions: [
        '{loss}% সিস্টেম ক্ষতি: ইনভার্টার, তার, অমিল, ধুলো ও বয়স',
        'প্যানেল বিষুবরেখার দিকে {tilt}° হেলানো',
        'কাচের কোণজনিত ক্ষতির গুণক {iam} (অস্থায়ী)',
        'ফাইমান মডেল থেকে সেলের তাপমাত্রা (U0 {u0}, U1 {u1})',
        'প্রতি kWh বিদ্যুতের দাম {tariff}; গ্রিডে পাঠানো বিদ্যুতের মূল্য {export}%',
        'প্যানেলের উৎপাদন বছরে {degradation}% কমে; রক্ষণাবেক্ষণ বছরে খরচের ১%; ১০ম বছরে ইনভার্টার খরচের ১২%',
        'কম CO₂: প্রতি kWh-এ {co2} কেজি',
        'আপনি না বদলালে খরচ ও দাম আনুমানিক ডিফল্ট মান। সিদ্ধান্তের আগে ইনস্টলারের কোটেশন নিন।',
      ],
    },
    simple: {
      discover: { title: 'খুঁজুন', description: 'আপনার শহর ও ভবন বেছে নিন।' },
      analyze: { title: 'বিশ্লেষণ', description: 'ছাদের কতটা অংশ সোলারের উপযোগী দেখুন।' },
      design: { title: 'ডিজাইন', description: 'মাসিক বিদ্যুৎ ব্যবহার জানান, তারপর সিস্টেম ডিজাইন করুন।' },
      understand: { title: 'ফলাফল', description: 'সিস্টেমটি কত বিদ্যুৎ দিতে ও সাশ্রয় করতে পারে।' },
      savingsPerYear: 'বছরে সাশ্রয়',
      payback: 'খরচ উঠে আসবে',
      lifetimeSavings: '২০ বছরে সাশ্রয়',
      co2PerYear: 'বছরে কম CO₂',
      kgValue: '{kg} কেজি',
      systemLine: '{panels}টি প্যানেল, বছরে আনুমানিক {kwh} কিলোওয়াট-ঘণ্টা বিদ্যুৎ।',
      usableRoof: 'এই ছাদের {area} বর্গমিটার সোলারের উপযোগী ({percent}%)।',
      sunKey: 'ছাদের উজ্জ্বল অংশে বছরে বেশি রোদ পড়ে।',
      checking: 'আপনার ছাদ পরীক্ষা হচ্ছে… {progress}%',
      tryAgain: 'আবার চেষ্টা করুন',
      panelLine: '{watts} ওয়াটের প্যানেল ব্যবহৃত হচ্ছে। অন্য মাপ অ্যাডভান্সড স্টুডিওতে আছে।',
      savePlan: 'পরিকল্পনা সংরক্ষণ বা প্রিন্ট করুন',
      askAboutPlan: 'পরিকল্পনা নিয়ে প্রশ্ন করুন',
      customInUse: 'কিছু সেটিং সাধারণ মানের থেকে আলাদা। অ্যাডভান্সড স্টুডিওতে দেখা যাবে।',
      editAssumptions: 'অ্যাডভান্সড স্টুডিওতে অনুমানগুলো বদলান',
    },
    planner: {
      stepOf: 'ধাপ {current} / {total}',
      completed: 'সম্পন্ন',
      steps: {
        location: { title: 'অবস্থান ও ভবন', description: 'আপনার এলাকা এবং যে ছাদের পরিকল্পনা করবেন তা বেছে নিন।' },
        energy: { title: 'বিদ্যুৎ চাহিদা', description: 'আপনি কতটা বিদ্যুৎ ব্যবহার করেন তা জানান।' },
      },
      back: 'পেছনে',
      continue: 'পরবর্তী',
      advancedSettings: 'উন্নত সেটিংস',
      advancedLocationHint: 'সঠিক স্থানাঙ্ক, তারিখ ও সময়, হিটম্যাপ ভিউ এবং ছাদের বিবরণ। বেশিরভাগ ক্ষেত্রে ডিফল্ট মানই যথেষ্ট।',
      customCoordinatesHelp: 'আপনার শহর তালিকায় না থাকলে এটি ব্যবহার করুন। টাইম জোন লিখুন Asia/Dhaka-এর মতো।',
      sunHelp: '৩ডি দৃশ্যে সূর্যের অবস্থান বদলায়। বার্ষিক হিসাব সবসময় পুরো বছরের জন্য।',
      heatmapHelp: '৩ডি দৃশ্যে ছাদের রং কী দেখাবে তা ঠিক করে।',
      roofDetails: 'ছাদের বিবরণ',
      building: 'ভবন',
      chooseBuilding: 'একটি ভবন বেছে নিন',
      roofSummary: '{width} মি × {length} মি ছাদ, {area} বর্গমিটার',
      obstacleCount: 'ছাদের প্রতিবন্ধকতা: {count}টি',
      analysisTitle: 'ছাদের সূর্যালোক বিশ্লেষণ',
      analysisHelp: 'ছাদের কোন অংশে কতটা রোদ পড়ে তা যাচাই করে। বিন্যাস তৈরির আগে এটি প্রয়োজন।',
      analysisDetails: 'বিশ্লেষণের বিস্তারিত',
      analysisStaleNote: 'অবস্থান বা সেটিংস বদলেছে। ছায়ার হিসাব হালনাগাদ করতে আবার বিশ্লেষণ চালান।',
      analysisErrorTitle: 'বিশ্লেষণ সম্পন্ন করা যায়নি',
      expert: {
        timezonePlaceholder: 'যেমন America/Los_Angeles, Europe/London',
        ephemeris: 'নোয়া (NOAA) এফিমেরিস',
        playDayHint: '২৪ ঘণ্টার সূর্যচক্র চালান',
        dayLength: '{h} ঘণ্টা {m} মিনিট',
        cells: 'সেল',
        customCity: 'কাস্টম',
        world: 'বিশ্ব স্থানাঙ্ক',
        sqFt: 'বর্গফুট',
        heightShort: 'উচ্চতা',
        cancelHint: 'চলমান বিশ্লেষণ বাতিল করুন',
        successFallback: 'বার্ষিক সৌর সম্ভাবনা সফলভাবে বিশ্লেষণ করা হয়েছে।',
        excellentTip: 'চমৎকার: {area} m²',
        goodTip: 'ভালো: {area} m²',
        poorTip: 'দুর্বল/ছায়াযুক্ত: {area} m²',
        obstacleTip: 'প্রতিবন্ধকতা: {area} m²',
        queryingNasa: 'নাসা LaRC স্যাটেলাইট বিকিরণ তথ্য অনুসন্ধান করা হচ্ছে...',
        multiYear: 'বহু বছরের স্যাটেলাইট পর্যবেক্ষণ',
        vsClearSky: 'পরিষ্কার আকাশের তুলনায়',
        cloudFactor: 'অতীতের মেঘজনিত হ্রাসের হার',
        clearSky: 'পরিষ্কার আকাশে',
        method: 'রে-কাস্ট জ্যামিতিক ছায়া (NOAA) ও ৩০ বছরের স্যাটেলাইট জলবায়ু তথ্য ({source})।',
        screeningNote: 'পরিকল্পনা ও সম্ভাব্যতা যাচাইয়ের জন্য আনুমানিক হিসাব।',
        offlineTitle: 'স্যাটেলাইট জলবায়ু তথ্য অফলাইন',
        offlineDesc: 'জ্যোতির্বৈজ্ঞানিক পরিষ্কার আকাশ রে-কাস্টিং মোডে চলছে।',
        zoneDesc: 'আয়তাকার অঞ্চল চিহ্নিত হয়েছে ({width}m × {length}m), যেখানে প্রতিবন্ধকতামুক্ত গড় সূর্যালোক {exposure}%।',
      },
      storeMessages: {
        customEmissionSource: 'আপনার দেওয়া মান',
        analysisDone: '{ms} ms-এ বিশ্লেষণ সম্পন্ন — {pct}% কার্যোপযোগী (পরিষ্কার আকাশে {kwh} kWh/m²/yr)।',
        analysisCached: 'সংরক্ষিত বার্ষিক বিশ্লেষণ লোড হয়েছে ({ms} ms) — {pct}% কার্যোপযোগী।',
        analysisActive: 'বিশ্লেষণ সক্রিয় ({ms} ms) — {pct}% কার্যোপযোগী।',
        workerFailed: 'বার্ষিক সৌর বিশ্লেষণ ব্যর্থ হয়েছে',
        analysisFailed: 'সৌর বিশ্লেষণ ব্যর্থ হয়েছে।',
      },
      buildingTypes: {
        residential: 'আবাসিক',
        commercial: 'বাণিজ্যিক',
        mixed_use: 'মিশ্র ব্যবহার',
        industrial: 'শিল্প',
      },
      buildingDescriptions: {
        'bldg-3': 'মেরিডিয়ান টাওয়ারের উত্তর-পশ্চিমে ৩ তলা আবাসিক কমপ্লেক্স। দক্ষিণ প্রান্তে আংশিক ছায়া পড়ার উদাহরণ দেখায়।',
        'bldg-2': '৮ তলা বাণিজ্যিক কাচের টাওয়ার, যা আশপাশের নিচু ছাদগুলোতে উল্লেখযোগ্য চলমান ছায়া ফেলে।',
        'bldg-1': 'প্রশস্ত আয়তাকার ছাদ ও খুব কম প্রতিবন্ধকতাসহ কর্পোরেট অফিস, বেশি সৌর উৎপাদন দেখানোর জন্য আদর্শ।',
        'bldg-4': 'দক্ষিণমুখী বড় খোলা ছাদসহ গবেষণা ও উন্নয়ন ভবন, বাণিজ্যিক সৌর অপ্টিমাইজেশন মোডের জন্য আদর্শ।',
        'bldg-5': 'পৌরসভার সরকারি আর্কাইভ, দুপুরজুড়ে প্রচুর রোদ পায়।',
        'bldg-6': 'ছাদে পানি সংরক্ষণ ব্যবস্থাসহ বহু পরিবারের আবাসিক ভবন।',
        'bldg-7': 'সমতল ও প্রতিবন্ধকতামুক্ত ছাদ অংশসহ স্বাস্থ্য ক্লিনিক।',
        'bldg-8': 'কম বিদ্যুৎ ব্যবহারের নিচু শহরতলি আবাসিক গুচ্ছ।',
      },
      obstacleNames: {
        'obs-3-1': 'ছাদের পেন্টহাউস ও সিঁড়িঘর',
        'obs-3-2': 'কেন্দ্রীয় এইচভিএসি চিলার',
        'obs-3-3': 'জরুরি পানির ট্যাংক',
        'obs-2-1': 'লিফটের মেশিন রুম',
        'obs-2-2': 'বাণিজ্যিক এয়ার হ্যান্ডলিং ইউনিট',
        'obs-1-1': 'ডুয়াল এসি কম্প্রেসর',
        'obs-1-2': 'ইউটিলিটি পেন্টহাউস',
        'obs-4-1': 'ল্যাব এক্সহস্ট ও এইচভিএসি ইউনিট',
        'obs-4-2': 'সিঁড়িঘরের প্রবেশ হ্যাচ',
        'obs-5-1': 'আর্কাইভ জলবায়ু নিয়ন্ত্রণ ইউনিট',
        'obs-6-1': 'লিফট শ্যাফট',
        'obs-6-2': 'গৃহস্থালি পানির মজুদ',
        'obs-7-1': 'জীবাণুমুক্ত বায়ু পরিশোধন ইউনিট',
        'obs-8-1': 'হিট পাম্প অ্যারে',
      },
      usageHelp: 'আপনার গড় মাসিক ব্যবহার, যা বিদ্যুৎ বিলে লেখা থাকে।',
      quickPresets: 'নিশ্চিত নন? একটি সাধারণ বাড়ি বা প্রতিষ্ঠান থেকে শুরু করুন',
      panelHelp: 'ওয়াট বেশি হলে প্রতিটি প্যানেল থেকে বেশি বিদ্যুৎ পাওয়া যায়।',
      goalHelp: 'বিন্যাসটি কোন লক্ষ্যে সাজানো হবে।',
      noPanels: 'এই সেটিংসে এই ছাদে কোনো প্যানেল বসানো যাচ্ছে না।',
      layoutSummary: '{panels}টি প্যানেল, {kw} কিলোওয়াট সিস্টেম',
      review: {
        title: 'আপনার পরিকল্পনা',
        location: 'অবস্থান',
        building: 'ভবন',
        usage: 'বিদ্যুৎ ব্যবহার',
        usageValue: 'মাসে {monthly} কিলোওয়াট-ঘণ্টা (বছরে {annual})',
        panel: 'সোলার প্যানেল',
        goal: 'লক্ষ্য',
        analysis: 'সূর্যালোক বিশ্লেষণ',
        analysisReady: 'সম্পন্ন',
        analysisMissing: 'এখনও চালানো হয়নি',
        analysisStale: 'পুরনো হয়ে গেছে',
        analysisRunning: 'চলছে, {progress}%',
        notSelected: 'বাছাই করা হয়নি',
        edit: 'বদলান',
        runAnalysis: 'বিশ্লেষণ চালান',
      },
      errors: {
        building: 'এগিয়ে যেতে একটি ভবন বেছে নিন।',
        consumption: '১০০ থেকে ২৫,০০০ কিলোওয়াট-ঘণ্টার মধ্যে মাসিক ব্যবহার লিখুন।',
        latitude: 'অক্ষাংশ -90 থেকে 90-এর মধ্যে একটি সংখ্যা হতে হবে।',
        longitude: 'দ্রাঘিমাংশ -180 থেকে 180-এর মধ্যে একটি সংখ্যা হতে হবে।',
        timezone: '"{value}" টাইম জোনটি চেনা যায়নি। উদাহরণ: Asia/Dhaka।',
      },
    },
    manualLayout: {
      title: 'ম্যানুয়াল স্টুডিও',
      clickToPlace: 'প্যানেল বসাতে বা সরাতে ছাদের ফাঁকা গ্রিডে ক্লিক করুন।',
      tools: 'নিয়ন্ত্রণ টুলসমূহ',
      rotate: 'ঘোরান (Q/E/T)',
      undo: 'পূর্বাবস্থায় (Ctrl+Z)',
      redo: 'পুনরায় (Ctrl+Y)',
      delete: 'মুছুন (Del)',
      fillZone: 'অঞ্চল পূর্ণ করুন',
      collisionWarning: 'প্যানেল অন্য প্যানেল বা ছাদের বাধার উপর পড়েছে।',
      setbackWarning: 'প্যানেল ০.৮ মিটার ফায়ার সেফটি সীমানা অতিক্রম করেছে।',
      selectMove: 'নির্বাচন / সরানো',
      moveReady: 'সরাতে ছেড়ে দিন। বাতিল করতে Esc চাপুন।',
      moveOriginalSlot: 'আগের অবস্থান। কোনো পরিবর্তন নেই।',
      moveCancelHint: 'বাতিল করতে Esc চাপুন।',
      moveCancelled: 'সরানো বাতিল হয়েছে।',
      placePanel: 'প্যানেল বসান',
      gridSnapBadge: '০.৫ মিটার গ্রিড স্ন্যাপ',
      delButton: 'মুছুন',
      clearButton: 'সব মুছুন',
      smartPlacementTitle: 'স্মার্ট সোলার প্লেসমেন্ট',
      hideSpots: 'স্পট লুকান',
      showBestSpots: 'সেরা স্থান দেখুন',
      smartPlacementDesc: 'বার্ষিক রোদ পাওয়ার হারের ভিত্তিতে ফাঁকা ছাদের সেরা স্থানগুলো রে-কাস্ট করে দেখায়।',
      suggestNextPanel: 'পরবর্তী প্যানেল প্রস্তাব (অপ্টিমাল)',
      arraySummaryTitle: 'ছাদের প্যানেল বিন্যাস সারাংশ',
      modulesCount: 'টি মডিউল',
      totalCapacityLabel: 'মোট ক্যাপাসিটি',
      avgExposureLabel: 'গড় রোদ প্রাপ্তি',
      stringMismatchWarningTitle: 'স্ট্রিং অমিল সতর্কবার্তা:',
      stringMismatchNotice: 'কিছু প্যানেল প্রাচীর বা বাধার কারণে কম রোদ পাচ্ছে। মাইক্রো-ইনভার্টার ব্যবহার বা প্যানেল সরানোর পরামর্শ দেওয়া হচ্ছে।',
      selectedPanelTitle: 'নির্বাচিত প্যানেল',
      deselectBtn: 'নির্বাচন বাতিল',
      localPositionLabel: 'স্থানীয় অবস্থান:',
      orientationLabel: 'দিক বিন্যাস:',
      annualExposureLabel: 'বার্ষিক রোদ প্রাপ্তি:',
      annualGenerationLabel: 'বার্ষিক বিদ্যুৎ উৎপাদন:',
      shortcutsTitle: 'শর্টকাট কমান্ড',
      rotateShortcut: '৯০° ঘোরান',
      removeShortcut: 'প্যানেল মুছুন',
      undoShortcut: 'পূর্বাবস্থায় ফিরুন',
      redoShortcut: 'পুনরায় করুন',
      selectAllShortcut: 'সব নির্বাচন',
      dragShortcut: 'টেনে সরান',
      selectBuildingPrompt: 'প্যানেল বসানো শুরু করতে ৩ডি দৃশ্যে একটি ভবন নির্বাচন করুন।',
      gridSnap: '০.৫মি গ্রিড',
      clearAll: 'সব প্যানেল মুছুন',
      smartSolarPlacement: 'স্মার্ট প্যানেল প্লেসমেন্ট',
      smartSolarDesc: 'বার্ষিক সূর্যরশ্মি ও বাধার ছায়া বিশ্লেষণ করে সর্বোচ্চ উৎপাদনশীল স্থান চিহ্নিত করে।',
      suggestNext: 'সেরা স্থানে প্যানেল বসান',
      rooftopArraySummary: 'ছাদের প্যানেল সারসংক্ষেপ',
      moduleSingular: 'প্যানেল',
      modulePlural: 'প্যানেলসমূহ',
      totalCapacity: 'মোট ক্ষমতা',
      avgExposure: 'গড় সূর্যরশ্মি',
      stringMismatchTitle: 'স্ট্রিং অমিল সতর্কতা',
      lowExposureWarning: '{count}টি প্যানেলে ৬০% এর কম রোদ পড়ে।',
      mismatchWarning: 'টি প্যানেল স্ট্রিং গড়ের চেয়ে ২০% কম রোদ পায়। মাইক্রো-ইনভার্টার বিবেচনা করুন বা অবস্থান পরিবর্তন করুন।',
      selectedPanel: 'নির্বাচিত প্যানেল',
      deselect: 'নির্বাচন বাতিল',
      localPosition: 'ছাদে অবস্থান',
      annualExposure: 'বার্ষিক সূর্যরশ্মি',
      annualGeneration: 'আনুমানিক বার্ষিক উৎপাদন',
      rotate90: '৯০° ঘোরান',
      removePanel: 'মুছুন',
      undoAction: 'পূর্বাবস্থায়',
      redoAction: 'পুনরাবৃত্তি',
      selectAllAction: 'সব নির্বাচন',
      moveSlotAction: 'স্থানান্তর',
    },
    visual: {
      tall: 'লম্বা',
      wide: 'চওড়া',
      turn: 'ঘোরান',
      power: 'বিদ্যুৎ ক্ষমতা',
      sunlight: 'প্যানেলে রোদ',
      lessSun: '{count}টি প্যানেল কম রোদ পায়',
      minimize: 'ছোট করুন',
      need: 'আমার চাহিদা মেটান',
      maxPower: 'সবচেয়ে বেশি বিদ্যুৎ',
      lowCost: 'সবচেয়ে কম খরচ',
      bestValue: 'সবচেয়ে লাভজনক',
      chooseLocation: 'একটি এলাকা বেছে নিন',
      chooseBoth: 'শুরু করতে একটি ভবন বেছে নিন',
      planFirst: 'আগে প্ল্যানারে আপনার পরিকল্পনা শেষ করুন',
      openPlanner: 'প্ল্যানারে যান',
      samples: 'নমুনা ভবন, আসল ঠিকানা নয়',
      width: 'প্রস্থ',
      length: 'দৈর্ঘ্য',
      height: 'উচ্চতা',
      roofArea: 'ছাদের আয়তন',
      obstacles: 'ছাদে থাকা জিনিস',
      upkeep: 'রক্ষণাবেক্ষণ',
      paybackIn: '{years} বছরে খরচ উঠে আসে',
      payingBack: 'খরচ উঠছে',
      profit: 'লাভ',
      notBill: 'অনুমান, বিল নয়',
      titles: {
        savings: 'বার্ষিক সাশ্রয়',
        payback: 'খরচ উঠতে সময়',
        net: '২০ বছরের লাভ',
        co2: 'বছরে CO₂ কমে',
        coverage: 'সৌরের অংশ',
        cost: 'স্থাপন খরচ',
        paying: 'খরচ ফেরত আসা',
        cashFlow: '২০ বছরে টাকা',
        breakdown: 'টাকা কোথায় যায়',
        monthly: 'উৎপাদন ও ব্যবহার',
        gap: 'বাড়তি বা ঘাটতি',
        yearly: '২০ বছরের বিদ্যুৎ',
        panels: 'প্যানেলপ্রতি বিদ্যুৎ',
        trees: 'গাছের সমান',
        system: 'সিস্টেমের আকার',
        placed: 'প্যানেল',
        yearlyEnergy: 'বছরে বিদ্যুৎ',
        sunny: 'ব্যবহারযোগ্য ছাদ',
        roof: 'আপনার ছাদ',
        room: 'বসানো প্যানেল',
        shade: 'ছায়ায় ক্ষতি',
        reasons: 'কেন এই পরিকল্পনা',
        estimate: 'শুধু অনুমান',
        weather: 'নাসার আবহাওয়া',
        noWeather: 'আবহাওয়া ধরা হয়নি',
        outdated: 'পুরোনো হিসাব',
        shortNeed: 'চাহিদার চেয়ে কম',
      },
      notes: {
        system: 'প্যানেলের মোট শক্তি',
        placed: 'আপনার ছাদে',
        sunny: 'প্যানেলের উপযোগী',
        roof: 'কোথায় কত রোদ',
        room: 'রঙিনগুলো বসানো হয়েছে',
        coverage: 'নিজের ছাদ থেকে',
        shade: 'প্রতি প্যানেলে, কম ভালো',
      },
      yearNote: 'পুরো বছরের হিসাব, রপ্তানি ক্রেডিটসহ।',
      why: 'কেন এই পরিকল্পনা',
      leftOut: 'যা বাদ',
      details: 'বিস্তারিত তথ্য',
      savings: 'প্রতি বছর সাশ্রয়',
      payback: 'খরচ উঠে আসতে যত সময়',
      net: '২০ বছর পরে লাভ',
      co2: 'প্রতি বছর যত কার্বন কমে',
      coverage: 'সৌর থেকে পাওয়া বিদ্যুৎ',
      fromGrid: 'এখনও গ্রিড থেকে',
      estimate: 'এগুলো অনুমান, বিল নয়',
      cashFlow: 'বছর অনুযায়ী হাতে থাকা টাকা',
      yearly: 'বছর অনুযায়ী সৌর বিদ্যুৎ',
      monthly: 'মাস অনুযায়ী উৎপাদন ও ব্যবহার',
      gap: 'মাস অনুযায়ী বাড়তি বা ঘাটতি',
      panels: 'প্রতিটি প্যানেলের বিদ্যুৎ',
      roof: 'ছাদ যেভাবে কাজে লাগে',
      excellent: 'চমৎকার রোদ',
      good: 'ভালো রোদ',
      low: 'কম রোদ',
      blocked: 'জিনিসে ঢাকা',
      other: 'কিনারা ও অন্যান্য',
      trees: 'যত গাছ লাগানোর সমান',
      used: 'বসানো প্যানেল',
      free: 'আরও প্যানেলের জায়গা',
      shade: 'ছায়ায় হারানো রোদ',
      settings: 'দাম ও হার বদলান',
      next: 'পরের ধাপ',
      back: 'আগের ধাপ',
      panel: 'প্যানেল',
      system: 'সিস্টেমের আকার',
      reason: 'কেন এই পরিকল্পনা',
      limit: 'যা বাদ পড়েছে',
      tech: 'যেভাবে তৈরি',
      breakdown: '২০ বছরের টাকা যেখানে যায়',
      empty: 'আগে পরিকল্পনা বানান',
    },
    economics: {
      annualSavings: 'আনুমানিক বার্ষিক সাশ্রয়',
      perMonth: 'গড়ে মাসে প্রায় {amount}',
      estimateNote: 'এটি অনুমান, বিল নয়: প্রতি কিলোওয়াট-ঘণ্টা {tariff} হারে বিদ্যুৎ সাশ্রয় ও রপ্তানি ক্রেডিট।',
      installationCost: 'স্থাপন ব্যয়',
      paybackShort: 'ব্যয় ফেরত',
      yearsValue: '{years} বছর',
      netBenefit: '২০ বছরের নিট লাভ',
      investmentTitle: 'আপনার বিনিয়োগ',
      capacityCost: '{capacity} কিলোওয়াট, প্রতি কিলোওয়াট {rate}',
      fixedFee: 'নির্দিষ্ট অনুমোদন ও মিটার ফি',
      systemFacts: '{capacity} কিলোওয়াট সিস্টেম, {panels}টি প্যানেল, বছরে {generation} কিলোওয়াট-ঘণ্টা (ক্যাপাসিটি ফ্যাক্টর {factor}%)।',
      paybackTitle: 'বিনিয়োগ ফেরতের সময়',
      paybackFormula: '{cost} স্থাপন ব্যয় ÷ বছরে {savings} = {years} বছর।',
      paybackBeyond: 'বছরে {savings} সাশ্রয়ে {cost} ফেরত আসতে {years} বছর লাগে, যা ২০ বছরের হিসাবের বাইরে।',
      paybackUnavailable: 'ব্যয় ফেরতের সময় হিসাব করা যাচ্ছে না: এই মানগুলোতে বার্ষিক সাশ্রয় ব্যয় তুলে আনার জন্য খুবই কম।',
      paybackCaveat: 'সরল হিসাবে প্রথম বছরের সাশ্রয়ই প্রতি বছর ধরা হয়। প্যানেলের ক্ষয়, রক্ষণাবেক্ষণ, দামের পরিবর্তন ও ঋণের খরচ এতে নেই।',
      savedSoFar: 'জমা হওয়া সাশ্রয়',
      yearTick: 'বছর {year}',
      yearLabel: 'বছর {year}: সাশ্রয় {saved}',
      paybackReadoutToGo: 'বছর {year}: সাশ্রয় {saved}, আরও {amount} ফেরত আসা বাকি।',
      paybackReadoutAhead: 'বছর {year}: সাশ্রয় {saved}, স্থাপন ব্যয়ের চেয়ে {amount} বেশি।',
      lifetimeTitle: '{years} বছরের হিসাব',
      grossSavings: 'মোট বিল সাশ্রয়',
      lessInstallation: 'স্থাপন ব্যয়',
      lessUpkeep: 'রক্ষণাবেক্ষণ ও ইনভার্টার প্রতিস্থাপন',
      netLoss: 'এই মানগুলোতে সিস্টেমটি ২০ বছরে নিজের খরচ তুলে আনতে পারে না।',
      lifetimeAssumptions: 'ধরা হয়েছে: বছরে {degradation}% প্যানেল ক্ষয়, বছরে {om} রক্ষণাবেক্ষণ এবং দশম বছরে নতুন ইনভার্টারের জন্য {inverter}। দাম বৃদ্ধি বা ঋণের খরচ ধরা হয়নি।',
      lifetimeUnavailable: '২০ বছরের হিসাবের জন্য শূন্যের বেশি বিদ্যুৎ ট্যারিফ ও স্থাপন ব্যয় দরকার।',
      energyTitle: 'সোলার উৎপাদন ও আপনার ব্যবহার',
      yearlySolar: 'বছরে সোলার',
      yearlyUse: 'বছরে ব্যবহার',
      yearlySurplus: 'বার্ষিক উদ্বৃত্ত',
      yearlyShortfall: 'বার্ষিক ঘাটতি',
      solarGeneration: 'সোলার উৎপাদন',
      yourUse: 'আপনার বিদ্যুৎ ব্যবহার',
      chartScale: 'চার্টের সর্বোচ্চ: মাসে {max} কিলোওয়াট-ঘণ্টা।',
      monthHint: 'কোনো মাসের হিসাব দেখতে তার ওপর কার্সর রাখুন বা ট্যাপ করুন।',
      monthSurplus: '{month}: সোলার {generation}, ব্যবহার {use}, উদ্বৃত্ত {difference} কিলোওয়াট-ঘণ্টা।',
      monthShortfall: '{month}: সোলার {generation}, ব্যবহার {use}, ঘাটতি {difference} কিলোওয়াট-ঘণ্টা।',
      monthGenerationOnly: '{month}: সোলার {generation} কিলোওয়াট-ঘণ্টা।',
      monthsSummary: '{ahead} মাসে সোলার উৎপাদন আপনার ব্যবহারের চেয়ে বেশি, {behind} মাসে বেশি নয়।',
      useNote: 'আপনার দেওয়া মাসিক {use} কিলোওয়াট-ঘণ্টাই প্রতি মাসে ধরা হয়েছে। বাস্তবে ঋতুভেদে ব্যবহার বদলায়।',
      useUnavailable: 'মাসিক বিদ্যুৎ ব্যবহার দেওয়া হয়নি, তাই শুধু উৎপাদন দেখানো হচ্ছে।',
      monthlyUnavailable: 'সব প্যানেলের মাসিক উৎপাদন পাওয়া যায়নি। সোলার বিশ্লেষণ চালিয়ে বিন্যাসটি আবার তৈরি করুন।',
      showTable: 'মাসভিত্তিক হিসাব দেখুন',
      month: 'মাস',
      solarColumn: 'সোলার',
      useColumn: 'ব্যবহার',
      differenceColumn: 'পার্থক্য',
      carbon: 'বছরে প্রায় {tonnes} টন CO₂ কমায়, যা {trees}টি গাছ লাগানোর সমান।',
      explainTitle: 'এই সংখ্যাগুলোর মানে',
      explainInvestment: 'সিস্টেমের এককালীন দাম: একটি নির্দিষ্ট ফি, সাথে প্রতি কিলোওয়াটের দাম।',
      explainSavings: 'প্রথম বছরে আপনার বিদ্যুৎ খরচ যতটা কমতে পারে। বছরের ব্যবহার পর্যন্ত উৎপাদন পুরো ট্যারিফে ধরা হয়, তার বেশি অংশ ট্যারিফের {ratio}% পায়।',
      explainPayback: 'প্রথম বছরের সাশ্রয় কত বছর ধরে জমলে স্থাপন ব্যয়ের সমান হয়।',
      explainNet: '২০ বছরের মোট সাশ্রয় থেকে স্থাপন ব্যয়, রক্ষণাবেক্ষণ ও একবার ইনভার্টার বদলের খরচ বাদ। এটিই আপনার হাতে থাকে, মোট সাশ্রয় নয়।',
      explainEnergy: 'উদ্বৃত্ত হলো সেই সোলার বিদ্যুৎ যা আপনি তখনই ব্যবহার করেন না; ঘাটতি আসে গ্রিড থেকে। টাকার হিসাব বার্ষিক মোট থেকে করা হয়, তাই বেশি রোদের মাস কম রোদের মাস পুষিয়ে দেয়। ঘণ্টাভিত্তিক ব্যবহার ধরা হয়নি।',
      noEscalation: 'বিদ্যুতের দাম বৃদ্ধি ও মুদ্রাস্ফীতি ধরা হয়নি।',
      billNow: 'এখন মাসিক বিল (আনুমানিক)',
      billWithSolar: 'সোলার থাকলে (আনুমানিক)',
      billNote: 'প্রতি kWh {rate} ধরে গড় মাসের হিসাব। স্থায়ী চার্জ ও ভ্যাট ধরা হয়নি।',
      billNoteSlab: 'বিইআরসি ধাপভিত্তিক দর, ভ্যাটসহ, প্রতি kWh প্রায় {rate}।',
      loanTitle: 'ঋণ নিয়ে',
      loanPayment: 'মাসিক কিস্তি',
      loanSavings: 'মাসে বিলে সাশ্রয়',
      loanKeep: 'সাশ্রয় থেকে {amount} বাঁচে',
      loanExtra: 'সাশ্রয়ের চেয়ে {amount} বেশি',
      loanNote: 'নমুনা ঋণ: বছরে {rate}% সুদ, {years} বছর, শুরুতে {down}% নিজে দেওয়া। আপনার ব্যাংকের শর্ত জেনে নিন। মোট সুদ: {interest}।',
      loanTerms: 'ঋণের শর্ত বদলান',
      loanRate: 'সুদ, বছরে %',
      loanYears: 'বছর',
      loanDown: 'শুরুতে নিজে দেওয়া, %',
      backupTitle: 'লোডশেডিং ব্যাকআপ',
      backupHours: '{hours} ঘণ্টা',
      backupDetail: '{battery} kWh ব্যাটারি, {load} ওয়াট',
      backupRefill: 'ফ্যান, বাতি, ফ্রিজ ও রাউটার চলবে। এই ছাদে গড় রোদের দিনে {solar} kWh হয়, প্রায় {refills} বার ব্যাটারি ভরার মতো।',
      backupNote: 'এর জন্য হাইব্রিড ইনভার্টার ও ব্যাটারি লাগবে, যা স্থাপন খরচে ধরা নেই। ধরা হয়েছে ব্যাটারির {usable}% ব্যবহারযোগ্য আর ইনভার্টারের দক্ষতা {eff}%।',
      backupSettings: 'ব্যাকআপের মান বদলান',
      backupBattery: 'ব্যাটারি, kWh',
      backupLoad: 'জরুরি লোড, ওয়াট',
      fields: {
        price: 'বিদ্যুতের দাম',
        cost: 'প্রতি kW খরচ',
        fee: 'নির্দিষ্ট ফি',
        export: 'রপ্তানির অংশ',
        rate: 'ঋণের সুদ',
        years: 'ঋণের মেয়াদ',
        yearsUnit: 'বছর',
        down: 'অগ্রিম',
        battery: 'ব্যাটারি',
        load: 'জরুরি লোড',
        wattUnit: 'ওয়াট',
        co2: 'গ্রিড CO₂',
        sourcesBD: 'তথ্যসূত্র: বিইআরসি, ঢাকার সরবরাহকারী, DoE/SREDA',
        sourcesGlobal: 'তথ্যসূত্র: US EIA, NREL, IEA',
      },
      exportSourceSlab: 'ফেব্রুয়ারি ২০৩০ পর্যন্ত রপ্তানি প্রতি kWh ৳১০.৫০ (নেট মিটারিং নির্দেশিকা ২০২৫); এরপর ৳১০.৫০-এর এই অংশ',
      resetHint: 'এই মুদ্রার ডিফল্ট মানে ফিরে যান',
      costSourceBD: 'ঢাকার সরবরাহকারীদের দাম, সেপ্টেম্বর ২০২৬',
      costSourceGlobal: 'NREL সোলার ব্যয় বেঞ্চমার্ক',
      exportSourceBD: 'SREDA নেট মিটারিং নীতি',
      exportSourceGlobal: 'ইউটিলিটির ক্রয় হার',
      gridSourceBD: 'DoE / SREDA ২০২৩ গ্রিড ফ্যাক্টর (বাংলাদেশ)',
      gridSourceGlobal: 'IEA বৈশ্বিক ভিত্তিমান ২০২২',
      months: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
      monthsShort: ['জানু', 'ফেব', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুল', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে'],
    },
    financialSummary: {
      title: 'আর্থিক ফলাফল ও অর্থনীতি',
      currency: 'মুদ্রা',
      capex: 'প্রাথমিক স্থাপন ব্যয়',
      annualSavings: 'বার্ষিক বিদ্যুৎ বিল সাশ্রয়',
      payback: 'বিনিয়োগ ফেরতের সময়',
      twentyYearNet: '২০ বছরের নিট লাভ',
      roi: 'বিনিয়োগের রিটার্ন (ROI)',
      carbonAbated: 'কার্বন নিঃসরণ হ্রাস',
      assumptionsToggle: 'হিসাবের ভিত্তি ও আর্থিক অনুমানসমূহ',
      electricityTariff: 'বিদ্যুৎ ট্যারিফ',
      costPerKW: 'টার্নকি খরচ / কিলোওয়াট',
      baseCost: 'বেস ইন্টারকানেকশন ফি',
      exportCredit: 'রপ্তানি ক্রেডিট হার (% অফ ট্যারিফ)',
      emissionFactor: 'গ্রিড কার্বন নির্গমন গুণক',
      resetDefaults: 'ডিফল্ট রিসেট',
      disclaimer: 'হিসাবসমূহ সিমুলেশন মডেলের উপর ভিত্তি করে তৈরি এবং বাস্তব কাজের চুক্তিনামা নয়।',
      projectionsUnavailableTitle: 'আর্থিক প্রাক্কলন অনুপলব্ধ',
      projectionsUnavailableDesc: 'আর্থিক প্রাক্কলন, প্রাথমিক খরচ, বিনিয়োগ ফেরতের সময় এবং বিল সাশ্রয় দেখতে প্রথমে একটি সোলার লেআউট তৈরি করুন।',
      goToPlanner: 'সোলার প্ল্যানারে যান',
      layoutOutdatedTitle: 'বর্তমান সেটিংসের সাথে লেআউট অসামঞ্জস্যপূর্ণ',
      layoutOutdatedDesc: 'নিচের আর্থিক প্রাক্কলন সর্বশেষ তৈরি করা লেআউটের হিসাব দেখাচ্ছে। আপডেট পেতে প্ল্যানারে পুনরায় লেআউট তৈরি করুন।',
      activeModulesSubtext: 'টি সক্রিয় মডিউল',
      capacityFactorSubtext: 'ক্যাপাসিটি ফ্যাক্টর:',
      turnkeyInstallSubtext: 'যন্ত্রাংশ + স্থাপন ব্যয় সহ',
      tariffSubtext: 'প্রযোজ্য গ্রিড ট্যারিফ অনুযায়ী',
      twentyYearNetSubtext: '২০ বছরের নিট আর্থিক সাশ্রয়',
      treesPlantedSubtext: 'টি গাছ লাগানোর সমতুল্য',
      demandCoverageTitle: 'বার্ষিক বিদ্যুৎ চাহিদা পূরণের হার',
      generationLabel: 'উৎপাদন:',
      yieldBasisWeatherAdjusted: 'আবহাওয়া-সমন্বিত অনুমান (নাসা পাওয়ার মাসিক জলবায়ু উপাত্ত)',
      yieldBasisClearSky: 'পরিষ্কার আকাশের অনুমান, আবহাওয়া সমন্বয় ছাড়া (নাসা পাওয়ার উপাত্ত পাওয়া যায়নি)',
      yieldBasisClearSkyLoading: 'আপাতত পরিষ্কার আকাশের অনুমান: নাসা পাওয়ার আবহাওয়া উপাত্ত লোড হচ্ছে। উপাত্ত এলে ফলাফল হালনাগাদ হবে।',
      yieldBasisMixed: 'মিশ্র ভিত্তি: কিছু প্যানেল আবহাওয়া-সমন্বিত নয় বা অনুমান করা হয়নি',
      yieldBasisUnavailable: 'এখনো উৎপাদন অনুমান নেই: সৌর বিশ্লেষণ চালান',
      demandLabel: 'চাহিদা:',
      gridExportNotice: 'গ্রিডে উদ্বৃত্ত বিদ্যুৎ সরবরাহ',
      netMeteringCreditNotice: 'নির্ধারিত হারে নেট মিটারিং সমন্বয় সুবিধা',
      hideToggle: 'লুকান',
      configureToggle: 'কনফিগার',
      electricityTariffInputLabel: 'বিদ্যুৎ ট্যারিফ',
      turnkeyCostInputLabel: 'টার্নকি খরচ / কিলোওয়াট',
      basePermittingInputLabel: 'সংযোগ ও অনুমতি ফি',
      exportCreditInputLabel: 'রপ্তানি ক্রেডিট হার (% অফ ট্যারিফ)',
      gridEmissionInputLabel: 'গ্রিড নির্গমন গুণক (kg CO2/kWh)',
      flatTariffDesc: 'ফ্ল্যাট ট্যারিফ মডেল (পরিবর্তনযোগ্য)',
      slabTariffDesc: 'বিইআরসি ধাপভিত্তিক দর, জুন ২০২৬ বিল, ৫% ভ্যাটসহ। একটি দর লিখলে সেটিই সব ইউনিটে ধরা হবে।',
      benchmarkDesc: 'আঞ্চলিক খরচের বেঞ্চমার্ক',
      interconnectionFeeDesc: 'নির্দিষ্ট ইন্টারকানেকশন ও মিটারিং ব্যয়',
      exportPolicyDesc: 'নেট মিটারিং রোলওভার নীতিমালা',
      emissionFactorDesc: 'যাচাইকৃত জাতীয় গ্রিড নির্গমন গুণক',
      assumptionsDisclosureTitle: 'আর্থিক হিসাবের ভিত্তি ও সীমাবদ্ধতা (প্রকৌশল প্রকাশনা):',
      flatTariffDisclosure: 'ফ্ল্যাট ট্যারিফ মডেল: হিসাবগুলো একক-রেট ফ্ল্যাট ট্যারিফে করা হয়েছে। ধাপে ধাপে পরিবর্তিত স্ল্যাবভিত্তিক বিলিং সিমুলেট করা হয়নি।',
      simplifiedPaybackDisclosure: 'বিনিয়োগ ফেরতের সরল হিসাব: অর্থায়নের সুদ, বাৎসরিক প্যানেল অবক্ষয় (~০.৫%/বছর) বা ১০-১২ বছরে ইনভার্টার পরিবর্তনের খরচ এতে অন্তর্ভুক্ত নয়।',
      simulationEstimateDisclosure: 'সিমুলেশন প্রাক্কলন: আর্থিক হিসাবগুলো আনুমানিক এবং নিশ্চিত আর্থিক রিটার্ন নির্দেশ করে না।',
      sourcePrefix: 'তথ্যসূত্র:',
      engineeringAssumptionsTitle: 'হিসাবের ভিত্তি ও প্রকৌশলীয় শর্তাবলী',
      engineeringAssumptionsText: 'নাসা পাওয়ার-এর মাসিক সূর্যালোক (নাসা উপাত্ত না থাকলে চিহ্নিত পরিষ্কার-আকাশ অনুমান), ছায়া, কাচের কোণ ও মডিউলের তাপমাত্রাজনিত ক্ষতি এবং ১৪% সিস্টেম ক্ষতি, প্রযোজ্য গ্রিড ট্যারিফ ও টার্নকি খরচের ভিত্তিতে হিসাব করা হয়েছে। উৎপাদিত সৌরবিদ্যুৎ সরাসরি বিদ্যুৎ বিল কমায়।',
      emptyTitle: 'অর্থনৈতিক হিসাব অপেক্ষমাণ',
      emptyDesc: 'টার্নকি স্থাপন ব্যয়, বার্ষিক সাশ্রয় এবং বিনিয়োগ ফেরতের সময় হিসাব করতে ছাদে প্যানেল স্থাপন করুন।',
      outdatedTitle: 'প্রাক্কলন নবায়ন প্রয়োজন',
      outdatedDesc: 'ছাদের প্যানেল বিন্যাস বা আর্থিক সেটিংসে পরিবর্তন হয়েছে। হিসাব নবায়ন করতে অপ্টিমাইজেশন পুনরায় চালান।',
      atTariffSubtext: 'ট্যারিফ মূল্যে',
      years: 'বছর',
      demandCoverage: 'চাহিদা পূরণ',
      gridExportLabel: 'বার্ষিক গ্রিড রপ্তানি',
      netMeteringCreditLabel: 'নেট মিটারিং ক্রেডিট',
      wholesaleRateLabel: 'পাইকারি রেট',
      hideConfig: 'লুকান',
      showConfig: 'পরিবর্তন',
      basePermitFee: 'অনুমোদন ও গ্রিড সংযোগ ফি',
      exportCreditRate: 'রপ্তানি ক্রেডিট বাইব্যাক রেট (খুচরা মূল্যের %)',
      gridEmissionFactor: 'গ্রিড নির্গমন গুণক (কেজি CO₂/kWh)',
      disclosuresTitle: 'প্রকৌশল ও আর্থিক প্রকাশনা',
      paybackDisclosure: 'সহজ বিনিয়োগ ফেরত = মোট সিস্টেম ব্যয় ÷ প্রথম বছরের বার্ষিক বিদ্যুৎ সাশ্রয়। প্যানেলের ক্ষমতা হ্রাস (সাধারণত ০.৫%/বছর) বা ঋণের সুদ অন্তর্ভুক্ত নয়।',
    },
    recommendation: {
      emptyTitle: 'এখনও কোনো সৌর পরিকল্পনা তৈরি করা হয়নি',
      emptyDesc: 'রূফরে কেন এই কনফিগারেশন প্রস্তাব করছে তা দেখতে ছাদ বিশ্লেষণ করে সোলার লেআউট তৈরি করুন।',
      goToPlanner: 'সোলার প্ল্যানারে যান',
      outdatedTitle: 'যৌক্তিকতা আগের লেআউটের হিসাব দেখাচ্ছে',
      outdatedDesc: 'অপ্টিমাইজেশন সেটিংস বা ভবনের মাপ পরিবর্তন করা হয়েছে। প্রযুক্তিগত ব্যাখ্যা আপডেট করতে প্ল্যানারে পুনরায় লেআউট তৈরি করুন।',
      systemRecommendationTitle: 'প্রকৌশলগত সুপারিশ ও যৌক্তিকতা',
      keySelectionFactors: 'প্রধান নির্বাচনীয় বিষয়সমূহ',
      spatialExclusionsTitle: 'স্থানিক বাধা ও ছায়া বিশ্লেষণ',
      installationComplianceTitle: 'স্থাপনের স্পেসিফিকেশন ও প্রকৌশলগত সম্মতি',
      noPlanTitle: 'এখনও কোনো পরিকল্পনা তৈরি হয়নি',
      noPlanDesc: 'প্রকৌশলগত যুক্তি দেখতে প্ল্যানার ট্যাবে অপ্টিমাইজেশন চালান অথবা ম্যানুয়ালি প্যানেল স্থাপন করুন।',
      systemRecommendation: 'সিস্টেম সুপারিশ',
      keyFactors: 'মূল বিবেচ্য বিষয়সমূহ',
      spatialExclusions: 'স্থানিক সীমাবদ্ধতা ও ছায়া বিশ্লেষণ',
      technicalCompliance: 'কারিগরি মান ও পারফরম্যান্স হাইলাইটস',
    },
    aiAdvisor: {
      openReportTitle: 'প্রিন্ট করার রিপোর্ট খুলুন',
      copyResponse: 'উত্তর কপি করুন',
      retryInquiry: 'প্রশ্নটি আবার পাঠান',
      copySourceLink: 'সূত্রের লিংক কপি করুন',
      sendTitle: 'পাঠান (Enter)',
      title: 'এআই সোলার ইঞ্জিনিয়ারিং উপদেষ্টা',
      subtitle: 'পদার্থবিজ্ঞান-ভিত্তিক থ্রি-ডি রে-কাস্টিং এবং স্রেডা/বিপিডিবি নির্দেশিকা আশ্রিত।',
      promptPlaceholder: 'নির্দিষ্ট প্রশ্ন করুন (যেমন: নেট-মিটারিং সীমা, ঢাকার পেব্যাক সময়কাল, ছায়া হ্রাস)...',
      generateEvaluation: 'এআই মূল্যায়ন রিপোর্ট তৈরি করুন',
      generating: 'পেশাদার পরামর্শ তৈরি হচ্ছে...',
      keyNotConfigured: 'সার্ভারে জেমিনাই (Gemini) এআই কী কনফিগার করা নেই।',
      setupGuide: 'aistudio.google.com থেকে বিনামূল্যে এআই কী নিয়ে .env ফাইলে GEMINI_API_KEY যুক্ত করুন।',
      ragCitations: 'যাচাইকৃত রেফারেন্স ও নির্দেশিকা',
      summary: 'নির্বাহী সারাংশ',
      recommendations: 'প্রকৌশলগত সুপারিশ',
      advantages: 'সিস্টেমের মূল সুবিধাসমূহ',
      risks: 'ঝুঁকি ও কারিগরি সীমাবদ্ধতা',
      assumptions: 'অনুমানসমূহ',
      nextSteps: 'পরবর্তী পদক্ষেপ',
      quickPrompt1: 'আমার ছাদের সৌর কার্যক্ষমতা ও পে-ব্যাক বিশ্লেষণ করুন',
      quickPrompt2: 'কাছের টাওয়ার বা বাধার ছায়া কি উৎপাদনে ক্ষতি করবে?',
      quickPrompt3: 'বাংলাদেশের জন্য স্রেডা ২০২৫ নেট-মিটারিং নির্দেশিকা যাচাই করুন',
      quickPrompt4: 'অনুকূল প্যানেল ওরিয়েন্টেশন এবং সুরক্ষা সেটব্যাকের পরামর্শ দিন',
      selectBuildingPrompt: 'একটি ভবন নির্বাচন করুন',
      selectBuildingDesc: 'সোলার বন্ধুর সাথে পরামর্শ করতে প্ল্যানার ট্যাবে একটি ছাদ নির্বাচন করুন।',
      fullReport: 'রিপোর্ট',
      consultationError: 'পরামর্শ ত্রুটি',
      keySetupRequired: 'এআই অ্যাডভাইজার এখনও সেটআপ করা হয়নি',
      keySetupDesc: 'এটি সার্ভারে চলে এবং একটি জেমিনি এপিআই কী লাগে।',
      executiveSummary: 'কার্যনির্বাহী উপদেষ্টা সংশ্লেষণ',
      engineeringRecommendations: 'সুপারিশ',
      keyAdvantages: 'প্রধান সুবিধাসমূহ',
      risksLimitations: 'ঝুঁকি ও সীমাবদ্ধতা',
      citationsGrounding: 'তথ্যসূত্র',
      welcomeTitle: 'আপনার ছাদ নিয়ে প্রশ্ন করুন',
      welcomeDesc: 'প্যানেল, ছায়া, সাশ্রয় ও গ্রিডের নিয়ম নিয়ে সহজ উত্তর।',
      suggestedViability: 'এই ছাদে সোলার বসানো কি লাভজনক?',
      suggestedPlacement: 'প্যানেলগুলো কোথায় বসানো ভালো?',
      suggestedShading: 'আমার ছাদে কীসের ছায়া পড়ছে?',
      suggestedNetMetering: 'এখানে নেট মিটারিং কীভাবে কাজ করে?',
      suggestedUsRegs: 'ক্যালিফোর্নিয়ার NEM 3.0-এ রপ্তানি বিদ্যুতের দাম কীভাবে ধরা হয়?',
      suggestedBdNetMetering: 'স্রেডা ২০২৫ অনুযায়ী আমি কি নেট মিটারিং পাব?',
      suggestedAuRegs: 'এসটিসি প্রণোদনা ও সিইসি-র নিয়ম কী?',
      suggestedUkRegs: 'SEG ও G98/G99 নিয়ম কীভাবে কাজ করে?',
      financialDisclosure: 'আর্থিক স্বচ্ছতা ও সিমুলেশন প্রকাশনা',
      financialDisclosureText: 'হিসাবটি একটি ফ্ল্যাট ট্যারিফ ও বার্ষিক মোটের ভিত্তিতে অনুমান। প্রকৃত সাশ্রয় নির্ভর করে আপনি কখন বিদ্যুৎ ব্যবহার করেন এবং বিদ্যুৎ কোম্পানির রেটের ওপর।',
      annualEnergyCoverage: 'বার্ষিক চাহিদার যতটা পূরণ',
      chatInputPlaceholder: 'আপনার ছাদ নিয়ে জিজ্ঞাসা করুন…',
      analyzing: 'আপনার ছাদের তথ্য পড়া হচ্ছে…',
      newChat: 'নতুন চ্যাট',
      clearChat: 'চ্যাট মুছুন',
      clearConfirm: 'নতুন করে শুরু করবেন? এই চ্যাট মুছে যাবে।',
      copy: 'কপি',
      copied: 'কপি হয়েছে!',
      retry: 'আবার চেষ্টা করুন',
      scrollToBottom: 'সর্বশেষ',
      activeBuildingBadge: 'সক্রিয় সিমুলেশন ডেটা সিঙ্ক করা',
      inquiryLocationBadge: 'অনুসন্ধানকৃত এলাকা',
      followUpBd1: 'নেট মিটারিং ও লোডের সীমা ব্যাখ্যা করুন',
      followUpBd2: '২০ বছরের সাশ্রয় দেখান',
      followUpBd3: 'বিপিডিবি কোন মিটার চায়?',
      followUpUs1: 'NEM 3.0 এক্সপোর্ট ক্রেডিট ব্যাখ্যা করুন',
      followUpUs2: '২০ বছরের সাশ্রয় দেখান',
      followUpUs3: 'টাইটেল ২৪ কী চায়?',
      followUpGeneral1: 'ছায়ার কারণে কতটা বিদ্যুৎ কমে?',
      followUpGeneral2: '২০ বছরের সাশ্রয় দেখান',
      followUpGeneral3: 'ছাদে কতটা ফাঁকা জায়গা রাখতে হয়?',
      panels: 'প্যানেল',
      sun: 'সূর্যরশ্মি',
      notAnalyzed: 'বিশ্লেষণ করা হয়নি',
      annualCoverage: 'বার্ষিক চাহিদা পূরণ',
      startNewChat: 'নতুন চ্যাট',
      groundedNotice: 'সংখ্যাগুলো আসে আপনার ছাদের থ্রি-ডি সিমুলেশন থেকে। এআই শুধু সেগুলো ব্যাখ্যা করে।',
      locationQuestions: 'এভাবে প্রশ্ন করতে পারেন',
      advantagesRisksTitle: 'সুবিধা ও ঝুঁকি',
      advantagesTitle: 'সুবিধা',
      risksTitle: 'ঝুঁকি',
      financialPerformanceTitle: 'খরচ ও সাশ্রয়',
      totalCapitalCost: 'স্থাপন খরচ',
      annualBillSavings: 'বছরে সাশ্রয়',
      estimatedPayback: 'খরচ উঠে আসবে',
      twentyYearNetBenefit: '২০ বছরে নিট সাশ্রয়',
      projectRoi: 'বিনিয়োগের রিটার্ন',
      cancel: 'বাতিল',
      dismiss: 'বন্ধ করুন',
      otherPlace: 'আপনার প্রশ্নে {asked}-এর উল্লেখ আছে। এই পরিকল্পনাটি {current}-এর জন্য।',
      statSystem: 'সিস্টেম',
      statSun: 'সূর্যালোক',
      statCost: 'খরচ',
      statCoverage: 'চাহিদা পূরণ',
      yearsValue: '{n} বছর',
      appliedTariff: 'ব্যবহৃত ট্যারিফ',
      nextAndAssumptions: 'পরবর্তী পদক্ষেপ ও অনুমান',
      openSource: 'সূত্র খুলুন',
      composerHint: 'পাঠাতে Enter, নতুন লাইনে Shift+Enter',
      keyStepGet: 'বিনামূল্যে কী নিন:',
      keyStepAdd: '.env ফাইলে যোগ করুন:',
      keyStepRestart: 'RoofRay আবার চালু করুন',
    },
    colony: {
      locale: 'bn-BD',
      house: 'বাড়ি {n}',
      buildings: 'ভবন',
      houses: 'বাড়ি',
      buildingNames: {
        'bldg-1': 'ওকরিজ বিজনেস সেন্টার',
        'bldg-2': 'মেরিডিয়ান কমার্শিয়াল টাওয়ার',
        'bldg-3': 'এপেক্স লফটস ও রেসিডেন্সেস',
        'bldg-4': 'সোলারিস ইনোভেশন হাব',
        'bldg-5': 'সিভিক আর্কাইভ ও লাইব্রেরি',
        'bldg-6': 'দ্য ফাউন্ড্রি আরবান কন্ডোস',
        'bldg-7': 'কাইট রিজ ক্লিনিক',
        'bldg-8': 'মেডোভিউ টাউনহোমস',
      },
      roof: 'ছাদ',
      roofs: { flat: 'সমতল', gable: 'দোচালা', hip: 'চৌচালা', cross: 'এল আকৃতির দোচালা', gambrel: 'গোলাঘর ধাঁচের', shed: 'একচালা' },
      east: 'পূর্ব',
      west: 'পশ্চিম',
    },
    listen: {
      play: 'শুনুন',
      stop: 'থামান',
      taka: 'টাকা',
      dollars: 'ডলার',
      summary: 'আপনার {kw} কিলোওয়াট সোলার সিস্টেমের খরচ {cost}। এটি মাসে {saving} সাশ্রয় করবে, আর {years} বছরে খরচ উঠে আসবে।',
      summaryNoPayback: 'আপনার {kw} কিলোওয়াট সোলার সিস্টেমের খরচ {cost}। এটি মাসে {saving} সাশ্রয় করবে।',
    },
    sizes: {
      title: 'আকার তুলনা',
      small: 'ছোট',
      medium: 'আমার ব্যবহারমতো',
      full: 'পুরো ছাদ',
      use: 'এটি নিন',
      current: 'চালু আছে',
      perMonth: 'মাসে {amount}',
    },
    quote: {
      title: 'কোটেশন শিট',
      intro: 'ইনস্টলারের জন্য: হিসাবের পেছনের যন্ত্রাংশ ও দাম। এটি চূড়ান্ত কোটেশন নয়।',
      item: 'যন্ত্রাংশ',
      qty: 'পরিমাণ',
      unit: 'একক দাম',
      amount: 'মোট',
      panels: 'সোলার প্যানেল, {watt} ওয়াট',
      inverter: 'ইনভার্টার, kW',
      mounting: 'মাউন্টিং ও সুরক্ষা, kW',
      installation: 'স্থাপন ও নেট মিটার',
      total: 'সর্বমোট',
      pricesNote: 'ঢাকার সরবরাহকারীদের মাঝামাঝি দাম, সেপ্টেম্বর ২০২৬। কোটেশন দেওয়ার আগে এখনকার দাম মিলিয়ে নিন।',
      typedNote: 'আপনার লেখা দাম থেকে: প্রতি kW {perKw}, সঙ্গে {base}।',
      finance: 'টাকা পরিশোধ',
      loanLine: '{principal} ঋণ, বছরে {rate}% সুদে {years} বছরে',
      loanPayment: 'মাসিক কিস্তি',
      loanSavings: 'মাসে বিলে সাশ্রয়',
      loanNet: 'মাসে হাতে থাকে',
      backup: 'লোডশেডিংয়ে ব্যাকআপ',
      backupLine: '{battery} kWh ব্যাটারি, {load} ওয়াট জরুরি লোড: প্রায় {hours} ঘণ্টা',
      backupNote: 'হাইব্রিড ইনভার্টার ও ব্যাটারি ওপরের মোটে ধরা নেই।',
      shareLink: 'প্ল্যানের লিংক কপি',
      shareCopied: 'লিংক কপি হয়েছে',
      whatsapp: 'হোয়াটসঅ্যাপ',
      waSummary: '☀️ RoofRay সোলার পরিকল্পনা: {building}, {city}\n{kw} kW, {panels}টি প্যানেল\nখরচ {cost}\nমাসে সাশ্রয় {saving}\nখরচ উঠবে {years} বছরে',
    },
    report: {
      title: 'সোলার রিপোর্ট',
      print: 'প্রিন্ট / PDF সংরক্ষণ',
      copy: 'তথ্য কপি',
      copied: 'কপি হয়েছে',
      close: 'রিপোর্ট বন্ধ করুন',
      heading: 'ছাদে সোলারের প্রাথমিক হিসাব',
      gain: 'সোলারে ২০ বছরে প্রায় {net} বাঁচতে পারে',
      gainNote: 'বসানো, রক্ষণাবেক্ষণ ও নতুন ইনভার্টারের খরচ বাদ দিয়ে।',
      loss: 'এই দামে ২০ বছরে সাশ্রয়ের চেয়ে খরচ প্রায় {net} বেশি',
      lossNote: 'কম দর বা প্যানেলের ভিন্ন সংখ্যায় হিসাব বদলাতে পারে।',
      noPlan: 'এখনো প্যানেল বসানো হয়নি। আগে পরিকল্পনা করুন, তারপর রিপোর্ট খুলুন।',
      noYield: 'কিছু প্যানেলের উৎপাদনের হিসাব নেই। ছাদ আবার যাচাই করে রিপোর্ট খুলুন।',
      noPrice: 'বিদ্যুতের দাম ও বসানোর খরচ লিখুন, তারপর রিপোর্ট খুলুন।',
      outdated: 'পরিকল্পনার পরে সেটিংস বদলেছে। প্রিন্টের আগে পরিকল্পনা হালনাগাদ করুন।',
      weatherLoading: 'আবহাওয়ার তথ্য এখনো আসছে। প্রিন্টের আগে একটু অপেক্ষা করুন।',
      clearSky: 'আবহাওয়ার তথ্য পাওয়া যায়নি, তাই আসল সাশ্রয় কম হতে পারে।',
      bill: 'আপনার মাসিক বিল',
      billNow: 'এখন',
      billSolar: 'সোলার থাকলে',
      billSave: 'বাঁচবে',
      nearZero: 'প্রায় {zero}',
      billNote: 'নেট মিটারিং ধরে সারা বছরের গড়। স্থায়ী চার্জ ও ভ্যাট আলাদা।',
      billNoteSlab: 'বিইআরসি ধাপভিত্তিক দর, ভ্যাট ও নেট মিটারিং ধরে বছরের গড়। ডিমান্ড চার্জ আলাদা।',
      exportSlab: '২০৩০ পর্যন্ত ৳১০.৫০/kWh, এরপর {pct}%',
      cost: 'আপনার খরচ',
      install: 'বসানো, একবার',
      upkeep: 'রক্ষণাবেক্ষণ, প্রতি বছর',
      inverter: 'নতুন ইনভার্টার, ১০ম বছর',
      back: 'টাকা কবে উঠবে',
      today: 'আজ',
      years20: '২০ বছর',
      paidBack: '{n} বছর: বসানোর খরচ উঠবে',
      ahead: '{n} নম্বর বছর: সব খরচ বাদে লাভ',
      notBack: 'এই দামে ২০ বছরের মধ্যে উঠবে না।',
      roof: 'আপনার ছাদ',
      keyPanels: 'প্যানেল',
      keyEquipment: 'ছাদে আগে থেকে আছে',
      north: 'উ',
      power: 'আপনার বিদ্যুৎ',
      panels: 'প্যানেল',
      made: 'বছরে ইউনিট (kWh)',
      share: 'সারা বছরের ব্যবহারের অংশ',
      monthly: 'প্রতি মাসের ইউনিট। আপনার ব্যবহার {use}।',
      next: 'এরপর কী করবেন',
      step1: 'বিলের সঙ্গে মেলান: মাসে {use} ইউনিট, প্রতি ইউনিট {tariff}।',
      step2: 'দুজন ইনস্টলারের কাছ থেকে লিখিত দাম নিন।',
      step3: 'ছাদের ভার বহন, ওয়ারেন্টি ও নেট মিটারিং নিয়ে জিজ্ঞাসা করুন।',
      installer: 'ইনস্টলারের জন্য',
      system: 'সিস্টেম',
      panelSize: 'প্যানেলের মাপ',
      position: 'অবস্থান',
      facing: '{direction}মুখী, {tilt}° হেলানো',
      south: 'দক্ষিণ',
      northward: 'উত্তর',
      shade: 'ছায়ায় ক্ষতি',
      roofSize: 'ছাদ',
      surplus: 'বাড়তি বিদ্যুৎ',
      ofPrice: 'দামের {pct}%',
      gaps: 'ফাঁকা জায়গা',
      gapsValue: 'কিনারা {edge} m, অন্য জিনিস {gap} m',
      perKw: 'ফলন',
      losses: 'সিস্টেম লস',
      ageing: 'প্যানেলের ক্ষয়',
      aYear: 'বছরে {n}%',
      method: 'পদ্ধতি',
      methodWeather: 'NASA আবহাওয়া, ৩ডি ছায়া',
      methodClear: 'পরিষ্কার আকাশ, ৩ডি ছায়া',
      foot: 'নমুনা ৩ডি ভবনের আনুমানিক হিসাব, দরপত্র নয়। আবহাওয়া, ছায়া ও দামে হিসাব বদলাতে পারে।',
      checkedBy: 'ছাদ দেখেছেন',
      signature: 'স্বাক্ষর',
      date: 'তারিখ',
    },
    demoTour: {
      closeBanner: 'ট্যুর ব্যানার বন্ধ করুন',
      status1: 'লক্ষ্য ভবন সক্রিয়: {building}...',
      status2: '{building}-এর জন্য সূর্যের দৈনিক গতিপথ ও ছায়া সিমুলেশন চলছে...',
      status4: 'মাসিক {kwh} কিলোওয়াট-ঘণ্টা চাহিদা ও ৪০০ ওয়াটের প্যানেল নির্ধারণ করা হচ্ছে...',
      title: 'রূফরে ডেমো',
      next: 'পরবর্তী ধাপ',
      previous: 'পূর্ববর্তী ধাপ',
      finish: 'ট্যুর সম্পন্ন',
      exit: 'ট্যুর বন্ধ করুন',
      stepOf: 'ধাপ',
      step1: '৩ডি দৃশ্যে সক্রিয় ভবন নির্বাচন করা হয়েছে।',
      step2: 'সূর্যের দৈনিক গতিপথ ও ছায়া সিমুলেশন চলছে।',
      step3: 'ছাদের কোন অংশে ছায়া পড়ে তা দেখা হচ্ছে।',
      step4: 'মাসিক বিদ্যুতের চাহিদা ও প্যানেল স্পেসিফিকেশন নির্ধারণ।',
      step5: 'এই বিদ্যুৎ ব্যবহার মেটাতে প্যানেল বসানো হচ্ছে।',
      step6: 'সম্পন্ন। আনুমানিক সাশ্রয় ও খরচ ওঠার সময় দেখুন।',
      step: 'ধাপ',
    },
    panelYield: {
      title: 'প্যানেল উৎপাদনের রঙ',
      on: 'চালু',
      off: 'বন্ধ',
      ofBestPanel: 'সেরা প্যানেলের তুলনায় বার্ষিক উৎপাদন',
      switchPanels: 'প্যানেল উৎপাদন',
      switchRoof: 'ছাদের রোদ',
      bestPanel: 'সেরা প্যানেল',
      hint: 'kWh, ছায়াজনিত ক্ষতি ও সাশ্রয় দেখতে প্যানেলের ওপর কার্সর রাখুন।',
      cardTitle: 'প্যানেল উৎপাদন',
      energy: 'শক্তি',
      shadingLoss: 'ছায়াজনিত ক্ষতি',
      savingsShare: 'সাশ্রয়ের অংশ',
      dayOfYear: 'বছরের দিন',
      timeOfDay: 'দিনের সময়',
      total: 'মোট',
      dateSweepHint: 'তারিখ পরিবর্তন করে সূর্যের পথ ও ছাদের ছায়া দেখতে টানুন',
      ghostInvalid: 'এখানে বসানো যাবে না',
      ghostLowExposure: 'সতর্কতা: কম রোদ',
      ghostPortrait: 'লম্বালম্বি',
      ghostLandscape: 'আড়াআড়ি',
      ghostAnnualExposure: 'বার্ষিক রোদ:',
      ghostAnnualYield: 'বার্ষিক উৎপাদন:',
      ghostSunlightNow: 'এখন রোদ:',
      ghostTapToPlace: 'বসাতে ট্যাপ করুন',
      ghostClickToPlace: 'বসাতে ক্লিক করুন • Q / E ঘোরান',
      ghostBlocked: 'এই জায়গায় প্যানেল বসানো যাবে না।',
      ghostSetbackRule: 'ছাদের কিনারা থেকে প্যানেল ≥ 0.8m দূরে রাখুন।',
      ghostSlopeRule: 'প্যানেলটি এক ঢালেই রাখুন, ছাদের মাথা ও কিনারা থেকে সরিয়ে।',
      ghostObstacleRule: 'বাধা থেকে ≥ 0.5m দূরত্ব রাখুন।',
      ghostOverlapRule: 'আগে বসানো প্যানেলের ওপর পড়ছে।',
    },
    heatmapLegend: {
      livePass: 'লাইভ ছায়া বিশ্লেষণ',
      annualExposure: 'বার্ষিক সৌর রোদ প্রাপ্তি',
      monthlyInsolation: 'সৌর বিকিরণ',
      instantRaycast: 'তাত্ক্ষণিক রে-কাস্ট',
      clearSkyEstimate: 'পরিষ্কার আকাশ অনুমান',
      litBySun: 'সূর্যালোকিত',
      inShadow: 'ছায়াযুক্ত',
      rooftopObstacle: 'ছাদের প্রতিবন্ধকতা',
      unobstructed: 'ছায়াহীন',
      occluded: 'আচ্ছাদিত',
      blocked: 'বাধাগ্রস্ত',
      monthlyAvg: 'মাসিক গড়:',
      runAnalysisPrompt: 'বিশ্লেষণ চালান',
      shadedLow: 'ছায়াযুক্ত (কম)',
      moderate: 'মাঝারি',
      peakSun: 'সর্বোচ্চ রোদ',
      annualAvg: 'বার্ষিক গড়:',
      excellentExposure: 'চমৎকার রোদ প্রাপ্তি',
      goodExposure: 'ভালো রোদ প্রাপ্তি',
      poorExposure: 'দুর্বল / ছায়াযুক্ত',
      liveShadingPass: 'লাইভ শ্যাডো বিশ্লেষণ',
      insolation: 'সৌর বিকিরণ',
      runAnalysis: 'বিশ্লেষণ চালান',
      annualAverage: 'বার্ষিক গড়',
      poorShaded: 'ছায়াযুক্ত (< ৬০%)',
      obstacleZone: 'বাধা এলাকা',
      recommendedZone: 'সুপারিশকৃত এলাকা',
    },
    viewportControls: {
      simulationDate: 'সক্রিয় সিমুলেশনের তারিখ',
      toggleHeatmapMode: 'হিটম্যাপ মোড পাল্টান',
      toggleHeatmap: 'হিটম্যাপ চালু বা বন্ধ করুন',
      hideHeatmapTitle: 'ছাদের সৌর হিটম্যাপ লুকান',
      showHeatmapTitle: 'ছাদের সৌর হিটম্যাপ দেখান',
      toggleShadows: 'ছায়া চালু বা বন্ধ করুন',
      hideShadowsTitle: 'ছায়া লুকান',
      showShadowsTitle: 'ছায়া দেখান',
      toggleSunPath: 'সূর্যের পথ চালু বা বন্ধ করুন',
      hideSunPathTitle: 'থ্রি-ডি সূর্যের পথ লুকান',
      showSunPathTitle: 'থ্রি-ডি সূর্যের পথ দেখান',
      toggleCompass: 'কম্পাস চালু বা বন্ধ করুন',
      hideCompassTitle: 'কম্পাস লুকান',
      showCompassTitle: 'কম্পাস দেখান',
      elevationTitle: 'দিগন্তের উপরে সূর্যের উন্নতি কোণ',
      azimuthTitle: 'উত্তর দিক থেকে সূর্যের অ্যাজিমুথ কোণ',
      noaaSunModel: 'সূর্যের অবস্থান',
      elevLabel: 'উন্নতি:',
      azLabel: 'অ্যাজিমুথ:',
      jumpSunrise: 'সূর্যোদয়ে যান',
      jumpNoon: 'সৌর দুপুরে যান',
      jumpSunset: 'সূর্যাস্তে যান',
      risePrefix: 'উদয়',
      noonPrefix: 'দুপুর',
      setPrefix: 'অস্ত',
      liveShadingLabel: 'লাইভ ছায়া',
      annualLabel: 'বার্ষিক',
      heatmapLabel: 'হিটম্যাপ',
      shadowsLabel: 'ছায়া',
      sunPathLabel: 'সূর্যের পথ',
      compassLabel: 'কম্পাস',
      compassPoints: ['উ', 'পূ', 'দ', 'প'],
      playDayTitle: '২৪ ঘণ্টার সূর্য চক্র দেখুন',
      pauseDayTitle: 'সূর্য চক্র থামান',
      playYearTitle: '৩৬৫ দিনের বার্ষিক অয়নান্ত চক্র চালান',
      pauseYearTitle: 'বার্ষিক চক্র থামান',
      speedPrefix: 'গতি:',
      pause: 'থামান',
      playDay: 'দিন সিমুলেশন',
      playYear: 'বছর সিমুলেশন',
      settings: 'ভিউ সেটিংস',
      elev: 'উন্নতি',
      az: 'দিগংশ',
      rise: 'সূর্যোদয়',
      noon: 'দ্বিপ্রহর',
      set: 'সূর্যাস্ত',
      liveShading: 'সরাসরি ছায়া',
      annual: 'বার্ষিক',
      heatmap: 'হিটম্যাপ',
      shadows: 'ছায়া',
      sunPath: 'সূর্যের গতিপথ',
      compass: 'কম্পাস',
    },
    tour: {
      inviteTitle: 'প্রথম ছাদের পরিকল্পনা করুন',
      inviteBody: 'ধাপে ধাপে গাইড। শুরুতে সহজ বা উন্নত ভিউ বেছে নিন।',
      inviteStart: 'গাইড শুরু করুন',
      inviteSkip: 'বাদ দিন',
      previous: 'আগের',
      next: 'পরের',
      skip: 'গাইড বাদ দিন',
      close: 'বন্ধ করুন',
      finish: 'শেষ করুন',
      progress: 'ধাপ {current} / {total}',
      replay: 'ধাপে ধাপে গাইড',
      manualReplay: 'ম্যানুয়াল স্টুডিও পরিচিতি',
      pricesReplay: 'দাম ও হারের গাইড',
      retry: 'আবার চেষ্টা করুন',
      waiting: {
        roof: 'এগোতে একটি ভবন বেছে নিন।',
        usage: '১০০ থেকে ২৫,০০০ kWh লিখুন, বা একটি প্রিসেট বাছুন।',
        checking: 'ছাদ যাচাই চলছে। শেষ হলে বোতামটি চালু হবে।',
        checkFailed: 'ছাদ যাচাই শেষ করা যায়নি।',
        placing: 'প্যানেল বসানো হচ্ছে…',
        noPanels: 'কোনো প্যানেল বসানো যায়নি। ফিরে গিয়ে অন্য লক্ষ্য বা ভবন বেছে নিন।',
        layout: 'এগোতে চিহ্নিত বোতামটি চাপুন।',
      },
      choices: {
        simple: { label: 'সহজ', hint: 'ভবন, ব্যবহার ও লক্ষ্য। বাকিটা RoofRay করবে।' },
        advanced: { label: 'উন্নত', hint: 'দাম ও হার ঠিক করুন, নিজে হাতে প্যানেলও সরান।' },
        prices: { label: 'দাম ও হার ঠিক করুন', hint: 'বিদ্যুতের দাম, স্থাপনের খরচ ও গ্রিড ক্রেডিট।' },
        skipPrices: { label: 'সরাসরি ম্যানুয়াল স্টুডিও', hint: 'দাম আপাতত যেমন আছে থাকুক।' },
      },
      steps: {
        mode: {
          title: 'কীভাবে পরিকল্পনা করবেন?',
          body: 'শুরু করতে একটি ভিউ বেছে নিন। যেকোনো সময় বদলানো যায়, বিন্যাস একই থাকে।',
        },
        roof: {
          title: 'একটি ভবন বেছে নিন',
          body: 'এই তালিকা থেকে একটি বাছুন। RoofRay এরপর ছাদের রোদ ও ছায়া যাচাই করে।',
        },
        usage: {
          title: 'একটি প্রিসেট বেছে নিন',
          body: 'আপনার সঙ্গে সবচেয়ে মেলে এমনটি বাছুন, বা বিল দেখে মাসিক kWh লিখুন।',
        },
        goal: {
          title: 'আপনার লক্ষ্য বেছে নিন',
          body: 'কতটি প্যানেল বসবে ও কোথায় বসবে, তা এই লক্ষ্য ঠিক করে।',
        },
        design: {
          title: 'বিন্যাস অপ্টিমাইজ করুন',
          body: 'প্যানেল বসাতে এই বোতামটি চাপুন। এরপর ফলাফলসহ অর্থনীতি ট্যাব খুলবে।',
        },
        bill: {
          title: 'আপনার মাসিক বিল',
          body: 'সৌরবিদ্যুতের আগে ও পরে একটি গড় মাস। স্থায়ী চার্জ ও ভ্যাট ধরা হয়নি।',
        },
        results: {
          title: 'কত ফেরত আসে দেখুন',
          body: 'বার্ষিক সাশ্রয়, স্থাপন খরচ, খরচ উঠতে সময় ও ২০ বছরের লাভ। সবগুলোই আনুমানিক।',
        },
        lifetime: {
          title: '২০ বছরের হিসাব',
          body: 'লাল বছরে খরচ উঠছে, সবুজ বছরে লাভ। হিসাবের দামগুলো নিজের মতো বদলানো যায়।',
        },
        tariff: {
          title: 'বিদ্যুতের দাম',
          body: 'প্রতি kWh-এ আপনি যা দেন। বিল দেখে লিখুন; সাশ্রয়ের হিসাব সঙ্গে সঙ্গে বদলায়।',
        },
        cost: {
          title: 'স্থাপনের খরচ',
          body: 'প্রতি kW বসানোর দাম। ইনস্টলারের কোটেশন থাকলে সেটি লিখুন।',
        },
        credit: {
          title: 'গ্রিডে দেওয়া বিদ্যুতের ক্রেডিট',
          body: 'গ্রিডে পাঠানো সৌরবিদ্যুতের জন্য বিদ্যুতের দামের যত অংশ ফেরত পান।',
        },
        place: {
          title: 'প্যানেল বসান ও সরান',
          body: 'বসানোর টুল বেছে ছাদে ক্লিক করুন। সরাতে নির্বাচন টুলে প্যানেল টানুন।',
          touchBody: 'বসানোর টুল বেছে ছাদে ট্যাপ করুন। সরাতে নির্বাচন টুলে প্যানেল টানুন।',
          pendingBody: 'এই টুলগুলো ব্যবহার করতে প্ল্যানারে একটি ভবন বেছে নিন।',
        },
        turn: {
          title: 'প্যানেল ঘোরান',
          body: 'বেশি প্যানেল বসাতে খাড়া বা আড়াআড়ি করুন। Q, E বা T নির্বাচিত প্যানেল ঘোরায়।',
          touchBody: 'প্রতিবন্ধকতার পাশে বেশি বসাতে খাড়া বা আড়াআড়ি করুন।',
          pendingBody: 'এই টুলগুলো ব্যবহার করতে প্ল্যানারে একটি ভবন বেছে নিন।',
        },
        suggest: {
          title: 'পরামর্শ নিন',
          body: 'পরের ভালো খালি জায়গায় একটি প্যানেল যোগ করুন, বা সেরা জায়গাগুলো দেখুন।',
          pendingBody: 'এই টুলগুলো ব্যবহার করতে প্ল্যানারে একটি ভবন বেছে নিন।',
        },
        undo: {
          title: 'নিশ্চিন্তে বদলান',
          body: 'আগের অবস্থায় ফিরুন, আবার করুন বা ছাদ খালি করুন। প্রতিটি পরিবর্তন ফেরানো যায়।',
          pendingBody: 'এই টুলগুলো ব্যবহার করতে প্ল্যানারে একটি ভবন বেছে নিন।',
        },
        output: {
          title: 'ফলাফল পরীক্ষা করুন',
          body: 'প্রতিটি পরিবর্তনে প্যানেল সংখ্যা, ক্ষমতা ও রোদের হিসাব বদলায়। বিদ্যুৎ ও সাশ্রয় দেখুন অর্থনীতি ট্যাবে।',
          pendingBody: 'এই টুলগুলো ব্যবহার করতে প্ল্যানারে একটি ভবন বেছে নিন।',
        },
        review: {
          title: 'এবার হিসাবগুলো ঘুরে দেখুন',
          body: 'অর্থনীতি ট্যাব ঘুরে দেখুন। বিন্যাস বদলাতে যেকোনো সময় এখান থেকে ম্যানুয়াল স্টুডিও খুলুন।',
        },
      },
    },
    saveNotice: {
      blocked: 'আপনার পরিবর্তনগুলো সংরক্ষণ হচ্ছে না: ব্রাউজারের স্টোরেজ ভরে গেছে বা বন্ধ আছে। সর্বশেষ সংরক্ষিত সংস্করণটি অপরিবর্তিত আছে।',
      otherTab: 'এই প্রকল্পটি অন্য একটি ট্যাবে বদলানো হয়েছে। এখানে করা পরিবর্তন সংরক্ষণ হচ্ছে না, তবে ব্যাকআপ হিসেবে রাখা হচ্ছে। চালিয়ে যেতে সর্বশেষ সংস্করণটি খুলুন।',
      rejected: 'RoofRay সংরক্ষিত প্রকল্পটি খুলতে পারেনি।',
      unsupported: 'এই সংরক্ষিত প্রকল্পটি খুলতে RoofRay-এর আরও নতুন সংস্করণ দরকার।',
      partial: 'RoofRay সংরক্ষিত প্রকল্পের কিছু অংশ খুলতে পেরেছে। এক বা একাধিক প্যানেল ফেরত আনা যায়নি।',
      olderSave: 'RoofRay সর্বশেষ সংরক্ষিত প্রকল্পটি খুলতে পারেনি। তার বদলে আগের একটি সংস্করণ খুলেছে।',
      olderPartial: 'RoofRay সর্বশেষ সংরক্ষিত প্রকল্পটি খুলতে পারেনি। আগের একটি সংস্করণ খুলেছে, তবে এক বা একাধিক প্যানেল ফেরত আনা যায়নি।',
      storageUnavailable: 'ব্রাউজারের স্টোরেজ ব্যবহার করা যাচ্ছে না। RoofRay কোনো সংরক্ষিত প্রকল্প আছে কি না দেখতে পারেনি। আবার চেষ্টা করতে পেজটি রিলোড করুন।',
      loadLatest: 'সর্বশেষ সংস্করণ খুলুন',
      dismiss: 'বন্ধ করুন',
    },
    savedPlans: {
      title: 'সংরক্ষিত পরিকল্পনা',
      panels: '{n}টি প্যানেল',
      failed: 'পরিকল্পনাটি খোলা যায়নি।',
    },
    buildingSwitch: {
      title: 'অন্য ভবনে যাবেন?',
      description: 'আপনার বিন্যাস সংরক্ষণ করা থাকবে। ফিরে এলে আবার পাবেন।',
      saveAndSwitch: 'সংরক্ষণ করে বদলান',
      stayHere: 'এখানেই থাকুন',
      saveFailed: 'এই পরিবর্তনের জন্য প্যানেল বিন্যাসটি সংরক্ষণ করা যায়নি। বিন্যাসটি এখানেই খোলা আছে।',
    },
    common: {
      perYear: '/বছর',
      kwhPerYear: 'কিলোওয়াট-ঘণ্টা/বছর',
      loading: 'লোড হচ্ছে...',
      error: 'ত্রুটি',
      success: 'সফল',
      meters: 'মিটার',
      sqMeters: 'বর্গমিটার',
      sqFeet: 'বর্গফুট',
      years: 'বছর',
      kwh: 'কিলোওয়াট-ঘণ্টা',
      kw: 'কিলোওয়াট',
      tonnesCO2: 'টন CO₂/বছর',
    },
  },
};
