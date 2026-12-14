# RoofRay — Data Flow & State Lifecycles

**Track:** International AI Builders Congress 2026 — Idea to Unicorn  
**Topic:** End-to-End Data Pipeline, Transformation Lifecycles, and External APIs  

---

## 1. End-to-End Data Pipeline Flowchart

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Router as SPA Router (/ and /app)
    participant Store as Zustand Store (useSolarStore)
    participant Worker as Web Worker (analysis.worker.ts)
    participant NASA as NASA POWER API
    participant Server as Node.js AI Service
    participant Gemini as Google Gemini API

    User->>Router: Navigate to /app?city=dhaka
    Router->>Store: Initialize state with city=dhaka
    Store->>Store: calculateNOAASunPosition() [Local Astronomical Ephemeris]
    Store->>NASA: Query Satellite Irradiance (GHI & Cloud Index)
    NASA-->>Store: Climatological Monthly Benchmarks (Cached 7 Days)
    
    User->>Store: Click "Analyze Solar Potential"
    Store->>Worker: Dispatch 396 roof cells + 12 monthly sun vectors
    Worker->>Worker: Discretized 0.8m line-of-sight raycasting (291 samples)
    Worker-->>Store: Return AnnualAnalysisOutput (Exposure, Zones, Insolation)
    Store->>Store: computeDerivedSnapshots() (Capacity, kWh, Capex, Payback)
    
    User->>Store: Switch Currency to BDT (৳) & adjust Tariff to ৳12.00
    Store->>Store: calculateFinancials() [Instant deterministic update]
    
    User->>Server: Click "Ask AI Advisor" (POST /api/ai/solar-advisor)
    Server->>Server: Validate Payload & Check Rate Limit
    Server->>Server: Run BM25 Lexical Retrieval over SREDA/BPDB/NREL corpus
    Server->>Gemini: Dispatch System Prompt + Structured Snapshot + Sources
    Gemini-->>Server: Return Validated JSON Recommendation Schema
    Server-->>Store: Return Structured Advisor Response
    Store-->>User: Render Executive Summary, Risks, Citations & Export Report
```

---

## 2. Core Data Transformation Stages

### Stage 1: Location & Astronomical Ephemeris
- **Inputs:** `latitude`, `longitude`, `year`, `month`, `day`, `timeDecimal`, `timezone`.
- **Transformation:** NOAA solar coordinates algorithm converts wall-clock local time to UTC, computes Julian century, sun declination $\delta$, and hour angle $\omega$, outputting a normalized 3D sun position vector in Three.js coordinates:
  $$\text{Vector}_{\text{sun}} = [\sin(\alpha) \cos(\theta), \sin(\theta), \cos(\alpha) \cos(\theta)]$$
  where $\alpha$ is Azimuth from North (-Z) and $\theta$ is Elevation above the horizon.

### Stage 2: 3D Roof Discretization & Raycasting
- **Inputs:** Target building dimensions ($W \times L$), 3D positions of all neighbor buildings, rooftop obstacles ($x, z, w, l, h$).
- **Transformation:** Generates 396 regular grid cells (0.8m × 0.8m). A ray is projected from cell center to the sun vector. If ray intersects any obstacle box or building mesh, the cell is marked shaded (`false`); otherwise lit (`true`).
- **Annual Analysis:** Iterates across 12 calendar months and 5 diurnal sample hours (8:00, 10:00, 12:00, 14:00, 16:00). Computes cell exposure score $E \in [0.0, 1.0]$.

### Stage 3: Energy Generation Estimation (canonical yield model, `src/calculations/yieldModel.ts`)
- **Single path:** automatic placement, manual placement, ghost preview, best spots, optimizer sizing and the energy totals all call `estimatePanelYield`.
- **Formula (per panel, per month):**
  $$E_{p,m} = \frac{P_{\text{STC},p}}{G_{\text{STC}}} \times \overline{POA}_{p,m} \times \text{IAM}_m \times f_{T,m} \times (1 - L_{\text{sys}}), \qquad E_p = \sum_m E_{p,m}$$
  - $P_{\text{STC},p}$ rated module power (kW); area and efficiency are already inside it, so they are not multiplied in again. $G_{\text{STC}} = 1\ \text{kW/m}^2$.
  - $\overline{POA}_{p,m}$ plane-of-array light of month $m$, averaged over the roof cells the panel covers. NASA POWER's monthly all-sky sunlight is split into direct (beam) and diffuse using NASA's own monthly diffuse value (`ALLSKY_SFC_SW_DIFF`). The beam part is transposed to the panel plane with the clear-sky sun-path profile and reduced by each cell's beam-weighted unblocked fraction from the shadow raycast. The diffuse part is reduced by each cell's sky-view factor (hemisphere raycast against parapets, obstacles and neighbouring buildings). A small ground-reflected term (albedo 0.18, not shaded) is added.
  - $\text{IAM}_m$ glass-angle loss, Martin–Ruiz model with $a_r = 0.16$ (pvlib default; provisional, not confirmed as PVGIS's internal value).
  - $f_{T,m}$ module-temperature factor: Faiman model ($U_0 = 26.9$, $U_1 = 6.2$, free-standing c-Si values from PVGIS/JRC) driven by NASA monthly mean air temperature (`T2M`), mean daily temperature range (`T2M_RANGE`, as a cosine daily cycle peaking at 15:00) and wind at 2 m (`WS2M`). Power changes by the panel's temperature coefficient: 400 W $-0.35$ %/K and 450 W $-0.30$ %/K (technology-typical values), other panels a generic $-0.40$ %/K (provisional). Low-light efficiency loss is not modelled.
  - $L_{\text{sys}} = 14\%$ lumped system loss (inverter, cables, mismatch, soiling, ageing). The former 82% performance ratio is gone, because temperature and angle losses are now modelled separately.
- **Fallbacks (always labelled):** without NASA POWER data the light comes from the clear-sky model, the result is labelled "clear-sky estimate, no weather adjustment" and temperature is not modelled. A month without a valid NASA diffuse value uses the clear-sky model's diffuse share for that month. A month with missing temperature inputs is computed without the temperature factor.
- **PVGIS check (a model-to-model annual comparison, not real-world validation):** PVGIS 5.3, 1 kWp, 10° south, unshaded, recorded fixtures. Annual difference: Dhaka −0.8%, Phoenix +1.1%, London +2.7%. Monthly agreement is not claimed: Dhaka's months differ by up to about 19% because NASA's satellite record and PVGIS's ERA5 disagree on Dhaka's sunlight; this is reported, not tuned.
- **Not modelled:** spectral effects, low-light losses, circumsolar diffuse (isotropic sky), reflections off walls, roof-mounted heating beyond the free-standing values, bifacial gain.
- **Totals:** system kWh is exactly the sum of per-panel kWh; monthly totals are the sums of per-panel monthly values.

### Stage 4: Financial & Environmental Derived Metrics
- **Capex:** $\text{Base Permitting Fee} + (\text{Installed kW} \times \text{Cost/kW})$
- **Annual Savings:**
  $$\text{Savings} = (\text{Self-Consumed kWh} \times \text{Tariff}) + (\text{Surplus kWh} \times 0.5 \times \text{Tariff})$$
- **Payback:** $\frac{\text{Total Capex}}{\text{Annual Savings}}$ (guarded: returns `null` if tariff $\le 0$).
- **Carbon Offset:** $\text{Annual kWh} \times \text{Grid Emission Factor}$ ($0.637\text{ kg CO}_2\text{/kWh}$ for Bangladesh, $0.420\text{ kg CO}_2\text{/kWh}$ global).

---

## 3. Data Storage & Privacy Footprint

- **No Persistent Database Required:** All geometric calculations are executed in-memory on the client.
- **LocalStorage Usage:**
  - `roofray_language`: Stores selected language preference (`'en'` or `'bn'`).
  - `nasa_power_v2_{lat}_{lon}`: Caches NASA POWER API responses with a 7-day TTL.
- **Server Ephemeral Memory:** In-memory sliding window rate limiting table (stores hashed client IP and timestamps with 60-second TTL). No personal data or user credentials are ever stored.
