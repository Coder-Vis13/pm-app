# 21: Colour and UI/UX polish: identity colours, Insight icons and clearer selection

**What to build:** The app gets a bit more colour and character while staying minimal. Ticket 17 set up the colour system: burgundy brand, warm greys, and colours for Status, Priority and Health. But almost none of that colour reaches the screen. Surfaces are white, icons and avatars are grey, and the jump from the rich burgundy landing page into the app is jarring. This ticket puts colour where it carries meaning: **identity** (people, Projects, the logo) and **signals** (Status, Insights). It also fixes a handful of UI/UX rules the app currently breaks. Every item is a small, contained change. Layout stays as it is.

Findings from looking at the running app (2026-12-05, Home, project overview, the Engineering Section):

- Every avatar is a grey initials circle ("GU", "PN"), and every Project icon is a grey folder. Nothing helps you tell people or Projects apart at a glance.
- The sidebar logo is a grey `Layers` icon. The landing page shows the same mark as a solid tile.
- The bars in **Project progress** are all burgundy, while each row's dot uses its Status colour. Dot and bar disagree, which breaks ticket 17's colour language.
- Insight cards and the Workflow Signals panel are text only. The landing page already gives each Insight type its own icon (hourglass, handoff, crossing arrows), but the app doesn't use them.
- The Insight filter chips (All / Waiting / Handoffs / Focus) make the selected chip hard to see. It only gets `variant="secondary"` (pale grey) and a slightly darker border, and it has no `aria-pressed`.
- The Section page's active status tab has a black underline, the only black accent in the app.
- **Glossary conflict:** the overview says "Project intelligence", "N signals detected" and "View all N signals". `docs/glossary.md` names these **Insights** and lists "intelligence" under _Avoid_. **Workflow Signals** are the project-wide totals and a different thing.
- Other rule breaks: the overview has a "Project health" heading right above a card that is also titled "Project health"; the task table's "ASSIGNEE" header is all caps while the other headers are not; durations read "440.0h" and "296.0 hour gap"; the page subtitles are filler ("Organize and track the work in this section.", "A quick view of your projects and current work."); and the demo banner is amber, which is outside the palette and already means Waiting.

**Decisions (from a grilling session, 2026-12-05):**

1. **Where colour goes.** Colour appears only in identity and signals. Page surfaces stay white, with no tinted sidebar and no tinted cards.
2. **Coloured avatars.** Each Member gets a soft avatar colour from a fixed palette of about 8 muted hues (pale background, darker text that meets AA), picked by hashing the user id. The same person has the same colour everywhere. Change it in `ui/avatar.tsx` (the fallback), with no database change.
   - *Looks like:* in the Assignee column, Priya is always a pale teal "PN" and Guest a pale violet "GU".
3. **Project colour marks.** Each Project gets a colour, picked by hashing its id from the same kind of palette, and shown as a small rounded tile with a white icon. The tile replaces the grey folder in the sidebar (`ProjectRow`), on the Home project card, and beside the project overview title (about 32px there). No migration and no colour picker; letting people choose a Project colour is left for later.
   - *Looks like:* "Atlas Mobile Launch" has, say, an indigo tile on its Home card and beside its overview heading.
   - **Revised (2026-12-05, user):** no tile in the sidebar. Sidebar Project rows show the name only.
4. **Logo tile.** The sidebar header's grey `Layers` icon (`SidebarChrome.tsx`) becomes the landing page's logo: a burgundy (brand-600) rounded square with a white icon.
5. **Header blush.** Each main view (Home, project overview, Section, My Tasks) gets a very faint burgundy-to-transparent wash behind its header, fading to white by about 200px. Reuse the landing page's `.landing-features` radial gradient at the same strength (as a shared class, not a `landing-` one). It's decoration only, with no change to text contrast.
6. **Status-coloured progress bars.** In **Project progress**, each bar takes its Status's colour from the shared tones mapping (To Do grey, In Progress blue, Waiting amber, Blocked red, Done green). Burgundy stays on overall Progress bars: the Home card, the Section header and Section progress.
7. **Insight icons.** Insight cards and the three Workflow Signals totals get the landing page's icons in small tinted tiles: Waiting is an hourglass, Handoff a person with an arrow, Focus crossing arrows, each a brand-600 icon on a brand-50 tile, as on the landing page. Each Insight type looks the same on the landing page, in the cards and in the totals.
8. **UI/UX fixes**, all included:
   - **a. Glossary wording:** "Project intelligence" becomes "Insights", "N signals detected" becomes "N Insights", "View all N signals" becomes "View all N Insights". "Workflow signals" keeps its name, which is the glossary term.
   - **b. Repeated heading:** drop one of the two "Project health" labels.
   - **c. Capitals:** "ASSIGNEE" becomes "Assignee", matching the other table headers.
   - **d. Durations:** show readable durations, such as "18d 8h" instead of "440.0h" and "12 days" instead of "296.0 hour gap", with no trailing ".0".
   - **e. Filler subtitles:** remove the generic subtitles on Home and the Section page, or replace them with something real (for example, the Section's Progress).
   - **f. Tabular numbers:** `tabular-nums` on the big figures (29%, 4 / 14, durations) and the table counts, so digits line up and don't jitter.
   - **g. Demo banner:** amber becomes brand-50 with brand-700 text (the `Reset demo` link too).
9. **Selected Insight filter chip.** The selected chip uses the same look as the selected sidebar item: brand-50 fill, brand-200 border, brand-700 text in medium weight, plus `aria-pressed`. Unselected chips stay white with a grey border and grey text.
   - Solid burgundy was considered and rejected. In this app solid burgundy means "primary action" (Create task, Continue your demo), so solid chips would compete with those buttons and look like things to click, not a current state. The convention is solid colour for actions and a tint for selection.
   - Fill, border, text colour and text weight all change together, so selection doesn't rely on colour alone (WCAG 1.4.1). brand-700 on brand-50 is about 9:1.
   - *Looks like:* "All" sits in a soft rose pill with burgundy text, and clicking "Waiting" moves the pill there. "Rose tint = selected" now means the same thing across the app.
10. **Section status tabs.** The active tab on the Section page gets a brand-600 underline and a brand-700 label in place of the black underline. Inactive tabs stay grey.
11. **Counts on chips.** Each Insight chip shows its count, as the Section tabs do ("Waiting 1", "Handoffs 3", "Focus 1"). Chips with 0 stay visible, greyed out and unclickable.
12. **No icons on chips.** The Insight icons (decision 7) go on the cards only, so the chip row stays quiet.

**Out of scope:** responsive layout (ticket 18), dark mode, choosing a Project colour (needs a migration and a picker), new components or layout changes beyond the above.

**Blocked by:** none

**Status:** done (closed by the owner 2026-12-08 without the browser check; branch `feature/colour-polish`). Notes: the landing screenshot alt text in `ProductShowcase.tsx` now says "Insights panel"; the screenshot itself still shows the old overview, so re-capture it after the browser check. Handoff keeps the landing page's `UserRoundX` icon so the three places match. The My Tasks active tab got the same brand underline as the Section page.

- [x] Avatars use a per-Member colour from a fixed muted palette, picked by hashing the user id, and text on them meets AA
- [x] Each Project shows a colour tile (picked by hashing its id) on its Home card and beside the overview title; the sidebar shows no tile (revised)
- [x] The sidebar logo is a burgundy tile with a white icon
- [x] Home, the project overview, the Section page and My Tasks have the faint header blush
- [x] Project progress bars use their Status's colour from the shared tones mapping; overall Progress bars stay burgundy
- [x] Insight cards and Workflow Signals totals show the Waiting / Handoff / Focus icons in brand-50 tiles
- [x] User-facing text says "Insights", not "intelligence" or "signals detected"
- [x] Only one "Project health" label; "Assignee" header not in all caps; durations readable with no ".0"; filler subtitles gone; `tabular-nums` on figures
- [x] Demo banner is brand-50 with brand-700 text
- [x] Selected Insight chip uses the brand-50 / brand-200 / brand-700 tint with `aria-pressed`; chips show counts, and zero-count chips are disabled
- [x] The Section page's active status tab has a brand-600 underline and brand-700 label
- [x] Animations still respect `prefers-reduced-motion`; no layout changes beyond the above
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] No checkbox-look circles beside Task names (Home list, task title, subtasks); Status shows only as its badge or field
- [x] App text is at least 12px (no 10/11px text) and text greys meet AA (no neutral-400 text on white)
- [ ] Checked in the browser on Home, the project overview, a Section's task table, My Tasks and the task detail dialog, with before and after screenshots compared

## Comments

**2026-12-05, added scope (user request):**
- The outline circle / green check beside Task names read as a checkbox but wasn't one. It also repeated the Status shown right next to it (the badge on Home and in subtask rows, the Status field in the task dialog), so it's removed in all three places.
- Readability pass: avatar initials 10px → 12px; task table headers 11px → 12px; sidebar "Projects" label 11px → 12px and neutral-400 → neutral-500; the "/ N" on Project health and the sidebar loading text neutral-400 → neutral-500 (neutral-400 on white is about 2.5:1, below AA's 4.5:1). Landing page left as is.
- Decision 3 revised: the Project colour tile is removed from the sidebar.
