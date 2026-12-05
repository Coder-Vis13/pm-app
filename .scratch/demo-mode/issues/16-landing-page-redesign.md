# 16: Redesign the landing page for recruiters

**What to build:** A recruiter lands on `/` and, within about ten seconds, knows what PM App is, what it can do, how it was built and who built it, and can open the demo in one click. The page should feel like a polished SaaS product page crossed with a strong student portfolio project. It should be professional and good-looking, but also minimal, uncluttered and easy to use. The copy should sit between technical and general: plain language first, with one concrete technical detail where it earns its place. Keep the glossary's vocabulary (Workspace, Project, Section, Task, Dependency, Project Health, Insight, Task History).

The page has these parts, in this order:

- **Hero:** the app name, a clear one-line pitch and a short supporting sentence. The primary **Try the demo — no sign-up** button keeps its helper text. The GitHub source link is a secondary action.
- **Product visual:** a real screenshot (or two) of the Atlas Mobile Launch demo, such as the project overview with Project Health and Workflow Signals, or the task table. It should be framed neatly, for example in a browser-window frame with a soft shadow. Use real screenshots, not mock-ups.
- **What it does:** 3–4 short feature blocks: Projects, Sections & Dependencies; Project Health; Insights (Waiting, Handoff, Focus, from Task History); Task History & Activity. Each block has an icon, a title and one or two sentences.
- **Built with:** a neat horizontal strip of **tool icons, not words**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Node.js, Express, Supabase and PostgreSQL. Use brand SVG logos, for example from Simple Icons. Each icon has an accessible label and a hover tooltip with the tool's name. The icons share a size and spacing, look right in light and dark mode (monochrome that turns to colour on hover is fine), and wrap neatly on small screens. One optional short line under the strip can describe the architecture, for example "React talks only to an Express API; the API owns auth, business logic and Supabase access."
- **Footer:** a short, friendly line inviting people to reach out, such as "Built by Vismaya Gowda — open to opportunities, I'd love to hear from you." It includes icon links to:
  - GitHub: https://github.com/Coder-Vis13
  - LinkedIn: https://www.linkedin.com/in/vismayagowda-cse450612bb
  - Email: `mailto:vismaya013@gmail.com`

The page is short: about two to three scrolls from top to bottom on a desktop. Leave generous whitespace, keep sections few and avoid marketing filler (no testimonials, pricing or logo walls).

Existing behaviour stays as it is: DM-2 (**Continue your demo** for an anonymous session), DM-3 (the background `/health` ping), and the demo button's working, error and retry states. The spec's DM-1, which currently says "one screen, no scrolling, no marketing sections", is updated to describe the new page.

**Blocked by:** 17 (the landing page uses its brand colour `#7E273A`, and its screenshots should show the polished app)

**Status:** ready-for-agent

- [ ] Uses the brand palette from ticket 17 (`#7E273A` for buttons and link text, `#6A1D2E` for button hover, and the brand-50 … brand-900 scale)
- [ ] Hero shows the name, the pitch, the Try the demo / Continue your demo button with its helper text, and the GitHub source link
- [ ] Real Atlas Mobile Launch screenshot(s) shown in a clean frame; images optimised and sized so the layout doesn't jump while they load
- [ ] 3–4 feature blocks in glossary vocabulary, with copy that balances plain language and technical detail
- [ ] Tech stack is a horizontal strip of tool icons (no text list), each with an accessible label and tooltip, readable in light and dark mode and wrapping cleanly on mobile
- [ ] Footer has the reach-out line and working GitHub, LinkedIn and email links (external links open in a new tab)
- [ ] Desktop page height is about two to three scrolls; the layout works at mobile, tablet and desktop widths
- [ ] DM-2, DM-3 and the demo working, error and retry states still behave as before
- [ ] Accessible: semantic headings, visible focus states, AA contrast, alt text on screenshots
- [ ] DM-1 in `docs/features/demo-mode/spec.md` is updated to describe the new landing page
- [ ] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [ ] Checked in the browser in light and dark mode, at desktop and mobile widths
