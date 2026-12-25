# 18: Minimal responsive layout

**What to build:** The app is usable on a phone (about 375px wide) and a tablet without horizontal page overflow or squashed content. Desktop stays as it is. Make only the smallest set of changes that matter most.

Findings from reading the code (2026-12-05):

- The sidebar starts open at 260px on every screen and pushes the content aside, so a phone has about 115px left for the page.
- Home uses fixed `p-8` padding, while other pages already use `px-4 sm:px-6`.
- The task detail dialog uses a fixed 110px label column and is capped at 92% of the screen height.
- Tables already scroll sideways.

Seen on the live app at 390px wide (2026-12-25), which confirms the sidebar finding and adds two more:

- The open sidebar takes about two-thirds of the screen, and the page is cut off on the right.
- On a Section, the **Create task** button covers the page title.
- The Demo banner's text and its two links each wrap onto two lines.
- The task detail dialog is already readable at this width, so its changes below are polish. The sidebar and page headers come first.

**Decisions (from a grilling session, 2026-12-05):**

1. **Sidebar as a drawer below `md` (768px).**
   - It starts closed on small screens.
   - When opened, it slides over the content with a dim backdrop instead of pushing the content aside.
   - It closes when you pick a nav item, tap the backdrop or press Escape.
   - From `md` up, it behaves exactly as it does today.
2. **Page padding:** Home and any other page still using fixed `p-8` switch to `p-4 sm:p-8`, in line with the other pages.
3. **Task detail dialog:**
   - It fills the screen on phones: no rounded outer frame, and the body scrolls.
   - Its label/value field rows stack into one column below `sm`.
   - From `sm` up, it's unchanged.
4. **Tables keep their sideways scrolling.** No card layout or column hiding.
5. **Page headers** (added 2026-12-25): on small screens, a header's action button moves below the title or beside it without overlapping. This applies to every page with a header button (Section, project overview, Members).

Out of scope: dark mode, a redesign of any page, and the landing page (ticket 16 handles its own responsive layout).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Below 768px the sidebar starts closed, opens over the content with a backdrop, and closes on nav, backdrop tap or Escape; from 768px up it's unchanged
- [x] No page has horizontal overflow at 375px (tables may still scroll sideways inside their own container)
- [x] No header button overlaps its page title at 375px
- [x] Home and any remaining fixed-padding pages use `p-4 sm:p-8`
- [x] The task detail dialog fills the screen on phones with stacked field rows, and is unchanged from `sm` up
- [x] The Demo banner reads cleanly at 375px, and Reset demo and Create account still work
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser at 375px, 768px and desktop widths on Home, the project overview, a Section, My Tasks, Members, the New task dialog and the task detail dialog

## Comments

- 2026-12-25: brought back from deferred after a check of the live app as a first-time visitor. It is now first in the [App Polish tracker](../../app-polish/track-issues.md).
- 2026-12-25: **built and code-reviewed** on `feature/responsive-layout` (`986ee3a`, `0847896`). Merged to `main` (`706387d`) and live since 2026-12-25.
  - **Review fixes:** the drawer now closes whenever the window crosses 768px (it used to reopen after rotating a phone and back), and one Escape no longer closes both a "…" menu and the drawer.
  - **Beyond the decisions:** the New task dialog has narrower side padding below `sm` and its footer can wrap, because the footer was clipped at 375px.
  - **Checks:** headless Chromium against the local Supabase stack. At 768px and 1280px, 16 views matched the old code pixel for pixel (compared before the review fixes). The page-wide checks were not repeated after those fixes, which only touch the sidebar. Lint, build and 184 frontend tests pass.
  - **Not checked:** a real phone, Safari or Firefox; the Invite members and Edit team dialogs at 375px.
  - **Left alone (already so before):** the "…" menus on sidebar Projects and Sections only show on hover or focus, so they are hard to find on a touch screen. Now [App Polish 08](../../app-polish/issues/08-sidebar-menus-on-touch.md).
