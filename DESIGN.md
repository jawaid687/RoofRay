---
name: RoofRay
description: Rooftop solar planner, "Morning mist"
colors:
  sage: "#566f62"
  sage-ink: "#4a6456"
  page: "#eeeee7"
  surface: "#f7f6f1"
  surface-sunken: "#e8eeea"
  border: "#e0e2da"
  border-control: "#76857c"
  ink: "#2b342f"
  ink-secondary: "#46524b"
  ink-muted: "#5c675f"
  success: "#16a34a"
  warning: "#d97706"
  danger: "#dc2626"
  info: "#4f6f68"
  night-page: "#252c29"
  night-surface: "#2b332f"
  night-surface-raised: "#35403a"
  night-border: "#3f4b45"
  night-ink: "#e6ebe8"
  night-sage: "#a3bcae"
  roof-green: "#1faa4b"
  roof-yellow: "#ffd21f"
  roof-red: "#e53935"
  roof-blocked: "#6b7280"
typography:
  display:
    fontFamily: "Public Sans, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "2.5rem"
    lineHeight: "3rem"
  headline:
    fontFamily: "Public Sans, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "1.75rem"
    lineHeight: "2.25rem"
  body:
    fontFamily: "Public Sans, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "0.875rem"
    lineHeight: "1.25rem"
  label:
    fontFamily: "Public Sans, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "0.75rem"
    lineHeight: "1rem"
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
components:
  button-primary:
    backgroundColor: "{colors.sage}"
    textColor: "#ffffff"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
  button-secondary:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
  button-ghost:
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
---

# Design System: RoofRay

## Overview

**Creative North Star: "Morning mist"** (chosen by the owner from previews)

A quiet, bill-like planner around a still 3D roof. The shell is off-white or soft slate-green with one
sage accent; only the roof data is saturated. White theme by default; dark behind the `.dark` class.

**Key Characteristics:**
- One accent; no per-section hues.
- Roof data blends green, yellow, red by percentage; grey is blocked.
- Motion on the right-hand panel and on hover, never behind the 3D view.

## Colors

- **Sage** (#566f62 light, #a3bcae dark): primary actions, selection, key figures. Text on it is
  `--on-accent` (white in light, dark green in dark).
- **Neutrals**: green-grey, off-white in light and lifted slate-green in dark.
- **Roof data** (`src/utils/roofColors.ts`): sun map and panels share one blend, red through yellow to
  green, by percentage. It starts at the roof's lowest share (never above 90%) and ends at 100%.
- Legacy `amber-*`, `sky-*` classes resolve to the accent; warnings use the `warning` token.

**The Data Blend Rule.** Each percentage gets its own colour; no fixed bands on the roof.

## Typography

Public Sans with Hind Siliguri for Bangla, from Google Fonts. Text is 12px or larger.

## Layout

A 3.5rem header, the 3D view beside a side panel; a bottom sheet on portrait screens under 1024px.

## Elevation & Depth

Borders first; one soft shadow on floating panels.

## Shapes

8px controls, 12px cards. The monthly bill is ruled lines, not a card.

## Components

- **Tabs**: plain labels; a 2px sage underline slides to the selected tab (500ms, ease-out).
- **Panel content**: rows slide in on tab change; off for reduced motion.
- **Monthly bill**: two ruled lines, both marked estimate, with the rate and exclusions stated.
- **Buttons**: primary filled sage, secondary bordered, ghost; 44px on touch.
- **Solar report** (`.report-sheet`): one A4 page, black on white in both themes. Ruled tables like a bill, a
  20-year payback bar, a scale roof plan and monthly bars; labels and figures instead of sentences.
- **Logo**: a house with a rooftop panel and sun beside the Roofline wordmark, all in one colour (sage); the mark alone on a sage tile is the favicon.

## Do's and Don'ts

### Do:
- **Do** keep English and Bangla parity.
- **Do** label money from the flat tariff as an estimate.

### Don't:
- **Don't** animate behind the 3D view.
- **Don't** add colour, paragraphs or a second page to the printed report.
