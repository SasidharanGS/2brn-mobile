# 2brn — second brain (full UI, re-skinned)

A faithful re-skin of the entire [2brn](https://github.com/SasidharanGS/2brn) desktop
app — every screen from `docs/screenshots` — swapped into the sasidharan gs minimal
design language. Same information architecture, same controls, same data; new skin.

> Typography is the interface. Two colors, one typeface, generous whitespace.
> Productivity **state** is encoded by intensity (a monochrome ramp, `--ink-0…4`);
> **category** stays neutral (label only). The one accent — a muted red — is reserved
> for live / important cues (the capturing dot, the "now" status, calendar data days,
> below-average deltas in insights).

This replaces the earlier reimagining: it now mirrors the real app rather than
inventing a subset.

## Run it
Open `index.html` (desktop layout). Narrow the window below **640px** — or open
`mobile.html` to see it in iPhone frames — for the phone layout: the sidebar
becomes a bottom tab bar, home moves to the wordmark, calendar drops from a
top-right icon, and instructions / plugins / settings / theme / debug fold into
a “more” sheet. (There is no boot splash.)

## The full screen set (9)
All reachable from the fixed left sidebar; a persistent top bar shows `now · top ·
focused%` + the theme control (sun / monitor / moon).
- **home** — "your second brain", the ask box, and four navigate cards.
- **chat** — category filter, empty state, composer. Interactive: ask and get a
  grounded reply (canned, keyword-matched; a real build streams from your LLM).
- **journal** — the nightly generated entry in a reading card; daily-at-22:00,
  edit / regenerate.
- **blog** — the daily generated blog post; daily-at-23:00.
- **timeline** — search + category/state filter pills + the activity feed (state
  shown by the intensity dot + label).
- **insights** — day/week/month, time-by-category bars, a **monochrome donut**
  productivity split, top apps, hour-of-day heatmap, vs-7-day-average, recurring.
- **instructions** — natural-language rules; empty state.
- **plugins** — two-pane MCP-server view; empty state.
- **settings** — chat provider, embed provider, capture cadence, encryption, joplin.

Right-side panels (toggled from the rail): **calendar** (date scope, on date views)
and **debug** (logs / status). Bottom of the rail: the live **capturing · 42** footer.

## Encoding state without color (the design problem)
The real app color-codes 8 categories × 7 states. This system is two-color, so:
- **state** → magnitude on the intensity ramp (`tokens/intensity.css`, `--ink-0…4`),
  a `color-mix` tint of `--fg` over `--bg` that flips automatically in dark mode.
- **category** → neutral pill + label (no hue).
- **accent (muted red)** → live capturing, the "now" status dot, days-with-data in
  the calendar, and below-average deltas in insights. Nothing decorative.

**Tweaks** expose: ramp contrast (soft/normal/strong), hour-of-day style
(bars/blocks/dots), accent on/off, number weight, and the mobile bottom-nav
style (labeled / icons / text).

## Files
- `index.html` — shell: links `../../styles.css`, app-scoped layout vars, loads
  React + Babel, then the kit scripts in order.
- `data.js` — the day's data mirrored from the screens (status, activities,
  insights, journal, blog, calendar). Plain JS on `window.BRN`.
- `morph.js` — the splash canvas animation (vanilla; lines configurable).
- `icon.js` — thin-line icon set (no emoji, no fills) matching the brand's SVG style.- `primitives.js` — atoms: `Label`, `StateLabel`, `Pill`, `Card`, `Donut`,
  `Segmented`, `EmptyState`, `GhostButton`, form fields, `Switch`, the `BrnCtx`.
- `screen.js` — `PageHeader`, `Block`.
- `top-bar.js` (responsive: desktop status strip / mobile wordmark + status +
  calendar/more), `brn-sidebar.js`, `panels.js` (calendar + debug, with a
  `mobile` sheet mode), `mobile.js` (bottom tab bar + sheets + the “more”
  sheet — mounted only ≤640px). (The boot splash was removed.)
- `home.js`, `chat.js`, `journal.js` (Journal + Blog), `timeline.js`,
  `insights.js`, `instructions.js`, `plugins.js`, `settings.js`.
- `brn-app.js` — routing, panels, splash, Tweaks, `--ramp-strength` / `--accent` wiring.

## Notes
- All copy is lowercase, first person, direct — per the design voice.
- A monospace stack (`--font-mono`, scoped to this kit) is used only for the
  technical readouts (capturing footer, debug logs) — the "terminal" texture the
  original leans on. Everything else is Inter 300/400.
- No hue beyond the single accent; no shadows, no gradients. The only radius is the
  3px pill. Motion: the splash + `color 0.2s ease` hovers.
- Source of truth: <https://github.com/SasidharanGS/2brn> (`ui/` — Electron + React +
  TS + Tailwind). Screens cross-referenced against `docs/screenshots`.
