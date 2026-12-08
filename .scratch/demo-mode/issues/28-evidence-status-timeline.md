# 28: Status timeline inside "See the evidence"

**What to build:** Inside the "See the evidence" panel, Waiting and Handoff Insights show a thin **Status timeline**: one strip across the Task's life, coloured by Status from its Task History (e.g. To Do → In Progress → a long red Blocked stretch). People can then *see* the Idle Time or the Unassigned Gap behind the number, instead of just reading it. Focus Insights (about a Member) show instead a short list of the Member's **In Progress** Tasks, each opening that Task.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-5** (timeline part).

## Rules

- Use the existing Status colours, so the strip matches the Status badges elsewhere.
- Segment widths follow elapsed time. Show start and end dates, plus a label or tooltip on each segment (Status and duration). Colour is never the only signal, so each segment's Status is also given as text for screen readers.
- Unassigned stretches (for Handoff Insights) are marked on the strip.
- Load the Task History only when the panel is opened, not for every card up front.

**Blocked by:** 27 ("See the evidence" panel: comparison bars and how it was found)

**Status:** ready-for-agent

- [ ] Opening the panel on a Waiting Insight shows the Task's Status timeline with the Idle stretches clearly visible
- [ ] Opening the panel on a Handoff Insight shows the timeline with its Unassigned Gaps marked
- [ ] Opening the panel on a Focus Insight lists the Member's In Progress Tasks in this Project, and each opens the Task
- [ ] History is fetched when the panel is opened, and a loading state and error state are shown
- [ ] Accessible: each segment's Status and duration is available as text
- [x] Frontend lint and build pass, with unit tests for turning Task History into timeline segments
- [ ] Checked in the browser on the demo overview

## Comments

2026-12-08: Built, not yet checked in the browser (the unticked boxes wait for that).

- Segment widths and durations are in **Working Hours**, as on the card, so weekends take no width. Start and end are calendar dates.
- Each Status and its duration is listed as visible text under the strip; the tooltips only repeat it.
- Only **Unassigned Gaps** are marked (a Handoff closed them). A Task still unassigned, or not yet first assigned, is not marked.
- A Done Task's strip ends when it became Done; Done itself shows no duration. An Unassigned Gap opening after that is not shown, and one still open then is cut off there.
- The button still appears only when there is a comparison bar pair (ticket 36), so an Insight with none has no timeline either.
- No new endpoints. The Status stretches come from `/api/history/tasks/:taskId/segments` (no longer marked `DEL LATER`). A Focus panel reads the Project's Tasks, then the Assignees of each In Progress one.
- `frontend/src/lib/working-hours.ts` repeats the backend's calendar for gap placement; change them together.
