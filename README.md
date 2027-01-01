<div align="center">

<img src="public/logo.svg" alt="RoofRay" width="260">

**See what solar could do for a roof before anyone pays for a site survey.**

3D rooftop solar planning for home owners and installers in Bangladesh, in English and বাংলা.

### [Open the live app](https://roofray.roofray.workers.dev/app)

[Home page](https://roofray.roofray.workers.dev) · [Watch the demo](https://roofray.roofray.workers.dev/app?tour=true) · [Step-by-step guide](https://roofray.roofray.workers.dev/app?guide=true) · [Documentation](docs/)

</div>

![RoofRay showing a panel layout on a 3D roof beside its cost, savings and payback](docs/images/planner.jpg)

## What it does

1. **Pick a roof.** Choose a city and one of 30 sample buildings: eight larger ones and 22 houses with flat or sloped roofs.
2. **See the sun and shade.** Move through the day or the year and watch shadows from roof equipment and
   neighbouring buildings cross the roof.
3. **Get a panel layout.** RoofRay places panels to meet your electricity use, give the best value, keep the
   cost low or make the most power. Advanced mode lets you place, move and turn panels by hand.
4. **Read the answer.** See the cost, the monthly bill before and after, the payback time and the output in
   each month.
5. **Print a one-page report.** One black-and-white A4 page, written for the owner, with a short block for the
   installer.

Plans save automatically in your browser. Choose a building again and its latest plan for that city comes back,
or open one of the last five from **Saved plans**. They stay on that device; there is no account.

**Solar Buddy**, an optional AI advisor, explains the results. It never calculates them.

## The report

| English | বাংলা |
| :---: | :---: |
| ![One-page solar report in English](docs/images/report-en.png) | ![One-page solar report in Bangla](docs/images/report-bn.png) |

## How the figures are made

Every figure comes from a deterministic model, so the same inputs always give the same answer.

| Step | Method |
|---|---|
| Sun position | NOAA solar position equations |
| Shade | Rays traced from each 0.8 m roof cell to the sun and sky, against buildings, parapets and roof equipment |
| Weather | NASA POWER monthly averages, with a labelled clear-sky estimate when they are unavailable |
| Panel output | Sunlight on the tilted panel, less glass-angle, temperature and 14% system losses |
| Money | A flat electricity price, installation cost, yearly upkeep, a new inverter in year 10 and panel ageing |

Prices, costs and the credit for surplus power can all be changed in the app.

### What to keep in mind

- **These are estimates, not quotations.** A real installation needs a site survey, a structural check and
  approval from the electricity company.
- **The buildings are samples**, not real addresses.
- **Payback time covers the installation cost only.** The 20-year result also counts upkeep and the new inverter.
- **Bangladesh bills use the BERC residential slab rates from the June 2026 bill**, with 5% VAT and monthly net
  metering ([sources](docs/research/bd-residential-tariff-2026.md)). Surplus earns ৳10.50 a unit to February 2030
  under the 2025 net-metering incentive; after that the app assumes half of that. Demand charge and meter rent are
  left out. Installation prices are Dhaka supplier prices from September 2026, not dollar prices converted.
- **Accuracy so far:** a model-to-model annual comparison with PVGIS 5.3 agrees within 3% for Dhaka, Phoenix and
  London. It is not real-world validation against a metered system.
- **Loan and backup are examples:** 5.5% over 5 years (Bangladesh Bank green refinance rate) and a 5 kWh battery
  for 500 W of essentials. Battery and hybrid inverter prices are not included.
- **Not modelled:** price rises, time-of-use rates, reflections from walls, and shade from trees or
  from one panel onto another.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.19 or later.

```bash
git clone https://github.com/jawaid687/RoofRay.git
cd RoofRay
npm ci
npm run dev
```

Open <http://localhost:3000/app>.

### Turn on Solar Buddy (optional)

Everything else works without a key. To use Solar Buddy, copy the example file and add a
[Google Gemini key](https://aistudio.google.com):

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY=your_key_here
```

The key stays on the server. Never commit `.env`, and never give the key a `VITE_` prefix.

## Test and build

```bash
npm test              # calculations, app logic and wording
npm run test:worker   # the Cloudflare Worker
npm run build         # type check and production build
```

`test:gemini`, `test:integration`, `test:browser`, `test:wrangler` and `test:all` can call Gemini and use paid
credits.

## Deployment

The live site runs on [Cloudflare Workers](https://workers.cloudflare.com), which serves both the app and the
advisor's API. Cloudflare builds the repository automatically, and `main` is the live version.

To run your own copy:

```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY   # only for the advisor
npm run build
npm run deploy
```

## Built with

React 19, TypeScript, Vite, Zustand and Tailwind CSS. Three.js and React Three Fiber draw the 3D view, and
Google Gemini powers the advisor.

## Where things are

| Folder | What is in it |
|---|---|
| `src/simulation` | Sun position, shade and the yearly roof analysis |
| `src/calculations` | Panel output, money and CO₂ |
| `src/optimization` | Automatic panel layout |
| `src/three` | The 3D scene |
| `src/components` | Planner, economics, report and other screens |
| `src/store` | App state and saved plans |
| `src/site` | The home page and online documentation |
| `src/i18n` | English and Bangla text for the planner |
| `src/rag`, `src/server` | The advisor and its reference library |
| `src/worker` | The Cloudflare Worker |
| `tests` | Tests |
| `docs` | Product, architecture and data notes |

Start with the [product overview](docs/product-overview.md), the
[system architecture](docs/system-architecture.md) or the [data sources](docs/data-sources.md).

## Credits and license

Sun position equations by NOAA. Weather data from the NASA Langley Research Center POWER project. Annual
comparison data from PVGIS, European Commission Joint Research Centre.

Released under the [MIT License](LICENSE).
