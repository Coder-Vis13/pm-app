# 08: Sidebar "…" menus show on touch screens

**What to build:** On a touch screen, the "…" button beside each Project and Section in the sidebar is always visible, so people can find Rename, Add section and Delete.

Found while building Demo Mode 18 (2026-12-25). In `ProjectRow.tsx` and `SectionRow.tsx` the button is `opacity-0` until its row is hovered or the button has keyboard focus. A touch screen has no hover, so the button takes up space and works when tapped, but nobody can see it. A search of the frontend found no other hover-only button.

- Decide by whether the device can hover, not by screen width: a tablet wider than 768px has the same problem, and a narrow window on a laptop doesn't.
- With a mouse or trackpad, the button behaves exactly as it does today.
- The button is 24px square. On touch screens, make its tap area larger if the row has room without getting taller.

**Blocked by:** None. Demo Mode 18 changes the same sidebar, so if `feature/responsive-layout` isn't on main yet, start from that branch.

**Status:** done

- [x] On a touch screen, the "…" button shows on every Project and Section row without tapping first, both in the drawer and in the docked sidebar at 768px and wider
- [x] Tapping it opens the menu, and Rename, Add section and Delete work from there
- [x] Long Project and Section names still shorten with "…" and don't run under the button
- [x] With a mouse, the button still appears only on hover, keyboard focus or while its menu is open
- [x] Checked in the browser with touch emulation at 375px and 1024px, and with a mouse at desktop width
- [x] `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass in the frontend

## Comments

- 2026-12-25: **built and code-reviewed** on `feature/sidebar-touch-menus` (`76991ac`, based on `feature/responsive-layout`; not merged to main).
  - **Change:** where the device can't hover, the "…" button always shows and is 32px instead of 24px. Rows stay 32px tall. Names lose 8px of width on touch.
  - **Checks:** headless Chromium with mocked requests: touch at 375px and 1024px, mouse at 1280px and in a 600px window. Lint, build and 184 frontend tests pass.
  - **Not checked:** a real phone or tablet, Safari or Firefox. A touch laptop whose main pointer can hover keeps the hover behaviour.
  - **Also fixed (owner asked, 2026-12-25; `c9fb464`):** the "…" menu used to be still open after its dialog closed, for example after Rename or Add section. It now closes when the dialog opens. Reproduced on the old build and checked on the new one, with touch at 375px and a mouse at 1280px. This fix came after the code review.
