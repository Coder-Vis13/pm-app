# 16: Redesign the landing page for recruiters

**What to build:** A recruiter lands on `/` and, within about ten seconds, knows what Flowsight is, what it can do, how it was built and who built it, and can open the demo in one click. The page should feel like a polished, modern SaaS product page with real personality, built as a student portfolio project by someone who clearly knows the PM-tool space.

## Revision 2: owner feedback on the first version (2026-12-05)

The first version shipped (see the ticked criteria at the bottom and the Comments). The owner reviewed it and asked for the changes below. **Where this section conflicts with anything further down, this section wins.** In particular, it replaces the "minimalist, colour with restraint" direction.

> ⚠️ **Discuss with the owner before implementing.** Do not start coding revision 2 until you have talked through the open questions below (headline choice, product-visual concept, new visual direction) with the owner and they have chosen. Present options with quick sketches or descriptions, not finished code.

### Removals and copy edits (no discussion needed)

- Remove the "A portfolio project by Vismaya Gowda" pill above the headline.
- Remove the figcaption under the screenshots: "Real screens from the demo: the same Atlas Mobile Launch Project you get when you click Try the demo."
- "What it does" lead line. The current line is "Four pieces, all live in the demo, on a Project with weeks of Task History behind it."
  - Drop "all live in the demo".
  - Rewrite it without the word "pieces".
  - A possible direction: "Everything below runs on a Project with weeks of real Task History behind it."
- Remove the "Built with" heading "Typed from the database to the button." and its architecture paragraph ("React signs in through Supabase Auth…"). The icon strip stays, perhaps with just a small "Built with" label.
- Remove the footer's second line: "Flowsight is a portfolio project. Schema, API, UI and demo by one person, with care."

### Tell the owner what the tech icons are

The owner can't tell what the three icons after TypeScript are. Tell them, and fix the strip so it's self-explanatory to a recruiter. Options are visible names under the icons or larger, clearer marks; discuss which. For reference, the current order is:

1. React
2. TypeScript
3. **Vite** (purple lightning bolt)
4. **Tailwind CSS** (wave)
5. **shadcn/ui** (two slashes)
6. TanStack Query
7. Node.js
8. Express
9. Supabase
10. PostgreSQL

Also, at small sizes the TanStack Query mark reads like a second React atom. That's confusing, so fix it too.

### Headline: owner to choose

The owner doesn't like "Know what's waiting before stand-up does." Present these to the owner (and add better ones if you have them); the owner picks one. Each one points at what makes Flowsight different: Insights read from Task History.

1. Status tells you where work is. Flowsight tells you why.
2. Your board shows status. Flowsight shows the story.
3. See where work actually gets stuck.
4. Every Task leaves a trail. Flowsight reads it.
5. Not just what's late. Why it's late.
6. The project tool that notices what stand-up misses.
7. Find the bottleneck before it finds your deadline.
8. Plan the work. Then see how it really moves.
9. Project management that reads between the status changes.
10. Catch the quiet stalls before they become loud delays.
11. The work behind the work, made visible.
12. Where did the week go? Flowsight can tell you.
13. Stalls, handoffs, split focus: spotted for you.
14. Your tasks have a history. Now it has a voice.
15. Beyond the board: see how work really flows.

### Make Insights the hero: needs discussion

Insights (Waiting, Handoff and Focus, computed from Task History) are the novelty of this app, and on the current page they barely get any attention. They should be the page's strongest highlight. The headline, the product visual and the section order should all point at them.

The current screenshot shows the overview's progress bars and Health score, which most PM apps have. The owner also wants to **try something more unique than the standard "hero + framed screenshot + feature grid" template.**

Concepts to discuss with the owner (not decided):

- **A. "What the board shows vs. what Flowsight sees."**
  - A split or before/after visual. On one side, a plain status board where a Task just says "In Progress". On the other, the same Task with its Waiting Insight ("idle 3× longer than its peers"), its handoffs and its Unassigned Gaps.
  - Scrolling or hovering wipes from one view to the other.
- **B. A Task's life replayed.**
  - A scroll-driven or auto-playing timeline of one real Atlas Task. Its Status changes, Assignees join and leave, it sits idle, and an Insight surfaces at the moment the pattern becomes visible.
  - Built from fixture data as live, animated UI rather than a static screenshot.
- **C. Annotated Insight close-ups.**
  - Zoomed, cropped screenshots of the actual Insights and Workflow Signals panels, with hand-drawn-style callouts explaining each signal in one line.
  - Simpler, but it puts the real feature front and centre.
- **D. An interactive mini Insights panel.**
  - A small, self-contained widget on the page. The visitor clicks Waiting, Handoff or Focus and sees the real Atlas example animate in, with the reasoning behind it.
  - It works as a taste of the demo before they click Try the demo.
- **E. An Insights showcase section.**
  - A dedicated full-width section after the hero, with one panel per Insight type (Waiting, Handoff, Focus).
  - Each panel has a tinted background, a big number or visual, and a one-line plain explanation. It replaces the generic four-card grid, or sits above it.

Whatever is chosen must use **real** app UI and data from the Atlas Mobile Launch demo: screenshots, or components rendered from the fixture. No invented numbers.

### New visual direction: replaces "minimalist / restraint"

The owner says the page looks too plain and boring. They now want it **more visually striking and beautiful, with more colour, so it pops.** It should still be tasteful and readable, and still Flowsight's burgundy palette, but no longer timid. Ideas to discuss:

- Richer brand gradients: burgundy through rose to warm peach, or a mesh or aurora-style background in the hero.
- One or two full-bleed tinted or deep-burgundy sections, e.g. the Insights showcase on a dark burgundy band with light text.
- Coloured icon tiles and coloured accents per Insight type, using the Status colour language from ticket 17 where it fits.
- Grain or noise texture, glassy cards, and a glow on hover.
- Bolder scale contrast in the typography.

Keep everything from the first version that still applies:

- smooth motion, with reduced-motion respected
- accessibility, with AA contrast, including any text on dark or gradient sections
- real screenshots
- behaviour for DM-2, DM-3 and the demo states
- lint and build passing

### Revision 2 acceptance criteria

- [x] The headline, product-visual concept and visual direction were agreed with the owner before implementation (record the decisions in Comments)
- [x] The pill, the screenshot caption, the "Built with" heading and paragraph, and the second footer line are removed; the "What it does" lead is rewritten without "all live in the demo" or "pieces"
- [x] The owner has been told what each tech icon is; the strip is understandable at a glance and no two marks look alike
- [x] Insights are the clear highlight of the page, shown with real Atlas data
- [x] The page is noticeably more colourful and striking, while staying readable and AA-compliant
- [x] Everything else from the first version's criteria still holds


## Look and feel (first version, 2026-12-05; see revision 2 above)

- **Beautiful, minimalist, clutter-free.** Mostly a clean, light page: white and warm-tinted neutrals, lots of whitespace, few sections.
- **Colour is used with restraint.** Use the app's burgundy brand palette (ticket 17), the same as the real app, but as an accent, never as large flat fills that overpower the page. Good places for it: the primary button, link text, small icon accents, a faint tinted glow or gradient behind the product visual, and focus rings. No big burgundy sections or saturated backgrounds.
- **Modern, cool and stylish, but not jarring, bold or distracting.** Use confident typography: a large, tight-tracked headline in the app's Geist font with a calm, readable body. Give it subtle depth (soft shadows, hairline borders, faint gradients) instead of loud colour or heavy graphics.
- **Real personality.** It should not read as a generic template. Get personality from considered details: a distinctive headline, a product visual that feels alive, small delightful micro-interactions, and a warm, human footer line.
- **Super smooth, satisfying animations.** Examples:
  - a staggered fade, slide-up and soft de-blur entrance for the hero
  - sections and feature blocks that reveal as they scroll into view (IntersectionObserver)
  - a product screenshot that rises into place with a gentle perspective or scale settle
  - hover lift on feature cards
  - tech icons that turn from monochrome to colour on hover
  - a subtle shine or arrow nudge on the primary button

  Use CSS transitions and keyframes plus `tw-animate-css` only, with no new animation library. Use easing curves that feel premium (e.g. `cubic-bezier(0.16, 1, 0.3, 1)`). Animate only `transform`, `opacity` and `filter`, so nothing janks. Every animation is turned off under `prefers-reduced-motion`, and the content stays fully visible without JavaScript-driven reveals in that case.
- **Inspiration:** Linear's landing page (linear.app). Borrow its spirit: restraint, a realistic product visual as the hero illustration, neutral chrome with colour saved for accents, and short, specific copy. **Do not copy** its layout, wording, gradients or any other asset.

## Copy

- Well-written and easy to follow for someone who has never heard of the app. Every section says what it is and why it matters, in plain sentences.
- **Not dumbed-down.** Recruiters probably use PM tools (Jira, Linear, Asana) themselves. Use the real vocabulary of the space with confidence, where it is accurate: dependencies, blockers, handoffs, status workflow, at-risk projects, wait time, handoffs, triage (but where the glossary says to avoid a term, e.g. "audit trail" or "owner", the glossary wins). The page should show the builder understands how product teams actually run work.
- Keep the glossary's vocabulary (`docs/glossary.md`): Workspace, Project, Section, Task, Dependency, Project Health, Insight, Task History. One concrete technical detail is fine where it earns its place.
- Short and specific, with no marketing filler (no testimonials, pricing, logo walls or invented stats).

## Page structure, in order

- **Hero:** the app name, a clear one-line pitch and a short supporting sentence. The primary **Try the demo — no sign-up** button keeps its helper text. The GitHub source link (`https://github.com/Coder-Vis13/pm-app`) is a secondary action.
- **Product visual:** a real screenshot (or two) of the Atlas Mobile Launch demo, such as the project overview with Project Health and Workflow Signals, or the task table. Frame it neatly, e.g. in a minimal browser-window frame with a soft shadow and a faint brand-tinted glow. Use real screenshots, not mock-ups. Capture them at 2x (retina) from the running app, save them as optimised WebP, and give them explicit width and height so the layout doesn't jump.
- **What it does:** 3–4 short feature blocks:
  - Projects, Sections & Dependencies
  - Project Health
  - Insights (Waiting, Handoff, Focus, from Task History)
  - Task History & Activity

  Each block has an icon, a title and one or two sentences.
- **Built with:** a neat horizontal strip of **tool icons, not words**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Node.js, Express, Supabase and PostgreSQL.
  - Use brand SVG logos, e.g. from Simple Icons, inlined or as local assets with no runtime CDN.
  - Each icon has an accessible label and a hover tooltip with the tool's name.
  - The icons share a size and spacing, are monochrome by default and turn to brand colour on hover, and wrap neatly on small screens.
  - One optional short line can describe the architecture, e.g. "React talks only to an Express API; the API owns auth, business logic and Supabase access."
- **Footer:** a short, friendly line inviting people to reach out, such as "Built by Vismaya Gowda — open to opportunities, I'd love to hear from you." It has icon links to:
  - GitHub: https://github.com/Coder-Vis13
  - LinkedIn: https://www.linkedin.com/in/vismayagowda-cse450612bb
  - Email: `mailto:vismaya013@gmail.com`

The page is short: about two to three scrolls from top to bottom on desktop.

The app is light-only (ticket 17 has no dark mode), so the landing page is light-only too.

Existing behaviour stays as it is: DM-2 (**Continue your demo** for an anonymous session), DM-3 (the background `/health` ping), and the demo button's working, error and retry states. The spec's DM-1, which currently says "one screen, no scrolling, no marketing sections", is updated to describe the new page.

**Blocked by:** 17 (done)

**Status:** done (signed off by the owner 2026-12-05 after revision 4 and the screenshot crop)

- [x] Uses the brand palette from ticket 17 with restraint: `#7E273A` for the primary button and link text, `#6A1D2E` for button hover, and brand-50 … brand-900 for accents only. No large saturated fills; the page reads as mostly clean and light.
- [x] Hero shows the name, the pitch, the Try the demo / Continue your demo button with its helper text, and the GitHub source link
- [x] Real Atlas Mobile Launch screenshot(s) shown in a clean frame; images optimised (WebP, 2x) and sized so the layout doesn't jump while they load
- [x] 3–4 feature blocks in glossary vocabulary, with copy that is clear to a newcomer yet fluent in PM-tool lingo
- [x] Tech stack is a horizontal strip of tool icons (no text list), each with an accessible label and tooltip, wrapping cleanly on mobile
- [x] Footer has the reach-out line and working GitHub, LinkedIn and email links (external links open in a new tab)
- [x] Smooth entrance, scroll-reveal and hover animations as described; transform, opacity and filter only; all turned off under `prefers-reduced-motion`; no new animation dependency
- [x] Has its own personality, is inspired by but not copied from Linear, and is not jarring or loud
- [x] Desktop page height is about two to three scrolls; the layout works at mobile, tablet and desktop widths
- [x] DM-2, DM-3 and the demo working, error and retry states still behave as before
- [x] Accessible: semantic headings, visible focus states, AA contrast, alt text on screenshots
- [x] DM-1 in `docs/features/demo-mode/spec.md` is updated to describe the new landing page
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser at desktop and mobile widths

## Comments

**2026-12-05: tech icons are hover-only.** The "Built with" icons are no longer focusable, so their tooltip shows on hover only. Each icon does nothing when activated, so making all ten focusable added ten empty tab stops between the hero and the footer. Screen readers still announce each tool by its `aria-label` as they read the list.

**2026-12-05: review fixes.** Copy checked against the glossary: Project Health now names everything its Health Score counts (Waiting, Blocked and Overdue Tasks, Tasks with Open Dependencies, low Progress); Focus is described as being spread across In Progress Tasks or Tasks Started, not as workload; "owners" became Assignees and Unassigned Gaps; Task History is no longer called an audit trail, which could be confused with the Audit Chain. The architecture line now says the browser signs in through Supabase Auth itself. Header Source and View the source links turn brand-600 on hover.

**2026-12-05: revision 2 decisions (agreed with the owner).**
- **Headline:** "Not just what's late. Why it's late." (option 5). The owner chose to keep this wording as a headline even though it doesn't match the glossary (the glossary says Overdue, not "late", and Insights show where time went rather than the actual reason). Supporting copy and every other line on the page still use glossary terms and must not claim Flowsight knows the cause.
- **Tech icons:** the owner was told what icons 3–5 are (Vite = lightning bolt, Tailwind CSS = wave, shadcn/ui = two slashes). Decision: show a small visible name under every icon, always on. Replace the TanStack Query mark with TanStack's own logo so it no longer looks like React.
- **Product visual: concepts A + E combined.**
  - Hero visual (A): one real Atlas Task shown first as a plain status-board card, which wipes (on scroll or hover, with an auto-play fallback) into Flowsight's view of the same Task: its Waiting or Handoff Insight, Handoffs and Unassigned Gaps.
  - Directly after the hero (E): a full-bleed, deep-burgundy Insights band with light text and one panel each for Waiting, Handoff and Focus. Each panel gets its own accent colour, a big real number or visual, and a one-line plain explanation. The generic feature grid moves below the band.
  - Every number and example must come from the real Atlas fixture (`backend/src/demo/demoData.ts`) as computed by the real Insights code. No invented multipliers; the sketch's "3× peers" was only a placeholder.
- **Visual direction: "go all in".** Burgundy → rose → peach mesh/aurora hero background, the dark Insights band, coloured tiles per Insight type, bolder type-scale contrast, grain/noise texture, glassy cards and a glow on hover. It must still be readable with AA contrast everywhere (including on the gradient and the dark band), and reduced motion must still be respected.

**2026-12-05: revision 2 built.**
- **Hero:** the agreed headline on a burgundy → rose → peach aurora with grain. Beside it, the visual (A) shows the real Atlas Task "Resolve payment-service integration" as a status board card (Blocked, Critical, Overdue, Priya Nair). It wipes, using transforms only, into Flowsight's view of the Task: its Waiting Insight, its Handoff Insight, and its Task History as Status and Assignee lanes drawn to scale. It auto-plays a few times, pauses on hover and stops once a view is picked. Under reduced motion it starts on Flowsight's view and never switches.
- **Insights band (E):** deep burgundy, with one glassy panel per Insight type, each with its own accent (amber, rose, sky). Waiting: 350+ Working Hours Idle in one still-open idle period, more Idle Time than every other Atlas Task combined. Handoff: a 296-Working-Hour Unassigned Gap between Mateo Silva and Priya Nair (37 working days, 1 Handoff). Focus: 5 In Progress Tasks at once and 11 Tasks Started; in the demo, that Member is the visitor.
- **Real figures only:** `frontend/src/data/landing/atlas-insights.json` is a snapshot of the real Insight pipeline's output on seeded Atlas. `backend/test/landing-insights.test.ts` seeds Atlas and recomputes every value at both ends of a seed week. Idle Time that is still running grows from 352 to 392 Working Hours through the week as the whole-week seed shift rolls over, so the page shows it as a floor ("350+") and says the demo may show more. `frontend/test/insight-showcase.test.ts` covers how the page derives what it shows (the floor, working days, and lane proportions).
- **Tech strip:** a visible name under every icon. Icons are always in brand colour, so Vite's and Supabase's bolts differ, and tooltips are gone. TanStack Query uses TanStack's own logo (from the tanstack.com repo) instead of the React Query atom.
- **Removed:** the pill, the screenshot caption, the "Built with" heading and paragraph, and the second footer line. The "What it does" lead is now "Everything below runs on a Project with weeks of real Task History behind it." Feature cards have coloured gradient icon tiles, the screenshots follow them, and the footer sits on a warm gradient.
- **Open: page length.** The page is about 4.3 viewports tall at 1440×900 (about 3.3 scrolls), up from the first version because of the Insights band, so the "two to three scrolls" criterion is borderline. That's why "Everything else from the first version's criteria still holds" is left unticked for the owner to judge. Dropping or shrinking the screenshots would be the easiest cut.

**2026-12-05: revision 2 review fixes.**
- **Hero wipe:** now driven by the visitor, as agreed. Hovering (mouse or pen) peeks at Flowsight's view; scrolling the visual into view wipes to it for good; only when neither happens does it auto-play a few times, and only while it is on screen. The toggle still wins, and reduced motion is unchanged. The logic is a small reducer in `frontend/src/lib/task-lens.ts`, covered by `frontend/test/task-lens.test.ts`. DM-1 updated.
- **Focus, checked against the pipeline:** on Atlas only **Tasks Started** crosses the Project's upper fence (11 against a fence of 6); 5 In Progress Tasks is under its fence of 6. The Focus panel now leads with 11 Tasks Started ("unusually many for one Member") and mentions the 5 In Progress Tasks as a plain figure. The snapshot records `focus.unusual`, and `backend/test/landing-insights.test.ts` checks it against the pipeline's own dominant feature, so the copy can't drift.
- **Copy:** the hero says Task History, and Focus spread across unusually many In Progress Tasks or Tasks Started; "picked it up" became "was assigned"; the button says "Setting up your Demo Workspace…".
- **AA contrast:** computed in sRGB with every gradient stop stacked on one point (the worst case). The Insights band's lightest point was rgb(164 55 67), where the `text-white/70` footnote measured 4.03:1. The band's stops are darker now (lightest rgb(132 38 48)), the footnote is `white/80` (6.40:1, 5.86:1 under bright grain), panel text is `white/85` (≥ 4.6:1 even under a full hover glow, which drops from 0.28 to 0.18 opacity). On the hero aurora's darkest point, neutral-800 text is 6.25:1 and the lens's small labels on its glass are 5.10:1 or more, so the hero needed no change.
- **Page length:** 3915 px → 2979 px at desktop width (4.35 → 3.31 viewports of 900 px). The screenshots now sit beside the "What it does" intro, the four feature blocks are one row on desktop, and vertical spacing is tighter. No required content was dropped. Still a little over three viewports, so "Everything else from the first version's criteria still holds" stays unticked for the owner.
- **Code:** the idle-period phrase and the Focus figure come from `buildInsightShowcase`; each brand glyph carries its own viewBox (no TanStack special case); test helpers renamed (`projectIdle`, `withOngoingZeroed`, `withClockAt`); `insightOfType` takes `AnomalyType`; the unused `focus.member` is gone; `InsightRow` uses `LucideIcon`; the lens's "board" view is now `statusCard` (`StatusCardView`).

**2026-12-05: revision 3 (owner feedback, agreed in chat).**
- **Owner feedback:** they like the palette, but the page felt inconsistent: multicolour on top, mostly white below. They want the Insights band's deep burgundy in the hero, one exact visual language between minimalist and vibrant, no example data in the Insights section, a shorter hero pitch, and nothing in the hero visual that the real app doesn't show (the "Task History, to scale" lanes).
- **Decisions:** "burgundy bookends" layout; keep the wipe, but Flowsight's side shows the real Insight cards.
- **Built:**
  - The hero and the Insights explainer are one deep-burgundy block (the band's aurora and grain). The middle is white with burgundy-only accents, and the footer is burgundy too. The peach aurora and the amber, sky and emerald accents are gone; burgundy, rose and white are the only colours (the tech logos keep their brand colours).
  - **Hero pitch:** "Flowsight plans Projects and Tasks like the tools you know, then reads Task History to show where the time went."
  - **Hero visual:** Flowsight's view is the Task card plus the overview's own `IntelligenceCard` component under a "Project intelligence" label. Its text comes from the overview's own formatter (`formatIntelligenceCard`, newly exported from `formatters.ts`) applied to the snapshot's metrics (`atlasTaskInsights`). The history lanes, the made-up coloured Insight rows and `HistoryLanes.tsx` are removed.
  - **Insights explainer:** one plain line each for Waiting, Handoff and Focus, with no figures.
  - Page height at 1440 px wide: about 2.9 viewports.
- **Follow-up (same day):**
  - The footer line is just "Built by Vismaya Gowda".
  - The feature blocks are rewritten as one plain line each: Plan Projects · Project Health · Insights · Task History. `test/landing-copy.test.ts` now checks that they stay short, not that they list every term.
  - The screenshot is full width under a centred intro, and switched by two clear pill buttons with icons above the frame.
  - The burgundy is a visible gradient: a rich base (oklch 0.32, between brand-700 and brand-800), a rose glow lifting the top left, and a deep wine sweep to the bottom right (only the far corner nears brand-900). AA was rechecked at the lightest point (white/80 is 5.5:1, brand-200 is 5.3:1, the lens label at white/85 is 5.2:1 on its glass).

## Revision 4: hero visual as an explainer (agreed with the owner, 2026-12-05; built and signed off)

**Why:** The hero visual's "Atlas Mobile Launch · Engineering" header means nothing to a stranger and reads as misleading. Its status-board view was mostly empty space. The screenshots below already show the real app with real data, so the hero doesn't need example data too. The owner wants explainer content: very concise, few words, big impact, readable at a glance by someone who has never seen the app.

### Decisions

1. **The hero visual is explainer content, not example data.**
   - No Atlas, Section or real Task names.
   - No real Insight cards and no figures.
2. **Remove the separate Insights section.** The hero visual now does its job, so the burgundy opening block is the hero only.
3. **A static, stacked "before → after" replaces the wipe.**
   - Both halves are always visible, with no toggle and no empty space.
   - Motion: the card appears first, then the three Insight lines reveal one by one (transform, opacity and filter only).
   - Under reduced motion, everything is simply shown.
4. **The Task is a placeholder.** Grey bars stand in for the title and the Assignee, alongside the app's real **Blocked** Status badge and **Overdue** label, so it reads as "a Task", not a specific one.
5. **Framing: two captions, no header line.**
   - Remove "Atlas Mobile Launch · Engineering".
   - Top caption, over the placeholder card: **"A status board shows"**.
   - Bottom caption, over the three Insight lines: **"Flowsight shows why"** (it echoes the headline).
6. **Insight lines: final copy.** Each is a small type label plus one line, rich but in plain words. Avoid app-only jargon such as "idle period" and glossary-avoided words such as "stuck" or "ownership".
   - **Waiting:** How long it's sat idle: in total, right now, and how many times.
   - **Handoff:** How often it lost its Assignee, and how long it sat unassigned.
   - **Focus:** How many Tasks its Assignee has been working on simultaneously.
7. **Screenshots: two, chosen for recruiters.**
   - **Insights:** the overview scrolled to the Project intelligence cards. This is the differentiator.
   - **Task table:** proves it's a credible PM tool, with Status, Assignees, Priority, Due Dates and Dependencies.
   - Drop the Project-health overview shot (Health and progress bars are standard in PM tools; the feature cards cover Project Health).
   - Recapture both at 2x, 1440×900 CSS px, from the running demo with a headless browser (Playwright's Chromium is installed locally). Save them as optimised WebP with explicit width and height. The two buttons above the frame become **Insights** and **Task table**.
8. **Clean-up once built.** Delete what becomes unused, with its tests:
   - the lens wipe logic: `src/lib/task-lens.ts`, `test/task-lens.test.ts`, and the `.landing-wipe` / `.landing-lens-fade` CSS in `src/index.css` (`TaskLens.tsx` itself is rewritten)
   - the Atlas Insight snapshot: `src/data/landing/atlas-insights.json`, `atlas.ts`, `src/lib/insight-showcase.ts`, `test/insight-showcase.test.ts`, and `backend/test/landing-insights.test.ts`, which only checks that snapshot
   - `formatIntelligenceCard` stays exported only if something still uses it; otherwise fold it back into `formatIntelligenceCards`
   - `src/assets/atlas-overview.webp`, if replaced
9. **Docs:** update DM-1 in `docs/features/demo-mode/spec.md` to describe the explainer hero, the removed Insights section and the two screenshots.

### Glossary (done during the discussion)

- **Tasks Started** was corrected to match the code (`extractFocusMetrics`): the number of distinct Tasks a Member edited while they were In Progress. It is not "Tasks they created", and it is not limited to recent ones.

### Out of scope (separate fix)

- The app's own Handoff Insight card says "1 ownership change… gap between owners" (`formatInsightMetric` / `formatHandoffExplanation` in `frontend/src/data/project-overview/formatters.ts`). This breaks the glossary, which avoids "ownership change" and "owner". It should say Handoffs and Unassigned Gap.

### Revision 4 acceptance criteria

- [x] The hero visual shows the placeholder Task under "A status board shows" and the three Insight lines (exact copy above) under "Flowsight shows why", with no Atlas or real data in it
- [x] The wipe, its toggle and the separate Insights section are gone; the burgundy block is the hero only
- [x] The card-then-lines reveal uses transform, opacity and filter only, and under reduced motion everything is shown from the first paint
- [x] Screenshots are **Insights** and **Task table**, recaptured at 2x as WebP with explicit dimensions
- [x] Unused lens and snapshot code and their tests are removed; `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass, and backend tests pass
- [x] DM-1 is updated
- [x] Checked in the browser at mobile and desktop widths

**2026-12-05: revision 4 built.**
- **Hero visual:** `TaskLens.tsx` is now a static, stacked explainer. Under "A status board shows", a placeholder Task: grey bars for its title and Assignee, with the app's real `StatusBadge` (Blocked) and the Overdue label. Under "Flowsight shows why", the three Insight lines in the agreed copy, each with a small type label and icon. The copy lives in `HERO_EXPLAINER` in `src/lib/landing-copy.ts`; `test/landing-copy.test.ts` checks it word for word and that it has no figures, no Atlas and none of "idle period", "stuck", "ownership" or "owner".
- **Motion:** the card appears first, then the lines one by one, using `.landing-enter` (transform, opacity and filter, staggered by `--delay`). That class only animates under `prefers-reduced-motion: no-preference`, so with reduced motion everything is shown at first paint (checked in headless Chromium: no `.landing-enter` element is hidden or animating).
- **Removed:** the wipe, its toggle and the separate Insights section (`InsightsBand.tsx`); the burgundy block is the hero only. Also `src/lib/task-lens.ts`, `test/task-lens.test.ts`, the `.landing-wipe` / `.landing-lens-fade` CSS, `src/data/landing/atlas-insights.json`, `atlas.ts`, `src/lib/insight-showcase.ts`, `test/insight-showcase.test.ts`, `backend/test/landing-insights.test.ts` and `src/assets/atlas-overview.webp`. `formatIntelligenceCard` had no other user, so it is folded back into `formatIntelligenceCards`.
- **Screenshots:** recaptured from the running demo (local Supabase stack) with headless Chromium at 1440×900 CSS px, 2x DPR, saved as WebP (quality 80) at 2880×1800: `atlas-insights.webp` (the overview scrolled to Project intelligence) and `atlas-tasks.webp` (the Engineering Section's task table). The buttons are **Insights** (default) and **Task table**.
- **Page height** at 1440 px wide: 2543 px (about 2.8 viewports of 900 px), down from about 2.9. Mobile (390 px): no horizontal overflow.
- DM-1 updated.

**2026-12-05: review fixes.**
- **Feature blocks:** one plain sentence each (the test now requires exactly one sentence, at most 120 characters). Plan Projects names Dependencies instead of linking Tasks; Insights says "Members with unusually many In Progress Tasks" (glossary: Focus Insight).
- **Code:** one `enterDelay` helper in `src/lib/reveal.ts` (beside `revealDelay`) replaces the two local `delay` helpers. `TaskLens.tsx` is renamed `HeroExplainer.tsx`. `ExplainerInsight.type` is the `InsightType` now exported from `src/data/project-overview/formatters.ts`, and the hero shows its label through the exported `INSIGHT_TYPE_LABELS`.
- **CSS:** `.landing-band-aurora` is folded into `.landing-burgundy` as a `::before` layer (it still drifts under `no-preference`); the extra aurora divs are gone. Stale comments fixed; the unused `landing-frame` class and the footer's `max-w-2xl` / `text-balance` are removed.
- Hero copy, captions, the Overdue label, icons, `.landing-settle` and the screenshot alt text are unchanged. Checked in headless Chromium at 1440×900: the page looks the same apart from the shorter feature copy (page height 2520 px).

**2026-12-05: owner feedback: the placeholder Task labels its slots.** The grey bars said nothing, so the card now shows muted "Task name" text and a person icon with "Assignee" (`HERO_EXPLAINER.task`, checked in `test/landing-copy.test.ts`). It still names no real Task.

**2026-12-05: owner feedback: crop the screenshots to what matters.** The Insights shot showed a few stray Section progress bars without their heading, and the task table shot had a lot of empty space below the table. Both are now cropped from the 2x captures to the content column only (no sidebar or demo banner), at one shared size of 2288×1360 (WebP, quality 88): `atlas-insights.webp` runs from the Project intelligence heading through the Workflow signals card; `atlas-tasks.webp` runs from the "← Project" link and Engineering heading through the bottom of the task table. `SHOT_WIDTH` / `SHOT_HEIGHT` in `ProductShowcase.tsx` updated to match.

**2026-12-05: closed.** The owner signed off on the page. Re-checked before closing: `npm run lint` (0 problems), `npm run build` and `npm test` (36 passing) all pass.
