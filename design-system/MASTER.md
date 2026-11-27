# Food Quality Identifier — Design System Master Specification

Generated following **UI/UX Pro Max** hierarchical design rules (Accessibility → Touch & Interaction → Typography → Color & Contrast → Layout → Visual Assets → Motion).

---

## 1. Visual Direction & Product Archetype
- **Domain:** Consumer & Commercial FoodTech Quality Screening SaaS
- **Aesthetic Benchmark:** Crisp editorial clarity, tactile Bento hierarchy, hairline `1px` borders, subtle glassmorphism for live overlays, zero decorative clutter.

---

## 2. Color Tokens & Semantic Contrast Contract (`>= 4.5:1` WCAG AA)

| Role | Light Mode Token | Dark Mode Token (`#101828`) | Contrast Target |
| :--- | :--- | :--- | :--- |
| **Canvas** | `#F8FAFC` | `#101828` | Primary page surface |
| **Card / Surface** | `#FFFFFF` (`rgba(255,255,255,0.92)`) | `#111A2C` (`rgba(17,26,44,0.88)`) | Elevated interactive containers |
| **Primary Brand / CTA** | `#087F5B` (`hover: #066346`) | `#087F5B` / `#22C55E` | White text on `#087F5B` (`5.1:1`) |
| **Secondary Fresh** | `#22C55E` | `#22C55E` | Freshness & nominal state indicators |
| **Accent Highlight** | `#BEF264` | `#BEF264` | Used only on dark `#101828`/`#087F5B` ink |
| **Primary Ink** | `#1F2937` | `#F8FAFC` | `> 12:1` heading & body text |
| **Muted Secondary Ink** | `#4B5563` (`text-slate-600`) | `#94A3B8` (`text-slate-400`) | Strict `>= 4.5:1` (never `slate-400` on white) |
| **Warning / Spoilage** | `#B45309` / `#DC2626` | `#FBBF24` / `#F87171` | Semantic defect & expiry states |

---

## 3. Typography & Tabular Hierarchy
- **Display & UI Sans:** `Plus Jakarta Sans` (`tracking-tight` on `h1`–`h3`, `text-wrap: balance`)
- **Telemetry & Metrics:** `IBM Plex Mono` with `font-variant-numeric: tabular-nums` on all scores (`94/100`), confidence metrics, timestamps, and barcode digits.
- **Line-Length Discipline:** Prose blocks capped at `max-w-xl` / `max-w-2xl`.

---

## 4. Touch & Accessibility Rules (UI/UX Pro Max Priority 1 & 2)
1. **Minimum Touch Target:** Primary buttons, toggles, mobile drawer actions, and bottom navigation tabs enforce `min-h-[44px]` (`44×44px` on icon buttons) with `gap-2` (`8px+`) spacing.
2. **Focus Visibility:** Every interactive control exposes clear `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]` focus rings.
3. **Vector-Only UI Icons:** Structural UI icons use `lucide-react` SVG vectors exclusively (no raw emoji controls).
4. **Reduced Motion:** All animations (`bv-scan-beam`, parallax gradients, Framer Motion springs) respect `prefers-reduced-motion: reduce`.
5. **Honest Data State:** Never synthesize fake AI diagnostics or fabricated metrics; display explicit loading, empty, error, and `Inconclusive` states.
