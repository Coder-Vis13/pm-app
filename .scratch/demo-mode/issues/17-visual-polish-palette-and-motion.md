# 17: Visual polish: brand palette, status colours and subtle motion

**What to build:** The app stops looking stark black-and-white. It gets one calm brand blue, softly tinted greys, a single colour language for Status, Priority and Project Health, and a few smooth, subtle animations. It should still feel minimal and uncluttered. This is a light, tasteful update, not a redesign: layouts, spacing and components stay as they are.

Findings from reading the code (2026-12-05):

- The theme is shadcn's default greyscale (every colour is `oklch(x 0 0)`).
- Light mode never defines the border and accent colours (`--border` and `--accent`).
- `App.css` is a leftover from the Vite starter and nothing imports it.
- About 210 class names use Tailwind's `neutral-*` greys directly, so changing the theme colours alone would barely change the app.
- Status, Priority and Health colours are picked ad hoc in each file (red, emerald, amber and blue, in several shades).

**Decisions (from a grilling session, 2026-12-05):**

- **Brand colour `#567CBD`** (steel blue, about `oklch(0.58 0.10 260)`). Use it for progress and health bars, focus rings, the selected sidebar item, icons and chart fills.
  - White text on `#567CBD` is about 4.2:1, which fails AA for normal-size text. So **primary button backgrounds, button hover and link text use the deeper shade `#4B6FAF`** (about 5:1).
- **Tinted greys.** Redefine the whole `neutral` scale once in the theme with a slight cool tint at the brand hue (about 260°). The ~210 existing `neutral-*` uses pick it up without editing each file. Keep the tint subtle, so greys still read as grey.
- **Fix the theme:** add the missing light-mode `--border` and `--accent`, and delete the unused `App.css`.
- **One colour language.** Define one shared mapping and use it everywhere: badges, the task table, the task detail dialog, Home and the project overview. Each value is a soft tinted badge (pale background, darker text), plus a small coloured dot in tables.
  - Status: To Do grey · In Progress brand blue · Waiting amber · Blocked red · Done green
  - Priority: Low grey · Medium grey · High amber · Critical red
  - Project Health: Healthy green · At Risk amber · Critical red
- **Selected sidebar item:** a pale brand-blue background with brand-blue text.
- **Motion.** Use CSS and the existing `tw-animate-css` only, with no new animation library. Every animation is turned off when the user's system asks for reduced motion (`prefers-reduced-motion`).
  - Each main view (Home, Project, Section, My Tasks) fades and slides up slightly, about 150–200ms, when you navigate to it.
  - Progress and Project Health bars grow from 0 when they first load.
  - Cards lift slightly with a shadow on hover; table rows get a soft hover highlight.
  - Sidebar expand and collapse chevrons rotate; the selected item's highlight changes smoothly.
  - The task detail dialog slides up and fades in rather than snapping open.
- **Out of scope:** dark mode (there is no toggle, and the app stays light-only), new components, layout changes and responsive work (ticket 18).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Primary colour is `#567CBD`; primary buttons, button hover and link text use `#4B6FAF`; small text meets WCAG AA contrast
- [ ] The `neutral` scale has a subtle tint at the brand hue, applied app-wide from the theme rather than by editing each file
- [ ] Light-mode `--border` and `--accent` are defined; `App.css` is deleted
- [ ] Status, Priority and Project Health colours come from one shared mapping, and no file picks these colours ad hoc any more
- [ ] The selected sidebar item uses the pale brand-blue style
- [ ] The five animations above are in place, subtle (≤ 250ms), and turned off when the system asks for reduced motion
- [ ] No layout, spacing or behaviour changes besides the above
- [ ] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [ ] Checked in the browser on Home, the project overview, a Section's task table, My Tasks and the task detail dialog, with before and after screenshots compared
