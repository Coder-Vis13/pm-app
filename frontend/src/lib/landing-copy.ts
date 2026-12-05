import type { InsightType } from "@/data/project-overview/formatters";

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
      "Split a Project into Sections and Tasks, with Assignees, Priorities, Due Dates and Dependencies.",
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
      "Spot Tasks that sit Idle, Tasks left with no Assignee, and Members with unusually many In Progress Tasks.",
  },
  {
    id: "history",
    title: "Task History",
    description: "Every change to a Task is recorded, so you can see who did what, and when.",
  },
];

/** One Insight type in the hero explainer and what it shows. */
export interface ExplainerInsight {
  type: InsightType;
  line: string;
}

/**
 * The hero visual (ticket 16, revision 4): a placeholder Task as a status
 * board shows it, then what Flowsight's Insights show about any Task. No
 * figures and no real names: the screenshots below carry the real data.
 */
export const HERO_EXPLAINER: {
  before: string;
  after: string;
  /** The placeholder Task's slots, labelled by what goes in them. */
  task: { title: string; assignee: string };
  insights: readonly ExplainerInsight[];
} = {
  before: "A status board shows",
  after: "Flowsight shows why",
  task: { title: "Task name", assignee: "Assignee" },
  insights: [
    { type: "waiting", line: "How long it's sat idle: in total, right now, and how many times." },
    { type: "handoff", line: "How often it lost its Assignee, and how long it sat unassigned." },
    { type: "focus", line: "How many Tasks its Assignee has been working on simultaneously." },
  ],
};
