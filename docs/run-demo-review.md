# Do we need Run Demo?

Reviewed 2026-12-25 on `ui-tweaks` (`9fbd636` plus uncommitted work). "Measured" means the store was run
with a script. Nothing was checked in a browser.
Short paths: `store` = `src/store/useSolarStore.ts`, `persist` = `src/store/projectPersistence.ts`.

**Done afterwards (2026-12-25):** the four suggested changes that apply, except resetting custom taka prices;
the demo now waits for its work, and prices stay with their currency. The text below describes the state before.

## Verdict
**Not as a public feature. Keep it for now as a presenter tool, then remove it after the competition if
nobody presents with it.**

| Audience | Need it? | Confidence |
|---|---|---|
| Presenter and judges | Useful, not essential. It gives the pitch figures in one click, but runs 10 s against a 60 s script. | Medium |
| Home owners | No. The guide does this job better, on their own building. | High on the overlap, medium on behaviour (no usage data) |
| Installers | No. It replaces their city, demand, goal and layout. | High |

Suggested change:
1. Remove the Space shortcut.
2. Point the public "guided tour" links to the guide, or name them as a demo.
3. Move Run Demo from the main header button to the Help menu.
4. If it stays public, reset custom prices when it starts. On stage, the script's private window avoids this.

## 1. Who it is for, per the documents
- **Judges and presenter:** the pitch's one-minute live part is "Dhaka, then Run Demo" (`PRODUCT.md:39-40`,
  `docs/three-minute-pitch.md:25,48`). A team role directs it (`docs/team-roles.md:72`). The code calls the
  button "Primary Hackathon CTA" (`src/components/layout/Header.tsx:116`).
- **Home owners and installers:** they are the two primary users (`PRODUCT.md:11-16`), but no document read here
  gives the demo a job for either. They reach it through public buttons (section 4).
- "Do not break existing guided demo" is listed as a non-negotiable rule (`docs/submission-checklist.md:20`).
  The file does not say whether the organisers or the team set it.

## 2. What it does
Code: `store:2208-2271`. The timers are fixed; steps do not wait for each other's work.

| Step | Starts | Lasts | Action |
|---|---|---|---|
| 1 | 0 s | 1.5 s | Sets Dhaka and BDT; uses the selected building, or the first one |
| 2 | 1.5 s | 2.7 s | Sweeps the sun from 08:00 to 16:30 in about 2 s, then sets 13:00 |
| 3 | 4.2 s | 2.0 s | Turns the heatmap on, runs the annual analysis |
| 4 | 6.2 s | 1.6 s | Resets monthly use to the building's default |
| 5 | 7.8 s | 2.0 s | 400 W panel, goal "need", generates a layout |
| 6 | 9.8 s | until closed | Opens Economics; the banner stays |

It has no pause, back or next control, only close.
**What changes:** city, currency, monthly use, goal, panel type, layout, time of day and open tab. Simple/Advanced
does not change. The building changes only if none is selected (for example after Reset view). The building choice
is also remembered as made (`src/store/usePlanChoices.ts:37-40`).

**Saved project:** well protected. The last edit is flushed first (`store:2211`), saving pauses (`persist:865`), and
the demo plan is not written at the end (`persist:976-982`). Reloading `/app` before editing brings the project back.

**If started by accident:**
- There is no confirmation, although switching buildings has one (`src/store/useBuildingSwitch.ts`).
- Closing the banner stops later steps but does not restore anything (`store:2273-2277`).
- Undo does not bring the layout back. Measured: a 5-panel layout became 26; Undo then gave 27, an older state.
- The next edit saves the demo's plan over the project. The old one is kept as a `before_demo` backup, but no
  screen calls `restoreLatestBackup` (`persist:1137`), so a user cannot reach it.
- Nothing in `src` removes `?tour=true` from the address, so reloading that link should start the demo again.

**Custom prices are not reset.** Measured: a $0.30 tariff became ৳0.30 and the demo ended on a **140-year payback**.
`setCurrency` (`store:946`) keeps the number and changes the currency. This also affects normal currency switching.

## 3. Overlap
| | Run Demo | Guide (`src/tour/`) | City/building link |
|---|---|---|---|
| Plans the person's own choice | No | Yes | Opens it only |
| Ends on Economics with a plan | Yes | Yes (`tourSteps.ts:108`) | No |
| Teaches the controls | No | Yes, waits for the person | No |
| Goes at the person's pace | No | Yes | n/a |
| Sweeps sun and shadows | Yes | No | No, one fixed time |

Only the hands-free run and the automatic sun sweep are unique. The sun can also be moved by hand.

The figures do not depend on the demo. Measured with the recorded NASA data on Apex Lofts, calling the normal
analysis and layout actions with goal "need" gives the same 26 panels, 11,821 kWh and 7.5 years. The app's default
goal, "balanced", gives 25 panels and 7.3 years, so a manual presenter must choose the goal.

Nielsen Norman Group says upfront tutorials do not improve task performance and prefers help in context
(https://www.nngroup.com/articles/onboarding-tutorials/). That does not cover stage demos.

## 4. Cost
- **Code:** about 70 lines in the store, a 90-line banner, and 17 text keys per language, 8 of them unused
  (`src/i18n/translations.ts:1155-1173`; used keys: `DemoTourOverlay.tsx:20-30`).
- **Special cases:** saving (`persist:834,865,959-993,1024`), planner steps (`usePlannerStore.ts:186-191`), pickers,
  guide (`tourSteps.ts:165`, `TourOverlay.tsx:32`, `TourInvite.tsx:15`), phone sheet (`WorkspaceSheet.tsx:37-64,99-115`)
  and overlay layout (`workspaceLayout.ts:37-43,67-87`).
- **Tests:** 10 test files mention it.
- **Past bugs:** Space on a focused button started it (`MISTAKES.md:276`); remaining steps kept running after Stop
  (fixed in `9d3987f`); it used a different panel size from the rest of the app (fixed in `b187dfd`).
- **Space is still risky:** only a focused `BUTTON` is skipped (`src/App.tsx:174`), plus form fields
  (`src/hooks/dialogFocus.ts:47-55`). Space anywhere else starts it, and pressing it mid-demo restarts it.
- **Confusing labels:** these start the demo, not the guide: "Watch Guided Tour" (`translations.ts:1376`,
  `LandingPage.tsx:496`), "Run Guided Tour" (`src/pages/docsData.ts:706`, `DocsPage.tsx:1442`) and "6-Step Guided
  Demo" (`DocsPage.tsx:453-458`). Help offers a different guided tour. The runbook already notes this (`:256`).

## 5. What removal would require
- **Pitch:** rewrite the live minute and rehearse manual clicks (`three-minute-pitch.md:25,48`, `PRODUCT.md:39,48`).
- **Links:** the landing button and two docs buttons need a new target. `?tour=true` would just open the planner.
- **Tests:** `publicClaims.test.ts:9-30` pins the spoken figures through the demo; it must call the normal actions
  instead. `demoDefaults` mostly goes. `planner`, `tour`, `projectDataSafety`, `projectPersistence`,
  `workspaceLayout`, `mobileLayout`, `critiqueAdapt` and `critiqueType` need edits.
- **Saved data:** keep reading `before_demo` backups that already exist in browsers.
- **Styles and other documents:** `src/index.css`, checklist, KPI, overview, architecture, team roles, handoff, readiness.
- No calculation, normal planning step or guide step depends on it.

## 6. Both cases
**Strongest case for keeping:** the current goal is winning a supervised desktop demo (`PRODUCT.md:26-28`). One click
gives tested figures with no wrong turn on stage. Its saving rules are tested, and removal just before an event adds risk.

**Strongest case for removing:** it does not fit its main job well. The live script is about 150 words for 60 seconds,
but the demo is on Economics after 10, before the presenter has described the shadows. The same result takes a few
clicks at the presenter's pace. For everyone else it replaces work without asking, and the guide now covers the need.

**Stage risk either way:** the figures need NASA data. Measured offline, the demo gave 15 panels and 4.4 years, not
26 and 7.5. The script does tell the presenter to be online (`three-minute-pitch.md:24`).

**Missing evidence that could change this:**
- The event date, and whether judges use the app without a presenter. If they do, a visible demo is worth more.
- Whether checklist rule 5 comes from the organisers. If so, do not remove it before judging.
- A timed rehearsal: Run Demo against manual clicks.
- Any use by real owners or installers. No common analytics tool was found in `src`.

## Added check: fixed timers (measured in headless Chrome, 2026-12-25)
The steps run on fixed timers (`startDemoTour`, `src/store/useSolarStore.ts`): layout at 7.8 s, "Done" at 9.8 s.
With the analysis worker delayed by 3, 6 and 7 s the demo ended correctly. Delayed by 9 and 12 s it still said
"Done. Here are the estimated savings and payback" over an empty Economics page. At normal speed on this
computer it ended correctly, with 26 panels, 10.4 kW, 11,821 kWh a year and 7.5 years payback.
