# 28: Status timeline inside "See the evidence"

**What to build:** Inside the "See the evidence" panel, Waiting and Handoff Insights show a thin **Status timeline**: one strip across the Task's life, coloured by Status from its Task History (e.g. To Do → In Progress → a long red Blocked stretch). People can then *see* the Idle Time or the Unassigned Gap behind the number, instead of just reading it. Focus Insights (about a Member) show instead a short list of the Member's **In Progress** Tasks, each opening that Task.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-5** (timeline part).

## Rules

- Use the existing Status colours, so the strip matches the Status badges elsewhere.
- Segment widths follow elapsed time. Show start and end dates, plus a label or tooltip on each segment (Status and duration). Colour is never the only signal, so each segment's Status is also given as text for screen readers.
- Unassigned stretches (for Handoff Insights) are marked on the strip.
- Load the Task History only when the panel is opened, not for every card up front.

**Blocked by:** 27 ("See the evidence" panel: comparison bars and how it was found)

**Status:** resolved

- [x] Opening the panel on a Waiting Insight shows the Task's Status timeline with the Idle stretches clearly visible
- [x] Opening the panel on a Handoff Insight shows the timeline with its Unassigned Gaps marked
- [x] Opening the panel on a Focus Insight lists the Member's In Progress Tasks in this Project, and each opens the Task
- [x] History is fetched when the panel is opened, and a loading state and error state are shown
- [x] Accessible: each segment's Status and duration is available as text
- [x] Frontend lint and build pass, with unit tests for turning Task History into timeline segments
- [x] Checked in the browser on the demo overview

## Comments

2026-12-08: Built on `feature/evidence-status-timeline` and code-reviewed with the findings fixed.

- Segment widths and durations are in **Working Hours**, as on the card, so weekends take no width. Start and end are calendar dates.
- Each Status and its duration is listed as visible text under the strip; the tooltips only repeat it.
- Only **Unassigned Gaps** are marked (a Handoff closed them). A Task still unassigned, or not yet first assigned, is not marked.
- A Done Task's strip ends when it became Done; Done itself shows no duration. An Unassigned Gap opening after that is not shown, and one still open then is cut off there.
- The button still appears only when there is a comparison bar pair (ticket 36), so an Insight with none has no timeline either.
- No new endpoints. The Status stretches come from `/api/history/tasks/:taskId/segments` (no longer marked `DEL LATER`). A Focus panel reads the Project's Tasks, then the Assignees of each In Progress one.
- `frontend/src/lib/working-hours.ts` repeats the backend's calendar for gap placement; change them together.

2026-12-08, browser check on a fresh demo overview against the local Supabase stack: no history was requested before a panel was opened; Waiting and Handoff timelines showed, with the two Unassigned Gaps marked; a Focus panel listed the 2 In Progress Tasks and Enter on one opened it; loading and error states showed (the error by forcing the request to fail). Not checked in the browser: a screen reader, a Done Task's strip, and window widths other than the one used (about 700px).

Open: a Handoff card's "longest Unassigned Gap" comes from the backend and is not cut at Done, so it can differ from the strip. Backend tests passed (124) on the last run; one earlier run had 2 failures in the seeded Insight tests, cause not found.

2026-12-08, follow-up (owner feedback: too much to read; the gap labels looked clunky): the Status timeline moved out of "See the evidence" onto the face of Waiting and Handoff cards. This supersedes the panel placement, load-on-open and visible-text rules above.

- Only the strip, its two dates and a colour key (each Status once) are visible. Unassigned Gaps are striped on the strip, with one "Unassigned" key.
- Each duration shows on mouse hover. Screen readers still get every Status, duration and gap as text. Touch and sighted keyboard users cannot see the durations.
- History now loads for every Waiting or Handoff card in the list (at most 5 until "Show all"). A Focus panel still loads only when opened.
- Frontend tests (99), lint and build passed. Browser check against the local Supabase stack: Waiting and Handoff strips, hover text, and a narrowed card list.

2026-12-08, built (owner decision): the panel shows at most 2 comparison bar pairs, the most important first (order in the spec, IC-5). The card face's measure stays eligible, so the limit never removes a card's evidence.

2026-12-08: Follow-ups (timeline on the card face, at most 2 comparison bar pairs) accepted by the owner. Ticket stays Done. Frontend tests (100), lint and build passed.
