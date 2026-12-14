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
  $$E_{p,m} = \frac{P_{\text{STC},p}}{G_{\text{STC}}} \times \overline{POA}_{p,m} \times f_m \times \text{PR}, \qquad E_p = \sum_m E_{p,m}$$
  - $P_{\text{STC},p}$ rated module power (kW); area and efficiency are already inside it, so they are not multiplied in again. $G_{\text{STC}} = 1\ \text{kW/m}^2$.
  - $\overline{POA}_{p,m}$ clear-sky plane-of-array irradiation (kWh/m²) of month $m$, averaged over the roof cells the panel covers. It comes from the annual raycast analysis run at the installed 10° tilt, so shading is already included (a shaded sample keeps only its diffuse part).
  - $f_m = H^{\text{NASA}}_{\text{all-sky},m} / H^{\text{model}}_{\text{clear-sky},m}$ (monthly horizontal irradiation). This scales the clear-sky POA to NASA POWER's measured climatology month by month. It is an approximation: it assumes the clear-sky tilt transposition and beam/diffuse split also hold under clouds.
  - $\text{PR} = 0.82$ (inverter, wiring, soiling, temperature; shading excluded).
- **Fallback:** without valid NASA POWER data for the analysis location, $f_m = 1$ and results are labelled "clear-sky estimate, no weather adjustment".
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
