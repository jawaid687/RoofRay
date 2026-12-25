# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is a Bangladeshi home or building owner deciding whether rooftop solar is worth it:
how many panels fit, what they would produce, what they would cost and when they would pay back.

Competition judges see the product in a short, supervised desktop demo. They are the audience for the
next stage; the property owner is who the product is for and whose story the demo tells.

## Product Purpose

RoofRay plans rooftop solar on a 3D model of a neighbourhood: sun and shade simulation, panel layout,
and estimates of energy, money and CO₂, with a printable report and an optional AI advisor.

Success for the next stage is winning a competition with a clear, convincing desktop demo.

## Positioning

A deterministic 3D physics model (sun position, shadows from roof equipment and neighbouring
buildings) produces every figure. The AI advisor explains those results and never computes them.

## Operating Context

- Desktop first. Phone and touch layouts must keep working.
- Two ways in: Simple mode (Discover, Analyze, Design, Understand) and Advanced Studio. Switching
  keeps the layout.
- Demos can use the guided demo (Run Demo).
- English and Bangla.

## Capabilities and Constraints

- The 8 buildings are samples, not real addresses.
- Automatic and manual panel layout, annual and live shade analysis, economics in BDT and USD,
  CO₂ estimates, printable report, autosave and share link.
- Weather comes from NASA POWER, with a disclosed clear-sky fallback.
- The optional advisor uses Gemini and costs real credits per request.
- Stack and engineering rules: `CLAUDE.md`. Current state: `ROOFRAY_HANDOFF.md`.

## Brand Commitments

- Name: RoofRay, with the existing logo.
- Light theme by default; dark theme kept as a toggle.

## Evidence on Hand

- Model-to-model comparison with PVGIS: annual estimates within 3% for Dhaka, Phoenix and London.
  Monthly agreement is not claimed. Source: `ROOFRAY_COMPETITION_READINESS.md`.
- Reference data: `tests/fixtures/solarReferenceData.ts`. Pitch: `docs/three-minute-pitch.md`.
- Absent, so never to be implied: comparison with a metered system, verified tariffs, installed costs
  or emission factors, regulatory compliance checks, real-phone testing, testimonials.

## Product Principles

1. Every figure comes from the model, and the same figure reads the same everywhere.
2. State estimates as estimates. No validation or compliance claim without a source.
3. An owner should be able to reach an answer without knowing solar terms; detail is there on request.
4. English and Bangla are equal: every new screen and message ships in both.
5. Never silently lose or overwrite a saved project.

## Accessibility & Inclusion

- Full Bangla parity. No formal accessibility standard has been set.
