# ReconForge OS — UI prototype (React)

A React + Vite + Tailwind port of the 10 Stitch-generated ReconForge OS
pages, wired together as a single-page app with a shared motion layer
(scroll reveals, decision pulses, counters, cross-page view transitions)
and routed navigation instead of 10 standalone HTML files.

## Run it

```bash
npm install
npm run dev
```

Open the printed localhost URL. The floating dock in the bottom-right
corner links every page; navigating through it uses the native [View
Transitions API](https://developer.chrome.com/docs/web-platform/view-transitions/)
where the browser supports it, with a silent fallback otherwise.

```bash
npm run build     # production build -> dist/
npm run preview   # serve the production build locally
```

## How this was built

The original design (`source-pages/`) came out of Google Stitch as 10
standalone HTML files sharing one design system
(`source-pages/reconforge_os_design_system.md`). `scripts/html2jsx.mjs`
converts each one into a React component — translating `class` →
`className` and similar attributes, escaping JSX-unsafe characters, and
moving each page's bespoke inline `<script>` into a `useEffect` so the
original vanilla-DOM logic (`querySelector`, `classList`, etc.) keeps
working unchanged against the React-rendered DOM, rather than being
hand-rewritten into React state.

```bash
npm run generate   # re-run the HTML -> JSX conversion from source-pages/
```

Re-running `generate` is safe and idempotent — it's how you'd pull in a
new Stitch export without hand-editing the generated pages.

## Structure

```
source-pages/           the original Stitch HTML exports (source of truth)
scripts/html2jsx.mjs     the converter
scripts/generate-pages.mjs   runs the converter over every page, writes routeManifest.js
src/pages/*.jsx          generated page components (one per source-pages/* folder)
src/motion/useMotionLayer.js   shared animation/interaction hook, used by every page
src/components/Dock.jsx  the page-switcher nav, built from routeManifest.js
src/App.jsx              routes
src/index.css            Tailwind + the full motion/animation layer (ported from motion.css)
tailwind.config.js        design tokens lifted from the Stitch design system
```

## What the motion layer adds

Generic, markup-agnostic wiring that attaches to the existing Stitch
component conventions (`data-component-id`, `tabular-nums`, plain text
like "ALLOWED"/"BLOCKED") rather than requiring per-page changes:

- Scroll-triggered reveal for cards, table rows, and list items
- Cursor-tracked spotlight + lift on interactive cards
- Magnetic hover on primary buttons
- Decision pulses: a green ring-pulse on "ALLOWED"/"AUTHORIZED" text, a
  red ring-pulse + shake on "BLOCKED"/"DENIED"/"REVOKED" — detected by
  content, not by page-specific markup
- Terminal-style sequential line reveal for any block that looks like a
  CLI/log panel (3+ consecutive monospace lines)
- Count-up animation for every `mono-metric` stat tile, preserving
  commas/units/decimals
- A rotating radar-sweep ring around the brand mark (`radar` /
  `shield_lock` icons)
- Same-document View Transitions on dock navigation

## Known gaps (stated plainly, not hidden)

- The ported inline scripts are intentionally still vanilla DOM code
  inside `useEffect`, not idiomatic React state — this was a deliberate
  tradeoff to port 10 pages' worth of bespoke interactivity quickly and
  correctly rather than hand-translate each one into hooks/state.
- No backend wiring — every page's data (audit log rows, scan results,
  etc.) is the static demo content Stitch generated, not live data from
  the Go prototype in this project's other half.
- `react-hooks` lint is not fully clean (`useMotionLayer`'s effect
  intentionally omits a dependency) — documented inline, not accidental.
