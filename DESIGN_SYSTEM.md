# Design System & UI Architecture

## Brand Identity & Palette
- **Primary Emerald**: `#087F5B` (hover `#066346`)
- **Fresh Green Accent**: `#22C55E`
- **Accent Lime**: `#BEF264`
- **Info Blue**: `#2563EB`
- **Warning Amber**: `#EA7317`
- **Critical / Error Red**: `#BA1A1A` / `#DC2626`
- **Light Surface**: `#F8FAFC` / Card `#FFFFFF` with slate borders
- **Obsidian Dark Surface**: `#101828` / Elevated `#0C1322`

## Typography
- **UI Font**: `Plus Jakarta Sans` (`--font-sans`)
- **Numeric & Metric Font**: `IBM Plex Mono` (`--font-mono`, `tabular-nums`) for scores, timers, dates, FSSAI/GS1 codes, and KPI counters.

## Navigation & Layout Structure
- **3-Zone Top Bar (`TopNav.tsx`)**:
  - Left: Geometric leaf brand mark + app title.
  - Center: Single-line primary app links (`Home`, `Scanner`, `Dashboard`, `Inventory`, `Calendar`, `Storage Guide`, and `Admin` for verified admins).
  - Right: Unread notification bell badge, compact PWA install trigger, language selector, dark/light theme morph toggle, account menu (`login`, `register`, `verify-email`, `history`, `settings`, `signOut`), and responsive mobile drawer.
- **Motion Discipline (`<MotionConfig reducedMotion="user">`)**:
  - GPU-composited transforms and opacity transitions only (`EASE_OUT_EXPO`, `SPRING_SNAPPY`).
  - Interactive touch targets maintain `>= 40px–44px` height and WCAG 2.2 AA contrast ratios across both Light and Obsidian Dark modes.
