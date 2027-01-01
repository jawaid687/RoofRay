# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

RoofRay has two equal primary users, both in Bangladesh:

- **Home and building owners** deciding whether rooftop solar is worth it: how many panels fit, what
  they would produce, what they would cost and when they would pay back. They may know no solar terms.
- **Solar installers** preparing a first estimate for a customer. They need control over the layout
  and the figures behind the answer.

Competition judges are the audience for the next stage. They see the product in a short, supervised
desktop demo.

## Product Purpose

RoofRay plans rooftop solar on a 3D model of a neighbourhood: sun and shade simulation, panel layout,
and estimates of energy, money and CO₂, with a printable report and an optional AI advisor. It gives a
first estimate before anyone pays for a full site survey.

Success for the next stage is winning the International AI Builders Congress 2026 (Idea to Unicorn,
team project) with a clear, convincing desktop demo.

## Positioning

A deterministic 3D physics model (sun position, shadows from roof equipment and neighbouring
buildings) produces every figure. The AI advisor explains those results and never computes them.

## Operating Context

- Two views of one project: Simple mode, the guided route, and Advanced, which adds manual panel
  layout. Switching keeps the layout.
- The pitch is three minutes, with a one-minute live demo: Dhaka, then Run Demo, on the default
  building.
- The current priority is desktop. Phone and touch layouts must keep working; phone polish is deferred.
- English and Bangla.

## Capabilities and Constraints

- The 8 buildings are samples, not real addresses.
- Automatic and manual panel layout, annual and live shade analysis, economics in BDT and USD,
  CO₂ estimates, printable report, autosave, product tour and guided demo.
- Links can open a chosen city, building, date and time. The report's "Copy plan link" makes a link that
  carries the whole plan, panels included, in its #fragment.
- Economics also shows an example loan (monthly payment against bill savings) and a load-shedding backup
  estimate; Advanced mode adds an installer quote sheet to the report.
- Dhaka and BDT are the defaults. Light theme is the default, with a dark toggle.
- Weather comes from NASA POWER, with a disclosed clear-sky fallback.
- The optional advisor uses Gemini and costs real credits per request.
- Stack and engineering rules: `CLAUDE.md`. Current state: `ROOFRAY_HANDOFF.md`.

## Brand Commitments

- Name: RoofRay. The current logo is the Roofline wordmark with the house, panel and sun mark.
- English and Bangla are equal. This is the one commitment all design work must protect.

## Evidence on Hand

- Model-to-model comparison with PVGIS: annual estimates within 3% for Dhaka, Phoenix and London.
  Monthly agreement is not claimed. Source: `ROOFRAY_COMPETITION_READINESS.md`.
- Demo example: 26 panels, 10.4 kW, about 11,800 kWh a year and about 3.7 years simple payback (BERC slab rates, Dhaka market prices; was 7.5 years at the old flat ৳10.50 and ৳85,000/kW), at an
  assumed tariff and installed cost. Source: `docs/three-minute-pitch.md`.
- Reference data: `tests/fixtures/solarReferenceData.ts`.
- Absent, so never to be implied: comparison with a metered system, verified tariffs, installed costs
  or emission factors, regulatory compliance checks, real-phone testing, customers, testimonials.
- The pitch's unsourced opening figures (two-week survey, over $1,000, 30% to 50% loss) were cut on 2027-01-01; the opening is now qualitative.

## Product Principles

1. English and Bangla are equal: every new screen and message ships in both.
2. Serve both users: an owner reaches an answer without solar terms, and an installer can reach the
   detail and control behind it.
3. Every figure comes from the model, and the same figure reads the same everywhere.
4. State estimates as estimates. No validation or compliance claim without a source.
5. Never silently lose or overwrite a saved project.

## Accessibility & Inclusion

- Full Bangla parity. No formal accessibility standard has been set.
