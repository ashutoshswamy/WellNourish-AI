---
name: WellNourish AI
description: Clean, minimal health SaaS. One dot is 10 kcal, and dots make the day, the week and the grocery list.
colors:
  paper: "#f6f9f7"
  surface: "#fdfefd"
  sunken: "#eaf0ec"
  ink: "#10201a"
  ink-2: "#44554d"
  ink-3: "#5c6d65"
  line: "#dbe4df"
  accent: "#0d6b4c"
  accent-hover: "#0a563d"
  accent-soft: "#dcefe5"
  on-accent: "#fbfefc"
  danger: "#b3261e"
  danger-soft: "#fbe9e7"
  protein: "#0d6b4c"
  carbs: "#efb23e"
  fat: "#ee7856"
  dark-paper: "#0b1210"
  dark-surface: "#121b18"
  dark-ink: "#e9f1ed"
  dark-accent: "#62cfa0"
typography:
  display:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 4.7vw, 4.25rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  section:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.25rem)"
    fontWeight: 600
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  field: "12px"
  panel: "20px"
  pill: "999px"
spacing:
  control-height: "46px"
  tap-min: "44px"
  nav-height: "64px"
---

# Design System: WellNourish AI

## Overview

**Creative North Star: "One dot is 10 kcal."**

Food energy is drawn as dots, packed like a sunflower head. A day is a bloom of dots: protein at the heart, then carbs, then fat. On the landing page a day is a ring, each macro an arc as long as its share, with the total in the middle; the same dots then regroup into four meals, seven days and a grocery list as you scroll. In the app every meal and day has its own bloom, sized by its calories. There are no photographs, illustrations or generated images; the data is the picture.

Everything around the dots stays quiet: near-white ground, one typeface, one green, generous space.

## Colors

- **Accent green** is the only action and selection colour.
- **Protein, carbs and fat** colours are data. Never use them for interface chrome.
- **Accent soft** marks the current item and the closing panel.
- **Danger** is for errors and allergies.
- Dark mode is the same system on a deep green-black. Tokens swap in `app/globals.css`; components never name a theme.

## Typography

Onest only. Hierarchy comes from size and weight (400, 500, 600). Labels are sentence case at 14px in Ink 2. Figures are tabular. No uppercase labels, no eyebrows above headings, no monospace.

## Layout

Content sits in a max-w-7xl container. Panels (`.panel`) are for working surfaces only; marketing copy sits straight on the ground. No panel inside a panel. Below `lg` everything is one column and the story canvas pins to the top third of the screen.

## Components

- `Bloom` draws macros in grams as dots. Pass the same `scale` to blooms that should be compared by size. Remount with a `key` to replay the opening.
- `MacroKey` is the bloom's legend, and always accompanies a large one.
- `Story` is the landing canvas. `layout(stage, n)` holds each arrangement.
- `.btn-primary`, `.btn-secondary`, `.choice` (every toggle), `.field`, `.badge`, `.link`, `.slider`.

## Icons

Heroicons only (`@heroicons/react/24/outline`), drawn at stroke 2 through one rule in `app/globals.css`. If Heroicons has no glyph for something (foods), use the word. The one exception is the social brand marks in the footer.

## Motion

Native CSS and one canvas; no animation library. Calm, no overshoot in the interface: `cubic-bezier(0.16, 1, 0.3, 1)`. Dots move on springs of slightly different stiffness so a regroup flows. Each movement explains something: a regroup, a changed value, a completed item. The canvas stops when off screen. With reduced motion the dots jump straight to their places.

## Do's and Don'ts

- Do keep dot counts true: 4, 4 and 9 kcal per gram, 10 kcal per dot. Say so where the unit changes.
- Do label sample data as sample.
- Don't add stock photos, generated images or decorative illustrations.
- Don't draw focus rings or halos. Focus shows as one accent border on fields, an underline on text controls and a fill on icon buttons.
- Don't use a second accent, gradients, glass or coloured shadows.
