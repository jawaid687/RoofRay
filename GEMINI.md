# GEMINI.md — RoofRay Architecture, Operations & Context Ruleset

> **RoofRay** is a production-grade, AI-powered 3D solar rooftop planning and recommendation platform built with React 19, TypeScript (strict), Vite, Tailwind CSS, Three.js / React Three Fiber, Zustand, and Node.js. It features deterministic astronomical simulation, GPU/CPU raycast shading, automated and manual panel placement, multi-currency economics (USD/BDT), bilingual localization (English/Bangla), and a grounded RAG AI Solar Advisor powered by Google Gemini.

---

## 1. System Architecture & Directory Map

> `CLAUDE.md` is the authoritative guide. This file is older context; where the two differ, `CLAUDE.md` wins.

```text
RoofRay/
├── docs/                          # Product, architecture and data-source notes (figures pinned by tests)
├── public/                        # Static assets
├── scripts/
│   ├── siteFigures.ts             # Regenerates src/site/figures.json after yield or price model changes
│   ├── workerTest.ts              # Cloudflare Worker tests (npm run test:worker, free)
│   ├── resolveChrome.ts           # Chrome/Chromium locator for browser scripts
│   ├── browserTest.js             # Browser E2E (can spend Gemini credits: do not run)
│   ├── validateAll.js             # Integration checks (can spend Gemini credits: do not run)
│   ├── wranglerDevTest.ts         # wrangler dev checks (can spend Gemini credits: do not run)
│   └── testGeminiConnection.ts    # Live Gemini call (spends credits: do not run)
├── server/
│   └── server.ts                  # Node host: static files, security headers, advisor API
├── src/
│   ├── RootApp.tsx                # Lazy-loads the planner (App.tsx, /app) or the public site (src/site)
│   ├── calculations/              # PURE TS: energy, yieldModel, moduleLosses, financial, tariff, loan,
│   │                              #   backup, emissions, recommendation
│   ├── components/                # Planner React UI
│   ├── config/assumptions.ts      # Central coefficients, city presets, tariffs, prices, emission factors
│   ├── data/                      # buildings.ts (8 buildings), colony.ts (adds 22 houses), panelTypes.ts
│   ├── i18n/translations.ts       # Planner strings, English and Bangla
│   ├── optimization/              # PURE TS: panel placement, manual placement, optimization modes
│   ├── rag/                       # PURE TS: BM25 retrieval over the embedded knowledge corpus
│   ├── router/routes.ts           # Every address: /app, site pages, /docs/<slug>
│   ├── server/advisorService.ts   # Gemini caller, rate limiter, validators, prompt builder (shared by hosts)
│   ├── services/solarResourceService.ts # NASA POWER weather, with a labelled clear-sky fallback
│   ├── simulation/                # PURE TS: sun position, roofShape, roofGrid, raycasting, annual analysis
│   │                              #   (Web Worker: analysis.worker.ts), sky view factor, parapets
│   ├── site/                      # Public site and docs (separate visual design)
│   ├── store/                     # useSolarStore (pipeline orchestration), projectPersistence, preferences
│   ├── tests/calculations.test.ts # Aggregator that runs every suite in tests/
│   ├── three/                     # React Three Fiber scene
│   └── worker/index.ts            # Cloudflare Worker (production host)
├── tests/                         # Test suites, each exporting run…Tests(), wired into the aggregator
├── wrangler.jsonc                 # Worker configuration
├── CLAUDE.md / AGENTS.md          # Current agent guides
├── MISTAKES.md                    # Past bugs and prevention rules
└── GEMINI.md                      # This file
```

---

## 2. Invariants & Mathematical Conventions

1. **Scene Coordinate System (Three.js Convention):**
   * **North:** `-Z`
   * **East:** `+X`
   * **Up (Zenith):** `+Y`
   * **South:** `+Z`
   * **West:** `-X`
   * **Azimuth:** Measured in degrees clockwise from True North ($0^\circ = \text{North}, 90^\circ = \text{East}, 180^\circ = \text{South}, 270^\circ = \text{West}$).
   * **Elevation:** Angle in degrees above the local horizontal plane (negative elevation indicates night).

2. **Sun Vector Single Source of Truth:**
   * One 3D normalized vector `vectorToSun` is computed from the NOAA solar position equations.
   * This exact vector drives Three.js directional light positioning, real-time shadow projection, live raycast shading checks, and hourly insolation calculation. No component may calculate an independent sun direction.

3. **Pure TypeScript Simulation Boundary:**
   * Modules under `src/simulation/`, `src/optimization/`, and `src/calculations/` are **pure TypeScript**.
   * They must have **zero imports from React, `@react-three/*`, or `three`**.
   * All functions in these directories must be 100% deterministic, side-effect free, and fully testable in Node.js.

4. **Building & Obstacle Immutability:**
   * `INITIAL_BUILDINGS` and their rooftop obstacles are deeply frozen with `Object.freeze()`.
   * Building geometry, dimensions, positions, and obstacles must never be mutated at runtime.

5. **Off-Thread Computation:**
   * Annual solar exposure raycasting runs in a Web Worker (`src/simulation/analysis.worker.ts`) in the browser, and synchronously where there is no Worker (as in tests).
   * The UI main thread must never block on intensive raycasting operations.

6. **Centralized Constants:**
   * Magic numbers and arbitrary coefficients are prohibited. All physical, financial, and simulation parameters are declared in `src/config/assumptions.ts`.

7. **Computed Figures, Server-Side Key:**
   * All figures come from deterministic models (NOAA equations, NASA POWER weather with a labelled clear-sky fallback, embedded BM25 corpus). The AI advisor explains computed results; it never produces figures.
   * Gemini calls go through three hosts that must stay in step: the Cloudflare Worker (`src/worker/index.ts`, production), `server/server.ts` (Node) and the middleware in `vite.config.ts` (dev). The key stays server-side, with a graceful fallback if `GEMINI_API_KEY` is absent.

---

## 3. Core Modules & Engine Details

### A. NOAA Solar Engine (`src/simulation/sunPosition.ts`)
* Implements Jean Meeus astronomical algorithms adopted by NOAA ESRL.
* Computes Julian Day, Julian Century, Sun Geometric Mean Longitude, Mean Anomaly, Eccentricity, Equation of Center, True Longitude, Apparent Longitude, Mean Obliquity of Ecliptic, Obliquity Correction, Right Ascension, Solar Declination, Equation of Time, Solar Hour Angle, Zenith, Solar Azimuth, and Atmospheric Refraction.
* Handles extreme astronomical conditions: Polar Day (Midnight Sun) and Polar Night in high latitudes (e.g., Tromsø, Norway), accurately distinguishing zero day length from 24-hour day length.

### B. Shading & Raycasting Engine (`src/simulation/shadowRaycaster.ts`)
* Uses Axis-Aligned Bounding Box (AABB) ray intersection tests.
* Pre-computes neighborhood occluder boxes and rooftop obstacle boxes.
* Determines whether each roof grid cell has an unoccluded line-of-sight to the celestial sun vector.
* High-performance typed array operations with zero inner-loop heap allocations.

### C. Optimization & Panel Placement (`src/optimization/`)
* **Collision Detection:** AABB overlap checks enforcing safety margins (`roofEdgeMargin` = 0.5m, `obstacleBufferMargin` = 0.6m, maintenance walkways = 0.4m).
* **Placement Modes:**
  * **Balanced:** Places panels on the highest exposure spots to offset ~100% of annual electricity consumption.
  * **Max Generation:** Densest allowable grid packing across all valid unshaded roof space.
  * **Lowest Cost:** Installs the minimal panel set needed to achieve substantial electricity bill reduction with shortest payback.
* **Manual Studio:** Live ghost preview, grid snapping, individual module placement/removal, real-time potential scoring.

### D. Multi-Currency Financials & Emissions (`src/calculations/`)
* Multi-currency support: US Dollar (`USD`, Western numeral formatting) and Bangladeshi Taka (`BDT`, South Asian comma system: `৳8,75,000`).
* Bangladesh pricing: BERC slab tariff (`tariff.ts`) and a net-metering export price (`bangladeshExportPriceBDT` in `assumptions.ts`); self-consumed generation offsets the retail tariff and surplus is credited at the export price. Loan (`loan.ts`) and power-cut backup (`backup.ts`) figures are computed here too.
* Grid interconnection references: The advisor can cite SREDA guidance and IEEE standards. Sanctioned load, phase matching, transformer capacity and interconnection compliance require a site-specific utility or engineering review.
* Emissions: Uses the Bangladesh grid emission factor set in `assumptions.ts` (0.62 kg CO2/kWh, with its source noted there) and other regional factors defined alongside it.

### E. AI Solar Advisor & RAG System (`src/server/advisorService.ts`, `src/rag/`)
* **Retrieval Engine:** Custom BM25 lexical search over the knowledge chunks in `src/rag/knowledge/corpus.ts`.
* **Location Reconciliation:** Intelligently detects user questions referring to distinct geographic locations (e.g. asking about Rajshahi while active 3D model is SF) and provides localized data without conflicting.
* **Multi-Turn Chat History:** Preserves conversation context across up to 20 user/assistant turns.
* **Schema Validation:** Strict JSON schema validation (`validateAdvisorResponseSchema`); rejects malformed or non-string array items.
* **Prompt Injection Defense & Redaction:** API keys are never leaked to client or logged.

### F. Security & Hosts (`src/worker/index.ts`, `server/server.ts`)
* Production runs on the Cloudflare Worker; `server/server.ts` is the Node host, built with the standard `http` module.
* Canonical path containment (`path.resolve` + `path.relative`) preventing directory traversal (`..`, `%2e%2e`, `/..%2f`).
* Strict CORS whitelist enforcement (disallowing wildcard origins for stateful operations).
* Payload size limit guard (strictly rejects payloads > 100KB with HTTP 413).
* In-memory sliding window rate limiter (30 req/min per IP, in `advisorService.ts`) and a daily instance quota (500 req/day).

---

## 4. Ruleset for Every New Conversation Context

When interacting with or extending this codebase, every AI agent and developer **MUST adhere to the following rules**:

### Rule 1: Zero Test Regression & Test Integrity ("Never Delete Tests")
* **DO NOT delete, weaken, or comment out any tests.**
* Any new feature, algorithm, or bugfix must come with a regression test that fails before the fix and passes after.
* Each suite in `tests/` exports `run…Tests()` and must be wired into `src/tests/calculations.test.ts`.
* Before a milestone is marked done, these must pass:
  1. `npx tsc --noEmit -p .` (type check)
  2. `npm run build` (type check and Vite bundle)
  3. `npm test` (all suites; it stops at the first suite that fails)
  4. `npm run test:worker` (Cloudflare Worker tests)
* **Never run** `test:wrangler`, `test:integration`, `test:browser`, `test:gemini` or `test:all`: they can spend real Gemini credits.

### Rule 2: Cross-Platform Compatibility
* Never hardcode operating system paths (e.g., `C:\Program Files\...`, `/home/...`).
* Always resolve binaries dynamically using `scripts/resolveChrome.ts` or `os.platform()`.
* Include `--no-sandbox`, `--disable-setuid-sandbox`, and `--disable-dev-shm-usage` for Chrome headless processes on Linux.
* Always handle child process `error` events to prevent unhandled exceptions.

### Rule 3: Pure TypeScript Boundary for Simulation Logic
* Keep `src/simulation/`, `src/optimization/`, and `src/calculations/` free from UI frameworks.
* No React hooks, JSX, or Three.js objects (`Vector3`, `Mesh`, etc.) inside simulation files.
* Use pure numbers, arrays, and standard math (`Math.sin`, `Math.cos`, etc.).

### Rule 4: Preserving Bilingual Parity
* Any newly added user-facing label, toast message, tooltip, or guide modal MUST be added to both English and Bangla dictionaries in `src/i18n/translations.ts`.
* Ensure Bangla text is authentic, culturally accurate solar engineering terminology.

### Rule 5: Production Security & Input Validation
* All HTTP endpoints must strictly validate payload structure, data types, and value bounds.
* Never allow unvalidated user strings into shell commands or filesystem reads.
* Always sanitize paths against null bytes (`\0`) and traversal sequences (`..`).

### Rule 6: Recording Discovered Mistakes in MISTAKES.md
* If a bug, environment mismatch, or implementation mistake is encountered, immediately record it in `MISTAKES.md` with:
  1. Symptoms and failure mode
  2. Root cause analysis
  3. Resolution and fix
  4. Strict prevention rule to ensure it is never repeated.

---

## 5. Verification Commands Reference

Requires Node.js 22.19 or later.

```bash
# Dev server (planner at /app; also serves the advisor API)
npm run dev

# Type check
npx tsc --noEmit -p .

# Type check and production build
npm run build

# All deterministic test suites
npm test

# Cloudflare Worker tests
npm run test:worker

# Start the Node production server
npm start
```

Do not run `test:wrangler`, `test:integration`, `test:browser`, `test:gemini` or `test:all`: they can spend real Gemini credits.
