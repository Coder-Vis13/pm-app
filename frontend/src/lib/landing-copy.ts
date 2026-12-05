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

/** One Insight type in the hero explainer: its label and what it shows. */
export interface ExplainerInsight {
  type: "Waiting" | "Handoff" | "Focus";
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
  insights: readonly ExplainerInsight[];
} = {
  before: "A status board shows",
  after: "Flowsight shows why",
  insights: [
    { type: "Waiting", line: "How long it's sat idle: in total, right now, and how many times." },
    { type: "Handoff", line: "How often it lost its Assignee, and how long it sat unassigned." },
    { type: "Focus", line: "How many Tasks its Assignee has been working on simultaneously." },
  ],
};
