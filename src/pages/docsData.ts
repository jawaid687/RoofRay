export interface DocsData {
  hero: {
    badge: string;
    techBadge: string;
    title: string;
    description: string;
    inspectLive: string;
    viewArch: string;
    investorPresentation: string;
  };
  liveSystem: {
    title: string;
    subtitle: string;
    serviceStatus: string;
    operational: string;
    statelessEdge: string;
    uptime: string;
    aiModel: string;
    apiKeySecured: string;
    apiKeySupported: string;
    testIntegrity: string;
    passingTests: string;
    subSuitesVerified: string;
    serverLimits: string;
    rateLimit: string;
    dailyQuota: string;
    snapshotTitle: string;
    hostLabel: string;
    platformBuildLabel: string;
    platformBuildVal: string;
    sim3dLabel: string;
    sim3dVal: string;
    astroMathLabel: string;
    astroMathVal: string;
    raycastGridLabel: string;
    raycastGridVal: string;
    ragEngineLabel: string;
    ragEngineVal: string;
    edgeDeployLabel: string;
    edgeDeployVal: string;
  };
  sectionA: {
    title: string;
    subtitle: string;
    executiveSummaryLead: string;
    executiveSummaryBody: string;
    problemTitle: string;
    problemPoints: Array<{ bold: string; text: string }>;
    solutionTitle: string;
    solutionPoints: Array<{ bold: string; text: string }>;
    personasTitle: string;
    personasHeaders: [string, string, string];
    personasRows: Array<{ role: string; pain: string; value: string }>;
    matrixTitle: string;
    matrixHeaders: [string, string, string, string, string];
    matrixRows: Array<{ dim: string; trad2d: string; heavyCad: string; genericAi: string; roofray: string }>;
  };
  sectionB: {
    title: string;
    subtitle: string;
    macroTitle: string;
    macroP1: string;
    macroP2: string;
    streamsTitle: string;
    streams: Array<{ title: string; badge: string; desc: string }>;
    financialTitle: string;
    disclosureTitle: string;
    disclosureText: string;
    tableHeaders: [string, string, string, string];
    tableRows: Array<{ metric: string; y1: string; y2: string; y3: string }>;
  };
  sectionC: {
    title: string;
    subtitle: string;
    topologyTitle: string;
    topologySub: string;
    clientLayerTitle: string;
    clientLayerSub: string;
    clientBlocks: Array<{ title: string; desc: string }>;
    httpArrow: string;
    edgeLayerTitle: string;
    edgeLayerSub: string;
    edgeBlocks: Array<{ title: string; desc: string }>;
    apiArrow: string;
    serverLayerTitle: string;
    serverLayerSub: string;
    serverBlocks: Array<{ title: string; desc: string }>;
    cloudflareTitle: string;
    cloudflareIntro: string;
    cloudflareCards: Array<{ title: string; desc: string }>;
    endpointsTitle: string;
    endpointsHeaders: [string, string, string, string];
    endpointsRows: Array<{ method: string; path: string; purpose: string; response: string; security: string }>;
    techStackTitle: string;
    techStackItems: Array<{ name: string; desc: string }>;
  };
  sectionD: {
    title: string;
    subtitle: string;
    philosophyTitle: string;
    philosophyBody: string;
    philosophyQuote: string;
    ruleBox: string;
    physicsCoreTitle: string;
    physicsPoints: string[];
    aiAdvisorTitle: string;
    aiPoints: string[];
    bm25Title: string;
    bm25Intro: string;
    bm25Expl: string;
    schemaTitle: string;
  };
  sectionE: {
    title: string;
    subtitle: string;
    subsystems: Array<{ title: string; desc: string; detail?: string; list?: string[] }>;
    decarbTitle: string;
    decarbIntro: string;
    decarbBdTitle: string;
    decarbBdVal: string;
    decarbGlobalTitle: string;
    decarbGlobalVal: string;
  };
  sectionF: {
    title: string;
    subtitle: string;
    tableHeaders: [string, string, string, string];
    sources: Array<{ domain: string; authority: string; param: string; linkText: string; url: string }>;
  };
  sectionG: {
    title: string;
    subtitle: string;
    cards: Array<{ title: string; desc: string }>;
  };
  sectionH: {
    title: string;
    subtitle: string;
    phases: Array<{ phase: string; title: string; status: string; statusType: 'completed' | 'inProgress' | 'planned'; desc: string }>;
  };
  bottomCta: {
    heading: string;
    subheading: string;
    tourBtn: string;
    studioBtn: string;
  };
  footer: {
    badge: string;
    home: string;
    studio: string;
    copyright: string;
    tagline: string;
  };
}

export const DOCS_DATA_EN: DocsData = {
  hero: {
    badge: 'RoofRay V3.4',
    techBadge: 'Physics-Grounded Renewable CleanTech',
    title: 'RoofRay Live Documentation & Technical Reference',
    description:
      'RoofRay is a production-grade, AI-powered 3D solar rooftop planning and recommendation platform built with React 19, Three.js, TypeScript, and Node.js. It pairs deterministic astronomical raycasting with a grounded BM25 regulatory RAG advisor powered by Google Gemini.',
    inspectLive: 'Inspect Live System',
    viewArch: 'View Architecture',
    investorPresentation: 'Investor Presentation',
  },
  liveSystem: {
    title: 'Live System Information',
    subtitle: 'Real-time runtime diagnostics from the production server and verified deterministic test runners.',
    serviceStatus: 'Service Status',
    operational: 'Operational',
    statelessEdge: 'Stateless Edge Ready',
    uptime: 'Uptime',
    aiModel: 'AI Advisor Model',
    apiKeySecured: 'Secured & Active',
    apiKeySupported: 'Setup Supported',
    testIntegrity: 'Test Integrity',
    passingTests: '461 Passing Tests',
    subSuitesVerified: '12 deterministic sub-suites verified',
    serverLimits: 'Server Limits',
    rateLimit: '30 req/min',
    dailyQuota: '500 req/day per instance quota',
    snapshotTitle: 'Active Production Configuration Snapshot',
    hostLabel: 'Host',
    platformBuildLabel: 'Platform Build:',
    platformBuildVal: 'RoofRay v3.4.0 (React 19 + TypeScript 5.7)',
    sim3dLabel: '3D Simulation:',
    sim3dVal: 'Three.js r174 WebGL + Background Web Worker',
    astroMathLabel: 'Astronomical Math:',
    astroMathVal: 'NOAA ESRL Meeus Solar Position Algorithm (±0.1°)',
    raycastGridLabel: 'Raycast Grid:',
    raycastGridVal: '0.8m × 0.8m rooftop discretization (396 cells)',
    ragEngineLabel: 'RAG Knowledge Engine:',
    ragEngineVal: 'BM25 Lexical Inverted Index (SREDA 2025 + BPDB)',
    edgeDeployLabel: 'Edge Deployment:',
    edgeDeployVal: 'Cloudflare Workers with Static Assets SPA routing',
  },
  sectionA: {
    title: 'A. Product Overview',
    subtitle: 'Mission statement, problem definition, target user personas, and core capabilities.',
    executiveSummaryLead: 'RoofRay',
    executiveSummaryBody:
      'is a browser-native clean energy SaaS platform that democratizes solar engineering audits. It replaces costly, multi-week physical surveying and inaccurate flat satellite tools with a deterministic, physics-grounded 3D digital twin. Property owners, solar EPC contractors, and sustainability directors can plan, simulate, and verify rooftop PV viability in under two minutes.',
    problemTitle: 'The Problem in Urban Solar Planning',
    problemPoints: [
      {
        bold: 'The Urban Shading Penalty:',
        text: 'A 10% unmodeled shadow from an HVAC unit or adjacent high-rise triggers module bypass diodes, slashing string output by 30% to 50%.',
      },
      {
        bold: 'High Pre-Engineering Costs:',
        text: 'Physical site audits cost $500–$2,000 and take 1–2 weeks, causing 82% of prospective adopters to drop out of the sales funnel.',
      },
      {
        bold: 'Regulatory & Tariff Opacity:',
        text: 'Complex net metering limits (SREDA 2025 gazette), slab tariffs, and transformer saturation rules intimidate building owners.',
      },
      {
        bold: 'AI Hallucination Risk:',
        text: 'Treating generative language models as numerical calculators leads to fabricated yields, fake paybacks, and bad investment decisions.',
      },
    ],
    solutionTitle: 'The RoofRay Solution',
    solutionPoints: [
      {
        bold: '0.8m Hardware Raycasting:',
        text: 'Discretizes the rooftop into sub-meter cells, casting live line-of-sight rays to detect geometric shadows in under 0.2ms.',
      },
      {
        bold: 'Sub-2-Minute Turnaround:',
        text: 'Generates automated panel layouts, financial cash flows, and feasibility reports instantly in the browser.',
      },
      {
        bold: 'Grounded Regulatory BM25 RAG:',
        text: 'Directly indexes verified SREDA 2025 guidelines, BPDB tariffs, and NREL standards, attaching verifiable citations.',
      },
      {
        bold: 'Physics Boundary:',
        text: 'Strict decoupling ensures the AI Advisor never invents calculations; deterministic TypeScript physics remains the single source of truth.',
      },
    ],
    personasTitle: 'Target User Personas',
    personasHeaders: ['User Persona', 'Primary Pain Point', 'RoofRay Value Proposition'],
    personasRows: [
      {
        role: 'Commercial & Residential Property Owners',
        pain: 'Skyrocketing electricity bills; fear of shady vendor estimates',
        value: 'Instant 3D digital twin, transparent BDT/USD payback, and load matching',
      },
      {
        role: 'Solar EPC Contractors & Installers',
        pain: 'High CAC (15–22% of project cost), slow 2-week CAD drafting',
        value: 'Instant preliminary 3D raycast audit, automated layout, and white-label export',
      },
      {
        role: 'Factory & Corporate Sustainability Managers',
        pain: 'Compliance with ESG targets and green banking loan approvals',
        value: 'Verifiable CO2 abatement reports with official DoE Bangladesh & IEA factors',
      },
      {
        role: 'Urban Energy Planners & Regulators',
        pain: 'Assessing neighborhood grid export load and substation limits',
        value: 'Batch rooftop archetype analysis and SREDA 80% transformer compliance checks',
      },
    ],
    matrixTitle: 'Product Differentiation Matrix',
    matrixHeaders: [
      'Feature Dimension',
      'Traditional 2D Calculators',
      'Heavy Desktop CAD (PVsyst)',
      'Generic AI Chatbots',
      'RoofRay Platform',
    ],
    matrixRows: [
      {
        dim: 'Spatial Modeling',
        trad2d: 'Flat 2D aerial imagery',
        heavyCad: 'Complex manual 3D drafting',
        genericAi: 'None (text only)',
        roofray: 'Interactive WebGL 3D Twin',
      },
      {
        dim: 'Shadow Raycasting',
        trad2d: 'Zero shadow modeling',
        heavyCad: 'Slow CPU raytracing',
        genericAi: 'Zero (hallucinated)',
        roofray: '0.8m Grid Line-of-Sight (<0.2ms)',
      },
      {
        dim: 'Turnaround Speed',
        trad2d: '< 1 minute (inaccurate)',
        heavyCad: '1 to 2 weeks',
        genericAi: 'Seconds (unverified)',
        roofray: '< 2 minutes (physics-grade)',
      },
      {
        dim: 'Regulatory RAG',
        trad2d: 'None',
        heavyCad: 'Manual lookup',
        genericAi: 'High hallucination risk',
        roofray: 'BM25 Grounded (SREDA 2025)',
      },
      {
        dim: 'Multi-Currency',
        trad2d: 'USD/EUR only',
        heavyCad: 'Generic spreadsheet',
        genericAi: 'Unreliable math',
        roofray: 'Native USD ($) & BDT (৳) Slabs',
      },
    ],
  },
  sectionB: {
    title: 'B. Investor Pitch & Business Viability',
    subtitle: 'Market opportunity, business model archetypes, unit economics hypotheses, and commercialization path.',
    macroTitle: 'The Global & Regional Solar Macro Opportunity',
    macroP1:
      'The global rooftop solar PV market is expanding rapidly from $110 Billion in 2024 to over $280 Billion by 2032 (CAGR ~12.5%). Across South Asia and emerging sunbelts, rising fossil fuel electricity tariffs, industrial export requirements (EU Carbon Border Adjustment Mechanism), and proactive government policies (such as Bangladesh\'s SREDA 2025 Net Metering Gazette) are driving an unprecedented wave of distributed rooftop installations.',
    macroP2:
      'However, customer acquisition cost (CAC) consumes 15% to 22% of total capital expenditure for installers. By slashing pre-engineering turnaround from 2 weeks to under 2 minutes, RoofRay fundamentally changes the conversion funnel economics.',
    streamsTitle: 'Four Complementary Monetization Streams',
    streams: [
      {
        title: 'Stream 1: Solar EPC & Installer Pro SaaS',
        badge: 'B2B SaaS',
        desc: 'Tiered monthly subscriptions for commercial solar contractors ($49/mo Starter, $149/mo Growth, $399/mo Enterprise). Unlocks unlimited 3D simulations, white-label client PDF feasibility proposals, and API access.',
      },
      {
        title: 'Stream 2: Commercial & Industrial (C&I) Audits',
        badge: 'Audit Fee',
        desc: 'Turnkey pre-feasibility modeling for factory owners (textile mills, garments, cold storage). In-depth SREDA 100% sanctioned load cap compliance verification and green financing loan documentation ($300–$800 per facility).',
      },
      {
        title: 'Stream 3: Qualified Solar Lead Marketplace',
        badge: 'Marketplace',
        desc: 'Connecting high-intent building owners directly with certified EPC installers. Rather than raw contact leads, contractors receive pre-simulated 3D project packages with known roof geometry, shading scores, and yield profiles (2%–3% referral commission upon closing).',
      },
      {
        title: 'Stream 4: Enterprise White-Label & Utilities',
        badge: 'Licensing',
        desc: 'Licensing the RoofRay 3D simulation engine to regional distribution utilities (e.g. DPDC, DESCO, BREB) and financial institutions (e.g. IDCOL) to automate rooftop interconnection screenings.',
      },
    ],
    financialTitle: 'Unit Economics & Revenue Projections (Benchmarked Hypotheses)',
    disclosureTitle: 'Transparent Disclosure:',
    disclosureText:
      'As established in RoofRay\'s governance standards, the financial figures below represent initial economic modeling hypotheses based on verified industry benchmarks (SREDA and NREL market surveys), not audited commercial historical transactions.',
    tableHeaders: ['Operating Metric', 'Year 1 (Regional Pilot)', 'Year 2 (National Expansion)', 'Year 3 (Global Sunbelts)'],
    tableRows: [
      {
        metric: 'Active Pro EPC Subscribers',
        y1: '75 EPCs',
        y2: '350 EPCs',
        y3: '1,400 EPCs',
      },
      {
        metric: 'Average Monthly ARPU',
        y1: '$79 / mo',
        y2: '$110 / mo',
        y3: '$145 / mo',
      },
      {
        metric: 'Projected SaaS ARR',
        y1: '$71,100',
        y2: '$462,000',
        y3: '$2,436,000',
      },
      {
        metric: 'Estimated Gross Margin',
        y1: '78%',
        y2: '84%',
        y3: '88%',
      },
    ],
  },
  sectionC: {
    title: 'C. Technical Architecture',
    subtitle: 'Full system architecture diagram, frontend and backend layers, Cloudflare Workers deployment, data flow, and APIs.',
    topologyTitle: 'System Topology & Execution Pipeline',
    topologySub: 'Decoupled Physical Engine + AI Gateway',
    clientLayerTitle: '1. Client Browser (React 19 + TypeScript + Three.js)',
    clientLayerSub: 'Pure Client Execution (Zero API Secret)',
    clientBlocks: [
      {
        title: '3D WebGL Viewport',
        desc: 'Three.js / React Three Fiber scene, orbit controls, instanced heatmaps, sun path',
      },
      {
        title: 'Physics Engine',
        desc: 'NOAA Ephemeris, 0.8m grid raycasting, energy yield, dual BDT/USD financials',
      },
      {
        title: 'Web Worker',
        desc: 'Background 12-month annual analysis (291 samples across 396 cells in ~110ms)',
      },
    ],
    httpArrow: 'HTTP Fetch (Snapshot Payload)',
    edgeLayerTitle: '2. Cloudflare Workers Edge & Static Assets',
    edgeLayerSub: 'Edge Caching + SPA Routing Fallback',
    edgeBlocks: [
      {
        title: 'Edge Asset Distribution',
        desc: 'Immutable assets cached at global edge (/assets/*), Brotli/Gzip compression',
      },
      {
        title: 'SPA Route Rewriting',
        desc: 'Automatic SPA fallback ensuring direct refresh on /docs and /app without 404s',
      },
    ],
    apiArrow: 'Protected API Routing',
    serverLayerTitle: '3. Server-Side AI Gateway (Node.js HTTP Server)',
    serverLayerSub: 'Secret Isolation & BM25 Grounding',
    serverBlocks: [
      {
        title: 'Security & Quota',
        desc: '30 req/min IP sliding rate limiter, 500 req/day quota, strict CORS whitelist',
      },
      {
        title: 'BM25 Lexical RAG',
        desc: 'Indexed regulatory corpus: SREDA 2025 guidelines, BPDB tariffs, NREL models',
      },
      {
        title: 'Google Gemini API',
        desc: 'Structured JSON mode with header authentication (GEMINI_API_KEY)',
      },
    ],
    cloudflareTitle: 'Cloudflare Workers Deployment Architecture',
    cloudflareIntro:
      'RoofRay is deployed on Cloudflare Workers with Static Assets. The client single-page application is compiled via Vite into highly optimized static chunks, with Web Workers bundled as independent scripts.',
    cloudflareCards: [
      {
        title: '1. SPA Fallback & Direct Refresh',
        desc: 'Cloudflare serves index.html with HTTP 200 for direct visits or browser refreshes on /docs, /app, and /, preventing any 404 errors.',
      },
      {
        title: '2. Edge Asset Caching',
        desc: 'Hashed production bundles under /assets/* are cached immutably with public, max-age=31536000, immutable, delivering sub-50ms asset load times globally.',
      },
    ],
    endpointsTitle: 'Production HTTP API Endpoints',
    endpointsHeaders: ['Method & Path', 'Purpose & Request Payload', 'Response Contract', 'Security & Guardrails'],
    endpointsRows: [
      {
        method: 'GET',
        path: '/api/ai/health',
        purpose: 'Service health, version, AI provider metadata, daily quota stats',
        response: 'JSON status, uptime, keyConfigured flag',
        security: 'Zero sensitive secrets returned',
      },
      {
        method: 'GET',
        path: '/api/health/liveness',
        purpose: 'Container & edge liveness probe',
        response: '{ status: "ok", liveness: true }',
        security: 'Sub-millisecond immediate response',
      },
      {
        method: 'GET',
        path: '/api/health/readiness',
        purpose: 'Readiness probe checking server uptime & circuit breaker',
        response: 'JSON readiness & circuitBreaker state',
        security: 'Returns 503 during graceful shutdown',
      },
      {
        method: 'POST',
        path: '/api/ai/solar-advisor',
        purpose: 'AI advisory evaluation with userQuestion & physical snapshot',
        response: 'Structured JSON: summary, recommendations, sources',
        security: '30 req/min rate limit, 100KB payload limit',
      },
      {
        method: 'GET',
        path: '/api/projects',
        purpose: 'List saved user solar layout projects',
        response: '{ success: true, projects: [...] }',
        security: 'In-memory / filesystem contained storage',
      },
      {
        method: 'POST',
        path: '/api/projects',
        purpose: 'Save project with placed modules and calculations',
        response: '{ success: true, project: {...} } (201)',
        security: 'Strict payload schema validation',
      },
      {
        method: 'DELETE',
        path: '/api/projects/:id',
        purpose: 'Delete a saved project by ID',
        response: '{ success: true, message: "..." }',
        security: 'Path traversal ID sanitization',
      },
    ],
    techStackTitle: 'Verified Technology Stack',
    techStackItems: [
      {
        name: 'React 19 & TypeScript 5.7',
        desc: 'Strict compile-time type safety across calculation models and UI',
      },
      {
        name: 'Three.js r174 & R3F v9',
        desc: 'WebGL 3D viewport, instanced roof mesh heatmap, directional sun light',
      },
      {
        name: 'Zustand 5',
        desc: 'Lightweight, high-performance reactive state with undo/redo history',
      },
      {
        name: 'Tailwind CSS 3.4 & Lucide',
        desc: 'Climate-tech dark design tokens, glassmorphism, accessible iconography',
      },
      {
        name: 'Google Gemini API',
        desc: 'Low-latency, cost-effective structured JSON engineering synthesis',
      },
      {
        name: 'Vite 6 & Node.js HTTP',
        desc: 'Zero-dependency server with Gzip/Deflate streaming and path defense',
      },
    ],
  },
  sectionD: {
    title: 'D. AI Architecture & Retrieval-Augmented Generation',
    subtitle: 'Physics-grounded Google Gemini integration, BM25 lexical retrieval, prompt construction, and citation verification.',
    philosophyTitle: 'RoofRay\'s Core AI Law: Physics as Single Source of Truth',
    philosophyBody:
      'Large Language Models (LLMs) excel at contextual explanation, multi-language synthesis, and policy interpretation. However, LLMs are notoriously unreliable at spatial geometry, line-of-sight raytracing, and arithmetic finance. Asking an LLM "How many kWh will 20 panels produce in Dhaka?" results in hallucinated figures and dangerous financial errors.',
    philosophyQuote: 'Rule: The LLM NEVER calculates physical solar metrics.',
    ruleBox:
      'All numbers are computed deterministically by verified TypeScript algorithms before the LLM prompt is constructed.',
    physicsCoreTitle: 'DETERMINISTIC SIMULATION CORE (Single Truth)',
    physicsPoints: [
      '• NOAA Astronomical Solar Ephemeris (±0.1° accuracy)',
      '• 0.8m discretized rooftop shadow raycasting',
      '• Annual solar exposure and kWh generation curves',
      '• Multi-currency cash-flows (CapEx, payback, 20-yr ROI)',
      '• Grid carbon displacement (DoE & SREDA 0.620 kg CO2/kWh)',
    ],
    aiAdvisorTitle: 'GROUNDED AI SOLAR ADVISOR (Qualitative)',
    aiPoints: [
      '• Lexical BM25 retrieval over SREDA, BPDB & NREL corpus',
      '• Executive engineering synthesis & next steps',
      '• Shading risk analysis & inverter phase-matching checks',
      '• Verified technical citations with official URLs',
      '• Bilingual explanation (English & Bengali)',
    ],
    bm25Title: 'Lexical BM25 Retrieval Engine Formula & Grounding',
    bm25Intro:
      'To eliminate vector embedding hallucinations, RoofRay uses a deterministic BM25 lexical ranking engine (src/rag/retrievalEngine.ts) over a curated corpus of verified regulatory standards:',
    bm25Expl:
      'Where k₁ = 1.5 controls term frequency saturation, and b = 0.75 controls document length normalization. Retrieved chunks are injected directly into the Gemini system prompt as unalterable grounding evidence.',
    schemaTitle: 'Strict JSON Schema Validation Contract',
  },
  sectionE: {
    title: 'E. Solar Engineering & Simulation Engine',
    subtitle: 'Astronomical ephemeris, 0.8m line-of-sight raycasting, multi-objective packing, and financial modeling.',
    subsystems: [
      {
        title: '1. NOAA Solar Position Algorithm (SPA)',
        desc: 'Implements Jean Meeus astronomical formulas adopted by NOAA ESRL. Computes Julian Century, Solar Declination, Equation of Time, Solar Hour Angle, Elevation, and Azimuth within ±0.1° accuracy.',
        detail:
          'Handles extreme astronomical cases: Polar Day (Midnight Sun) and Polar Night in high latitudes (e.g. Tromsø) without NaN exceptions.',
      },
      {
        title: '2. 0.8m Rooftop Raycast Discretization',
        desc: 'Discretizes target roof surfaces into 396 computational cells. Casts shadow vectors from each cell center along the normalized sun vector to check line-of-sight intersections with 3D obstacle boxes.',
        detail:
          'Live raycast executes in <0.2ms. Off-thread Web Worker processes 291 annual samples in ~110ms with zero UI jank.',
      },
      {
        title: '3. Setbacks & Multi-Objective Optimization',
        desc: 'Enforces mandatory 0.8m roof perimeter fire setbacks and 0.5m clearance around rooftop obstacles (HVAC, water tanks, stairwells). Supports 4 placement modes:',
        list: [
          'Balanced: Optimal generation vs. capital expenditure.',
          'Max Generation: Packs all viable unshaded cells.',
          'Lowest Initial Cost: Targets only peak exposure hotspots.',
          'Meet Consumption: Offsets 100% of target building consumption.',
        ],
      },
      {
        title: '4. Multi-Currency Economics (USD & BDT)',
        desc: 'Calculates Turnkey CapEx, annual bill savings (self-consumption + net-metering export credit), simple payback period, and 20-year net lifetime cash flow.',
        detail:
          'Missing-input guard: Missing or non-positive tariffs automatically result in paybackYears: null to prevent deceptive payback numbers.',
      },
    ],
    decarbTitle: 'Environmental Decarbonization Accounting',
    decarbIntro: 'Computes annual CO2 abatement using regional baseline grid emission factors:',
    decarbBdTitle: 'Bangladesh Grid Baseline:',
    decarbBdVal: '0.620 kg CO2 / kWh (Official Department of Environment & SREDA 2023 Factor)',
    decarbGlobalTitle: 'Global IEA Benchmark:',
    decarbGlobalVal: '0.420 kg CO2 / kWh (IEA World Energy Outlook standard)',
  },
  sectionF: {
    title: 'F. Verified Data Sources & Standards',
    subtitle: 'Official registry of verified regulatory guidelines, astronomical ephemeris, and satellite weather providers.',
    tableHeaders: ['Data Domain', 'Issuing Agency / Authority', 'Parameter & Methodology', 'Access & Verification'],
    sources: [
      {
        domain: 'Astronomical Sun Position',
        authority: 'NOAA ESRL (USA)',
        param: 'Solar Elevation, Azimuth, Declination, Equation of Time',
        linkText: 'NOAA SPA',
        url: 'https://gml.noaa.gov/grad/solcalc/',
      },
      {
        domain: 'Satellite Climatology',
        authority: 'NASA Langley Research Center',
        param: 'Monthly all-sky sunlight (direct and diffuse), air temperature, daily temperature range, wind (30-year climatology)',
        linkText: 'NASA POWER API',
        url: 'https://power.larc.nasa.gov/',
      },
      {
        domain: 'Bangladesh Net Metering 2025',
        authority: 'SREDA, Power Division, GoB',
        param: '100% sanctioned load cap, 80% transformer cap, 1-phase & 3-phase matching',
        linkText: 'SREDA Gazette',
        url: 'http://www.sreda.gov.bd/',
      },
      {
        domain: 'Bangladesh Retail Tariffs',
        authority: 'BPDB & BERC',
        param: 'LT-A residential slab schedules (৳5.26 to ৳14.61/kWh), LT-E commercial',
        linkText: 'BPDB Tariffs',
        url: 'https://bpdb.gov.bd/',
      },
      {
        domain: 'Grid Carbon Factor (0.620 kg/kWh)',
        authority: 'DoE, Ministry of Environment, GoB',
        param: 'National combined margin grid emission factor (2021–2023 study)',
        linkText: 'UNFCCC Report',
        url: 'http://doe.gov.bd/',
      },
      {
        domain: 'PV Fundamentals (PVWatts)',
        authority: 'NREL (USA)',
        param: 'Fixed tilt rules, 14% system loss (inverter, cables, mismatch, soiling, ageing; temperature, glass-angle and shading losses are modelled separately)',
        linkText: 'NREL PVWatts',
        url: 'https://pvwatts.nrel.gov/',
      },
      {
        domain: 'Module Loss Models',
        authority: 'PVGIS (EU JRC), pvlib',
        param: 'Faiman module temperature (U0 26.9, U1 6.2, free-standing c-Si), Martin–Ruiz glass-angle loss (a_r 0.16, provisional)',
        linkText: 'PVGIS',
        url: 'https://re.jrc.ec.europa.eu/pvg_tools/en/',
      },
    ],
  },
  sectionG: {
    title: 'G. Privacy & Enterprise Security',
    subtitle: 'Secret isolation, CORS whitelisting, rate limiting, canonical path defense, and data minimization.',
    cards: [
      {
        title: 'API Key Isolation & Zero Client Secrets',
        desc: 'GEMINI_API_KEY resides exclusively in the server environment (process.env). It is never prefixed with VITE_ and is never bundled into client JavaScript.',
      },
      {
        title: 'Canonical Path Traversal Defense',
        desc: 'Every request path is sanitized against null bytes (\\0) and directory traversal indicators (.., %2e%2e). Sibling directory prefix attacks are strictly contained.',
      },
      {
        title: 'Sliding Window Rate Limiter & Quota',
        desc: 'Strictly limits each client IP address to 30 requests per minute, and enforces an in-memory single-instance quota ceiling of 500 requests per day to prevent API quota exhaustion.',
      },
      {
        title: 'Data Minimization & Ephemeral State',
        desc: 'RoofRay collects zero personal identifying information (PII). No account registration or tracking cookies are required. All solar calculations run ephemerally in browser RAM.',
      },
    ],
  },
  sectionH: {
    title: 'H. Scalability Roadmap',
    subtitle: 'Phased technical roadmap from current prototype to unicorn-scale clean energy infrastructure.',
    phases: [
      {
        phase: 'Phase 1: Foundation Prototype (V3 Implementation)',
        title: 'Foundation Prototype',
        status: 'Completed & Verified',
        statusType: 'completed',
        desc: '396-cell 0.8m line-of-sight raycasting, NOAA astronomical ephemeris, multi-objective automated placement, NASA POWER satellite climatology, BDT/USD multi-currency economics, server-side Gemini AI Advisor with BM25 RAG over SREDA 2025, and complete English/Bangla localization.',
      },
      {
        phase: 'Phase 2: Real-World Geospatial & LiDAR Ingestion (Q1–Q2 2027)',
        title: 'Geospatial & LiDAR Ingestion',
        status: 'In Progress',
        statusType: 'inProgress',
        desc: 'OpenStreetMap & Microsoft Building Footprints API ingestion by typing postal addresses; airborne LiDAR mesh reconstruction for complex pitched/hipped roofs; and lightweight computer vision (YOLOv10 / SegFormer) to automatically delineate rooftop water tanks and parapets from aerial orthomosaics.',
      },
      {
        phase: 'Phase 3: Global Utility Integration & PVsyst Export (Q3–Q4 2027)',
        title: 'Utility Integration & PVsyst',
        status: 'Planned',
        statusType: 'planned',
        desc: 'Automated connectors to global utility rate databases (OpenEI / Genability) across 50+ countries; one-click export of 3D scenes as standardized .PAN, .OND, and .DAE CAD files for institutional audits; and automated MPPT string sizing against local ambient temperature extremes.',
      },
      {
        phase: 'Phase 4: Autonomous Energy Market & Virtual Power Plants (2028+)',
        title: 'Energy Market & VPPs',
        status: 'Planned',
        statusType: 'planned',
        desc: 'Distributed peer-to-peer (P2P) solar energy micro-payments settled on zero-knowledge rollups; and virtual power plant (VPP) battery energy storage system (BESS) co-optimization balancing time-of-use tariffs.',
      },
    ],
  },
  bottomCta: {
    heading: 'Ready to experience RoofRay in action?',
    subheading: 'Launch the 3D studio or test the automated 6-step guided walkthrough now.',
    tourBtn: 'Run Guided Tour',
    studioBtn: 'Launch Studio',
  },
  footer: {
    badge: 'Live Documentation Module',
    home: 'Home',
    studio: 'Studio',
    copyright: '© 2026 RoofRay. Built with React 19, Three.js, and Google Gemini.',
    tagline: 'Idea to Unicorn — ClimateSphere AI',
  },
};

export const DOCS_DATA_BN: DocsData = {
  hero: {
    badge: 'রুফরে সংস্করণ ৩.৪',
    techBadge: 'পদার্থবিজ্ঞান-ভিত্তিক রিনিউয়েবল ক্লিনটেক',
    title: 'রুফরে লাইভ ইঞ্জিনিয়ারিং ও আর্কিটেকচার নথিপত্র',
    description:
      'রুফরে একটি প্রোডাকশন-গ্রেড এআই-চালিত ৩ডি সোলার রুফটপ প্ল্যানিং প্ল্যাটফর্ম। এতে রয়েছে নোয়া অ্যাস্ট্রোনমিক্যাল সিমুলেশন, সাব-মিটার রে-কাস্টিং শেডিং, স্বয়ংক্রিয় প্যানেল প্লেসমেন্ট, বহু-মুদ্রা অর্থনীতি এবং গুগল জেমিনি সমর্থিত গ্রাউন্ডেড রেগুলেটরি উপদেষ্টা।',
    inspectLive: 'লাইভ সিস্টেম দেখুন',
    viewArch: 'আর্কিটেকচার দেখুন',
    investorPresentation: 'ইনভেস্টর প্রেজেন্টেশন',
  },
  liveSystem: {
    title: 'লাইভ সিস্টেম তথ্য ও রিয়েল-টাইম মেট্রিক্স',
    subtitle: 'প্রোডাকশন সার্ভার এবং যাচাইকৃত ডিটারমিনিস্টিক টেস্ট রানার থেকে রিয়েল-টাইম ডায়াগনস্টিকস।',
    serviceStatus: 'সার্ভিস স্ট্যাটাস',
    operational: 'সক্রিয় ও সচল',
    statelessEdge: 'স্টেটলেস এজ রেডি',
    uptime: 'আপটাইম',
    aiModel: 'এআই অ্যাডভাইজর মডেল',
    apiKeySecured: 'সুরক্ষিত ও সক্রিয়',
    apiKeySupported: 'সেটআপ সমর্থিত',
    testIntegrity: 'টেস্ট নির্ভরযোগ্যতা',
    passingTests: '৪৬১টি উত্তীর্ণ টেস্ট',
    subSuitesVerified: '১২টি ডিটারমিনিস্টিক সাব-স্যুট যাচাইকৃত',
    serverLimits: 'সার্ভার সীমা ও কোটা',
    rateLimit: '৩০ রিকোয়েস্ট/মিনিট',
    dailyQuota: '৫০০ রিকোয়েস্ট/দিন প্রতি ইনস্ট্যান্স কোটা',
    snapshotTitle: 'সক্রিয় প্রোডাকশন কনফিগারেশন স্ন্যাপশট',
    hostLabel: 'হোস্ট',
    platformBuildLabel: 'প্ল্যাটফর্ম বিল্ড:',
    platformBuildVal: 'RoofRay v3.4.0 (React 19 + TypeScript 5.7)',
    sim3dLabel: '৩ডি সিমুলেশন:',
    sim3dVal: 'Three.js r174 WebGL + ব্যাকগ্রাউন্ড ওয়েব ওয়ার্কার',
    astroMathLabel: 'জ্যোতির্বৈজ্ঞানিক গণিত:',
    astroMathVal: 'নোয়া ESRL মিউস সৌর অবস্থান অ্যালগরিদম (±০.১°)',
    raycastGridLabel: 'রে-কাস্ট গ্রিড:',
    raycastGridVal: '০.৮ মি. × ০.৮ মি. রুফটপ ডিসক্রিটাইজেশন (৩৯৬টি সেল)',
    ragEngineLabel: 'র‍্যাগ নলেজ ইঞ্জিন:',
    ragEngineVal: 'BM25 লেক্সিক্যাল ইনভার্টেড ইনডেক্স (স্রেডা ২০২৫ + বিপিডিবি)',
    edgeDeployLabel: 'এজ ডিপ্লয়মেন্ট:',
    edgeDeployVal: 'ক্লাউডফ্লেয়ার ওয়ার্কার্স ও স্ট্যাটিক অ্যাসেটস SPA রাউটিং',
  },
  sectionA: {
    title: 'ক. প্রোডাক্ট ওভারভিউ ও পরিচিতি',
    subtitle: 'লক্ষ্য বিবৃতি, সমস্যা নির্ধারণ, টার্গেট ইউজার প্রোফাইল ও মূল সক্ষমতা।',
    executiveSummaryLead: 'রুফরে (RoofRay)',
    executiveSummaryBody:
      'হলো একটি ব্রাউজার-নেটিভ ক্লিন-এনার্জি SaaS প্ল্যাটফর্ম যা সৌর প্রকৌশল অডিটকে সবার জন্য সহজলভ্য করে তোলে। এটি ব্যয়বহুল, সপ্তাহব্যাপী মাঠপর্যায়ের জরিপ এবং ভুল তথ্যে ভরা দ্বিমাত্রিক স্যাটেলাইট টুলের বদলে একটি নির্ভরযোগ্য, পদার্থবিজ্ঞান-ভিত্তিক ৩ডি ডিজিটাল টুইন প্রদান করে। এর মাধ্যমে ভবনের মালিক, সোলার ইপিসি (EPC) ঠিকাদার এবং পরিবেশ স্থায়িত্ব পরিচালকেরা মাত্র দুই মিনিটের মধ্যে ছাদের সৌরবিদ্যুৎ সম্ভাব্যতা পরিকল্পনা, সিমুলেশন ও যাচাই করতে পারেন।',
    problemTitle: 'শহুরে সোলার প্ল্যানিংয়ের চ্যালেঞ্জসমূহ',
    problemPoints: [
      {
        bold: 'শহুরে ছায়াজনিত ক্ষতি:',
        text: 'এইচভিএসি (HVAC) ইউনিট বা পাশের উঁচু ভবনের কারণে মাত্র ১০% অপ্রত্যাশিত ছায়া মডিউল বাইপাস ডায়োড সক্রিয় করে, যা স্ট্রিং বিদ্যুৎ উৎপাদন ৩০% থেকে ৫০% পর্যন্ত কমিয়ে দেয়।',
      },
      {
        bold: 'উচ্চ প্রাথমিক সাইট অডিট খরচ:',
        text: 'সরাসরি সাইট অডিটে $৫০০–$২,০০০ পর্যন্ত ব্যয় হয় এবং ১–২ সপ্তাহ সময় লাগে, যার ফলে ৮২% সম্ভাব্য গ্রাহক প্রকল্প শুরুর আগেই আগ্রহ হারিয়ে ফেলেন।',
      },
      {
        bold: 'নীতিমালা ও ট্যারিফের জটিলতা:',
        text: 'জটিল নেট মিটারিং সীমা (স্রেডা ২০২৫ গেজেট), স্ল্যাব ট্যারিফ এবং ট্রান্সফরমার স্যাচুরেশন নিয়মাবলী সাধারণ ভবন মালিকদের সিদ্ধান্ত গ্রহণে দ্বিধাদ্বন্দ্ব তৈরি করে।',
      },
      {
        bold: 'এআই হ্যালুসিনেশন ঝুঁকি:',
        text: 'জেনারেটিভ ল্যাঙ্গুয়েজ মডেলকে গাণিতিক ক্যালকুলেটর হিসেবে ব্যবহার করলে অসত্য বিদ্যুৎ উৎপাদন, ভুল পেব্যাক হিসাব এবং ত্রুটিপূর্ণ বিনিয়োগ সিদ্ধান্তের ঝুঁকি তৈরি হয়।',
      },
    ],
    solutionTitle: 'রুফরে উদ্ভাবনী সমাধান',
    solutionPoints: [
      {
        bold: '০.৮ মি. হার্ডওয়্যার রে-কাস্টিং:',
        text: 'ছাদকে সাব-মিটার সেলে বিভক্ত করে ০.২ মিলিসেকেন্ডের কম সময়ে রিয়েল-টাইম দৃষ্টিসীমা রশ্মি ফেলে নিখুঁত জ্যামিতিক ছায়া শনাক্ত করে।',
      },
      {
        bold: '২ মিনিটের মধ্যে সামগ্রিক ফলাফল:',
        text: 'সরাসরি ব্রাউজারে সেকেন্ডের মধ্যে স্বয়ংক্রিয় প্যানেল লেআউট, আর্থিক ক্যাশ-ফ্লো এবং সম্ভাব্যতা প্রতিবেদন তৈরি করে।',
      },
      {
        bold: 'গ্রাউন্ডেড রেগুলেটরি BM25 র‍্যাগ:',
        text: 'সরাসরি স্রেডা ২০২৫ নীতিমালা, বিপিডিবি ট্যারিফ এবং এনআরইএল স্ট্যান্ডার্ড ইনডেক্স করে প্রামাণ্য সরকারি দলিলের উদ্ধৃতি যুক্ত করে।',
      },
      {
        bold: 'পদার্থবিজ্ঞানের স্বাধীন সীমানা:',
        text: 'কঠোর কাঠামোগত বিভাজনের ফলে এআই উপদেষ্টা কখনই মনগড়া হিসাব তৈরি করে না; নিখুঁত টাইপস্ক্রিপ্ট ফিজিক্স ইঞ্জিনই একক সত্য হিসেবে বহাল থাকে।',
      },
    ],
    personasTitle: 'টার্গেট ইউজার প্রোফাইল',
    personasHeaders: ['ইউজার প্রোফাইল', 'মূল চ্যালেঞ্জ ও সমস্যা', 'রুফরে ভ্যালু প্রপোজিশন'],
    personasRows: [
      {
        role: 'বাণিজ্যিক ও আবাসিক ভবনের মালিক',
        pain: 'বিদ্যুৎ বিলের ক্রমাগত বৃদ্ধি; ঠিকাদারদের অস্পষ্ট খরচের হিসাব নিয়ে অনিশ্চয়তা',
        value: 'তাৎক্ষণিক ৩ডি ডিজিটাল টুইন, স্বচ্ছ টাকা/ডলার পেব্যাক হিসাব ও লোড ম্যাচিং',
      },
      {
        role: 'সোলার ইপিসি ঠিকাদার ও ইনস্টলার',
        pain: 'উচ্চ গ্রাহক অধিগ্রহণ খরচ (প্রকল্প ব্যয়ের ১৫–২২%), সময়সাপেক্ষ ২ সপ্তাহের ড্রাফটিং',
        value: 'তাৎক্ষণিক প্রাথমিক ৩ডি রে-কাস্ট অডিট, স্বয়ংক্রিয় লেআউট ও হোয়াইট-লেবেল এক্সপোর্ট',
      },
      {
        role: 'শিল্পকারখানা ও করপোরেট স্থায়িত্ব পরিচালক',
        pain: 'ইএসজি (ESG) লক্ষ্যমাত্রা পূরণ ও পরিবেশবান্ধব ব্যাংকিং ঋণ অনুমোদনে জটিলতা',
        value: 'পরিবেশ অধিদপ্তর ও আন্তর্জাতিক জ্বালানি সংস্থার ফ্যাক্টরসহ নির্ভরযোগ্য কার্বন হ্রাস প্রতিবেদন',
      },
      {
        role: 'নগর শক্তি পরিকল্পনাবিদ ও নিয়ন্ত্রক সংস্থা',
        pain: 'এলাকাভিত্তিক গ্রিড লোড ও ডিস্ট্রিবিউশন সাবস্টেশনের সীমা মূল্যায়ন',
        value: 'একত্রে একাধিক ছাদের আর্কিটাইপ বিশ্লেষণ এবং স্রেডা ৮০% ট্রান্সফরমার ধারণক্ষমতা যাচাই',
      },
    ],
    matrixTitle: 'প্রোডাক্ট পার্থক্যের তুলনামূলক ম্যাট্রিক্স',
    matrixHeaders: [
      'ফিচার মাত্রা',
      'প্রচলিত ২ডি ক্যালকুলেটর',
      'ভারী ডেস্কটপ সিএডি (PVsyst)',
      'সাধারণ এআই চ্যাটবট',
      'রুফরে প্ল্যাটফর্ম',
    ],
    matrixRows: [
      {
        dim: 'স্থানিক মডেলিং',
        trad2d: 'সমতল ২ডি স্যাটেলাইট ছবি',
        heavyCad: 'জটিল ম্যানুয়াল ৩ডি ড্রাফটিং',
        genericAi: 'কিছুই নেই (শুধু টেক্সট)',
        roofray: 'ইন্টারেক্টিভ ওয়েবজিএল ৩ডি টুইন',
      },
      {
        dim: 'ছায়া রে-কাস্টিং',
        trad2d: 'ছায়া হিসাবের ব্যবস্থা নেই',
        heavyCad: 'ধীরগতির সিপিইউ রে-ট্রেসিং',
        genericAi: 'শূন্য (মনগড়া তথ্য)',
        roofray: '০.৮ মি. গ্রিড লাইন-অফ-সাইট (<০.২ মিলি./সে.)',
      },
      {
        dim: 'ফলাফল পাওয়ার গতি',
        trad2d: '< ১ মিনিট (ভুল তথ্যে ভরা)',
        heavyCad: '১ থেকে ২ সপ্তাহ',
        genericAi: 'কয়েক সেকেন্ড (যাচাইহীন)',
        roofray: '< ২ মিনিট (প্রকৌশল-মানের)',
      },
      {
        dim: 'নিয়মমাফিক র‍্যাগ (RAG)',
        trad2d: 'নেই',
        heavyCad: 'ম্যানুয়াল খোঁজাখুঁজি',
        genericAi: 'উচ্চ হ্যালুসিনেশন ঝুঁকি',
        roofray: 'BM25 গ্রাউন্ডেড (স্রেডা ২০২৫)',
      },
      {
        dim: 'বহু-মুদ্রা অর্থনীতি',
        trad2d: 'শুধু USD/EUR',
        heavyCad: 'সাধারণ স্প্রেডশিট',
        genericAi: 'অনির্ভরযোগ্য গণনা',
        roofray: 'নেটিভ USD ($) এবং BDT (৳) স্ল্যাব',
      },
    ],
  },
  sectionB: {
    title: 'খ. ইনভেস্টর পিচ ও ব্যবসায়িক টেকসইতা',
    subtitle: 'বাজারের সুযোগ, ব্যবসায়িক মডেল, ইউনিট ইকোনমিক্স ও বাণিজ্যিকায়নের রূপরেখা।',
    macroTitle: 'বৈশ্বিক ও আঞ্চলিক সোলার খাতের বিশাল সুযোগ',
    macroP1:
      'বৈশ্বিক রুফটপ সোলার পিভি বাজার দ্রুত প্রসারিত হচ্ছে — ২০২৪ সালের $১১০ বিলিয়ন থেকে ২০৩২ সালের মধ্যে তা $২৮০ বিলিয়ন ছাড়িয়ে যাবে (বার্ষিক চক্রবৃদ্ধি হার ~১২.৫%)। দক্ষিণ এশিয়া ও উদীয়মান রোদবহুল অঞ্চলে জীবাশ্ম জ্বালানির বিদ্যুৎ ট্যারিফ বৃদ্ধি, শিল্প রপ্তানির শর্ত (ইইউ কার্বন বর্ডার অ্যাডজাস্টমেন্ট মেকানিজম), এবং সরকারের ইতিবাচক নীতিমালা (যেমন বাংলাদেশের স্রেডা ২০২৫ নেট মিটারিং গেজেট) ছাদভিত্তিক সোলার স্থাপনে এক অভূতপূর্ব গতি সঞ্চার করেছে।',
    macroP2:
      'তবে ইনস্টলারদের মোট ব্যয়ের ১৫% থেকে ২২% ব্যয় হয় কেবল গ্রাহক অর্জনে (CAC)। প্রাথমিক সাইট অডিটের সময় ২ সপ্তাহ থেকে ২ মিনিটের নিচে নামিয়ে এনে রুফরে সেলস ফানেলের অর্থনীতিকে মৌলিকভাবে পাল্টে দিচ্ছে।',
    streamsTitle: 'আয়ের চারটি সমন্বিত উৎস',
    streams: [
      {
        title: 'উৎস ১: সোলার ইপিসি ও ইনস্টলার প্রো SaaS',
        badge: 'B2B SaaS',
        desc: 'বাণিজ্যিক সোলার ঠিকাদারদের জন্য স্তরভিত্তিক মাসিক সাবস্ক্রিপশন ($৪৯/মাস স্টার্টার, $১৪৯/মাস গ্রোথ, $৩৯৯/মাস এন্টারপ্রাইজ)। এতে আনলিমিটেড ৩ডি সিমুলেশন, নিজস্ব ব্র্যান্ডের পিডিএফ সম্ভাব্যতা প্রস্তাবনা এবং এপিআই সুবিধা অন্তর্ভুক্ত।',
      },
      {
        title: 'উৎস ২: বাণিজ্যিক ও শিল্পকারখানার অডিট ফি',
        badge: 'অডিট ফি',
        desc: 'কারখানার মালিকদের (টেক্সটাইল মিল, তৈরি পোশাক, কোল্ড স্টোরেজ) জন্য টার্নকি প্রাক-সম্ভাব্যতা মডেলিং। স্রেডার শতভাগ অনুমোদিত লোড সীমা যাচাই এবং গ্রিন ব্যাংকিং ঋণের নথিপত্র প্রস্তুতকরণ (প্রতি কারখানায় $৩০০–$৮০০)।',
      },
      {
        title: 'উৎস ৩: যাচাইকৃত সোলার লিড মার্কেটপ্লেস',
        badge: 'মার্কেটপ্লেস',
        desc: 'উচ্চ আগ্রহী ভবন মালিকদের প্রত্যয়িত ইপিসি ইনস্টলারদের সাথে সরাসরি যুক্ত করা। সাধারণ ফোন নম্বরের বদলে ঠিকাদাররা পূর্ব-সিমুলেটেড ৩ডি প্রকল্প প্যাকেজ পান যাতে ছাদের জ্যামিতি, ছায়ার স্কোর এবং সম্ভাব্য উৎপাদনের তথ্য থাকে (চুক্তি সম্পাদনে ২%–৩% কমিশন)।',
      },
      {
        title: 'উৎস ৪: এন্টারপ্রাইজ হোয়াইট-লেবেল ও ইউটিলিটি লাইসেন্স',
        badge: 'লাইসেন্সিং',
        desc: 'আঞ্চলিক বিদ্যুৎ বিতরণ সংস্থা (যেমন ডিপিডিসি, ডেসকো, বিআরইবি) এবং আর্থিক প্রতিষ্ঠানগুলোর (যেমন ইডকল) কাছে ছাদ সংযোগের সমীক্ষা স্বয়ংক্রিয় করতে রুফরে ৩ডি সিমুলেশন ইঞ্জিন লাইসেন্স প্রদান।',
      },
    ],
    financialTitle: 'ইউনিট ইকোনমিক্স ও রাজস্ব প্রক্ষেপণ (যাচাইকৃত অনুমিতি)',
    disclosureTitle: 'স্বচ্ছ প্রকাশনা:',
    disclosureText:
      'রুফরে সুশাসন নীতি অনুযায়ী, নিচের আর্থিক পরিসংখ্যানগুলো ঐতিহাসিক অডিটকৃত লেনদেনের বদলে শিল্পের স্বীকৃত জরিপ (স্রেডা ও এনআরইএল মার্কেট ডেটা) ভিত্তিক প্রাথমিক অর্থনৈতিক অনুমিতি প্রকাশ করছে।',
    tableHeaders: ['অপারেটিং মেট্রিক', '১ম বছর (আঞ্চলিক পাইলট)', '২য় বছর (জাতীয় সম্প্রসারণ)', '৩য় বছর (বৈশ্বিক বিস্তার)'],
    tableRows: [
      {
        metric: 'সক্রিয় প্রো ইপিসি সাবস্ক্রাইবার',
        y1: '৭৫টি ইপিসি',
        y2: '৩৫০টি ইপিসি',
        y3: '১,৪০০টি ইপিসি',
      },
      {
        metric: 'গড় মাসিক আয় (ARPU)',
        y1: '$৭৯ / মাস',
        y2: '$১১০ / মাস',
        y3: '$১৪৫ / মাস',
      },
      {
        metric: 'প্রক্ষেপিত বার্ষিক রিকারিং রাজস্ব (ARR)',
        y1: '$৭১,১০০',
        y2: '$৪৬২,০০০',
        y3: '$২,৪৩৬,০০০',
      },
      {
        metric: 'আনুমানিক মোট মুনাফার হার',
        y1: '৭৮%',
        y2: '৮৪%',
        y3: '৮৮%',
      },
    ],
  },
  sectionC: {
    title: 'গ. টেকনিক্যাল আর্কিটেকচার',
    subtitle: 'সম্পূর্ণ সিস্টেম আর্কিটেকচার ডায়াগ্রাম, ফ্রন্টএন্ড ও ব্যাকএন্ড স্তর, ক্লাউডফ্লেয়ার ওয়ার্কার্স ডিপ্লয়মেন্ট, ডেটা প্রবাহ ও এপিআই।',
    topologyTitle: 'সিস্টেম টপোলজি ও এক্সিকিউশন পাইপলাইন',
    topologySub: 'স্বাধীন ফিজিক্স ইঞ্জিন + সুরক্ষিত এআই গেটওয়ে',
    clientLayerTitle: '১. ক্লায়েন্ট ব্রাউজার (React 19 + TypeScript + Three.js)',
    clientLayerSub: 'সম্পূর্ণ ক্লায়েন্ট এক্সিকিউশন (কোনো এপিআই সিক্রেট নেই)',
    clientBlocks: [
      {
        title: '৩ডি WebGL ভিউপোর্ট',
        desc: 'Three.js / React Three Fiber সিন, অরবিট কন্ট্রোল, ইনস্ট্যান্সড হিটম্যাপ ও সূর্যের পথ',
      },
      {
        title: 'ফিজিক্স ইঞ্জিন',
        desc: 'নোয়া (NOAA) অ্যাস্ট্রোনমি, ০.৮ মি. গ্রিড রে-কাস্টিং, বার্ষিক উৎপাদন ও টাকা/ডলার আর্থিক হিসাব',
      },
      {
        title: 'ওয়েব ওয়ার্কার',
        desc: 'ব্যাকগ্রাউন্ডে ১২ মাসের বার্ষিক বিশ্লেষণ (৩৯৬টি সেলে ২৯১টি নমুনা মাত্র ১১০ মিলি.সেকেন্ডে)',
      },
    ],
    httpArrow: 'HTTP ফেচ (স্ন্যাপশট পেলোড)',
    edgeLayerTitle: '২. ক্লাউডফ্লেয়ার ওয়ার্কার্স এজ ও স্ট্যাটিক অ্যাসেটস',
    edgeLayerSub: 'এজ ক্যাশিং ও এসপিএ রাউটিং সুরক্ষা',
    edgeBlocks: [
      {
        title: 'এজ অ্যাসেট বিতরণ',
        desc: 'বৈশ্বিক এজে ক্যাশ করা অপরিবর্তনীয় অ্যাসেট (/assets/*), ব্রটলি/জিপ কম্প্রেশন',
      },
      {
        title: 'এসপিএ রাউট পুনর্লিখন',
        desc: '/docs, /app এবং / পাথে সরাসরি রিফ্রেশে কোনো ৪০৪ ছাড়াই index.html পরিবেশন',
      },
    ],
    apiArrow: 'সুরক্ষিত এপিআই রাউটিং',
    serverLayerTitle: '৩. সার্ভার-সাইড এআই গেটওয়ে (Node.js HTTP সার্ভার)',
    serverLayerSub: 'সিক্রেট সুরক্ষা ও BM25 গ্রাউন্ডিং',
    serverBlocks: [
      {
        title: 'নিরাপত্তা ও কোটা',
        desc: 'আইপি প্রতি ৩০ রিকু./মিনিট স্লাইডিং রেট লিমিটার, দৈনিক ৫০০ রিকু. কোটা, কঠোর CORS হোয়াইটলিস্ট',
      },
      {
        title: 'BM25 লেক্সিক্যাল র‍্যাগ',
        desc: 'ইনডেক্স করা রেগুলেটরি করপাস: স্রেডা ২০২৫ নির্দেশিকা, বিপিডিবি ট্যারিফ, এনআরইএল মডেল',
      },
      {
        title: 'গুগল জেমিনি এপিআই',
        desc: 'হেডারে এপিআই কি (GEMINI_API_KEY) সহ সুরক্ষিত স্ট্রাকচার্ড JSON রেসপন্স',
      },
    ],
    cloudflareTitle: 'ক্লাউডফ্লেয়ার ওয়ার্কার্স ডিপ্লয়মেন্ট আর্কিটেকচার',
    cloudflareIntro:
      'রুফরে ক্লাউডফ্লেয়ার ওয়ার্কার্স এবং স্ট্যাটিক অ্যাসেটসের মাধ্যমে পরিবেশিত হয়। ক্লায়েন্ট এসপিএ অ্যাপ্লিকেশনটি ভাইট (Vite) দিয়ে অত্যন্ত দ্রুতগতিতে কম্পাইল করা হয় এবং ওয়েব ওয়ার্কারগুলো সম্পূর্ণ স্বাধীন স্ক্রিপ্ট হিসেবে রান করে।',
    cloudflareCards: [
      {
        title: '১. এসপিএ ফলব্যাক ও সরাসরি রিফ্রেশ',
        desc: 'ক্লাউডফ্লেয়ার সরাসরি ভিজিট বা ব্রাউজার রিফ্রেশে /docs, /app এবং / রুটে HTTP 200 সহ মূল ফাইল পরিবেশন করে, ফলে কোনো ৪০৪ এরর ঘটে না।',
      },
      {
        title: '২. এজ অ্যাসেট ক্যাশিং',
        desc: '/assets/* ডিরেক্টরির ফাইলগুলো ব্রাউজার ও এজে দীর্ঘমেয়াদে ক্যাশ থাকে, যা বিশ্বজুড়ে ৫০ মিলিসেকেন্ডের কম সময়ে ফাইল সরবরাহ নিশ্চিত করে।',
      },
    ],
    endpointsTitle: 'প্রোডাকশন HTTP এপিআই এন্ডপয়েন্টসমূহ',
    endpointsHeaders: ['মেথড ও পাথ', 'উদ্দেশ্য ও রিকোয়েস্ট পেলোড', 'রেসপন্স চুক্তি', 'নিরাপত্তা ও গার্ডরেইল'],
    endpointsRows: [
      {
        method: 'GET',
        path: '/api/ai/health',
        purpose: 'সার্ভিস স্বাস্থ্য, সংস্করণ, এআই প্রোভাইডার মেটাডেটা ও দৈনিক কোটা তথ্য',
        response: 'JSON স্ট্যাটাস, আপটাইম, এপিআই কি উপস্থিতি',
        security: 'কোনো সংবেদনশীল সিক্রেট ফাঁস হয় না',
      },
      {
        method: 'GET',
        path: '/api/health/liveness',
        purpose: 'কনটেইনার ও এজ লাইভনেস প্ররোব',
        response: '{ status: "ok", liveness: true }',
        security: 'সাব-মিলিসেকেন্ড তাৎক্ষণিক উত্তর',
      },
      {
        method: 'GET',
        path: '/api/health/readiness',
        purpose: 'সার্ভার আপটাইম ও সার্কিট ব্রেকার নিরীক্ষা',
        response: 'JSON রেডিনেস ও সার্কিট ব্রেকার স্ট্যাটাস',
        security: 'শাটডাউনের সময় ৫০৩ রিটার্ন করে',
      },
      {
        method: 'POST',
        path: '/api/ai/solar-advisor',
        purpose: 'ইউজার প্রশ্ন ও ফিজিক্যাল স্ন্যাপশট সহ এআই উপদেষ্টা মূল্যায়ন',
        response: 'স্ট্রাকচার্ড JSON: সারাংশ, সুপারিশ ও সোর্স',
        security: '৩০ রিকু./মিনিট সীমা, ১০০কেবি পেলোড সীমা',
      },
      {
        method: 'GET',
        path: '/api/projects',
        purpose: 'সংরক্ষিত সোলার লেআউট প্রজেক্ট তালিকা',
        response: '{ success: true, projects: [...] }',
        security: 'ইন-মেমোরি / ফাইলসিস্টেম সুরক্ষিত স্টোরেজ',
      },
      {
        method: 'POST',
        path: '/api/projects',
        purpose: 'স্থাপিত প্যানেল ও গণনাসহ নতুন প্রজেক্ট সংরক্ষণ',
        response: '{ success: true, project: {...} } (201)',
        security: 'কঠোর পেলোড স্কিমা ভ্যালিডেশন',
      },
      {
        method: 'DELETE',
        path: '/api/projects/:id',
        purpose: 'সংরক্ষিত প্রজেক্ট মুছে ফেলা',
        response: '{ success: true, message: "..." }',
        security: 'পাথ ট্র্যাভার্সাল আইডি স্যানিটাইজেশন',
      },
    ],
    techStackTitle: 'যাচাইকৃত প্রযুক্তি স্ট্যাক',
    techStackItems: [
      {
        name: 'React 19 & TypeScript 5.7',
        desc: 'ক্যালকুলেশন মডেল এবং ইউজার ইন্টারফেসে কঠোর কম্পাইল-টাইম টাইপ নিরাপত্তা',
      },
      {
        name: 'Three.js r174 & R3F v9',
        desc: 'ওয়েবজিএল ৩ডি ভিউপোর্ট, ইনস্ট্যান্সড ছাদের হিটম্যাপ ও দিকনির্দেশক সৌর আলো',
      },
      {
        name: 'Zustand 5',
        desc: 'আনডু/রিডু হিস্ট্রি সমৃদ্ধ হালকা ও উচ্চ-পারফরম্যান্স রিঅ্যাক্টিভ স্টেট',
      },
      {
        name: 'Tailwind CSS 3.4 & Lucide',
        desc: 'ক্লিন-টেক ডার্ক ডিজাইন টোকেন, গ্লাসমরফিজম ও পরিচ্ছন্ন আইকন',
      },
      {
        name: 'Google Gemini API',
        desc: 'কম ল্যাটেন্সির সাশ্রয়ী ও সুনির্দিষ্ট স্ট্রাকচার্ড JSON প্রকৌশল মূল্যায়ন',
      },
      {
        name: 'Vite 6 & Node.js HTTP',
        desc: 'পাথ ট্র্যাভার্সাল প্রতিরোধ এবং জিজিপ স্ট্রিমিং সুবিধাসহ জিরো-ডিপেন্ডেন্সি সার্ভার',
      },
    ],
  },
  sectionD: {
    title: 'ঘ. এআই আর্কিটেকচার ও রিট্রিভাল-অগমেন্টেড জেনারেশন (RAG)',
    subtitle: 'পদার্থবিজ্ঞান-ভিত্তিক গুগল জেমিনি সংহতি, BM25 লেক্সিক্যাল রিট্রিভাল, প্রম্পট তৈরি এবং সাইটেশন যাচাই।',
    philosophyTitle: 'রুফরের মূল এআই নীতি: পদার্থবিজ্ঞানই একক সত্য',
    philosophyBody:
      'লার্জ ল্যাঙ্গুয়েজ মডেল (LLMs) চমৎকার প্রাসঙ্গিক ব্যাখ্যা, বহুভাষিক রূপান্তর এবং নীতি বিশ্লেষণের জন্য উপযুক্ত। কিন্তু স্থানিক জ্যামিতি, লাইন-অফ-সাইট রে-ট্রেসিং এবং গাণিতিক হিসাবে এলএলএম নির্ভরযোগ্য নয়। এলএলএম-কে "ঢাকায় ২০টি প্যানেল কত ইউনিট বিদ্যুৎ দেবে?" জিজ্ঞেস করলে অসত্য হিসাব এবং বিভ্রান্তিকর আর্থিক তথ্য তৈরি হতে পারে।',
    philosophyQuote: 'নিয়ম: এআই কখনোই সরাসরি সোলার ফিজিক্স হিসাব করে না।',
    ruleBox:
      'এলএলএম প্রম্পট তৈরি করার আগেই সমস্ত সংখ্যা টাইপস্ক্রিপ্ট অ্যালগরিদমে নিখুঁতভাবে নির্ধারিত হয়।',
    physicsCoreTitle: 'ডিটারমিনিস্টিক সিমুলেশন কোর (একক সত্য)',
    physicsPoints: [
      '• নোয়া অ্যাস্ট্রোনমিক্যাল সোলার এফিমেরিস (±০.১° নিখুঁত)',
      '• ০.৮ মি. গ্রিডে বিভক্ত ছাদের ছায়া রে-কাস্টিং',
      '• বার্ষিক সৌর এক্সপোজার ও কিলোওয়াট-ঘণ্টা (kWh) উৎপাদন কার্ভ',
      '• বহু-মুদ্রা ক্যাশ-ফ্লো (মূলধনী খরচ, পেব্যাক, ২০ বছরের ROI)',
      '• জাতীয় গ্রিড কার্বন হ্রাস (পরিবেশ অধিদপ্তর ও স্রেডা ০.৬২০ কেজি CO2/kWh)',
    ],
    aiAdvisorTitle: 'গ্রাউন্ডেড এআই সোলার অ্যাডভাইজর (গুণগত)',
    aiPoints: [
      '• স্রেডা, বিপিডিবি এবং এনআরইএল নীতিমালার ওপর BM25 লেক্সিক্যাল রিট্রিভাল',
      '• প্রকৌশল পর্যবেক্ষণ ও পরবর্তী পদক্ষেপের সমন্বয়',
      '• শেডিং ঝুঁকি বিশ্লেষণ ও ইনভার্টার ফেজ-ম্যাচিং নিরীক্ষা',
      '• অফিসিয়াল ওয়েব লিংকসহ যাচাইকৃত প্রযুক্তিগত উদ্ধৃতি',
      '• দ্বিভাষিক ব্যাখ্যা (ইংরেজি ও বাংলা)',
    ],
    bm25Title: 'BM25 লেক্সিক্যাল রিট্রিভাল ইঞ্জিনের সূত্র ও গ্রাউন্ডিং',
    bm25Intro:
      'ভেক্টর এমবেডিংয়ের হ্যালুসিনেশন সম্পূর্ণ দূর করতে রুফরে একটি ডিটারমিনিস্টিক BM25 লেক্সিক্যাল র‍্যাঙ্কিং ইঞ্জিন (src/rag/retrievalEngine.ts) ব্যবহার করে, যা সরকারি নীতিমালা ও কারিগরি দলিলের ওপর কাজ করে:',
    bm25Expl:
      'এখানে k₁ = ১.৫ যা টার্ম ফ্রিকোয়েন্সি নিয়ন্ত্রণ করে, এবং b = ০.৭৫ যা ডকুমেন্টের দৈর্ঘ্যের স্বাভাবিকীকরণ করে। রিট্রিভ করা অংশগুলো অপরিবর্তনীয় প্রমাণ হিসেবে সরাসরি জেমিনির সিস্টেম প্রম্পটে যুক্ত হয়।',
    schemaTitle: 'কঠোর JSON স্কিমা ভ্যালিডেশন চুক্তি',
  },
  sectionE: {
    title: 'ঙ. সোলার ইঞ্জিনিয়ারিং ও সিমুলেশন কোর',
    subtitle: 'অ্যাস্ট্রোনমিক্যাল এফিমেরিস, ০.৮ মি. লাইন-অফ-সাইট রে-কাস্টিং, স্বয়ংক্রিয় প্যানেল লেআউট ও আর্থিক মডেলিং।',
    subsystems: [
      {
        title: '১. নোয়া (NOAA) সৌর অবস্থান অ্যালগরিদম (SPA)',
        desc: 'জিন মিউসের অ্যাস্ট্রোনমিক্যাল ফর্মুলা বাস্তবায়ন করে। জুলিয়ান সেঞ্চুরি, সৌর ডিক্লিনেশন, ইকুয়েশন অফ টাইম, সোলার আওয়ার অ্যাঙ্গেল, এলিভেশন ও অ্যাজিমুথ ±০.১° নিখুঁতভাবে নির্ধারণ করে।',
        detail:
          'মেরু অঞ্চলের চরম অবস্থা যেমন মধ্যরাতের সূর্য (Polar Day) এবং মেরু রাত (Polar Night) কোনো এরর ছাড়াই পরিচালনা করে।',
      },
      {
        title: '২. ০.৮ মি. ছাদ রে-কাস্ট ডিসক্রিটাইজেশন',
        desc: 'ছাদকে ৩৯৬টি গণনা সেলে বিভক্ত করে। প্রতিটি সেলের কেন্দ্রবিন্দু থেকে সূর্যের দিকে ভেক্টর নিক্ষেপ করে ৩ডি বাধার সাথে দৃষ্টিসীমা ইন্টারসেকশন যাচাই করে।',
        detail:
          'সরাসরি রে-কাস্ট ০.২ মিলি.সেকেন্ডের নিচে চলে এবং ওয়েব ওয়ার্কারের মাধ্যমে ২৯১টি বার্ষিক নমুনা মাত্র ১১০ মিলি.সেকেন্ডে প্রসেস হয়।',
      },
      {
        title: '৩. সেফটি বাফার ও অপ্টিমাইজেশন মোড',
        desc: 'ছাদের কিনারায় ০.৮ মি. ফায়ার সেফটি বাফার এবং বাধার চারপাশে ০.৫ মি. ক্লিয়ারেন্স নিশ্চিত করে। ৪টি মোড রয়েছে:',
        list: [
          'ব্যালান্সড (Balanced): খরচ ও বিদ্যুৎ উৎপাদনের ভারসাম্যপূর্ণ অনুপাত।',
          'সর্বোচ্চ উৎপাদন (Max Generation): ছায়ামুক্ত সমস্ত কার্যকর স্থান ব্যবহার।',
          'সর্বনিম্ন খরচ (Lowest Cost): শুধুমাত্র সর্বোচ্চ রোদযুক্ত হটস্পট নির্বাচন।',
          'চাহিদা পূরণ (Meet Consumption): নির্দিষ্ট ভবনের চাহিদার ১০০% পূরণ।',
        ],
      },
      {
        title: '৪. বহু-মুদ্রা অর্থনীতি (ডলার ও টাকা)',
        desc: 'টার্নকি মূলধনী ব্যয়, বার্ষিক বিল সাশ্রয় (স্ব-ব্যবহার + নেট মিটারিং ক্রেডিট), সাধারণ পেব্যাক সময়কাল এবং ২০ বছরের নেট ক্যাশ ফ্লো নির্ণয় করে।',
        detail:
          'ট্যারিফ অনুপস্থিত থাকলে কৃত্রিম পেব্যাক এড়াতে স্বয়ংক্রিয়ভাবে paybackYears: null রিটার্ন করে।',
      },
    ],
    decarbTitle: 'পরিবেশবান্ধব কার্বন হ্রাস হিসাব',
    decarbIntro: 'আঞ্চলিক বেসলাইন গ্রিড নির্গমন ফ্যাক্টর ব্যবহার করে বার্ষিক CO2 হ্রাস হিসাব করে:',
    decarbBdTitle: 'বাংলাদেশ গ্রিড বেসলাইন:',
    decarbBdVal: '০.৬২০ কেজি CO2 / kWh (পরিবেশ অধিদপ্তর ও স্রেডা ২০২৩ মানদণ্ড)',
    decarbGlobalTitle: 'আন্তর্জাতিক জ্বালানি সংস্থা (IEA) মানদণ্ড:',
    decarbGlobalVal: '০.৪২০ কেজি CO2 / kWh (IEA ওয়ার্ল্ড এনার্জি আউটলুক)',
  },
  sectionF: {
    title: 'চ. যাচাইকৃত ডেটা সোর্স ও মানদণ্ডসমূহ',
    subtitle: 'যাচাইকৃত নিয়ন্ত্রক নীতিমালা, জ্যোতির্বৈজ্ঞানিক এফিমেরিস এবং স্যাটেলাইট আবহাওয়া উৎসের অফিশিয়াল তালিকা।',
    tableHeaders: ['ডেটা ক্ষেত্র', 'প্রদানকারী সংস্থা', 'প্যারামিটার ও পদ্ধতি', 'অ্যাক্সেস ও যাচাই'],
    sources: [
      {
        domain: 'জ্যোতির্বৈজ্ঞানিক সূর্যের অবস্থান',
        authority: 'NOAA ESRL (যুক্তরাষ্ট্র)',
        param: 'সোলার এলিভেশন, অ্যাজিমুথ, ডিক্লিনেশন, ইকুয়েশন অফ টাইম',
        linkText: 'NOAA SPA',
        url: 'https://gml.noaa.gov/grad/solcalc/',
      },
      {
        domain: 'স্যাটেলাইট আবহাওয়াতত্ত্ব',
        authority: 'নাসা ল্যাংলি রিসার্চ সেন্টার',
        param: 'মাসিক সর্ব-আকাশ সূর্যালোক (সরাসরি ও বিক্ষিপ্ত), বাতাসের তাপমাত্রা, দৈনিক তাপমাত্রার ব্যবধান, বাতাসের গতি (৩০ বছরের জলবায়ু উপাত্ত)',
        linkText: 'NASA POWER API',
        url: 'https://power.larc.nasa.gov/',
      },
      {
        domain: 'বাংলাদেশ নেট মিটারিং ২০২৫',
        authority: 'স্রেডা (SREDA), বিদ্যুৎ বিভাগ',
        param: '১০০% অনুমোদিত লোড ক্যাপ, ৮০% ট্রান্সফরমার ক্যাপ, ১-ফেজ ও ৩-ফেজ ম্যাচিং',
        linkText: 'স্রেডা গেজেট',
        url: 'http://www.sreda.gov.bd/',
      },
      {
        domain: 'বাংলাদেশ খুচরা বিদ্যুৎ ট্যারিফ',
        authority: 'বিপিডিবি (BPDB) ও বিইআরসি',
        param: 'এলটি-এ আবাসিক স্ল্যাব (৳৫.২৬ থেকে ৳১৪.৬১/ইউনিট), এলটি-ই বাণিজ্যিক',
        linkText: 'BPDB ট্যারিফ',
        url: 'https://bpdb.gov.bd/',
      },
      {
        domain: 'গ্রিড কার্বন ফ্যাক্টর (০.৬২০ কেজি/kWh)',
        authority: 'পরিবেশ অধিদপ্তর (DoE), বাংলাদেশ',
        param: 'জাতীয় কম্বাইন্ড মার্জিন গ্রিড নির্গমন ফ্যাক্টর (২০২১–২০২৩ সমীক্ষা)',
        linkText: 'UNFCCC রিপোর্ট',
        url: 'http://doe.gov.bd/',
      },
      {
        domain: 'সোলার পিভি মূলনীতি (PVWatts)',
        authority: 'এনআরইএল (NREL, যুক্তরাষ্ট্র)',
        param: 'ফিক্সড টিল্ট নিয়ম, ১৪% সিস্টেম ক্ষতি (ইনভার্টার, তার, মিসম্যাচ, ধুলা ও বয়সজনিত ক্ষতি; তাপমাত্রা, কাচের কোণ ও ছায়ার ক্ষতি আলাদাভাবে হিসাব করা হয়)',
        linkText: 'NREL PVWatts',
        url: 'https://pvwatts.nrel.gov/',
      },
      {
        domain: 'মডিউল ক্ষতির মডেল',
        authority: 'PVGIS (ইইউ জেআরসি), pvlib',
        param: 'Faiman মডিউল তাপমাত্রা মডেল (U0 26.9, U1 6.2, মুক্ত-দাঁড়ানো c-Si), Martin–Ruiz কাচের কোণজনিত ক্ষতি (a_r 0.16, সাময়িক মান)',
        linkText: 'PVGIS',
        url: 'https://re.jrc.ec.europa.eu/pvg_tools/en/',
      },
    ],
  },
  sectionG: {
    title: 'ছ. প্রাইভেসি ও এন্টারপ্রাইজ সিকিউরিটি',
    subtitle: 'সিক্রেট সুরক্ষা, কর্স (CORS) হোয়াইটলিস্টিং, রেট লিমিটার, ক্যানোনিকাল পাথ ফিল্টার ও ডেটা মিনিমাইজেশন।',
    cards: [
      {
        title: 'এপিআই কি সুরক্ষা ও ব্রাউজারে শূন্য সিক্রেট',
        desc: 'GEMINI_API_KEY সার্ভার পরিবেশে (process.env) সংরক্ষিত থাকে। এটি কখনই ক্লায়েন্ট বান্ডেলে অন্তর্ভুক্ত হয় না।',
      },
      {
        title: 'ক্যানোনিকাল পাথ ট্র্যাভার্সাল প্রতিরক্ষা',
        desc: 'প্রতিটি রিকোয়েস্ট পাথ নাল বাইট (\\0) এবং ডিরেক্টরি ট্র্যাভার্সাল (.., %2e%2e) প্রতিরোধ করে স্যানিটাইজ করা হয়।',
      },
      {
        title: 'স্লাইডিং উইন্ডো রেট লিমিটার ও কোটা',
        desc: 'প্রতি আইপি থেকে মিনিটে সর্বোচ্চ ৩০টি রিকোয়েস্ট এবং দিনে সর্বোচ্চ ৫০০টি রিকোয়েস্ট অনুমোদন করে অনাকাঙ্ক্ষিত ট্রাফিক ও কোটা অপব্যবহার প্রতিরোধ করে।',
      },
      {
        title: 'ডেটা মিনিমাইজেশন ও ক্ষণস্থায়ী মেমোরি',
        desc: 'রুফরে কোনো ব্যক্তিগত তথ্য বা ট্র্যাকিং কুকি সংগ্রহ করে না। কোনো অ্যাকাউন্ট খোলার প্রয়োজন নেই। সমস্ত সৌর হিসাব ব্রাউজারের র‍্যামে ক্ষণস্থায়ীভাবে সঞ্চালিত হয়।',
      },
    ],
  },
  sectionH: {
    title: 'জ. স্কেলাবিলিটি রোডম্যাপ',
    subtitle: 'বর্তমান কার্যকরী প্রোটোটাইপ থেকে বৃহৎ পরিমাপের ক্লিন-এনার্জি অবকাঠামোর ধাপে ধাপে প্রযুক্তিগত রূপরেখা।',
    phases: [
      {
        phase: 'পর্যায় ১: মৌলিক প্রোটোটাইপ (সংস্করণ ৩.৪)',
        title: 'মৌলিক প্রোটোটাইপ',
        status: 'সম্পন্ন ও যাচাইকৃত',
        statusType: 'completed',
        desc: '৩৯৬-সেল ০.৮ মি. রে-কাস্টিং, নোয়া সৌর এফিমেরিস, স্বয়ংক্রিয় বহু-উদ্দেশ্যমূলক লেআউট, নাসা পাওয়ার আবহাওয়া ডেটা, টাকা/ডলার অর্থনীতি, স্রেডা ২০২৫ সমর্থিত জেমিনি এআই উপদেষ্টা এবং সম্পূর্ণ ইংরেজি/বাংলা লোকালাইজেশন।',
      },
      {
        phase: 'পর্যায় ২: জিওস্প্যাশিয়াল ও লাইডার (LiDAR) সংযোগ (১ম–২য় প্রান্তিক ২০২৭)',
        title: 'জিওস্প্যাশিয়াল ও লাইডার',
        status: 'চলমান',
        statusType: 'inProgress',
        desc: 'ঠিকানা লিখে ওপেনস্ট্রিটম্যাপ ও মাইক্রোসফট বিল্ডিং ফুটপ্রিন্ট গ্রহণ; আঁকাবাঁকা ছাদের জন্য লাইডার মেশ পুনর্গঠন; এবং স্যাটেলাইট অর্থোমোসাইক থেকে কৃত্রিম বুদ্ধিমত্তা (YOLOv10 / SegFormer) দিয়ে স্বয়ংক্রিয়ভাবে ছাদের পানির ট্যাংক ও প্যারাপেট দেয়াল শনাক্তকরণ।',
      },
      {
        phase: 'পর্যায় ৩: আন্তর্জাতিক ইউটিলিটি সংযোগ ও PVsyst এক্সপোর্ট (৩য়–৪র্থ প্রান্তিক ২০২৭)',
        title: 'ইউটিলিটি সংযোগ ও PVsyst',
        status: 'পরিকল্পিত',
        statusType: 'planned',
        desc: '৫০টিরও বেশি দেশের ইউটিলিটি ট্যারিফ ডেটাবেজের সাথে সংযোগ; প্রাতিষ্ঠানিক অডিটের জন্য এক ক্লিকে স্ট্যান্ডার্ড .PAN, .OND, এবং .DAE ফাইলে ৩ডি সিন এক্সপোর্ট; এবং স্থানীয় তাপমাত্রার চরমতার বিপরীতে স্বয়ংক্রিয় MPPT স্ট্রিং সাইজিং।',
      },
      {
        phase: 'পর্যায় ৪: স্বায়ত্তশাসিত এনার্জি মার্কেট ও ভার্চুয়াল পাওয়ার প্ল্যান্ট (২০২৮+)',
        title: 'এনার্জি মার্কেট ও ভিপিপি',
        status: 'পরিকল্পিত',
        statusType: 'planned',
        desc: 'জিরো-নলেজ রোলআপে বিকেন্দ্রীকৃত পিয়ার-টু-পিয়ার (P2P) সৌর শক্তি মাইক্রো-পেমেন্ট; এবং সময়ভিত্তিক বিদ্যুতের দামের সাথে সমন্বয় করে ভার্চুয়াল পাওয়ার প্ল্যান্ট (VPP) ব্যাটারি এনার্জি স্টোরেজ সিস্টেম (BESS) অপ্টিমাইজেশন।',
      },
    ],
  },
  bottomCta: {
    heading: 'রুফরে সরাসরি ব্যবহার করতে প্রস্তুত?',
    subheading: 'সরাসরি ৩ডি স্টুডিও চালু করুন অথবা নির্দেশিত ৬-ধাপের ওয়াকথ্রু ট্যুর দেখুন।',
    tourBtn: 'গাইডেড ট্যুর দেখুন',
    studioBtn: 'স্টুডিও চালু করুন',
  },
  footer: {
    badge: 'লাইভ ডকুমেন্টেশন মডিউল',
    home: 'হোম',
    studio: 'স্টুডিও',
    copyright: '© ২০২৬ রুফরে। রিঅ্যাক্ট ১৯, থ্রি.জেএস এবং গুগল জেমিনি দিয়ে নির্মিত।',
    tagline: 'আইডিয়া টু ইউনিকর্ন — ক্লাইমেটস্ফিয়ার এআই',
  },
};
