# Handoff: 2brn — Mobile UI/UX

> **Read this first.** This bundle documents the **mobile** version of the 2brn
> second-brain app. It is the companion to the existing **desktop** app (same
> design language, same data, same screens) — the mobile layer was designed to
> sit *on top of* the desktop app at phone widths, not replace it.
>
> **⚠️ The single most important instruction for the implementing agent:**
> The mobile design introduces patterns and affordances that **do not exist on
> desktop** (a bottom tab bar, a “more” sheet, a drop-down calendar, native chat
> bubbles, etc.). Wherever this document marks something **[ASK]**, the mobile
> behavior is either *new* or *underspecified* — **do not invent or assume an
> answer. Stop and ask the product owner.** Getting these wrong silently is the
> main risk in this handoff. A consolidated list lives in
> **§2 “Mobile-only behavior & open questions.”**

---

## 1. Overview

**2brn** (“second brain”) is a local-first activity-memory app. It continuously
captures what you do, runs OCR + inference, and lets you ask questions about
your past activity. It has nine screens — home, chat, journal, blog, timeline,
insights, instructions, plugins, settings — plus a status bar, a calendar, and a
debug panel.

This handoff covers the **phone layout** (engages at viewport width **≤ 640px**).
On desktop, navigation lives in a fixed left sidebar and two slide-in right
panels. On mobile, that model is re-expressed as:

- a **bottom tab bar** for the five primary screens,
- the **wordmark as the home button**,
- a **top-right calendar icon** that expands a drop-down sheet,
- a **“more” sheet** that holds everything else (secondary screens, theme,
  debug, capture status),
- **chat reworked as a native messaging screen.**

The desktop app is intentionally **unchanged** — every mobile rule is gated to
≤640px so the two layouts coexist in one codebase.

---

## 2. ⚠️ Mobile-only behavior & open questions — **ASK, don’t assume**

The user explicitly asked that the implementing agent **flag anything that is
mobile-only or ambiguous and request direction rather than guessing.** Here is
the full list. Treat every **[ASK]** as a hard stop.

### 2a. Things that exist on mobile but NOT on desktop
These are genuine product decisions baked into the prototype. Confirm they are
desired before shipping — and confirm the *rules* behind them.

1. **Bottom tab bar with THREE style variants** (`labeled` / `icons` / `text`).
   The prototype ships all three behind a Tweak; the default is `labeled`.
   **[ASK]** Which one ships? (They are mutually exclusive in production.)
2. **The five tabs are: chat · journal · blog · timeline · insights.**
   Home, instructions, plugins, settings are **not** tabs. **[ASK]** Is this the
   final tab set / order? Should any be swapped?
3. **Home is reachable ONLY via the wordmark tap** (top-left) and via the “more”
   sheet — it is not a tab and has no active state in the bar. **[ASK]** Is
   wordmark→home discoverable enough, or should home be a 6th tab / a dedicated
   button?
4. **The “more” sheet is a new aggregation** that has no desktop equivalent
   (desktop shows all nine items in the sidebar). It currently contains: home,
   instructions, plugins, settings, the theme control, a debug entry, and the
   `capturing · N` status. **[ASK]** Is this the right grouping and order?
5. **Calendar is a drop-down sheet launched from a top-right icon** and collapses
   when dismissed (desktop = a persistent right-hand panel). It only appears on
   the five “calendar routes” (chat, journal, blog, timeline, insights).
   **[ASK]** Should it be reachable from the other screens too?
6. **Debug is buried in the “more” sheet** (desktop = a button in the sidebar
   rail). **[ASK]** Is hiding debug behind “more” acceptable for your users?
7. **The top status strip is condensed**: mobile shows `now ● <value> · <focused>%`
   and **drops the `top` field** that desktop shows. **[ASK]** Is dropping `top`
   acceptable, or should it appear somewhere on mobile?
8. **The theme control moves into the “more” sheet** (desktop = top bar).
   **[ASK]** OK, or should theme be more prominent?
9. **Chat becomes a native messaging UI** — message **bubbles** (your messages
   filled & right-aligned, 2brn replies tinted & left-aligned). Desktop uses a
   labeled prose stream. The bubble pattern is **new visual vocabulary** for this
   design system. **[ASK]** Approve the bubble treatment, or keep the desktop
   prose style on mobile too?
10. **Safe-area insets** — the bottom bar reserves `env(safe-area-inset-bottom)`
    for notched devices. Confirm against your target devices.

### 2b. Things the prototype does NOT specify — you must ask, not assume
The HTML prototype is a *visual & layout* reference. The following mobile
concerns were **not designed** and must not be improvised:

- **[ASK] Keyboard avoidance.** When the on-screen keyboard opens, how should the
  chat composer / inputs behave (resize, scroll into view, sticky)? Not modeled.
- **[ASK] Gestures.** Swipe-to-go-back, swipe between tabs, **swipe-down to
  dismiss a sheet**, pull-to-refresh — none are designed. Tap-outside currently
  closes the calendar sheet; sheets otherwise close via the × button.
- **[ASK] The in-between (tablet) band, 641–1024px.** Today it shows the desktop
  sidebar with the right panels hidden. Is that intended, or do you want a
  dedicated tablet layout?
- **[ASK] Landscape orientation.** Not designed.
- **[ASK] Per-tab scroll restoration, deep-linking, and back-stack** behavior
  across tabs and sheets.
- **[ASK] Real data & async states.** The prototype uses canned, hard-coded data
  (`prototype/data.js`). Chat replies are **keyword-matched canned strings**,
  not a real model. Loading / empty / error / offline states for real data are
  not designed.
- **[ASK] Notifications, capture permissions, and local-first/offline UX** on
  mobile.

> If a question isn’t answered here and isn’t obviously implied by the desktop
> app, **ask.** Do not fill the gap with a guess.

---

## 3. About the design files

The files in `prototype/` are **design references created in HTML/CSS/JS**
(React via in-browser Babel). They are **prototypes that show the intended look
and behavior — not production code to copy verbatim.**

Your job is to **recreate these designs in the target codebase’s environment**
using its established patterns, component library, and conventions:

- The real 2brn app is **Electron + React + TypeScript + Tailwind** (see the
  upstream repo `github.com/SasidharanGS/2brn`, `ui/`). If you are extending
  that codebase, build the mobile layout with its components and Tailwind tokens.
- If you are starting fresh / targeting native, pick the most appropriate
  framework and re-implement the design there.

Either way: **match the visual spec exactly** (this is hi-fi — see §4), but
implement it idiomatically for the target stack.

---

## 4. Fidelity

**High-fidelity (hi-fi).** Colors, typography, spacing, borders, and
interactions are final and intentional. Reproduce them precisely using the exact
tokens in §11. The design language is deliberately strict (§5) — *do not* add
shadows, gradients, extra colors, rounded corners, bold weights, or decorative
icons.

---

## 5. The design language (hard constraints)

This app is one expression of the **“sasidharan gs” minimal design system**.
These rules are non-negotiable and apply to anything new you build:

- **Two colors only** + one muted-red accent. Background, foreground, a muted
  tint, and a hairline rule. The accent (`--accent`) is used **sparingly** — live
  indicators (the capturing dot, the “now” status dot), the active nav item, the
  selected/“ask” button, calendar data-day dots. **Never decorative.**
- **State is encoded by intensity, not hue** — a monochrome ramp (`--ink-0…4`).
  Category is neutral (label only). Keep this on mobile.
- **One typeface: Inter**, weights **300** (almost everything) and **400**
  (sparing emphasis). **Never 700+/bold.** Hierarchy comes from size +
  letter-spacing + whitespace.
- **Everything is lowercase** — written into the copy, not via `text-transform`.
  Even “i”. First person, short, em dashes for asides, no emoji, no buzzwords.
- **Square.** The **only** border-radius in the system is **3px** (tag pills, and
  — by extension on mobile — chat bubbles & chips). Everything else is square.
- **No `box-shadow`. No gradients. No `rgba()` overlays. No blur/backdrop-filter.**
  (This is why mobile sheets use an **opaque** panel and a **transparent**
  tap-catcher instead of a dimming scrim.)
- **Almost no iconography.** The only icons allowed are the app’s custom
  thin-line glyphs (stroke 1.5–1.8, round caps, ~15–23px, `currentColor`,
  no fills) — see `prototype/icon.js`. The mobile bottom bar is the one place
  icons are sanctioned. No icon fonts, no filled/branded icons, no emoji.
- **Motion is minimal.** Color transitions `0.2s ease` on interactive elements.
  Mobile sheets intentionally have **no slide-in animation** (they appear in
  place) to stay within the language. Don’t add bounces, scroll-reveals, or loops.

---

## 6. Responsive architecture (how mobile engages)

| Viewport | Layout |
|---|---|
| **≥ 1025px** | Full desktop: fixed left sidebar + top bar + content + right panels (calendar/debug). |
| **641–1024px** | Desktop sidebar + top bar + content; **right panels hidden** (would crowd). **[ASK] is this the intended tablet behavior?** |
| **≤ 640px** | **Mobile.** Sidebar hidden; **bottom tab bar** appears; top bar condenses to wordmark + status + calendar/more; right panels become **sheets**. |

**Two mechanisms cooperate** (replicate both in your stack):

1. **CSS media query** `@media (max-width: 640px)` — hides `.brn-sidebar`, zeroes
   the content’s left margin, adds bottom padding equal to the nav height
   (`--mobilenav-h`), and reduces content padding. (See `prototype/index.html`.)
2. **JS media hook** `useIsMobile(640)` (in `prototype/primitives.js`) — a
   `matchMedia('(max-width:640px)')` listener that decides **which chrome
   components mount** (bottom nav, mobile top bar, sheets vs. desktop sidebar &
   panels). In a native build there is no “desktop,” so this just means “build
   the mobile composition.”

Root type scales fluidly: `html { font-size: clamp(15.5px, 0.42vw + 11.9px, 19px) }`,
and every type token is in `rem`, so the whole system scales with the root.

---

## 7. Mobile navigation model

```
┌─────────────────────────────────────────────┐
│ TOP BAR (56px)                               │
│  [2brn]│ ● deep_work · 33%      [📅] [•••]   │  ← wordmark=home, calendar, more
├─────────────────────────────────────────────┤
│                                              │
│            ROUTED SCREEN CONTENT             │  ← scrolls; padded above bottom bar
│                                              │
├─────────────────────────────────────────────┤
│  chat   journal   blog   timeline  insights  │  ← BOTTOM TAB BAR (58px, fixed)
└─────────────────────────────────────────────┘

Sheets (overlay, opaque, z-index 60):
 • calendar  → drops from under the top bar (from the 📅 icon)
 • more      → full-screen, from •••  (home/instructions/plugins/settings/theme/debug/capturing)
 • debug     → full-screen, launched from inside the “more” sheet
```

- **Routes:** `home, chat, journal, blog, timeline, insights, instructions,
  plugins, settings`.
- **Calendar routes** (where the 📅 icon appears): `chat, journal, blog,
  timeline, insights`.
- **Navigating to a screen** closes the “more” sheet, and closes the calendar
  unless the destination is itself a calendar route.

---

## 8. Screens / views

> All screens share the top bar (§9.1) and bottom bar (§9.2). Content area:
> padding `16px` (`--space-sm`) on mobile, scrolls vertically, reserves
> `58px` at the bottom for the nav. Copy below is the **exact** prototype text
> (lowercase by design).

### 8.1 home (`prototype/home.js`)
- **Purpose:** landing; ask box + jump-off cards. Reached via the wordmark.
- **Layout:** vertical stack. Hero heading → date → ask row → “navigate” cards.
- **Components:**
  - Heading **“your second brain”** — `--text-hero` (`clamp(2rem,2.6vw,2.9rem)`),
    weight 300, color `--fg`.
  - Date **“tuesday, 9 june 2026”** — `--text-2xs`, `--muted`, tracking `0.1em`.
  - **Ask row:** text input “ask anything about your past activity…” + a solid
    **`ask`** button (background `--accent`, text `--bg`). 1px `--rule` border on
    the input; square.
  - **Navigate cards** (`journal`, `timeline`, etc.): bordered (1px `--rule`,
    square, no shadow), thin-line glyph + label + one-line description. Two-up on
    wider screens; **single column on mobile**.

### 8.2 chat (`prototype/chat.js`) — **native messaging on mobile**
- **Purpose:** ask questions about your activity; grounded replies.
- **Mobile layout (top→bottom, fills height):**
  1. **Filter row** — horizontally scrollable, single line: `all` + category
     chips (`coding, research, communication, creative, …`). Chip = `CatPill`:
     1px `--rule` border, **3px** radius, `--text-2xs`, tracking `0.05em`. Active
     chip = `--accent` fill, `--bg` text, shows a `×`.
  2. **Message stream** — scrolls; vertical gap `16px`. **Bubbles:**
     - *you*: right-aligned, `background:--fg`, `color:--bg`, padding `9px 13px`,
       radius **3px**, max-width **84%**, `--text-base`, weight 300.
     - *2brn*: left-aligned, `background:--ink-1`, `color:--fg`, same metrics.
     - thinking placeholder: a 2brn bubble showing `…`.
     - **Empty state:** centered chat glyph (34px, faint) + “ask anything about
       your past activity” + suggested-prompt buttons (“what did i work on this
       morning?”, “how focused was i today?”, “summarise my day so far”).
  3. **Composer** — pinned bottom; 1px `--rule` border box; input placeholder
     “ask your second brain…”, **`font-size:16px`** (prevents iOS zoom); send
     button shows the `send` glyph and turns solid (`--fg` bg, `--bg` glyph) when
     the field is non-empty.
- **Behavior:** submit appends a `you` bubble, sets `thinking`, then after ~650ms
  appends a `2brn` reply (canned, keyword-matched — **[ASK]** wire to the real
  model). Stream auto-scrolls to bottom on new messages.

### 8.3 journal (`prototype/journal.js`)
- Nightly generated entry in a reading card; “daily at 22:00”, with **edit** /
  **regenerate** ghost buttons. Reading measure capped (`--measure` 560px).

### 8.4 blog (`prototype/journal.js` exports `Blog`)
- Daily generated post; “daily at 23:00”, **edit**. Title (weight 400) + prose
  body (`--text-lg`, line-height `1.75`).

### 8.5 timeline (`prototype/timeline.js`)
- Search field + category pills + **state** pills (each with an intensity square,
  `--ink-*`) + the activity feed. State shown by intensity dot + label, never
  color.

### 8.6 insights (`prototype/insights.js`)
- day/week/month segmented scope; time-by-category bars; a **monochrome donut**
  (conic-gradient over `--ink-*` with a `--bg` hole); top apps; hour-of-day
  heat/bars/dots (follows the density Tweak); vs-7-day-average (below-average
  deltas use `--accent`); recurring.

### 8.7 instructions (`prototype/instructions.js`)
- Natural-language rules; dashed empty state.

### 8.8 plugins (`prototype/plugins.js`)
- Two-pane MCP-server view; empty state. (Fills height.)

### 8.9 settings (`prototype/settings.js`)
- chat provider, embed provider, capture cadence, encryption, joplin. Form atoms
  are borderless with a 1px bottom-rule (`Field`, `TextField`, `SelectField`,
  `Switch`).

---

## 9. Mobile chrome — detailed component specs

### 9.1 Top bar (mobile) — `prototype/top-bar.js`, the `isMobile` branch
- **Height** `56px` (`--topbar-h`); 1px `--rule` bottom border; padding `0 16px`;
  `justify-content: space-between`.
- **Left cluster:**
  - **Wordmark button** “2brn” (the “brn” in `--accent`) — `--text-lg`, weight
    400, tracking `0.02em`. **Tapping it routes to `home`.**
  - 1px × 16px `--rule` separator.
  - **Condensed status:** 6px `--accent` dot + `now` value (`--text-2xs`, `--fg`,
    weight 400) + `· <focused>%` (`--muted`, weight 300). Drops the desktop `top`
    field. (`now` value truncates with ellipsis if cramped.)
- **Right cluster:** `TopIconButton`s — **calendar** (only on calendar routes)
  then **more (•••)**. Each is **38×38**, 1px `--rule` border, 17px glyph; the
  **active** state (calendar open) inverts to `--accent` bg + `--bg` glyph.

### 9.2 Bottom tab bar — `prototype/mobile.js` (`MobileNav`)
- **Fixed** to bottom; full width; height `--mobilenav-h` (**58px**) **plus**
  `padding-bottom: env(safe-area-inset-bottom)`; background `--bg`; 1px `--rule`
  top border; `z-index: 40`. Five items, `flex:1` each, min-height 52px.
- **Tabs:** `chat, journal, blog, timeline, insights` (with glyphs of the same
  name). Inactive `--muted`, active `--accent`; `transition: color 0.2s ease`.
- **Three variants** (`MobileTab`, prop `variant`):
  | variant | renders | active indicator |
  |---|---|---|
  | `labeled` (default) | glyph **20px** + label `0.6rem` (gap 4px) | accent color + label weight 400 |
  | `icons` | glyph **23px** only | accent color **+ a 2px×18px accent tick** at the top edge |
  | `text` | label `--text-xs` (`0.7rem`) only, no glyph | accent color + weight 400 |
  - In the prototype the variant is a Tweak (`mnav`) and can be pinned per-frame
    via `?nav=labeled|icons|text`. **[ASK] pick one for production.**

### 9.3 Sheet primitive — `prototype/mobile.js` (`MobileSheet`)
- **Opaque** panel, `background:--bg`, `z-index:60`, `position:fixed`,
  `left/right:0`. **No scrim** (language forbids `rgba` overlays); instead a
  **transparent full-screen tap-catcher** (`z-index:55`) closes the sheet on
  outside tap. **No entrance animation.**
- **Header:** height `56px`, 1px `--rule` bottom border, title left
  (`--text-2xs`, tracking `0.25em`, `--muted`), **close ×** right (34×34, glyph
  18px, `--muted`→`--fg` on hover).
- **`from="top"`** (calendar): `top: --topbar-h`, drops under the top bar,
  `max-height: calc(100% - --topbar-h)`, 1px `--rule` bottom border.
- **`from="bottom"`** (more, debug): `top:0; bottom:0` — covers the screen.
- Body scrolls; default padding `16px` (`contentPad={false}` for debug, which
  brings its own padding).

### 9.4 “More” sheet — `prototype/mobile.js` (`MoreSheet`)
- `from="bottom"`, title **“more.”** Contents, in order:
  - **Nav rows** (`MoreRow`): `home`, `instructions`, `plugins`, `settings` —
    each a full-width row, 1px `--rule` bottom border, glyph 17px + label
    `--text-base`, padding `16px 8px`; active row = `--accent` + weight 400.
  - **Theme row:** label “theme” (`--text-2xs`, tracking `0.25em`, `--muted`) +
    the **theme segmented control** (sun / monitor / moon glyphs; active =
    `--accent` bg).
  - **Debug row** (`MoreRow`, `dot` glyph) → opens the **debug** sheet.
  - **Footer:** 6px `--accent` dot + `capturing · 42` in the mono stack
    (`--font-mono`), `--text-2xs`, `--muted`.

### 9.5 Calendar sheet — `prototype/panels.js` (`CalendarPanel mobile`)
- Rendered inside a `from="top"` sheet. Month nav (‹ `jun 2026` ›), weekday row,
  7-column day grid: **selected day** = solid `--fg` block with `--bg` text;
  **future days** faint (`--rule`); **days with data** show a 3px `--accent` dot;
  a “viewing — N jun 2026” footer. The mobile variant drops its own close button
  (the sheet header provides ×) and the right-panel chrome (border/fixed width).
- **Behavior:** the calendar icon toggles the sheet; selecting a day updates
  “viewing”; tapping ×, or outside, collapses back to the icon.

### 9.6 Debug sheet — `prototype/panels.js` (`DebugPanel mobile`)
- Rendered inside a `from="bottom"` sheet (so it’s reachable, but tucked away —
  see **[ASK] #6**). `logs` / `status` tab toggle; monospace readout
  (`--font-mono`, ~0.66rem, `--muted`). The mobile variant drops its own header
  (the sheet header provides title + close).

---

## 10. Interactions & behavior

- **Tab tap** → switch route; closes “more”; closes calendar unless the
  destination is a calendar route.
- **Wordmark tap** → route to `home`.
- **Calendar icon** → toggle calendar sheet (only present on calendar routes).
- **•••** → open “more” sheet. **debug row** inside → close “more”, open debug.
- **Sheet dismiss** → × button always; **tap-outside** closes the calendar
  (transparent catcher). **[ASK]** swipe-down dismiss not implemented.
- **Chat** → submit appends bubble + 650ms canned reply; auto-scroll to bottom;
  send button activates only with input.
- **Transitions:** color/border `0.2s ease` on interactive elements only. The
  `icons`-variant active tick and selected states are instant. No sheet
  slide-in. Respect `prefers-reduced-motion` (there’s effectively nothing to
  reduce, by design).
- **Hover** is desktop-only; on touch, the resting state is `--muted`, the
  active/selected state is `--accent` or `--fg`.

---

## 11. Design tokens (exact values)

> Defined in `design-system/tokens/*.css`. Light theme shown; **dark mode flips
> automatically** (the intensity ramp is derived via `color-mix`, so it inverts
> with zero extra rules). Theme is set by `data-theme="light|dark"` on `<html>`;
> absent = follow OS.

**Color (light / dark):**
| token | light | dark | use |
|---|---|---|---|
| `--bg` | `#f5f5f0` | `#181818` | page / surface |
| `--fg` | `#181818` | `#f5f5f0` | text, your-message bubble, active |
| `--muted` | `#aaaaaa` | `#666666` | labels, secondary, resting nav |
| `--rule` | `#dddddd` | `#2e2e2e` | all 1px borders/dividers; `--ink-0` |
| `--accent` | `#a23c2e` | `#d2705f` | live dots, active nav, ask button, data days |
| `--accent-strong` | `#88301f` | `#e08573` | hover/pressed accent |
| `--pill-bg` | `var(--rule)` | `var(--rule)` | tag pill background |

**Intensity ramp** (monochrome, `--ramp-strength` default 1; a Tweak scales it
soft 0.78 / normal 1 / strong 1.3):
- `--ink-0` = `--rule` (empty/idle)
- `--ink-1` = `color-mix(in oklab, --fg 18%, --bg)` (used for the 2brn chat bubble)
- `--ink-2` = `… 38% …`  • `--ink-3` = `… 62% …`  • `--ink-4` = `… 88% …`

**Type** — Inter only, weights **300** & **400** (never 700+):
- Stack: `--font-sans: "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif`
- Mono (technical readouts only): `--font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace`
- Scale (rem): `--text-2xs .65` · `--text-xs .7` · `--text-sm .75` ·
  `--text-base .8` · `--text-md .85` · `--text-lg .95` · `--text-xl 1.05` ·
  `--text-2xl 1.4` · `--text-display clamp(1.4rem,3vw,2.2rem)`
- App-scoped: `--text-hero: clamp(2rem,2.6vw,2.9rem)` (home heading)
- Tracking: `--tracking-tight -.02em` · `--tracking-name .02em` ·
  `--tracking-snug .05em` · `--tracking-wide .1em` · `--tracking-wider .15em` ·
  `--tracking-nav .2em` · `--tracking-label .25em`
- Leading: `tight 1.2 · snug 1.5 · normal 1.6 · relaxed 1.7 · loose 1.75`
- `--measure: 560px` (prose width cap)
- Root: `html { font-size: clamp(15.5px, 0.42vw + 11.9px, 19px) }`

**Spacing** (scale): `--space-xs .5rem (8) · --space-sm 1rem (16) ·
--space-md 2rem (32) · --space-lg 4rem (64) · --space-xl 8rem (128)`.
Mobile content padding = `--space-sm` (16px).

**Layout (mobile-relevant):**
- `--topbar-h: 56px`
- `--mobilenav-h: 58px` (+ `env(safe-area-inset-bottom)`)
- `--panel-w: clamp(264px, 22vw, 320px)` (desktop panels / sheet width reference)
- **Mobile breakpoint: `640px`** (also `--breakpoint-mobile: 768px` exists as a
  token but the app uses **640** — confirm which you standardize on).

**Radius / borders / shadows / motion:**
- `--radius-pill: 3px` — **the only radius in the system** (pills, chips,
  bubbles). Everything else square.
- `--border-width: 1px`. **No `box-shadow`. No gradients. No `rgba` overlays.**
- `--transition: color 0.2s ease`.

---

## 12. Assets & icons

- **Font:** `design-system/assets/fonts/Inter-Variable.ttf` (Inter variable,
  100–900; use 300/400 only). Declared in `design-system/tokens/typography.css`.
- **Icons:** there is **no icon library** — all glyphs are inline SVG defined in
  `prototype/icon.js` (`<Icon name="…" size strokeWidth />`): thin-line, stroke
  1.5–1.8, round caps, `currentColor`, no fills, 24×24 viewBox. Mobile uses:
  `home, chat, journal, blog, timeline, insights, instructions, plugins,
  settings, calendar, more (•••), close, send, search, sun, monitor, moon, dot,
  chevronL/R`. The `more` glyph (three filled dots) was added for mobile.
  Reproduce these as inline SVG in your stack — **do not** substitute an icon
  font or a filled/branded set.
- **No images, photos, illustrations, or logos** anywhere — the wordmark *is*
  “2brn” set in Inter (the “brn” in `--accent`). By design.

---

## 13. File map

```
design_handoff_2brn_mobile/
├── README.md                     ← this document (self-sufficient)
├── design-system/                ← self-contained design system (link styles.css)
│   ├── styles.css                ← single entry (@imports the tokens below)
│   ├── tokens/ colors · typography · intensity · spacing · base .css
│   └── assets/fonts/Inter-Variable.ttf
└── prototype/                    ← the mobile design, runnable in a browser
    ├── mobile.html               ← ★ START HERE: 3 iPhone frames, one per nav variant
    ├── index.html                ← the app shell + responsive CSS (the breakpoint logic)
    ├── brn-app.js                ← routing, mobile gating, sheet wiring, Tweaks
    ├── top-bar.js                ← responsive top bar (desktop + mobile branches)
    ├── mobile.js                ← ★ bottom tab bar (3 variants) + sheets + “more” sheet
    ├── panels.js                ← calendar + debug (each has a `mobile` sheet mode)
    ├── chat.js                  ← ★ native mobile messaging (bubbles, composer)
    ├── primitives.js            ← atoms + `useIsMobile()` hook + BrnCtx
    ├── icon.js                  ← thin-line SVG glyph set
    ├── brn-sidebar.js            ← desktop sidebar (context / not used on mobile)
    ├── screen.js, home.js, journal.js, timeline.js, insights.js,
    │   instructions.js, plugins.js, settings.js   ← the screens
    ├── data.js                  ← canned sample data on window.BRN (replace with real)
    ├── tweaks-panel.js          ← prototype-only review controls (IGNORE for prod)
    ├── ios-frame.js             ← iPhone bezel used only by mobile.html preview (IGNORE for prod)
    ├── morph.js, splash (removed)      ← legacy splash (NOT loaded; the splash was removed)
    └── README.md                 ← the kit’s own notes
```

★ = the files that define the mobile design. Start with **`mobile.html`** to see
all three nav variants in device frames, then read `mobile.js`, `top-bar.js`
(mobile branch), `chat.js` (mobile branch), and the `mobile` paths in
`panels.js`. `index.html`’s `<style>` block contains the responsive breakpoint
rules to replicate.

---

## 14. How to run the prototype

Open `prototype/mobile.html` in a browser — it renders the app inside three
iPhone frames (one per bottom-nav variant: labeled / icons / text), live and
interactive. To exercise the responsive app directly, open `prototype/index.html`
and narrow the window below 640px (or load it in device-emulation mode); append
`?nav=icons` / `?nav=text` and `?route=chat` to pin a variant / starting screen.

The prototype uses React + in-browser Babel from a CDN (no build step). It is a
**reference**, not a deliverable — recreate it in your codebase per §3.

---

## 15. Quick implementation checklist

- [ ] Confirm answers to **every [ASK] in §2** before building.
- [ ] Stand up the **640px breakpoint** with both the CSS hide/show and the JS
      `useIsMobile`-equivalent composition switch.
- [ ] Build the **bottom tab bar** (chosen variant), **top bar** (wordmark=home,
      condensed status, calendar/more), and the **sheet primitive** (opaque, no
      scrim, × + tap-outside).
- [ ] Wire **“more”** (secondary screens + theme + debug + capturing) and the
      **calendar drop-down**.
- [ ] Rebuild **chat** as native messaging (bubbles, scrollable filters, pinned
      16px composer).
- [ ] Apply the **exact tokens** (§11); enforce the **language constraints**
      (§5) — two colors, Inter 300/400, square except 3px, no shadows.
- [ ] Replace canned data/replies with real data + **designed loading/empty/
      error states** (ask for these — not in the prototype).
- [ ] Resolve the **undesigned mobile concerns** in §2b (keyboard, gestures,
      tablet band, landscape) with the product owner.
