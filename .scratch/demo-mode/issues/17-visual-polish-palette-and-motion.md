# 17: Visual polish: brand palette, status colours and subtle motion

**What to build:** The app stops looking stark black-and-white. It gets one deep burgundy brand colour, softly warm-tinted greys, a single colour language for Status, Priority and Project Health, and a few smooth, subtle animations. It should still feel minimal and uncluttered. This is a light, tasteful update, not a redesign: layouts, spacing and components stay as they are.

Findings from reading the code (2026-12-05):

- The theme is shadcn's default greyscale (every colour is `oklch(x 0 0)`).
- Light mode never defines the border and accent colours (`--border` and `--accent`).
- `App.css` is a leftover from the Vite starter and nothing imports it.
- About 210 class names use Tailwind's `neutral-*` greys directly, so changing the theme colours alone would barely change the app.
- Status, Priority and Health colours are picked ad hoc in each file (red, emerald, amber and blue, in several shades).

**Decisions (from a grilling session, 2026-12-05):**

- **Brand colour `#7E273A`** (deep burgundy, about `oklch(0.41 0.12 11)`). Use it for primary buttons, link text, progress and health bars, focus rings, the selected sidebar item, icons and chart fills.
  - White text on `#7E273A` is about 9.4:1, so it passes AA (and AAA) as a button background and as link text on white. No separate deeper shade is needed for text.
  - **Button hover** uses the darker `#6A1D2E`.
- **Brand scale.** Define it once in the theme (e.g. `--color-brand-50` … `--color-brand-900`) and use it instead of picking shades by hand:

  | Step | Hex | OKLCH | Use |
  |---|---|---|---|
  | 50 | `#FFF1F2` | `oklch(0.97 0.015 11)` | selected sidebar item background, soft badge background |
  | 100 | `#FFE3E6` | `oklch(0.94 0.030 11)` | hover tint, bar track |
  | 200 | `#F9C9CE` | `oklch(0.88 0.055 11)` | borders on brand-tinted surfaces |
  | 300 | `#EEA3AC` | `oklch(0.79 0.090 11)` | focus ring (at reduced opacity), chart fills |
  | 400 | `#D87181` | `oklch(0.67 0.130 11)` | chart fills, icons on tinted backgrounds (not for text) |
  | 500 | `#B7445B` | `oklch(0.55 0.150 11)` | chart fills, secondary bars |
  | **600** | **`#7E273A`** | **`oklch(0.41 0.120 11)`** | **primary: buttons, links, bars, selected text, focus ring** |
  | 700 | `#6A1D2E` | `oklch(0.36 0.110 11)` | button hover, pressed |
  | 800 | `#4D1421` | `oklch(0.29 0.085 11)` | text on brand-50/100 when extra contrast is wanted |
  | 900 | `#330E16` | `oklch(0.23 0.060 11)` | rarely; darkest accent |

  Theme tokens: `--primary` = brand-600, `--primary-foreground` = white, `--ring` = brand-600, `--accent` = brand-50, `--accent-foreground` = brand-700.
- **Tinted greys.** Redefine the whole `neutral` scale once in the theme with a slight warm tint at the brand hue (about 11°, chroma about 0.006). The ~210 existing `neutral-*` uses pick it up without editing each file. Keep the tint subtle, so greys still read as grey (e.g. neutral-100 ≈ `#F9F3F4`, neutral-500 ≈ `#777272`, neutral-900 ≈ `#1A1616`).
- **Fix the theme:** add the missing light-mode `--border` and `--accent`, and delete the unused `App.css`.
- **One colour language.** Define one shared mapping and use it everywhere: badges, the task table, the task detail dialog, Home and the project overview. Each value is a soft tinted badge (pale background, darker text), plus a small coloured dot in tables.
  - Status: To Do grey · In Progress blue · Waiting amber · Blocked red · Done green
  - Priority: Low grey · Medium grey · High amber · Critical red
  - Project Health: Healthy green · At Risk amber · Critical red
  - Because the brand is itself a red, **In Progress does not use the brand colour** (it would read as Blocked). It uses a calm blue instead (Tailwind `blue` family). Blocked and Critical use a bright, clear red (Tailwind `red-600` dot, `red-50`/`red-700` badge), which stays visibly distinct from the darker, cooler burgundy brand.
- **Selected sidebar item:** a pale brand background (brand-50, `#FFF1F2`) with brand text (brand-600, `#7E273A`; about 8.5:1).
- **Motion.** Use CSS and the existing `tw-animate-css` only, with no new animation library. Every animation is turned off when the user's system asks for reduced motion (`prefers-reduced-motion`).
  - Each main view (Home, Project, Section, My Tasks) fades and slides up slightly, about 150–200ms, when you navigate to it.
  - Progress and Project Health bars grow from 0 when they first load.
  - Cards lift slightly with a shadow on hover; table rows get a soft hover highlight.
  - Sidebar expand and collapse chevrons rotate; the selected item's highlight changes smoothly.
  - The task detail dialog slides up and fades in rather than snapping open.
- **Out of scope:** dark mode (there is no toggle, and the app stays light-only), new components, layout changes and responsive work (ticket 18).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Primary colour is `#7E273A` (brand-600), with the brand-50 … brand-900 scale above defined once in the theme; button hover uses `#6A1D2E`; small text meets WCAG AA contrast
- [x] The `neutral` scale has a subtle warm tint at the brand hue, applied app-wide from the theme rather than by editing each file
- [x] Light-mode `--border` and `--accent` are defined; `App.css` is deleted
- [x] Status, Priority and Project Health colours come from one shared mapping, and no file picks these colours ad hoc any more; In Progress is blue and Blocked/Critical red is clearly distinct from the brand burgundy
- [x] The selected sidebar item uses the pale brand style (brand-50 background, brand-600 text)
- [x] The five animations above are in place, subtle (≤ 250ms), and turned off when the system asks for reduced motion
- [x] No layout, spacing or behaviour changes besides the above
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser on Home, the project overview, a Section's task table, My Tasks and the task detail dialog, with before and after screenshots compared
