# Dayana Tomyam — Design System (MASTER)

> Source of truth for visual direction, ported from the approved mobile design
> `design-source/menu-design-mobile-bm.html` (warm paper customer theme).
> Page-specific overrides live in `pages/<page>.md` (take precedence over this file).

## Direction

- **Customer theme:** warm **paper** light theme.
  - paper `#fffaf1` · card `#ffffff` · topbar `#fffdf9` · ink `#29251e` · muted `#756e62` · line `#ebe4d7`
  - **red** (primary/price/add) `#c6412e` / dark `#a42b1e`
  - **green** (hero, submit actions, success) `#315d41` / light `#e9f2e7`
  - **yellow** (hero accents, CTAs) `#ffdb78` / `#ffdf83`
  - focus ring: `3px solid #e7a32d` (gold) · shadow: `0 10px 35px rgba(66,36,10,.075)`
- **Pattern:** menu-first mobile flow — topbar → green hero → quick picks → toolbar+search →
  sticky category nav → single-column food list → footer; cart = fixed red dock → bottom sheet.
- **Frame:** customer pages render inside `customer-shell` (`min(520px,100%)` centered;
  ≥650px: paper card on `#e8e0d4` backdrop).
- **Language:** customer-facing copy is **Bahasa Melayu**; staff dashboards remain English.
- **Staff surfaces:** kitchen and cashier use the static dark dashboard palette in
  `pages/staff.md`, adopted from `app/dayana_kitchen_dashboard_v3.html`.

## Typography

- **Plus Jakarta Sans only** (Fraunces removed; the design's DM Sans link is unused upstream).
- Headings: weight **800**, tight tracking (`-0.04em … -0.07em`) — set globally on `h1–h4`
  and via `font-display` utility (aliased to Jakarta).
- Body: `text-sm md:text-base` responsive floor; small UI text per design (10–13px) with
  `font-extrabold` for labels; money always `tabular-nums`.
- Eyebrows/labels: `text-[9-11px] font-extrabold uppercase tracking-[0.1em+]`.

## Layout rules

- Single-column food list cards: `112px photo | 1fr info` (99px photo <376px), radius 20.
- Sticky category nav at `top:0` (topbar scrolls away); pill tabs — active category = **red**,
  active sub = **green-light**; hidden scrollbars.
- Cart dock always visible (fixed bottom, fade to paper); cart opens as a **bottom sheet**
  (radius 26 top, drag handle) with nota field + green submit button.
- Touch targets ≥44px (overrides the design's 32–38px buttons); `scroll-padding-top: 190px`.

## Components & color policy

- UI code uses **semantic tokens only** (`background/surface/muted/border/text/text-muted/
  primary/green/yellow/chips/success/warning/danger/info` + static `brand-*` (red ramp),
  `leaf-*` (green), `gold-*` (amber/yellow) ramps). No raw palette utilities.
- **Action colors:** red = brand/price/add; **green = submit/confirm** (checkout, Sahkan,
  Complete, Reset); yellow = hero CTAs/accents.
- Chips keep ≥4.5:1 pairs from `app/globals.css`.

## Admin surfaces — liquid glass (cashier · kitchen · logins)

- Source: `design-source/dayana-owner-dashboard-glassmorphism.html`. All admin routes render
  inside `AdminShell` (`.admin-glass` scope) — customer routes keep the paper theme.
- **Mesh backdrop:** teal/blue/sand radials over `linear-gradient(135deg,#d6eeea,#d6e5e9,#f3e9d8)`
  + two blurred blobs (fixed, behind content).
- **Glass surfaces:** translucent white gradient + `backdrop-blur(28px) saturate(165%)`, white/72
  borders, inset highlights, radius 25; fallback solid `rgba(244,250,247,.91)` without backdrop-filter.
- **Palette:** ink `#173936` · muted `#5e7775` · **pine actions** `#1e514a`/`#2a665b` ·
  **brass accents** `#a18358`/`#d3b47d`/`#e2c58c` (eyebrows, logo) · translucent status chips.
- **Type:** DM Sans (body) + Manrope 800 (headings) via `--font-dm-sans`/`--font-manrope` vars
  (mapped to `--font-sans`/`--font-display` inside the scope only).
- **Actions vs states:** primary actions (Paid, Sahkan, Complete) = pine gradient; state toggles
  (Done/Undo) = semantic green/outline; statuses = translucent chips.

## Imagery

- The restaurant logo is the local `public/dayana-tomyam-bowl-logo.png`, sourced from
  `app/Dayana Tomyam Bowl Logo.png`. Use `BrandLogo` on customer, staff, and owner
  surfaces; keep a light backing where dark logo lettering meets a dark glass theme.
- Menu photos are **local** (`public/menu/…`, `image_url` on items; shared across dishes by
  design). Hero + quick picks use `paprik.webp` / `kunyit.webp` (extracted from the design's
  embedded photos). Missing files → branded red-gradient fallback via `MenuImage`.
- Never hotlink remote images; credit sources in `public/menu/CREDITS.md`.

## Motion

- `rise` entrances (0.7s), `bump` cart counts, `sheet-in` for the cart sheet, 150–300ms hovers;
  `prefers-reduced-motion` kill-switch global.

## Anti-patterns (do NOT do)

- Theme toggles or dark customer pages · Fraunces/serif headings ·
  raw `gray-*/amber-*/emerald-*` palette utilities outside semantic tokens ·
  remote/hotlinked images · touch targets <44px · emoji as structural icons ·
  grouped multi-section menu lists (design uses one flat list per tab).
