import {
  AssigneeEvent,
  Project,
  ProjectMember,
  RoleType,
  Section,
  StatusType,
  Task,
  TaskAssignee,
  TaskDep,
  TaskHistory,
  Workspace,
} from "../types/database";

/** The fixture's own user; seeding maps it onto the Demo Visitor. */
export const FIXTURE_VISITOR_ID = "11111111-1111-1111-1111-111111111111";

export const DEMO_WORKSPACE_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
export const DEMO_PROJECT_IDS = {
  atlas: "99999999-9999-9999-9999-999999999999",
} as const;

/**
 * The latest Atlas event (creation or history) in the fixture. Seeding shifts
 * every timestamp and date by whole weeks so this lands 0–7 days before setup.
 * Adding a later fixture event means moving this anchor.
 */
export const FIXTURE_ANCHOR = new Date("2026-09-25T09:00:00Z");

const userIds = {
  visitor: FIXTURE_VISITOR_ID,
  priya: "22222222-2222-2222-2222-222222222222",
  mateo: "33333333-3333-3333-3333-333333333333",
  jordan: "44444444-4444-4444-4444-444444444444",
  lina: "55555555-5555-5555-5555-555555555555",
  /** In no fixture Task, assignment or history; only a Workspace Member. */
  noah: "66666666-6666-6666-6666-666666666666",
} as const;

/** Every Demo Workspace's Personas and their Workspace Roles (spec §5.4). */
export const PERSONA_WORKSPACE_ROLES: ReadonlyArray<{ userId: string; role: RoleType }> = [
  { userId: userIds.priya, role: "admin" },
  { userId: userIds.mateo, role: "editor" },
  { userId: userIds.jordan, role: "editor" },
  { userId: userIds.lina, role: "editor" },
  { userId: userIds.noah, role: "viewer" },
];

const sectionIds = {
  atlasDiscovery: "a1000000-0000-4000-8000-000000000001",
  atlasDesign: "a1000000-0000-4000-8000-000000000002",
  atlasEngineering: "a1000000-0000-4000-8000-000000000003",
  atlasLaunch: "a1000000-0000-4000-8000-000000000004",
} as const;

const taskIds = {
  scope: "a2000000-0000-4000-8000-000000000001",
  requirements: "a2000000-0000-4000-8000-000000000002",
  onboardingDesign: "a2000000-0000-4000-8000-000000000003",
  apiContract: "a2000000-0000-4000-8000-000000000004",
  mobileOnboarding: "a2000000-0000-4000-8000-000000000005",
  releaseAnalytics: "a2000000-0000-4000-8000-000000000006",
  qaPlan: "a2000000-0000-4000-8000-000000000007",
  regression: "a2000000-0000-4000-8000-000000000008",
  paymentIntegration: "a2000000-0000-4000-8000-000000000009",
  appStoreSubmission: "a2000000-0000-4000-8000-000000000010",
  launchCommunications: "a2000000-0000-4000-8000-000000000011",
  securityReview: "a2000000-0000-4000-8000-000000000012",
  emptyState: "a2000000-0000-4000-8000-000000000013",
  progressIndicator: "a2000000-0000-4000-8000-000000000014",
  deepLinkRouting: "a2000000-0000-4000-8000-000000000015",
  accessibilityPass: "a2000000-0000-4000-8000-000000000016",
  pilotInterviews: "a2000000-0000-4000-8000-000000000017",
  competitorAudit: "a2000000-0000-4000-8000-000000000018",
  marketSizing: "a2000000-0000-4000-8000-000000000019",
  designKit: "a2000000-0000-4000-8000-000000000020",
  paywallDesign: "a2000000-0000-4000-8000-000000000021",
  onboardingCopy: "a2000000-0000-4000-8000-000000000022",
  usabilityTest: "a2000000-0000-4000-8000-000000000023",
  pushCopy: "a2000000-0000-4000-8000-000000000024",
  storeScreenshots: "a2000000-0000-4000-8000-000000000025",
  crashReporting: "a2000000-0000-4000-8000-000000000026",
  offlineCaching: "a2000000-0000-4000-8000-000000000027",
  stagedRollout: "a2000000-0000-4000-8000-000000000028",
  supportBriefing: "a2000000-0000-4000-8000-000000000029",
  betaRecruiting: "a2000000-0000-4000-8000-000000000030",
} as const;

export interface DemoData {
  workspaces: Workspace[];
  projects: Project[];
  projectMembers: ProjectMember[];
  sections: Section[];
  tasks: Task[];
  taskAssignees: TaskAssignee[];
  taskHistory: TaskHistory[];
  assigneeEvents: AssigneeEvent[];
  taskDependencies: TaskDep[];
}

type DemoTaskInput =
  Pick<
    Task,
    "id" | "title" | "project_id" | "section_id" | "priority" | "status" | "created_at"
  > &
  Partial<
    Pick<
      Task,
      | "description"
      | "delay_cause_id"
      | "parent_task_id"
      | "start_date"
      | "due_date"
      | "position"
      | "created_by"
      | "updated_at"
      | "updated_by"
    >
  >;

// Creates a deterministic UUID-shaped identifier for mock records.
function createDemoId(prefix: string, index: number): string {
  return `${prefix.charAt(0)}${"0".repeat(7)}-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

// Builds a demo task with consistent defaults.
function createTask(input: DemoTaskInput): Task {
  const createdBy = input.created_by ?? FIXTURE_VISITOR_ID;

  return {
    id: input.id,
    title: input.title,
    description: input.description ?? null,
    project_id: input.project_id,
    section_id: input.section_id,
    delay_cause_id: input.delay_cause_id ?? null,
    parent_task_id: input.parent_task_id ?? null,
    priority: input.priority,
    start_date: input.start_date ?? input.created_at,
    due_date: input.due_date ?? null,
    position: input.position ?? 0,
    created_by: createdBy,
    created_at: input.created_at,
    updated_at: input.updated_at ?? input.created_at,
    updated_by: input.updated_by ?? createdBy,
    deleted_at: null,
    is_deleted: false,
    status: input.status,
    version: 1,
  };
}

// Creates a compact task-history row for analytics and activity views.
function createHistory(
  id: string,
  taskId: string,
  userId: string,
  createdAt: string,
  status: StatusType
): TaskHistory {
  return {
    id: createDemoId(id.charAt(0), Number(id.slice(2))),
    task_id: taskId,
    task_snapshot: { status },
    user_id: userId,
    event_type: "updated",
    created_at: createdAt,
    actor_id: userId,
  };
}

// Creates an assignee event used to demonstrate Unassigned Gaps.
function createAssigneeEvent(
  id: string,
  taskId: string,
  projectId: string,
  userId: string,
  eventType: "assignee_added" | "assignee_removed",
  createdAt: string
): AssigneeEvent {
  return {
    id: createDemoId(id.charAt(0), Number(id.slice(2))),
    task_id: taskId,
    project_id: projectId,
    user_id: userId,
    event_type: eventType,
    from_value: eventType === "assignee_removed" ? userId : null,
    to_value: eventType === "assignee_added" ? userId : null,
    created_at: createdAt,
    actor_id: FIXTURE_VISITOR_ID,
  };
}

// Creates a current task-assignee row.
function createTaskAssignee(id: string, taskId: string, userId: string): TaskAssignee {
  return {
    id: createDemoId(id.charAt(0), Number(id.slice(3))),
    task_id: taskId,
    user_id: userId,
  };
}

/** Builds a fresh copy of the demo fixture; callers may mutate it freely. */
export function createDemoData(): DemoData {
  const workspaces: Workspace[] = [
    {
      id: DEMO_WORKSPACE_ID,
      name: "Northstar Product Studio",
      owner_user_id: userIds.visitor,
      created_at: "2026-07-01T09:00:00.000Z",
    },
  ];

  const projects: Project[] = [
    {
      id: DEMO_PROJECT_IDS.atlas,
      name: "Atlas Mobile Launch",
      description: "Coordinate the product, engineering, and release work for the Atlas mobile launch.",
      workspace_id: DEMO_WORKSPACE_ID,
      created_by: userIds.visitor,
      created_at: "2026-07-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
  ];

  const projectMembers: ProjectMember[] = [
    userIds.visitor,
    userIds.priya,
    userIds.mateo,
    userIds.jordan,
    userIds.lina,
  ].map((userId, index) => ({
    id: createDemoId("p", index + 1),
    project_id: DEMO_PROJECT_IDS.atlas,
    user_id: userId,
    role: index === 0 ? "admin" : "editor",
  }));

  const sections: Section[] = [
    {
      id: sectionIds.atlasDiscovery,
      project_id: DEMO_PROJECT_IDS.atlas,
      name: "Discovery",
      description: "Product scope and launch requirements",
      position: 1,
      created_at: "2026-07-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.atlasDesign,
      project_id: DEMO_PROJECT_IDS.atlas,
      name: "Design",
      description: "Experience design and validation",
      position: 2,
      created_at: "2026-07-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.atlasEngineering,
      project_id: DEMO_PROJECT_IDS.atlas,
      name: "Engineering",
      description: "Implementation and technical readiness",
      position: 3,
      created_at: "2026-07-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.atlasLaunch,
      project_id: DEMO_PROJECT_IDS.atlas,
      name: "Launch",
      description: "Release, quality, and communications",
      position: 4,
      created_at: "2026-07-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
  ];

  const tasks: Task[] = [
    createTask({
      id: taskIds.scope,
      title: "Define launch scope",
      description: "Align the team on the first release scope and success criteria.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDiscovery,
      priority: "high",
      status: "done",
      created_at: "2026-08-01T09:00:00.000Z",
      due_date: "2026-08-08T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.requirements,
      title: "Approve product requirements",
      description: "Confirm the product requirements before engineering work begins.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDiscovery,
      priority: "high",
      status: "done",
      created_at: "2026-08-03T09:00:00.000Z",
      due_date: "2026-08-15T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.onboardingDesign,
      title: "Design onboarding flow",
      description: "Create and validate the first-run experience for new Atlas users.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "high",
      status: "done",
      created_at: "2026-08-04T09:00:00.000Z",
      due_date: "2026-09-03T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.apiContract,
      title: "Finalize API contract",
      description: "Resolve the mobile API contract before the onboarding implementation is complete.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "critical",
      status: "waiting",
      created_at: "2026-08-01T09:00:00.000Z",
      due_date: "2026-09-10T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.mobileOnboarding,
      title: "Implement mobile onboarding",
      description: "Build the approved onboarding flow for the iOS and Android clients.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "critical",
      status: "in_progress",
      created_at: "2026-08-05T09:00:00.000Z",
      due_date: "2026-09-05T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.releaseAnalytics,
      title: "Build release analytics",
      description: "Instrument the launch funnel and the key activation events.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "high",
      status: "in_progress",
      created_at: "2026-08-10T09:00:00.000Z",
      due_date: "2026-09-25T17:00:00.000Z",
      position: 3,
    }),
    createTask({
      id: taskIds.qaPlan,
      title: "Create QA test plan",
      description: "Cover onboarding, analytics, payments, and release validation scenarios.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "high",
      status: "in_progress",
      created_at: "2026-08-11T09:00:00.000Z",
      due_date: "2026-09-22T17:00:00.000Z",
      position: 4,
    }),
    createTask({
      id: taskIds.regression,
      title: "Run regression suite",
      description: "Validate the release candidate across supported devices and key workflows.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasLaunch,
      priority: "high",
      status: "waiting",
      created_at: "2026-08-12T09:00:00.000Z",
      due_date: "2026-09-29T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.paymentIntegration,
      title: "Resolve payment-service integration",
      description: "Close the remaining payment-service integration issues before release testing.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "critical",
      status: "blocked",
      created_at: "2026-08-01T09:00:00.000Z",
      due_date: "2026-09-18T17:00:00.000Z",
      position: 5,
    }),
    createTask({
      id: taskIds.appStoreSubmission,
      title: "Prepare App Store submission",
      description: "Assemble metadata, screenshots, privacy details, and the release candidate.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasLaunch,
      priority: "high",
      status: "to_do",
      created_at: "2026-09-05T09:00:00.000Z",
      due_date: "2026-10-15T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.launchCommunications,
      title: "Write launch communications",
      description: "Prepare the customer announcement, release notes, and support briefing.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasLaunch,
      priority: "medium",
      status: "to_do",
      created_at: "2026-09-10T09:00:00.000Z",
      due_date: "2026-10-12T17:00:00.000Z",
      position: 3,
    }),
    createTask({
      id: taskIds.securityReview,
      title: "Conduct security review",
      description: "Review authentication, permissions, analytics payloads, and release configuration.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "critical",
      status: "in_progress",
      created_at: "2026-09-15T09:00:00.000Z",
      due_date: "2026-10-20T17:00:00.000Z",
      position: 6,
    }),
    createTask({
      id: taskIds.emptyState,
      title: "Add onboarding empty-state copy",
      description: "Add the empty-state copy used when a new account has no projects yet.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "low",
      status: "done",
      created_at: "2026-08-07T09:00:00.000Z",
      due_date: "2026-08-10T17:00:00.000Z",
      position: 8,
    }),
    createTask({
      id: taskIds.progressIndicator,
      title: "Add onboarding progress indicator",
      description: "Show the user how many onboarding steps remain.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "medium",
      status: "in_progress",
      created_at: "2026-09-01T09:00:00.000Z",
      due_date: "2026-10-14T17:00:00.000Z",
      position: 9,
    }),
    createTask({
      id: taskIds.deepLinkRouting,
      title: "Validate deep-link routing",
      description: "Verify that invitations and campaign links open the correct onboarding step.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "high",
      status: "to_do",
      created_at: "2026-09-03T09:00:00.000Z",
      due_date: "2026-10-16T17:00:00.000Z",
      position: 7,
    }),
    createTask({
      id: taskIds.accessibilityPass,
      title: "Run accessibility pass",
      description: "Check focus order, labels, contrast, and screen-reader announcements.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "medium",
      status: "waiting",
      created_at: "2026-09-05T09:00:00.000Z",
      due_date: "2026-10-18T17:00:00.000Z",
      position: 10,
    }),
    createTask({
      id: taskIds.pilotInterviews,
      title: "Interview pilot customers",
      description: "Talk to five pilot customers about their first week with the beta.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDiscovery,
      priority: "medium",
      status: "done",
      created_at: "2026-08-03T09:00:00.000Z",
      due_date: "2026-08-07T17:00:00.000Z",
      position: 3,
    }),
    createTask({
      id: taskIds.competitorAudit,
      title: "Audit competitor onboarding",
      description: "Walk through three competitor apps and note where their onboarding wins or loses users.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDiscovery,
      priority: "low",
      status: "done",
      created_at: "2026-08-04T09:00:00.000Z",
      due_date: "2026-08-12T17:00:00.000Z",
      position: 4,
    }),
    createTask({
      id: taskIds.marketSizing,
      title: "Size the launch markets",
      description: "Estimate the addressable users in each launch market to set the first-year targets.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDiscovery,
      priority: "medium",
      status: "done",
      created_at: "2026-08-05T09:00:00.000Z",
      due_date: "2026-08-14T17:00:00.000Z",
      position: 5,
    }),
    createTask({
      id: taskIds.designKit,
      title: "Build the mobile design kit",
      description: "Collect the colors, type, and components every Atlas screen will share.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "high",
      status: "done",
      created_at: "2026-08-06T09:00:00.000Z",
      due_date: "2026-08-21T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.paywallDesign,
      title: "Design the paywall screens",
      description: "Design the upgrade screens that explain the paid plan and its price.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "high",
      status: "done",
      created_at: "2026-08-10T09:00:00.000Z",
      due_date: "2026-08-28T17:00:00.000Z",
      position: 3,
    }),
    createTask({
      id: taskIds.onboardingCopy,
      title: "Write onboarding microcopy",
      description: "Write the short labels, hints, and errors that guide users through onboarding.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "medium",
      status: "done",
      created_at: "2026-08-12T09:00:00.000Z",
      due_date: "2026-08-21T17:00:00.000Z",
      position: 4,
    }),
    createTask({
      id: taskIds.usabilityTest,
      title: "Usability-test the onboarding prototype",
      description: "Watch six new users try the onboarding prototype and log where they get stuck.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "high",
      status: "done",
      created_at: "2026-08-17T09:00:00.000Z",
      due_date: "2026-08-27T17:00:00.000Z",
      position: 5,
    }),
    createTask({
      id: taskIds.pushCopy,
      title: "Write push notification copy",
      description: "Write the push notifications that bring new users back during their first week.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "medium",
      status: "in_progress",
      created_at: "2026-09-07T09:00:00.000Z",
      due_date: "2026-10-09T17:00:00.000Z",
      position: 6,
    }),
    createTask({
      id: taskIds.storeScreenshots,
      title: "Design App Store screenshots",
      description: "Design the App Store screenshots that show Atlas's key screens at a glance.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      priority: "medium",
      status: "to_do",
      created_at: "2026-09-14T09:00:00.000Z",
      due_date: "2026-10-07T17:00:00.000Z",
      position: 7,
    }),
    createTask({
      id: taskIds.crashReporting,
      title: "Set up crash reporting",
      description: "Send crashes from the beta builds to one dashboard so the team can triage them.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "high",
      status: "done",
      created_at: "2026-08-17T09:00:00.000Z",
      due_date: "2026-08-28T17:00:00.000Z",
      position: 11,
    }),
    createTask({
      id: taskIds.offlineCaching,
      title: "Add offline caching to the home feed",
      description: "Cache the home feed so it still loads when the phone has no connection.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasEngineering,
      priority: "medium",
      status: "to_do",
      created_at: "2026-09-16T09:00:00.000Z",
      due_date: "2026-10-23T17:00:00.000Z",
      position: 12,
    }),
    createTask({
      id: taskIds.stagedRollout,
      title: "Plan the staged rollout",
      description: "Decide how fast the release reaches users and when to pause it.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasLaunch,
      priority: "high",
      status: "to_do",
      created_at: "2026-09-14T09:00:00.000Z",
      due_date: "2026-10-13T17:00:00.000Z",
      position: 4,
    }),
    createTask({
      id: taskIds.supportBriefing,
      title: "Brief the support team",
      description: "Walk the support team through the new app and the questions users are likely to ask.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasLaunch,
      priority: "medium",
      status: "to_do",
      created_at: "2026-09-17T09:00:00.000Z",
      due_date: "2026-10-16T17:00:00.000Z",
      position: 5,
    }),
    createTask({
      id: taskIds.betaRecruiting,
      title: "Recruit beta testers",
      description: "Sign up the beta testers who will try the release before it goes public.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasLaunch,
      priority: "medium",
      status: "in_progress",
      created_at: "2026-09-10T09:00:00.000Z",
      due_date: "2026-10-08T17:00:00.000Z",
      position: 6,
    }),
  ];

  // Atlas's Insights (spec IC-1, IC-2), checked offline over many runs:
  // - Waiting (Isolation Forest, 25 Tasks with Idle Time): the payments work has been
  //   Blocked since July, the API contract keeps waiting on the payment provider, and
  //   the regression suite is stuck behind them. Everything else waits briefly.
  // - Handoff (Isolation Forest): mobile onboarding and the onboarding design sat
  //   unowned for weeks; release analytics changed hands three times.
  // - Focus (IQR): the visitor started the most Tasks; Lina has the most In Progress.
  // Isolation Forest is random, so each flagged Task stands out on its own measure
  // (total, count or current Idle; gap, count or status delay) to stay well above the
  // 0.65 cutoff on every load. Re-run the offline check after changing this history.
  const taskHistory: TaskHistory[] = [
    createHistory("h-001", taskIds.scope, userIds.visitor, "2026-08-01T09:00:00.000Z", "to_do"),
    createHistory("h-002", taskIds.scope, userIds.visitor, "2026-08-02T09:00:00.000Z", "in_progress"),
    createHistory("h-003", taskIds.scope, userIds.visitor, "2026-08-08T17:00:00.000Z", "done"),
    createHistory("h-004", taskIds.requirements, userIds.priya, "2026-08-03T09:00:00.000Z", "to_do"),
    createHistory("h-005", taskIds.requirements, userIds.priya, "2026-08-04T09:00:00.000Z", "in_progress"),
    createHistory("h-006", taskIds.requirements, userIds.priya, "2026-08-15T17:00:00.000Z", "done"),
    createHistory("h-007", taskIds.onboardingDesign, userIds.priya, "2026-08-04T09:00:00.000Z", "to_do"),
    createHistory("h-008", taskIds.onboardingDesign, userIds.priya, "2026-08-05T09:00:00.000Z", "in_progress"),
    createHistory("h-009", taskIds.onboardingDesign, userIds.mateo, "2026-09-17T15:00:00.000Z", "done"),
    createHistory("h-010", taskIds.apiContract, userIds.visitor, "2026-08-01T09:00:00.000Z", "to_do"),
    createHistory("h-011", taskIds.apiContract, userIds.visitor, "2026-08-02T09:00:00.000Z", "in_progress"),
    createHistory("h-012", taskIds.apiContract, userIds.priya, "2026-09-22T09:00:00.000Z", "waiting"),
    createHistory("h-013", taskIds.mobileOnboarding, userIds.visitor, "2026-08-05T09:00:00.000Z", "to_do"),
    createHistory("h-014", taskIds.mobileOnboarding, userIds.visitor, "2026-08-07T09:00:00.000Z", "in_progress"),
    createHistory("h-015", taskIds.releaseAnalytics, userIds.visitor, "2026-08-10T09:00:00.000Z", "to_do"),
    createHistory("h-016", taskIds.releaseAnalytics, userIds.visitor, "2026-08-12T09:00:00.000Z", "in_progress"),
    createHistory("h-017", taskIds.qaPlan, userIds.lina, "2026-08-11T09:00:00.000Z", "to_do"),
    createHistory("h-018", taskIds.qaPlan, userIds.lina, "2026-08-15T09:00:00.000Z", "in_progress"),
    createHistory("h-019", taskIds.regression, userIds.jordan, "2026-08-12T09:00:00.000Z", "to_do"),
    createHistory("h-020", taskIds.regression, userIds.jordan, "2026-08-13T09:00:00.000Z", "in_progress"),
    createHistory("h-021", taskIds.regression, userIds.priya, "2026-09-16T09:00:00.000Z", "waiting"),
    createHistory("h-022", taskIds.paymentIntegration, userIds.mateo, "2026-07-01T09:00:00.000Z", "to_do"),
    createHistory("h-023", taskIds.paymentIntegration, userIds.mateo, "2026-07-02T09:00:00.000Z", "in_progress"),
    createHistory("h-024", taskIds.paymentIntegration, userIds.mateo, "2026-07-25T09:00:00.000Z", "blocked"),
    createHistory("h-025", taskIds.appStoreSubmission, userIds.visitor, "2026-09-05T09:00:00.000Z", "to_do"),
    createHistory("h-026", taskIds.appStoreSubmission, userIds.visitor, "2026-09-06T09:00:00.000Z", "in_progress"),
    createHistory("h-027", taskIds.appStoreSubmission, userIds.visitor, "2026-09-08T09:00:00.000Z", "to_do"),
    createHistory("h-028", taskIds.launchCommunications, userIds.visitor, "2026-09-10T09:00:00.000Z", "to_do"),
    createHistory("h-029", taskIds.launchCommunications, userIds.visitor, "2026-09-11T09:00:00.000Z", "in_progress"),
    createHistory("h-030", taskIds.launchCommunications, userIds.visitor, "2026-09-12T09:00:00.000Z", "to_do"),
    createHistory("h-031", taskIds.securityReview, userIds.visitor, "2026-09-15T09:00:00.000Z", "to_do"),
    createHistory("h-032", taskIds.securityReview, userIds.visitor, "2026-09-17T09:00:00.000Z", "in_progress"),
    createHistory("h-033", taskIds.emptyState, userIds.visitor, "2026-08-07T09:00:00.000Z", "to_do"),
    createHistory("h-034", taskIds.emptyState, userIds.visitor, "2026-08-08T09:00:00.000Z", "in_progress"),
    createHistory("h-035", taskIds.emptyState, userIds.visitor, "2026-08-10T17:00:00.000Z", "done"),
    createHistory("h-036", taskIds.progressIndicator, userIds.visitor, "2026-09-01T09:00:00.000Z", "to_do"),
    createHistory("h-037", taskIds.progressIndicator, userIds.visitor, "2026-09-02T09:00:00.000Z", "in_progress"),
    createHistory("h-038", taskIds.deepLinkRouting, userIds.visitor, "2026-09-03T09:00:00.000Z", "to_do"),
    createHistory("h-039", taskIds.deepLinkRouting, userIds.visitor, "2026-09-04T09:00:00.000Z", "in_progress"),
    createHistory("h-040", taskIds.deepLinkRouting, userIds.visitor, "2026-09-06T09:00:00.000Z", "to_do"),
    createHistory("h-041", taskIds.accessibilityPass, userIds.visitor, "2026-09-05T09:00:00.000Z", "to_do"),
    createHistory("h-042", taskIds.accessibilityPass, userIds.visitor, "2026-09-06T09:00:00.000Z", "in_progress"),
    createHistory("h-043", taskIds.accessibilityPass, userIds.visitor, "2026-09-25T09:00:00.000Z", "waiting"),
    createHistory("h-063", taskIds.scope, userIds.visitor, "2026-08-02T09:00:00.000Z", "waiting"),
    createHistory("h-064", taskIds.scope, userIds.visitor, "2026-08-02T17:00:00.000Z", "in_progress"),
    createHistory("h-065", taskIds.requirements, userIds.priya, "2026-08-05T09:00:00.000Z", "waiting"),
    createHistory("h-066", taskIds.requirements, userIds.priya, "2026-08-06T09:00:00.000Z", "in_progress"),
    createHistory("h-069", taskIds.securityReview, userIds.lina, "2026-09-18T09:00:00.000Z", "in_progress"),
    createHistory("h-070", taskIds.progressIndicator, userIds.lina, "2026-09-03T09:00:00.000Z", "in_progress"),
    createHistory("h-071", taskIds.pilotInterviews, userIds.visitor, "2026-08-03T09:00:00.000Z", "to_do"),
    createHistory("h-072", taskIds.pilotInterviews, userIds.visitor, "2026-08-04T09:00:00.000Z", "in_progress"),
    createHistory("h-073", taskIds.pilotInterviews, userIds.visitor, "2026-08-07T15:00:00.000Z", "done"),
    createHistory("h-074", taskIds.competitorAudit, userIds.visitor, "2026-08-04T09:00:00.000Z", "to_do"),
    createHistory("h-075", taskIds.competitorAudit, userIds.visitor, "2026-08-05T10:00:00.000Z", "in_progress"),
    createHistory("h-076", taskIds.competitorAudit, userIds.visitor, "2026-08-11T12:00:00.000Z", "done"),
    createHistory("h-077", taskIds.marketSizing, userIds.priya, "2026-08-05T09:00:00.000Z", "to_do"),
    createHistory("h-078", taskIds.marketSizing, userIds.priya, "2026-08-06T09:00:00.000Z", "in_progress"),
    createHistory("h-079", taskIds.marketSizing, userIds.priya, "2026-08-13T16:00:00.000Z", "done"),
    createHistory("h-080", taskIds.designKit, userIds.lina, "2026-08-06T09:00:00.000Z", "to_do"),
    createHistory("h-081", taskIds.designKit, userIds.lina, "2026-08-07T09:00:00.000Z", "in_progress"),
    createHistory("h-082", taskIds.designKit, userIds.lina, "2026-08-21T15:00:00.000Z", "done"),
    createHistory("h-083", taskIds.paywallDesign, userIds.lina, "2026-08-10T09:00:00.000Z", "to_do"),
    createHistory("h-084", taskIds.paywallDesign, userIds.lina, "2026-08-11T09:00:00.000Z", "in_progress"),
    createHistory("h-085", taskIds.paywallDesign, userIds.lina, "2026-08-28T14:00:00.000Z", "done"),
    createHistory("h-086", taskIds.onboardingCopy, userIds.visitor, "2026-08-12T09:00:00.000Z", "to_do"),
    createHistory("h-087", taskIds.onboardingCopy, userIds.visitor, "2026-08-13T09:00:00.000Z", "in_progress"),
    createHistory("h-088", taskIds.onboardingCopy, userIds.visitor, "2026-08-20T11:00:00.000Z", "done"),
    createHistory("h-089", taskIds.usabilityTest, userIds.jordan, "2026-08-17T09:00:00.000Z", "to_do"),
    createHistory("h-090", taskIds.usabilityTest, userIds.jordan, "2026-08-18T09:00:00.000Z", "in_progress"),
    createHistory("h-091", taskIds.usabilityTest, userIds.jordan, "2026-08-26T16:00:00.000Z", "done"),
    createHistory("h-092", taskIds.pushCopy, userIds.visitor, "2026-09-07T09:00:00.000Z", "to_do"),
    createHistory("h-093", taskIds.pushCopy, userIds.visitor, "2026-09-08T09:00:00.000Z", "in_progress"),
    createHistory("h-094", taskIds.storeScreenshots, userIds.lina, "2026-09-14T09:00:00.000Z", "to_do"),
    createHistory("h-095", taskIds.crashReporting, userIds.mateo, "2026-08-17T09:00:00.000Z", "to_do"),
    createHistory("h-096", taskIds.crashReporting, userIds.mateo, "2026-08-18T09:00:00.000Z", "in_progress"),
    createHistory("h-097", taskIds.crashReporting, userIds.mateo, "2026-08-25T15:00:00.000Z", "done"),
    createHistory("h-098", taskIds.offlineCaching, userIds.priya, "2026-09-16T09:00:00.000Z", "to_do"),
    createHistory("h-099", taskIds.stagedRollout, userIds.visitor, "2026-09-14T09:00:00.000Z", "to_do"),
    createHistory("h-100", taskIds.supportBriefing, userIds.jordan, "2026-09-17T09:00:00.000Z", "to_do"),
    createHistory("h-101", taskIds.betaRecruiting, userIds.jordan, "2026-09-10T09:00:00.000Z", "to_do"),
    createHistory("h-102", taskIds.betaRecruiting, userIds.jordan, "2026-09-14T09:00:00.000Z", "in_progress"),
    // Short, ordinary Waiting stretches: the Baseline the stuck Tasks stand out against.
    createHistory("h-103", taskIds.pilotInterviews, userIds.visitor, "2026-08-05T09:00:00.000Z", "waiting"),
    createHistory("h-104", taskIds.pilotInterviews, userIds.visitor, "2026-08-05T13:00:00.000Z", "in_progress"),
    createHistory("h-105", taskIds.competitorAudit, userIds.visitor, "2026-08-06T10:00:00.000Z", "waiting"),
    createHistory("h-106", taskIds.competitorAudit, userIds.visitor, "2026-08-06T15:00:00.000Z", "in_progress"),
    createHistory("h-107", taskIds.marketSizing, userIds.priya, "2026-08-10T09:00:00.000Z", "waiting"),
    createHistory("h-108", taskIds.marketSizing, userIds.priya, "2026-08-10T15:00:00.000Z", "in_progress"),
    createHistory("h-109", taskIds.onboardingCopy, userIds.visitor, "2026-08-17T09:00:00.000Z", "waiting"),
    createHistory("h-110", taskIds.onboardingCopy, userIds.visitor, "2026-08-17T12:00:00.000Z", "in_progress"),
    createHistory("h-111", taskIds.usabilityTest, userIds.jordan, "2026-08-19T09:00:00.000Z", "waiting"),
    createHistory("h-112", taskIds.usabilityTest, userIds.jordan, "2026-08-20T13:00:00.000Z", "in_progress"),
    createHistory("h-113", taskIds.crashReporting, userIds.mateo, "2026-08-20T09:00:00.000Z", "waiting"),
    createHistory("h-114", taskIds.crashReporting, userIds.mateo, "2026-08-21T17:00:00.000Z", "in_progress"),
    createHistory("h-115", taskIds.emptyState, userIds.visitor, "2026-08-10T09:00:00.000Z", "waiting"),
    createHistory("h-116", taskIds.emptyState, userIds.visitor, "2026-08-10T12:00:00.000Z", "in_progress"),
    createHistory("h-117", taskIds.releaseAnalytics, userIds.visitor, "2026-08-17T09:00:00.000Z", "waiting"),
    createHistory("h-118", taskIds.releaseAnalytics, userIds.visitor, "2026-08-17T14:00:00.000Z", "in_progress"),
    createHistory("h-119", taskIds.mobileOnboarding, userIds.visitor, "2026-08-10T09:00:00.000Z", "waiting"),
    createHistory("h-120", taskIds.mobileOnboarding, userIds.visitor, "2026-08-11T09:00:00.000Z", "in_progress"),
    createHistory("h-121", taskIds.securityReview, userIds.lina, "2026-09-21T09:00:00.000Z", "waiting"),
    createHistory("h-122", taskIds.securityReview, userIds.lina, "2026-09-21T13:00:00.000Z", "in_progress"),
    createHistory("h-123", taskIds.betaRecruiting, userIds.jordan, "2026-09-16T09:00:00.000Z", "waiting"),
    createHistory("h-124", taskIds.betaRecruiting, userIds.jordan, "2026-09-17T17:00:00.000Z", "in_progress"),
    createHistory("h-125", taskIds.pushCopy, userIds.visitor, "2026-09-10T09:00:00.000Z", "waiting"),
    createHistory("h-126", taskIds.pushCopy, userIds.visitor, "2026-09-10T13:00:00.000Z", "in_progress"),
    // The regression suite has been blocked on the payments work for weeks.
    createHistory("h-127", taskIds.regression, userIds.jordan, "2026-08-14T09:00:00.000Z", "blocked"),
    createHistory("h-128", taskIds.regression, userIds.priya, "2026-09-14T09:00:00.000Z", "in_progress"),
    // QA planning paused once, briefly.
    createHistory("h-129", taskIds.qaPlan, userIds.lina, "2026-09-16T09:00:00.000Z", "waiting"),
    createHistory("h-130", taskIds.qaPlan, userIds.lina, "2026-09-16T15:00:00.000Z", "in_progress"),
    // The API contract keeps waiting on answers from the payment provider.
    createHistory("h-131", taskIds.apiContract, userIds.priya, "2026-08-06T09:00:00.000Z", "waiting"),
    createHistory("h-132", taskIds.apiContract, userIds.priya, "2026-08-07T09:00:00.000Z", "in_progress"),
    createHistory("h-133", taskIds.apiContract, userIds.priya, "2026-08-17T09:00:00.000Z", "waiting"),
    createHistory("h-134", taskIds.apiContract, userIds.priya, "2026-08-19T09:00:00.000Z", "in_progress"),
    createHistory("h-135", taskIds.apiContract, userIds.priya, "2026-09-01T09:00:00.000Z", "waiting"),
    createHistory("h-136", taskIds.apiContract, userIds.priya, "2026-09-02T09:00:00.000Z", "in_progress"),
    createHistory("h-137", taskIds.progressIndicator, userIds.lina, "2026-09-08T09:00:00.000Z", "waiting"),
    createHistory("h-138", taskIds.progressIndicator, userIds.lina, "2026-09-08T14:00:00.000Z", "in_progress"),
    createHistory("h-139", taskIds.designKit, userIds.lina, "2026-08-12T09:00:00.000Z", "waiting"),
    createHistory("h-140", taskIds.designKit, userIds.lina, "2026-08-14T17:00:00.000Z", "in_progress"),
    createHistory("h-141", taskIds.deepLinkRouting, userIds.visitor, "2026-09-04T13:00:00.000Z", "waiting"),
    createHistory("h-142", taskIds.launchCommunications, userIds.visitor, "2026-09-11T14:00:00.000Z", "waiting"),
    createHistory("h-143", taskIds.appStoreSubmission, userIds.visitor, "2026-09-07T09:00:00.000Z", "waiting"),
    createHistory("h-144", taskIds.paywallDesign, userIds.lina, "2026-08-13T09:00:00.000Z", "blocked"),
    createHistory("h-145", taskIds.paywallDesign, userIds.lina, "2026-08-13T15:00:00.000Z", "in_progress"),
  ];

  const assigneeEvents: AssigneeEvent[] = [
    createAssigneeEvent("e-001", taskIds.onboardingDesign, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-05T09:00:00.000Z"),
    createAssigneeEvent("e-002", taskIds.onboardingDesign, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_removed", "2026-08-06T09:00:00.000Z"),
    createAssigneeEvent("e-003", taskIds.onboardingDesign, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_added", "2026-08-24T09:00:00.000Z"),
    createAssigneeEvent("e-004", taskIds.apiContract, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-02T09:00:00.000Z"),
    createAssigneeEvent("e-005", taskIds.apiContract, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_removed", "2026-08-03T09:00:00.000Z"),
    createAssigneeEvent("e-006", taskIds.apiContract, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-04T09:00:00.000Z"),
    createAssigneeEvent("e-007", taskIds.mobileOnboarding, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-07T09:00:00.000Z"),
    createAssigneeEvent("e-008", taskIds.mobileOnboarding, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_removed", "2026-08-08T09:00:00.000Z"),
    createAssigneeEvent("e-009", taskIds.mobileOnboarding, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-15T09:00:00.000Z"),
    createAssigneeEvent("e-010", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-12T09:00:00.000Z"),
    createAssigneeEvent("e-011", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-08-14T09:00:00.000Z"),
    createAssigneeEvent("e-012", taskIds.qaPlan, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-08-15T09:00:00.000Z"),
    createAssigneeEvent("e-013", taskIds.regression, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-08-13T09:00:00.000Z"),
    createAssigneeEvent("e-014", taskIds.regression, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_removed", "2026-08-14T09:00:00.000Z"),
    createAssigneeEvent("e-015", taskIds.regression, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-17T09:00:00.000Z"),
    createAssigneeEvent("e-016", taskIds.paymentIntegration, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_added", "2026-07-02T09:00:00.000Z"),
    createAssigneeEvent("e-017", taskIds.paymentIntegration, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_removed", "2026-07-03T09:00:00.000Z"),
    createAssigneeEvent("e-018", taskIds.paymentIntegration, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-07-06T09:00:00.000Z"),
    createAssigneeEvent("e-019", taskIds.appStoreSubmission, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-06T09:00:00.000Z"),
    createAssigneeEvent("e-020", taskIds.launchCommunications, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-11T09:00:00.000Z"),
    createAssigneeEvent("e-021", taskIds.securityReview, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-17T09:00:00.000Z"),
    createAssigneeEvent("e-022", taskIds.emptyState, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-08T09:00:00.000Z"),
    createAssigneeEvent("e-023", taskIds.progressIndicator, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-02T09:00:00.000Z"),
    createAssigneeEvent("e-024", taskIds.deepLinkRouting, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-04T09:00:00.000Z"),
    createAssigneeEvent("e-025", taskIds.accessibilityPass, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-06T09:00:00.000Z"),
    createAssigneeEvent("e-033", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_removed", "2026-08-13T09:00:00.000Z"),
    createAssigneeEvent("e-034", taskIds.securityReview, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-09-18T09:00:00.000Z"),
    createAssigneeEvent("e-035", taskIds.progressIndicator, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-09-03T09:00:00.000Z"),
    createAssigneeEvent("e-036", taskIds.pilotInterviews, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-04T09:00:00.000Z"),
    createAssigneeEvent("e-037", taskIds.competitorAudit, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-05T10:00:00.000Z"),
    createAssigneeEvent("e-038", taskIds.marketSizing, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-06T09:00:00.000Z"),
    createAssigneeEvent("e-039", taskIds.designKit, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-08-07T09:00:00.000Z"),
    createAssigneeEvent("e-040", taskIds.paywallDesign, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-08-11T09:00:00.000Z"),
    createAssigneeEvent("e-041", taskIds.onboardingCopy, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-13T09:00:00.000Z"),
    createAssigneeEvent("e-042", taskIds.usabilityTest, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-08-18T09:00:00.000Z"),
    createAssigneeEvent("e-043", taskIds.pushCopy, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-08T09:00:00.000Z"),
    createAssigneeEvent("e-044", taskIds.storeScreenshots, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-09-14T09:00:00.000Z"),
    createAssigneeEvent("e-045", taskIds.crashReporting, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_added", "2026-08-18T09:00:00.000Z"),
    createAssigneeEvent("e-046", taskIds.offlineCaching, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-09-16T09:00:00.000Z"),
    createAssigneeEvent("e-047", taskIds.stagedRollout, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-14T09:00:00.000Z"),
    createAssigneeEvent("e-048", taskIds.supportBriefing, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-09-17T09:00:00.000Z"),
    createAssigneeEvent("e-049", taskIds.betaRecruiting, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-09-14T09:00:00.000Z"),
    // The visitor hands work to Lina, who ends up with the most Tasks In Progress (Focus).
    createAssigneeEvent("e-050", taskIds.progressIndicator, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_removed", "2026-09-04T09:00:00.000Z"),
    createAssigneeEvent("e-051", taskIds.pushCopy, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-09-09T09:00:00.000Z"),
    createAssigneeEvent("e-052", taskIds.securityReview, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_removed", "2026-09-21T09:00:00.000Z"),
    // Release analytics changes hands three times (Handoff).
    createAssigneeEvent("e-053", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_removed", "2026-08-24T09:00:00.000Z"),
    createAssigneeEvent("e-054", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_added", "2026-08-26T09:00:00.000Z"),
    createAssigneeEvent("e-055", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_removed", "2026-08-27T09:00:00.000Z"),
    createAssigneeEvent("e-056", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-09-02T09:00:00.000Z"),
  ];

  const taskAssignees: TaskAssignee[] = [
    createTaskAssignee("ta-001", taskIds.scope, userIds.visitor),
    createTaskAssignee("ta-002", taskIds.requirements, userIds.priya),
    createTaskAssignee("ta-003", taskIds.onboardingDesign, userIds.mateo),
    createTaskAssignee("ta-004", taskIds.apiContract, userIds.priya),
    createTaskAssignee("ta-005", taskIds.mobileOnboarding, userIds.visitor),
    createTaskAssignee("ta-006", taskIds.mobileOnboarding, userIds.priya),
    createTaskAssignee("ta-008", taskIds.releaseAnalytics, userIds.jordan),
    createTaskAssignee("ta-010", taskIds.qaPlan, userIds.lina),
    createTaskAssignee("ta-011", taskIds.regression, userIds.priya),
    createTaskAssignee("ta-012", taskIds.paymentIntegration, userIds.priya),
    createTaskAssignee("ta-013", taskIds.appStoreSubmission, userIds.visitor),
    createTaskAssignee("ta-014", taskIds.launchCommunications, userIds.visitor),
    createTaskAssignee("ta-017", taskIds.deepLinkRouting, userIds.visitor),
    createTaskAssignee("ta-018", taskIds.accessibilityPass, userIds.visitor),
    createTaskAssignee("ta-025", taskIds.securityReview, userIds.lina),
    createTaskAssignee("ta-026", taskIds.progressIndicator, userIds.lina),
    createTaskAssignee("ta-027", taskIds.pilotInterviews, userIds.visitor),
    createTaskAssignee("ta-028", taskIds.competitorAudit, userIds.visitor),
    createTaskAssignee("ta-029", taskIds.marketSizing, userIds.priya),
    createTaskAssignee("ta-030", taskIds.designKit, userIds.lina),
    createTaskAssignee("ta-031", taskIds.paywallDesign, userIds.lina),
    createTaskAssignee("ta-032", taskIds.onboardingCopy, userIds.visitor),
    createTaskAssignee("ta-033", taskIds.usabilityTest, userIds.jordan),
    createTaskAssignee("ta-034", taskIds.pushCopy, userIds.visitor),
    createTaskAssignee("ta-035", taskIds.storeScreenshots, userIds.lina),
    createTaskAssignee("ta-036", taskIds.crashReporting, userIds.mateo),
    createTaskAssignee("ta-037", taskIds.offlineCaching, userIds.priya),
    createTaskAssignee("ta-038", taskIds.stagedRollout, userIds.visitor),
    createTaskAssignee("ta-039", taskIds.supportBriefing, userIds.jordan),
    createTaskAssignee("ta-040", taskIds.betaRecruiting, userIds.jordan),
    createTaskAssignee("ta-041", taskIds.pushCopy, userIds.lina),
  ];

  const taskDependencies: TaskDep[] = [
    {
      id: createDemoId("d", 1),
      blocking_task_id: taskIds.apiContract,
      blocked_task_id: taskIds.mobileOnboarding,
      created_at: "2026-08-02T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 2),
      blocking_task_id: taskIds.onboardingDesign,
      blocked_task_id: taskIds.mobileOnboarding,
      created_at: "2026-08-05T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 3),
      blocking_task_id: taskIds.mobileOnboarding,
      blocked_task_id: taskIds.releaseAnalytics,
      created_at: "2026-08-10T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 4),
      blocking_task_id: taskIds.releaseAnalytics,
      blocked_task_id: taskIds.appStoreSubmission,
      created_at: "2026-08-12T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 5),
      blocking_task_id: taskIds.paymentIntegration,
      blocked_task_id: taskIds.releaseAnalytics,
      created_at: "2026-08-15T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 8),
      blocking_task_id: taskIds.scope,
      blocked_task_id: taskIds.requirements,
      created_at: "2026-08-01T09:00:00.000Z",
    },
  ];

  return {
    workspaces,
    projects,
    projectMembers,
    sections,
    tasks,
    taskAssignees,
    taskHistory,
    assigneeEvents,
    taskDependencies,
  };
}
