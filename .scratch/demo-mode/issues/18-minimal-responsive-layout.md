# 18: Minimal responsive layout

**What to build:** The app is usable on a phone (about 375px wide) and a tablet without horizontal page overflow or squashed content. Desktop stays as it is. Make only the smallest set of changes that matter most.

Findings from reading the code (2026-12-05):

- The sidebar starts open at 260px on every screen and pushes the content aside, so a phone has about 115px left for the page.
- Home uses fixed `p-8` padding, while other pages already use `px-4 sm:px-6`.
- The task detail dialog uses a fixed 110px label column and is capped at 92% of the screen height.
- Tables already scroll sideways.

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

Out of scope: dark mode, a redesign of any page, and the landing page (ticket 16 handles its own responsive layout).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Below 768px the sidebar starts closed, opens over the content with a backdrop, and closes on nav, backdrop tap or Escape; from 768px up it's unchanged
- [ ] No page has horizontal overflow at 375px (tables may still scroll sideways inside their own container)
- [ ] Home and any remaining fixed-padding pages use `p-4 sm:p-8`
- [ ] The task detail dialog fills the screen on phones with stacked field rows, and is unchanged from `sm` up
- [ ] The Demo banner and Reset demo still work at 375px
- [ ] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [ ] Checked in the browser at 375px, 768px and desktop widths on Home, the project overview, a Section, My Tasks and the task detail dialog
