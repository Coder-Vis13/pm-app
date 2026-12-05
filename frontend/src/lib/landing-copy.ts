/**
 * The landing page's "What it does" blocks (ticket 16). The copy uses the
 * glossary's vocabulary (docs/glossary.md); check any change against it.
 */
export interface Feature {
  id: "plan" | "health" | "insights" | "history";
  title: string;
  description: string;
}

export const FEATURES: readonly Feature[] = [
  {
    id: "plan",
    title: "Projects, Sections & Dependencies",
    description:
      "Break a Project into Sections and Tasks with Assignees, Priority, Start and Due Dates. Link the Tasks that depend on each other, and Flowsight flags Date Conflicts before they turn into a slipped launch.",
  },
  {
    id: "health",
    title: "Project Health",
    description:
      "Every Project is rated Healthy, At Risk or Critical, with the reasons written out: Waiting, Blocked and Overdue Tasks, Tasks with Open Dependencies, and low Progress all pull its Health Score down. Triage starts from facts, not from whoever spoke last in stand-up.",
  },
  {
    id: "insights",
    title: "Insights",
    description:
      "Waiting, Handoff and Focus Insights read Task History and compare each Task and Member with the rest of the Project: work sitting Idle far longer than its peers, Tasks that change hands often or sit in long Unassigned Gaps between Assignees, and Members spread across unusually many In Progress Tasks or Tasks Started.",
  },
  {
    id: "history",
    title: "Task History & Activity",
    description:
      "Nothing changes quietly: every Task keeps a full Task History of its creation, edits, Status changes, and Assignees added or removed. Open one and its Activity tells you what happened, when, and who did it.",
  },
];
