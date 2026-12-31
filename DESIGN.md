# EduEquity India Design System

## Overview
EduEquity India is an interactive data journalism and policy platform analyzing education equity, structural barriers, dropout rates, open-access research, and post-independence interventions across India.

The live palette and typography tokens below match [`artifacts/edu-india/src/index.css`](artifacts/edu-india/src/index.css) (Google Stitch institutional theme).

## Color Palette (Light Mode)
- **Primary (`--primary`):** Deep Institutional Navy — `hsl(216 65% 12%)` (`#0A192F`). Authority, trust, headers, primary actions.
- **Secondary (`--secondary`):** Catalytic Saffron / Deep Amber — `hsl(22 90% 48%)` (`#EA580C`). Call-to-actions, highlights, key metrics.
- **Accent (`--accent`):** Precision Emerald — `hsl(158 84% 39%)` (`#10B981`). Positive trends, retention, live status.
- **Destructive (`--destructive`):** Crisp Coral Red — `hsl(0 75% 42%)` (`#BA1A1A`). Critical barriers, dropout alerts, errors.
- **Background (`--background`):** Clean Slate Wash — `hsl(210 40% 98%)` (`#F8FAFC`).
- **Card Surface (`--card`):** Pure White (`#FFFFFF`) with subtle 1px border (`hsl(214 32% 91%)`).
- **Muted Surface (`--muted`):** Soft Blue-Tint — `hsl(221 100% 97%)` (`#EFF4FF`) with muted text (`hsl(220 7% 32%)`).
- **Foreground (`--foreground`):** Deep Navy Slate — `hsl(214 63% 12%)`.

## Typography
- **Display & Headings (`--app-font-serif`):** `Plus Jakarta Sans`, `Inter`, system sans-serif (`letter-spacing: -0.02em`).
- **Body & Data Points (`--app-font-sans`):** `Inter`, system UI sans-serif, `tabular-nums` for aligned metrics.
- **Labels & Code (`--app-font-mono`):** `Menlo`, `Consolas`, monospace.

## Accessibility & Motion
- **Skip Link:** Keyboard-accessible "Skip to main content" link targeting `#main-content`.
- **Reduced Motion:** Global `<MotionConfig reducedMotion="user">` plus CSS `@media (prefers-reduced-motion: reduce)`.
- **Map Accessibility:** Interactive choropleth regions expose `role="button"`, `tabIndex`, `aria-label`, `aria-pressed`, and `Enter`/`Space` activation.
- **Focus Indicators:** Visible focus rings across navbar controls, search dialog, forms, and map interactions.

## Component Specifications
- **Navigation:** Sticky glassmorphism header with 5 primary links, `Explore` dropdown, single-line `⌘K` global search trigger, auth/profile menu, and mobile drawer.
- **Metric Cards:** White surface with subtle border, accent stripe, bold tabular figures, and source citations beside data.
- **Data Charts:** Recharts with 5 categorical colors (`--chart-1` saffron, `--chart-2` navy, `--chart-3` emerald, `--chart-4` coral, `--chart-5` violet) and validated CSS variable injection.
- **Interactive Map:** Simplified TopoJSON choropleth (`india-states.topo.json`, ~166 KB, immutable CDN cache) showing state-level dropout, literacy, and GER metrics.
- **Forms:** Accessible labeled inputs, `autoComplete` hints, client + server Zod validation, and honeypot spam protection.
