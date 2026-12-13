# RoofRay Mistake Log & Prevention Registry

This document records architectural, environmental, and implementation mistakes discovered in the RoofRay codebase, their root causes, how they were resolved, and strict preventive rules so they are **never repeated** in production or future development conversations.

---

## Mistake 1: Hardcoded OS-Specific (Windows) Chrome Path in E2E Browser Test Suite

### Symptoms & Failure Mode
* **Command:** `npm run test:browser` or `npm run test:all` executed in Linux, macOS, Docker containers, or CI environments without an explicit `CHROME_PATH` environment variable.
* **Error:**
  ```text
  node:events:487
        throw er; // Unhandled 'error' event
        ^
  Error: spawn C:\Program Files\Google\Chrome\Application\chrome.exe ENOENT
      at ChildProcess._handle.onexit (node:internal/child_process:287:19)
      ...
      syscall: 'spawn C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ```
* **Impact:** 100% test failure on non-Windows platforms. Blocked production CI/CD pipelines, container builds, and Linux developer environments.

### Root Cause
1. In `scripts/browserTest.js`, the executable path was hardcoded as:
   ```javascript
   const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
   ```
2. The code assumed the host operating system is always Windows if `CHROME_PATH` is unset.
3. No cross-platform fallback or auto-detection existed for standard Linux (`/usr/bin/google-chrome`, `/usr/bin/google-chrome-stable`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`, `/snap/bin/chromium`) or macOS (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`).
4. Headless Chrome on Linux was launched without `--no-sandbox`, `--disable-setuid-sandbox`, or `--disable-dev-shm-usage`, which causes permission crashes in non-root or containerized environments.
5. `chromeProcess` lacked an unhandled `error` listener, causing Node.js process termination without diagnostic output.

### Resolution & Fix
1. Created modular cross-platform resolver `scripts/resolveChrome.ts`:
   * Checks `process.env.CHROME_PATH` and verifies file existence via `fs.existsSync()`.
   * Uses `os.platform()` to inspect the runtime OS (`linux`, `darwin`, `win32`).
   * Iterates through canonical system binary paths on Linux, macOS, and Windows.
2. Updated `scripts/browserTest.js`:
   * Imports and calls `resolveChromePath()`.
   * Conditionally appends `--no-sandbox`, `--disable-setuid-sandbox`, and `--disable-dev-shm-usage` when running on Linux.
   * Attaches an explicit `chromeProcess.on('error', ...)` handler.
3. Added deterministic test suite `tests/crossPlatformBrowser.test.ts` wired directly into `src/tests/calculations.test.ts` (tested during `npm test`).

### Prevention Rule for Future Sessions
> **Rule 1.1:** Never hardcode platform-specific paths (e.g. `C:\`, `/home/`, `/usr/bin/`) in scripts, tests, or application logic. Always use `os.platform()`, `path.join()`, and verify existence before spawning external binaries.  
> **Rule 1.2:** Any spawned child process MUST attach an `error` event handler immediately after creation to prevent unhandled node event exceptions.

---

## Mistake 2: Single-Instance In-Memory Quotas Without Distribution Disclosure

### Symptoms & Nuance
* In `server/server.ts`, daily AI quotas were tracked via an in-memory counter:
  ```typescript
  const MAX_DAILY_AI_REQUESTS = 500;
  let dailyAiRequestsCount = 0;
  ```
* In horizontally scaled multi-instance deployments (e.g., Render, Kubernetes, multiple containers), each process instance maintains its own memory space. Resetting a container resets the count.

### Prevention Rule for Future Sessions
> **Rule 2.1:** Any in-memory state (rate limiting, quotas, caches) must be explicitly documented in health endpoints and comments as `in-memory (single process instance)` to prevent mistaken assumptions of distributed persistence. For distributed production clusters, use Redis or database-backed counters.

---

## Mistake 3: Removing or Weakening Tests to "Make Things Pass"

### Hazard
* When introducing changes or porting code, deleting or skipping existing test cases ("done remove any tests") undermines production reliability, breaks invariants, and introduces regressions.

### Prevention Rule for Future Sessions
> **Rule 3.1:** NEVER delete, weaken, or comment out existing test assertions. Every test exists for a reason (PRD specifications, edge cases, astronomical invariants, or security defenses).  
> **Rule 3.2:** If a test fails, fix the underlying code or configuration; do not lower the bar in the test suite. Always verify `npm test`, `npm run test:integration`, `npm run test:browser`, and `npm run test:all`.


---

## Mistake 4: Property Name Mismatch (`watts` vs `wattage`) in Client State Export

### Symptoms & Failure Mode
* **Command:** `npm run build` (`tsc && vite build`) failed with TypeScript error:
  ```text
  src/store/useSolarStore.ts:1933:33 - error TS2339: Property 'watts' does not exist on type 'PanelType'.
  1933           wattage: currentPanel.watts,
  ```

### Root Cause
* In `src/types/index.ts`, `PanelType` declares module power output under the property name `wattage: number`, but `exportProjectState` attempted to read `currentPanel.watts`.

### Resolution & Fix
* Updated `src/store/useSolarStore.ts` to reference `currentPanel.wattage` and fallback to `state.placedPanels[0]?.tiltDegrees ?? Math.min(45, Math.max(10, Math.abs(state.location.latitude)))`.

### Prevention Rule for Future Sessions
> **Rule 4.1:** Always verify interface properties against canonical domain types (`src/types/index.ts`) before compiling or serializing state. Run `npm run build` to catch TypeScript compiler checks prior to running tests.

---

## Mistake 5: Unhandled 'error' Event on HTTP Server Listen

### Symptoms & Failure Mode
* **Command:** `npm run test:browser` or `npm run test:all` intermittently crashed with:
  ```text
  node:events:487
        throw er; // Unhandled 'error' event
        ^
  Error: listen EADDRINUSE: address already in use :::3012
  ```
* **Impact:** Node process terminated unhandled when a test server port was in a transient `TIME_WAIT` state from a prior run.

### Root Cause
* In `server/server.ts`, `startServer(port)` invoked `server.listen(port, ...)` inside a `new Promise` without attaching an `error` listener to the `server` instance. In Node.js, `net.Server` emits an `'error'` event on listen errors; without a listener, Node raises an uncaught exception.

### Resolution & Fix
* Updated `startServer` in `server/server.ts` to attach `server.once('error', onError)` and remove it on `'listening'`, cleanly rejecting the Promise so callers can catch or fall back dynamically.
* Added dynamic port fallback in `scripts/browserTest.js` if port 3012 is occupied.
* Added active connection draining in `shutdownServer()`.

### Prevention Rule for Future Sessions
> **Rule 5.1:** Whenever calling `server.listen()`, always attach a `server.once('error', reject)` listener before calling listen to prevent unhandled node event crashes.

---

## Mistake 6: Unbounded In-Memory Map in Rate Limiting Middleware

### Symptoms & Failure Mode
* `rateLimitMap` stored client IP request timestamps without ever removing expired keys, leading to monotonic heap memory growth under long-running production workloads.

### Root Cause
* `checkRateLimit` filtered timestamps for window validity but kept the empty array key in `rateLimitMap` even after all timestamps expired.

### Resolution & Fix
* Implemented `cleanupRateLimitStore()` that purges empty/expired IP keys.
* Added periodic auto-pruning every 250 requests and bounded the map with an LRU eviction cap of `MAX_TRACKED_IPS = 10000`.

### Prevention Rule for Future Sessions
> **Rule 6.1:** Any in-memory cache or tracking map must have an explicit eviction strategy (TTL-based cleanup and a hard max-size cap with LRU eviction) to prevent memory leaks in production.

---

## Mistake 7: Sub-Day Truncation Freezing Frame-by-Frame "Play Year" Animation

### Symptoms & Failure Mode
* Clicking **Play Year** (annual seasonal simulation) had no visual effect: the calendar date stayed frozen, the sun position never shifted, and no annual transit occurred despite `isPlayingYear: true`.

### Root Cause
* In `src/store/useSolarStore.ts`, `tickPlayYear` recalculated `dayOfYear` every frame from integer calendar values (`new Date(year, month - 1, day)`).
* At 60 FPS, the frame delta increment `daysToAdd = (1/60) * 24.3 * 1.0` was `~0.405 days/frame`.
* Adding `0.405` to integer day (e.g., 21.0) yielded `21.405`.
* `nextDate.getDate()` truncated this back to integer `21`.
* `state.setDate(year, month, 21)` saved `day: 21` back to state, completely discarding the `0.405` fractional progress.
* On the next frame, `day` was still `21`, so the animation was trapped in an infinite integer truncation loop and never advanced.

### Resolution & Fix
* Introduced continuous sub-day accumulator (`annualDayAccumulator`) initialized on start and maintained across frames.
* `tickPlayYear` accumulates fractional day increments continuously (`annualDayAccumulator += daysToAdd`).
* `state.setDate` is called only when the calendar month or day integer boundary is crossed (every 2–3 frames at 60 FPS), and does not reset the accumulator while `isPlayingYear` is active.
* Added active date badge feedback in `ViewportControls.tsx` displaying the live ticking date.
* Added deterministic test in `tests/m6Performance.test.ts` verifying multi-frame 60 FPS advancement.

### Prevention Rule for Future Sessions
> **Rule 7.1:** When animating calendar or discrete time units across high-frequency animation frames (e.g. 60 FPS `requestAnimationFrame`), never derive progress directly from truncated integer state properties without an accumulator. Always maintain continuous floating-point accumulators to prevent sub-frame delta truncation.

---

### Mistake 8: Configuring `gemini-3.5-flash-lite` in Production Worker Causing Upstream HTTP 503 "High Demand" Failures
* **Date:** 2026-11-20
* **Symptoms & Failure Mode:** In the AI Solar Advisor panel on the deployed Cloudflare Worker (`https://roofray.roofray.workers.dev/app`), submitting inquiries resulted in the error fallback:
  > *"Google Gemini সার্ভিসের সাথে যোগাযোগে সাময়িক সমস্যা দেখা দিয়েছে। আপনার ফিজিক্যাল সোলার হিসাব ও সিমুলেশন সম্পূর্ণ কার্যকর রয়েছে।"*
* **Root Cause Analysis:** Google AI Studio's `v1beta` endpoint for preview model `gemini-3.5-flash-lite` experiences severe capacity saturation and demand spikes when processing large system instructions (>10 KB containing the BM25 RAG corpus and bilingual Bengali directives), returning `HTTP 503 Service Unavailable: This model is currently experiencing high demand`. In contrast, the production-grade `gemini-2.5-flash` model handles the identical system prompt and user question reliably with `HTTP 200 OK`.
* **Resolution & Fix:**
  1. Updated `wrangler.jsonc` `vars.GEMINI_MODEL` to `"gemini-2.5-flash"`.
  2. Increased default request timeout `timeoutMs` in `src/server/advisorService.ts` from 25s to 40s to accommodate comprehensive multi-paragraph Bengali generation.
  3. Synchronized `.env` and `.dev.vars` to `gemini-2.5-flash`.
* **Strict Prevention Rule:**
  > **Rule 8.1:** Never bind an unverified or preview-tier LLM model name in production deployment manifests (`wrangler.jsonc`) without benchmarking it against the exact full-size RAG system instruction. Always verify live model latency and capacity under real multi-kilobyte system contexts before deploying.

---

## Mistake 9: Redundant `/* /index.html 200` in `_redirects` Triggering Cloudflare Workers Assets Infinite Loop (Error 100324)

### Symptoms & Failure Mode
* **Command:** `npm run deploy` (`wrangler deploy`)
* **Error:**
  ```text
  X [ERROR] A request to the Cloudflare API (/accounts/.../workers/scripts/roofray/versions) failed.
    Invalid _redirects configuration:
    Line 1: Infinite loop detected in this rule. This would cause a redirect to strip `.html` or
    `/index` and end up triggering this rule again. [code: 100324]
  ```
* **Impact:** Deployment to Cloudflare Workers with Static Assets was completely blocked.

### Root Cause
1. Cloudflare Workers with Static Assets (`wrangler.jsonc`) already provides native SPA fallback handling via:
   ```json
   "assets": {
     "directory": "./dist",
     "binding": "ASSETS",
     "not_found_handling": "single-page-application"
   }
   ```
2. When a `public/_redirects` file containing `/* /index.html 200` was added, it was copied into `dist/_redirects` during Vite build.
3. Cloudflare Assets routing rules treat `/*` as matching `/index.html`, `/index`, and `/` itself. Rewriting `/*` to `/index.html` causes the Cloudflare API validator to detect an infinite redirect loop (Code 100324) because Cloudflare's asset service strips `.html`/`/index` and then retriggers the wildcard rewrite.

### Resolution & Fix
1. Removed `_redirects` from `public/` and `dist/`.
2. Confirmed that `wrangler.jsonc`'s native `"not_found_handling": "single-page-application"` configuration cleanly serves `index.html` with HTTP 200 for all client routes (`/`, `/app`, `/docs`) without needing any manual rewrite rules in `_redirects`.
3. Verified live deployment via `npm run deploy` succeeded (`https://roofray.roofray.workers.dev`).
4. Verified that direct HTTP GET requests to `https://roofray.roofray.workers.dev/`, `/app`, and `/docs` all return HTTP 200 with `text/html`.

### Prevention Rule for Future Sessions
> **Rule 9.1:** When deploying Single Page Applications to Cloudflare Workers with Static Assets, NEVER create a `_redirects` file with `/* /index.html 200`. Rely strictly on `"not_found_handling": "single-page-application"` in `wrangler.jsonc`. Cloudflare Assets treats wildcard root rewrites to `index.html` as an infinite loop.

---

## Mistake 10: Two Incompatible Panel Energy Formulas (Automatic vs Manual Placement)

### Symptoms & Failure Mode
* For identical panels at identical positions, manual placement reported about 1.6x the annual kWh of automatic placement in Dhaka (Apex Lofts, 400 W: auto 28,945 kWh vs manual 46,614 kWh for the same 60 panels).
* Every city received the same automatic yield per kW, and NASA POWER climatology was displayed but never used in any kWh figure.

### Root Cause
1. Automatic placement, the optimizer, the energy total fallback and the recommendation used `kW × 4.6 peak-sun-hours × 365 × PR × exposure`, a fixed global figure.
2. Manual placement used `area × clear-sky kWh/m² × 0.18` (an undocumented efficiency with no PR, and a `1600 kWh/m²` placeholder when no analysis existed).
3. The analysis ran at a latitude tilt (e.g. 23.8° in Dhaka) while every panel is placed and drawn at 10°.

### Resolution & Fix
* Added the canonical yield model `src/calculations/yieldModel.ts` (rated power × per-cell monthly POA × monthly NASA POWER factor × PR) and routed every kWh figure through it; removed `peakSunHoursPerDay`.
* The analysis now runs at `SIMULATION_ASSUMPTIONS.installedPanelTiltDeg`; the store re-evaluates panel yields whenever the analysis or weather data changes and never trusts a caller-supplied kWh.
* Missing NASA data falls back to a clearly labelled clear-sky estimate. Tests: `tests/yieldModel.test.ts`.

### Prevention Rule for Future Sessions
> **Rule 10.1:** There is exactly one function that turns irradiance into panel kWh (`estimatePanelYield`). Never compute panel or system energy anywhere else, and never add a fallback that fills in kWh from a fixed sun-hours or efficiency figure.

---

## Mistake 11: Invisible Monthly Bars and a Header Height Mismatch

### Symptoms & Failure Mode
* The 12-month irradiance chart showed only month names: every bar had a height of zero.
* The header was 3.5rem tall while the main layout subtracted 4rem.

### Root Cause
1. Bars used percentage heights inside buttons that had no explicit height, so the bar track resolved to 0px.
2. The header height was written separately in three files (`h-14`, `calc(100vh-4rem)`, `calc(100vh-3.5rem)`).

### Resolution & Fix
* The chart is a fixed-height grid whose columns are `h-full`, with a `flex-1 min-h-0` track and absolutely positioned bars.
* One CSS variable, `--header-height`, drives the header, main area and sidebar.

### Prevention Rule for Future Sessions
> **Rule 11.1:** A percentage height needs a parent with a definite height; verify bar charts by measuring rendered pixel heights, not by reading the markup.
> **Rule 11.2:** A shared layout dimension is defined once as a token and referenced everywhere.

---

## Mistake 12: Orbiting the Camera Cleared the Generated Layout

### Symptoms & Failure Mode
* Dragging to orbit, starting on a building, removed every panel and moved the camera. Starting on a neighbouring building also switched the selected building.

### Root Cause
1. React Three Fiber fires `onClick` after a drag that ends on the same object, and the building handlers did not check `e.delta`.
2. Clicking the already selected building's walls called `selectBuilding`, which resets the layout.

### Resolution & Fix
* Building click handlers ignore pointer travel above 4px, and the walls of the selected building no longer re-select it.

### Prevention Rule for Future Sessions
> **Rule 12.1:** Any `onClick` in a scene with orbit controls must ignore drags (`e.delta`), especially when the handler discards user work.

---

## Mistake 13: Form Controls That Fought the User

### Symptoms & Failure Mode
* Typing a monthly consumption was nearly impossible: the first digit was rewritten to 100.
* Pressing Space on a focused button started the guided demo instead of pressing the button.

### Root Cause
1. The input wrote every keystroke to the store, which clamps to 100-25000.
2. The global Space shortcut skipped inputs, selects and text areas but not buttons.

### Resolution & Fix
* The field keeps the typed text and saves only values in range, with an error beside it.
* The Space shortcut ignores focused buttons.

### Prevention Rule for Future Sessions
> **Rule 13.1:** Never clamp a number field while it is being typed; validate and show the error.
> **Rule 13.2:** Global keyboard shortcuts must not override the native key of a focused control.
