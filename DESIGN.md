# Design System — WorkMark (Archival Technical Registry)

## Visual World & Color Tokens

Light-first archival ledger and verification certificate system with a coordinated high-contrast dark mode for code review.

### Light Mode (`:root`)
- `--background`: `#F7F6F2` (warm archival vellum)
- `--foreground`: `#14191F` (deep carbon ink)
- `--surface`: `#FFFFFF` (crisp ledger sheet)
- `--surface-secondary`: `#EFEDE7` (recessed toolbar/table surface)
- `--surface-elevated`: `#FFFFFF`
- `--border`: `#D8D4CA` (hairline architectural rule)
- `--muted`: `#EAE7DF`
- `--muted-foreground`: `#525C68` (≥ 6:1 contrast)
- `--accent`: `#0F4C81` (Archival Cobalt — primary action background)
- `--accent-hover`: `#0B3A63`
- `--accent-foreground`: `#FFFFFF`
- `--accent-text`: `#0F4C81` (inline links & highlights on light surfaces)
- `--verified`: `#116A4B` (Seal Emerald)
- `--verified-bg`: `#E7F4EE`

### Dark Mode (`.dark`)
- `--background`: `#0E1319` (deep slate blueprint)
- `--foreground`: `#F1F4F8`
- `--surface`: `#151C24`
- `--surface-secondary`: `#1C2530`
- `--surface-elevated`: `#212C39`
- `--border`: `#2A3644`
- `--muted`: `#1D2733`
- `--muted-foreground`: `#9AA5B4` (≥ 6:1 contrast)
- `--accent`: `#5BA4E6` (luminous blueprint cobalt)
- `--accent-hover`: `#75B5EE`
- `--accent-foreground`: `#0A1118`
- `--accent-text`: `#7CC0FF`
- `--verified`: `#34D399`
- `--verified-bg`: `#0F3328`

## Typography

- **Display (`font-display`)**: `Bricolage Grotesque` — architectural headings and hero thesis.
- **Certificate / Document Serif (`font-serif`)**: `Source Serif 4` — credential headers on verification certificates.
- **UI & Body (`font-sans`)**: `Public Sans` — high-legibility tabular UI, forms, and long-form specifications.
- **Data & Code (`font-mono`)**: `JetBrains Mono` — code samples, commit hashes, JSON payloads, and `tabular-nums` score figures.

## Interaction, Accessibility & Motion

- Contrast ≥ 4.5:1 for body text and ≥ 3:1 for large text/UI boundaries across both themes.
- Minimum 44×44px touch targets on primary interactive controls (`min-h-[44px]`).
- Visible `:focus-visible` focus rings (`2px` solid `--accent-text` with `2px` offset) everywhere.
- Explicit CSS transitions only (`transition-colors`, `transition-transform`, `transition-opacity` — never `transition: all`).
- `prefers-reduced-motion: reduce` disables non-essential animations while preserving instant state feedback.
- Charts and score bands never rely on color alone: every band pairs hue with numeric score, explicit text label, and icon.



## Phase 6B Spacing & Motion Tokens
- **Spacing Scale (`frontend/src/index.css`)**: `--space-xs: 4px`, `--space-sm: 8px`, `--space-md: 16px`, `--space-lg: 24px`, `--space-xl: 32px`, `--space-2xl: 48px`, `--space-3xl: 64px` (per `ui-ux-pro-max`).
- **Motion System (`frontend/src/lib/motion.js`)**: Shared `EASE_OUT_QUINT = [0.16, 1, 0.3, 1]` curve, `VIEWPORT_ONCE = { once: true, amount: 0.18 }`, `sectionReveal`, `staggerContainer`, and `staggerItem`, paired with explicit `reducedSectionReveal` / `reducedStaggerItem` and `<MotionConfig reducedMotion="user">` in `App.jsx`.
- **Density Rules**: KPI strips and rubric breakdowns use single hairline-divided containers (`gap-px bg-border` or `divide-y divide-border`) and proportional `scaleX` bars instead of nested cards or heavy bordered tables.
