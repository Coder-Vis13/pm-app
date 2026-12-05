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
    title: "Plan Projects",
    description:
      "Split a Project into Sections and Tasks. Give each Task an Assignee, a Priority and a Due Date, and link the Tasks that depend on each other.",
  },
  {
    id: "health",
    title: "Project Health",
    description: "See at a glance whether a Project is Healthy, At Risk or Critical, and why.",
  },
  {
    id: "insights",
    title: "Insights",
    description:
      "Spot Tasks that sit Idle, Tasks left with no Assignee, and Members with unusually many Tasks at once.",
  },
  {
    id: "history",
    title: "Task History",
    description: "Every change to a Task is recorded, so you can see who did what, and when.",
  },
];
