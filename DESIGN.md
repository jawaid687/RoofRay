---
name: RoofRay
description: Rooftop solar planner; current system, recorded before the redesign
colors:
  sun-amber: "#f5b83d"
  amber-ink: "#a14d08"
  page: "#f4f7fb"
  surface: "#ffffff"
  surface-sunken: "#eef2f8"
  border: "#dbe3ee"
  border-control: "#7a89a4"
  ink: "#0f172a"
  ink-secondary: "#334155"
  ink-muted: "#55637a"
  success: "#16a34a"
  warning: "#d97706"
  danger: "#dc2626"
  info: "#0284c7"
  night-page: "#0b1220"
  night-surface: "#111a2b"
  night-surface-raised: "#18233a"
  night-border: "#24324a"
  night-ink: "#e6edf7"
typography:
  display:
    fontFamily: "Inter, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "2.5rem"
    lineHeight: "3rem"
  headline:
    fontFamily: "Inter, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "1.75rem"
    lineHeight: "2.25rem"
  body:
    fontFamily: "Inter, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
    fontSize: "0.875rem"
    lineHeight: "1.25rem"
  label:
    fontFamily: "Inter, Hind Siliguri, Noto Sans Bengali, system-ui, sans-serif"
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
    backgroundColor: "{colors.sun-amber}"
    textColor: "#0b1220"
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

This records what the code does today (`src/index.css`, `tailwind.config.js`,
`src/components/ui`). It is the starting point for a redesign, not a target to protect.

## Overview

**Creative North Star: "The Instrument Panel"** (descriptive, taken from code comments)

A 3D roof view beside a dense panel of bordered cards, with an amber accent on a blue-grey neutral
ramp. White by default; a dark theme behind the `.dark` class. It does not follow the OS setting.

**Key Characteristics:**
- Small, dense text: `text-xs` is used about five times as often as `text-sm`.
- Many rounded bordered containers, often nested.
- Six status and hue families (amber, emerald, sky, purple, rose, cyan) beyond the accent.

## Colors

### Primary
- **Sun Amber** (#f5b83d): filled primary buttons and selected segments, with dark ink. Amber text on
  white uses **Amber Ink** (#a14d08).

### Neutral
- Light: page, surface, sunken surface, two border strengths, three ink strengths.
- Dark: navy page and surfaces (`night-*`).

### Status
- success, warning, danger, info. Text uses darker shades of each. Components also use raw Tailwind
  hue classes, remapped per theme in `index.css`.

## Typography

Inter with Hind Siliguri for Bangla, loaded from Google Fonts. JetBrains Mono is declared and
`font-mono` is still used widely. Weights run mostly bold and semibold.

## Layout

A 3.5rem header, then the 3D view beside a side panel. Portrait screens under 1024px use a bottom
sheet over the view. Spacing is a mix of 4, 6, 8, 10, 12, 16 and 20px steps.

## Elevation & Depth

Borders carry most separation. `--panel-shadow` (`0 4px 16px -6px`) on floating panels, two "glow"
shadows that are ordinary soft shadows, and a 1px hover lift on interactive cards.

## Shapes

`rounded-lg` (8px) for controls, `rounded-xl` (12px) for cards, `rounded-2xl` for larger panels and
full rounding for pills.

## Components

- **Buttons** (`primitives/Button.tsx`): primary, secondary, ghost; 2px accent focus outline;
  50% opacity when disabled; at least 44px on touch.
- **Tabs** (`primitives/Tabs.tsx`): selected tab is a bordered sunken chip with amber text.
- **Segmented control**: selected option filled amber.
- **Panels**: `.glass-panel` is a solid bordered surface with a shadow (not translucent glass).
- **Grid backgrounds**: `.cad-grid-bg` draws a 24px blueprint grid.

## Do's and Don'ts

### Do:
- **Do** keep English and Bangla parity and 44px touch targets.
- **Do** keep one meaning per roof colour in both the 3D view and the charts.

### Don't:
- **Don't** put text under 12px.
- **Don't** change the printed report's light values.
