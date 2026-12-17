---
name: "ReconForge OS — Design System"
description: "High-precision dark-mode developer-tool design system with deep navy surfaces, a single cyan accent, and monospace telemetry typography."
---

## Overview

ReconForge OS is an automated reconnaissance framework built for security engineers, penetration testers, and infrastructure teams who demand deterministic speed and strict scope safety. The visual language combines **Minimalism** and **Technical Precision**: generous negative space, crisp 1px structural hairlines, and flat tonal navy surfaces without gradients, blur effects, or stock photography.

- **Audience:** Security engineers, red-team operators, and DevSecOps practitioners.
- **Polarity:** Dark mode by default (`#0E1320` deep navy surface), paired with high-contrast cool-white text (`#DEE2F5`) and a single electric cyan accent (`#22D3EE` / `#8AEBFF`).
- **Restraint:** No gradients, no decorative glows, no stock imagery. Every visual element earns its place as telemetry, architecture, or safety guarantee.

## Colors

The palette pairs deep navy-black surfaces with a single cyan accent for primary actions, active pipeline nodes, and key telemetry.

- **Primary / Accent:** Crisp cyan (`#22D3EE` container, `#8AEBFF` high-contrast foreground) reserved strictly for the primary CTA, active status indicators, and pipeline flow connectors.
- **Surfaces:** Layered deep navy neutrals (`#090E1B` to `#252A38`) create hierarchy through subtle tonal steps and `1px` `outline-variant` borders.

```yaml
colors:
  light:
    primary: "#006877"
    on-primary: "#FFFFFF"
    primary-container: "#22D3EE"
    on-primary-container: "#005763"
    secondary: "#33656F"
    on-secondary: "#FFFFFF"
    secondary-container: "#B8EBF7"
    on-secondary-container: "#3A6B76"
    tertiary: "#835400"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFB13B"
    on-tertiary-container: "#6E4600"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    success: "#146C2E"
    on-success: "#FFFFFF"
    success-container: "#C4EED0"
    on-success-container: "#072711"
    background: "#FAF8FF"
    on-background: "#161B29"
    surface: "#FAF8FF"
    surface-dim: "#D5D9EC"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F3FF"
    surface-container: "#EAEDFF"
    surface-container-high: "#E4E7FB"
    surface-container-highest: "#DEE2F5"
    on-surface: "#161B29"
    surface-variant: "#D7E5E9"
    on-surface-variant: "#3C494C"
    outline: "#6C797D"
    outline-variant: "#BBC9CD"
    inverse-surface: "#2B303E"
    inverse-on-surface: "#EEF0FF"
    inverse-primary: "#2FD9F4"
  dark:
    primary: "#8AEBFF"
    on-primary: "#00363E"
    primary-container: "#22D3EE"
    on-primary-container: "#005763"
    secondary: "#9DCFDA"
    on-secondary: "#00363E"
    secondary-container: "#1B5059"
    on-secondary-container: "#8FC0CC"
    tertiary: "#FFD6A3"
    on-tertiary: "#462B00"
    tertiary-container: "#FFB13B"
    on-tertiary-container: "#6E4600"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    success: "#6DD58C"
    on-success: "#003919"
    success-container: "#0F5223"
    on-success-container: "#C4EED0"
    background: "#0E1320"
    on-background: "#DEE2F5"
    surface: "#0E1320"
    surface-dim: "#0E1320"
    surface-bright: "#343948"
    surface-container-lowest: "#090E1B"
    surface-container-low: "#161B29"
    surface-container: "#1A1F2D"
    surface-container-high: "#252A38"
    surface-container-highest: "#303443"
    on-surface: "#DEE2F5"
    surface-variant: "#3C494C"
    on-surface-variant: "#BBC9CD"
    outline: "#859397"
    outline-variant: "#3C494C"
    inverse-surface: "#DEE2F5"
    inverse-on-surface: "#2B303E"
    inverse-primary: "#006877"
```

## Typography

A three-role type system balances editorial clarity with engineering precision. **Geist** drives display headlines and section titles with tight tracking. **Recursive** handles readable prose and feature descriptions. **Geist Mono** renders all quantitative metrics, pipeline stage identifiers, CLI flags, and methodology captions with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Geist"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Geist"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Geist"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Geist"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Geist"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Recursive"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Recursive"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Geist"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Recursive"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  mono-metric:
    fontFamily: "Geist Mono"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.75px
  mono-metric-mobile:
    fontFamily: "Geist Mono"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  mono-code:
    fontFamily: "Geist Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-label:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
```

## Layout & Spacing

Desktop layouts use a **Fixed-Max-Width 12-Column Grid** (`max-w-6xl` / `1152px` centered) with generous vertical section cadence (`64px`–`96px`) to let telemetry and architecture breathe. On mobile viewports (`<768px`), multi-column stat rows and architecture strips stack cleanly to a single column or scrollable horizontal track.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies exclusively on **Tonal Layers** and **Low-Contrast Outlines** (`1px solid` `outline-variant`). Shadows, gradients, and backdrop blurs are prohibited so the interface reads like an authentic systems engineering instrument.

## Shapes

Corners are crisp and restrained to match a technical CLI/systems aesthetic. Interactive buttons and structural tiles use `6px`–`8px` radii; status badges use `4px` or `full` pills only when indicating live state.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are immediate and mechanical—hover states and border highlights resolve in `120ms` with `ease-out`. Nothing loops, pulses decoratively, or animates layout geometry.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Precise, verifiable, and unadorned. State exact tools, protocols, and mechanisms rather than adjectives.
- **Capitalisation:** Sentence case for headings, feature bullets, and captions; title case for primary product names and CTA buttons (`Inspect Architecture`).
- **Numbers & Methodology:** Every performance figure uses monospace `tabular-nums` and is paired with a concise methodology or source caption underneath.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
