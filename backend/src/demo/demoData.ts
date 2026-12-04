import {
  AppUser,
  AssigneeEvent,
  PriorityLevel,
  Project,
  ProjectInsight,
  ProjectMember,
  RoleType,
  Section,
  StatusType,
  Task,
  TaskAssignee,
  TaskDep,
  TaskHistory,
  Workspace,
  WorkspaceMember,
} from "../types/database";

/** The fixture's own user; seeding maps it onto the Demo Visitor. */
export const FIXTURE_VISITOR_ID = "11111111-1111-1111-1111-111111111111";

export const DEMO_WORKSPACE_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
export const DEMO_PROJECT_IDS = {
  atlas: "99999999-9999-9999-9999-999999999999",
  website: "41016e31-084a-44d2-a136-3a1259e028a6",
  operations: "cccccccc-cccc-cccc-cccc-cccccccccccc",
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
  websiteResearch: "b1000000-0000-4000-8000-000000000001",
  websiteBuild: "b1000000-0000-4000-8000-000000000002",
  websiteLaunch: "b1000000-0000-4000-8000-000000000003",
  operationsPlanning: "c1000000-0000-4000-8000-000000000001",
  operationsExecution: "c1000000-0000-4000-8000-000000000002",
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
  navigationAudit: "b2000000-0000-4000-8000-000000000001",
  visualDirection: "b2000000-0000-4000-8000-000000000002",
  landingPage: "b2000000-0000-4000-8000-000000000003",
  cmsMigration: "b2000000-0000-4000-8000-000000000004",
  seoMetadata: "b2000000-0000-4000-8000-000000000005",
  publishRedesign: "b2000000-0000-4000-8000-000000000006",
  escalationFlow: "c2000000-0000-4000-8000-000000000001",
  statusReport: "c2000000-0000-4000-8000-000000000002",
  accessReview: "c2000000-0000-4000-8000-000000000003",
  onboardingChecklist: "c2000000-0000-4000-8000-000000000004",
} as const;

export interface DemoData {
  appUsers: AppUser[];
  workspaces: Workspace[];
  workspaceMembers: WorkspaceMember[];
  projects: Project[];
  projectMembers: ProjectMember[];
  sections: Section[];
  tasks: Task[];
  taskAssignees: TaskAssignee[];
  taskHistory: TaskHistory[];
  assigneeEvents: AssigneeEvent[];
  taskDependencies: TaskDep[];
  projectInsights: ProjectInsight[];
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

// Creates an assignee event used to demonstrate ownership gaps.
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

// Builds a seeded insight that can be displayed before recomputation.
function createInsight(
  id: string,
  projectId: string,
  insightType: string,
  entityType: string,
  entityId: string,
  score: number,
  narrative: string,
  metrics: Record<string, unknown>
): ProjectInsight {
  return {
    id: createDemoId(id.charAt(0), Number(id.split("-").pop())),
    project_id: projectId,
    insight_type: insightType,
    entity_type: entityType,
    entity_id: entityId,
    score,
    metrics,
    narrative,
    computed_at: "2026-10-09T08:00:00.000Z",
  };
}

/** Builds a fresh copy of the demo fixture; callers may mutate it freely. */
export function createDemoData(): DemoData {
  const appUsers: AppUser[] = [
    {
      id: userIds.visitor,
      name: "Alex Morgan",
      email: "alex.morgan@demo.local",
      job_role_id: "product_manager",
    },
    {
      id: userIds.priya,
      name: "Priya Nair",
      email: "priya.nair@demo.local",
      job_role_id: "frontend_engineer",
    },
    {
      id: userIds.mateo,
      name: "Mateo Silva",
      email: "mateo.silva@demo.local",
      job_role_id: "backend_engineer",
    },
    {
      id: userIds.jordan,
      name: "Jordan Lee",
      email: "jordan.lee@demo.local",
      job_role_id: "qa_engineer",
    },
    {
      id: userIds.lina,
      name: "Lina Patel",
      email: "lina.patel@demo.local",
      job_role_id: "designer",
    },
  ];

  const workspaces: Workspace[] = [
    {
      id: DEMO_WORKSPACE_ID,
      name: "Northstar Product Studio",
      owner_user_id: userIds.visitor,
      created_at: "2026-07-01T09:00:00.000Z",
    },
  ];

  const workspaceMembers: WorkspaceMember[] = appUsers.map((user, index) => ({
    id: createDemoId("w", index + 1),
    workspace_id: DEMO_WORKSPACE_ID,
    user_id: user.id,
    role: index === 0 ? "admin" : "editor",
    created_at: "2026-07-01T09:00:00.000Z",
  }));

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
    {
      id: DEMO_PROJECT_IDS.website,
      name: "Website Redesign",
      description: "Refresh the marketing site experience and prepare the new launch content.",
      workspace_id: DEMO_WORKSPACE_ID,
      created_by: userIds.visitor,
      created_at: "2026-07-15T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: DEMO_PROJECT_IDS.operations,
      name: "Internal Operations",
      description: "Make recurring support and team operations easier to run and measure.",
      workspace_id: DEMO_WORKSPACE_ID,
      created_by: userIds.visitor,
      created_at: "2026-08-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
  ];

  const projectMembers: ProjectMember[] = projects.flatMap((project, projectIndex) =>
    appUsers.slice(0, project.id === DEMO_PROJECT_IDS.atlas ? 5 : 4).map((user, index) => ({
      id: createDemoId("p", projectIndex * 10 + index + 1),
      project_id: project.id,
      user_id: user.id,
      role: index === 0 ? "admin" : "editor",
    }))
  );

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
    {
      id: sectionIds.websiteResearch,
      project_id: DEMO_PROJECT_IDS.website,
      name: "Research",
      description: "Audience and content discovery",
      position: 1,
      created_at: "2026-07-15T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.websiteBuild,
      project_id: DEMO_PROJECT_IDS.website,
      name: "Build",
      description: "Design and frontend implementation",
      position: 2,
      created_at: "2026-07-15T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.websiteLaunch,
      project_id: DEMO_PROJECT_IDS.website,
      name: "Launch",
      description: "Content, quality, and publication",
      position: 3,
      created_at: "2026-07-15T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.operationsPlanning,
      project_id: DEMO_PROJECT_IDS.operations,
      name: "Planning",
      description: "Operating model and documentation",
      position: 1,
      created_at: "2026-08-01T09:00:00.000Z",
      deleted_at: null,
      is_deleted: false,
    },
    {
      id: sectionIds.operationsExecution,
      project_id: DEMO_PROJECT_IDS.operations,
      name: "Execution",
      description: "Recurring operations and controls",
      position: 2,
      created_at: "2026-08-01T09:00:00.000Z",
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
      section_id: sectionIds.atlasDesign,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "low",
      status: "done",
      created_at: "2026-08-07T09:00:00.000Z",
      due_date: "2026-08-10T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.progressIndicator,
      title: "Add onboarding progress indicator",
      description: "Show the user how many onboarding steps remain.",
      project_id: DEMO_PROJECT_IDS.atlas,
      section_id: sectionIds.atlasDesign,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "medium",
      status: "in_progress",
      created_at: "2026-09-01T09:00:00.000Z",
      due_date: "2026-10-14T17:00:00.000Z",
      position: 3,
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
      section_id: sectionIds.atlasLaunch,
      parent_task_id: taskIds.mobileOnboarding,
      priority: "medium",
      status: "waiting",
      created_at: "2026-09-05T09:00:00.000Z",
      due_date: "2026-10-18T17:00:00.000Z",
      position: 4,
    }),
    createTask({
      id: taskIds.navigationAudit,
      title: "Audit current navigation",
      description: "Review the current information architecture and identify high-friction paths.",
      project_id: DEMO_PROJECT_IDS.website,
      section_id: sectionIds.websiteResearch,
      priority: "medium",
      status: "done",
      created_at: "2026-08-01T09:00:00.000Z",
      due_date: "2026-08-12T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.visualDirection,
      title: "Create visual design direction",
      description: "Define the new visual language and reusable page patterns.",
      project_id: DEMO_PROJECT_IDS.website,
      section_id: sectionIds.websiteResearch,
      priority: "high",
      status: "in_progress",
      created_at: "2026-08-15T09:00:00.000Z",
      due_date: "2026-10-20T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.landingPage,
      title: "Build responsive landing page",
      description: "Implement the new landing page using the approved design direction.",
      project_id: DEMO_PROJECT_IDS.website,
      section_id: sectionIds.websiteBuild,
      priority: "high",
      status: "to_do",
      created_at: "2026-08-20T09:00:00.000Z",
      due_date: "2026-10-28T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.cmsMigration,
      title: "Migrate CMS content",
      description: "Move the priority pages to the new content model and validate links.",
      project_id: DEMO_PROJECT_IDS.website,
      section_id: sectionIds.websiteBuild,
      priority: "high",
      status: "waiting",
      created_at: "2026-08-20T09:00:00.000Z",
      due_date: "2026-10-22T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.seoMetadata,
      title: "Validate SEO metadata",
      description: "Check metadata, redirects, canonical URLs, and structured content.",
      project_id: DEMO_PROJECT_IDS.website,
      section_id: sectionIds.websiteLaunch,
      priority: "medium",
      status: "to_do",
      created_at: "2026-09-01T09:00:00.000Z",
      due_date: "2026-11-01T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.publishRedesign,
      title: "Publish website redesign",
      description: "Coordinate the final review and production publication of the redesign.",
      project_id: DEMO_PROJECT_IDS.website,
      section_id: sectionIds.websiteLaunch,
      priority: "critical",
      status: "to_do",
      created_at: "2026-09-05T09:00:00.000Z",
      due_date: "2026-11-05T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.escalationFlow,
      title: "Document support escalation flow",
      description: "Make support ownership and escalation expectations explicit for the team.",
      project_id: DEMO_PROJECT_IDS.operations,
      section_id: sectionIds.operationsPlanning,
      priority: "medium",
      status: "in_progress",
      created_at: "2026-08-05T09:00:00.000Z",
      due_date: "2026-10-18T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.statusReport,
      title: "Automate weekly status report",
      description: "Create a repeatable report for project health and delivery risks.",
      project_id: DEMO_PROJECT_IDS.operations,
      section_id: sectionIds.operationsExecution,
      priority: "high",
      status: "waiting",
      created_at: "2026-08-10T09:00:00.000Z",
      due_date: "2026-10-15T17:00:00.000Z",
      position: 1,
    }),
    createTask({
      id: taskIds.accessReview,
      title: "Review access permissions",
      description: "Review workspace access and remove stale project memberships.",
      project_id: DEMO_PROJECT_IDS.operations,
      section_id: sectionIds.operationsExecution,
      priority: "critical",
      status: "done",
      created_at: "2026-08-12T09:00:00.000Z",
      due_date: "2026-09-01T17:00:00.000Z",
      position: 2,
    }),
    createTask({
      id: taskIds.onboardingChecklist,
      title: "Set up onboarding checklist",
      description: "Create a practical checklist for new team members joining a project.",
      project_id: DEMO_PROJECT_IDS.operations,
      section_id: sectionIds.operationsPlanning,
      priority: "low",
      status: "to_do",
      created_at: "2026-09-01T09:00:00.000Z",
      due_date: "2026-10-30T17:00:00.000Z",
      position: 2,
    }),
  ];

  const taskHistory: TaskHistory[] = [
    createHistory("h-001", taskIds.scope, userIds.visitor, "2026-08-01T09:00:00.000Z", "to_do"),
    createHistory("h-002", taskIds.scope, userIds.visitor, "2026-08-02T09:00:00.000Z", "in_progress"),
    createHistory("h-003", taskIds.scope, userIds.visitor, "2026-08-08T17:00:00.000Z", "done"),
    createHistory("h-004", taskIds.requirements, userIds.priya, "2026-08-03T09:00:00.000Z", "to_do"),
    createHistory("h-005", taskIds.requirements, userIds.priya, "2026-08-04T09:00:00.000Z", "in_progress"),
    createHistory("h-006", taskIds.requirements, userIds.priya, "2026-08-15T17:00:00.000Z", "done"),
    createHistory("h-007", taskIds.onboardingDesign, userIds.priya, "2026-08-04T09:00:00.000Z", "to_do"),
    createHistory("h-008", taskIds.onboardingDesign, userIds.priya, "2026-08-05T09:00:00.000Z", "in_progress"),
    createHistory("h-009", taskIds.onboardingDesign, userIds.mateo, "2026-09-03T17:00:00.000Z", "done"),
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
    createHistory("h-021", taskIds.regression, userIds.priya, "2026-09-22T09:00:00.000Z", "waiting"),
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
    createHistory("h-044", taskIds.navigationAudit, userIds.priya, "2026-08-01T09:00:00.000Z", "to_do"),
    createHistory("h-045", taskIds.navigationAudit, userIds.priya, "2026-08-02T09:00:00.000Z", "in_progress"),
    createHistory("h-046", taskIds.navigationAudit, userIds.priya, "2026-08-12T17:00:00.000Z", "done"),
    createHistory("h-047", taskIds.visualDirection, userIds.lina, "2026-08-15T09:00:00.000Z", "to_do"),
    createHistory("h-048", taskIds.visualDirection, userIds.lina, "2026-08-16T09:00:00.000Z", "in_progress"),
    createHistory("h-049", taskIds.landingPage, userIds.priya, "2026-08-20T09:00:00.000Z", "to_do"),
    createHistory("h-050", taskIds.cmsMigration, userIds.mateo, "2026-08-20T09:00:00.000Z", "to_do"),
    createHistory("h-051", taskIds.cmsMigration, userIds.mateo, "2026-08-21T09:00:00.000Z", "in_progress"),
    createHistory("h-052", taskIds.cmsMigration, userIds.mateo, "2026-09-25T09:00:00.000Z", "waiting"),
    createHistory("h-053", taskIds.seoMetadata, userIds.priya, "2026-09-01T09:00:00.000Z", "to_do"),
    createHistory("h-054", taskIds.publishRedesign, userIds.visitor, "2026-09-05T09:00:00.000Z", "to_do"),
    createHistory("h-055", taskIds.escalationFlow, userIds.visitor, "2026-08-05T09:00:00.000Z", "to_do"),
    createHistory("h-056", taskIds.escalationFlow, userIds.visitor, "2026-08-06T09:00:00.000Z", "in_progress"),
    createHistory("h-057", taskIds.statusReport, userIds.visitor, "2026-08-10T09:00:00.000Z", "to_do"),
    createHistory("h-058", taskIds.statusReport, userIds.visitor, "2026-08-11T09:00:00.000Z", "in_progress"),
    createHistory("h-059", taskIds.statusReport, userIds.visitor, "2026-09-15T09:00:00.000Z", "waiting"),
    createHistory("h-060", taskIds.accessReview, userIds.jordan, "2026-08-12T09:00:00.000Z", "to_do"),
    createHistory("h-061", taskIds.accessReview, userIds.jordan, "2026-09-01T17:00:00.000Z", "done"),
    createHistory("h-062", taskIds.onboardingChecklist, userIds.visitor, "2026-09-01T09:00:00.000Z", "to_do"),
    createHistory("h-063", taskIds.scope, userIds.visitor, "2026-08-02T09:00:00.000Z", "waiting"),
    createHistory("h-064", taskIds.scope, userIds.visitor, "2026-08-02T17:00:00.000Z", "in_progress"),
    createHistory("h-065", taskIds.requirements, userIds.priya, "2026-08-05T09:00:00.000Z", "waiting"),
    createHistory("h-066", taskIds.requirements, userIds.priya, "2026-08-06T09:00:00.000Z", "in_progress"),
    createHistory("h-067", taskIds.onboardingDesign, userIds.priya, "2026-08-06T09:00:00.000Z", "waiting"),
    createHistory("h-068", taskIds.onboardingDesign, userIds.priya, "2026-08-07T09:00:00.000Z", "in_progress"),
    createHistory("h-069", taskIds.securityReview, userIds.lina, "2026-09-18T09:00:00.000Z", "in_progress"),
    createHistory("h-070", taskIds.progressIndicator, userIds.lina, "2026-09-03T09:00:00.000Z", "in_progress"),
  ];

  const assigneeEvents: AssigneeEvent[] = [
    createAssigneeEvent("e-001", taskIds.onboardingDesign, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-05T09:00:00.000Z"),
    createAssigneeEvent("e-002", taskIds.onboardingDesign, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_removed", "2026-08-06T09:00:00.000Z"),
    createAssigneeEvent("e-003", taskIds.onboardingDesign, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_added", "2026-08-20T09:00:00.000Z"),
    createAssigneeEvent("e-004", taskIds.apiContract, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-02T09:00:00.000Z"),
    createAssigneeEvent("e-005", taskIds.apiContract, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_removed", "2026-08-03T09:00:00.000Z"),
    createAssigneeEvent("e-006", taskIds.apiContract, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-04T09:00:00.000Z"),
    createAssigneeEvent("e-007", taskIds.mobileOnboarding, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-07T09:00:00.000Z"),
    createAssigneeEvent("e-008", taskIds.mobileOnboarding, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_removed", "2026-08-08T09:00:00.000Z"),
    createAssigneeEvent("e-009", taskIds.mobileOnboarding, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-12T09:00:00.000Z"),
    createAssigneeEvent("e-010", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-12T09:00:00.000Z"),
    createAssigneeEvent("e-011", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-08-20T09:00:00.000Z"),
    createAssigneeEvent("e-012", taskIds.qaPlan, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-08-15T09:00:00.000Z"),
    createAssigneeEvent("e-013", taskIds.regression, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_added", "2026-08-13T09:00:00.000Z"),
    createAssigneeEvent("e-014", taskIds.regression, DEMO_PROJECT_IDS.atlas, userIds.jordan, "assignee_removed", "2026-08-20T09:00:00.000Z"),
    createAssigneeEvent("e-015", taskIds.regression, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-09-01T09:00:00.000Z"),
    createAssigneeEvent("e-016", taskIds.paymentIntegration, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_added", "2026-07-02T09:00:00.000Z"),
    createAssigneeEvent("e-017", taskIds.paymentIntegration, DEMO_PROJECT_IDS.atlas, userIds.mateo, "assignee_removed", "2026-07-03T09:00:00.000Z"),
    createAssigneeEvent("e-018", taskIds.paymentIntegration, DEMO_PROJECT_IDS.atlas, userIds.priya, "assignee_added", "2026-08-25T09:00:00.000Z"),
    createAssigneeEvent("e-019", taskIds.appStoreSubmission, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-06T09:00:00.000Z"),
    createAssigneeEvent("e-020", taskIds.launchCommunications, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-11T09:00:00.000Z"),
    createAssigneeEvent("e-021", taskIds.securityReview, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-17T09:00:00.000Z"),
    createAssigneeEvent("e-022", taskIds.emptyState, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-08-08T09:00:00.000Z"),
    createAssigneeEvent("e-023", taskIds.progressIndicator, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-02T09:00:00.000Z"),
    createAssigneeEvent("e-024", taskIds.deepLinkRouting, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-04T09:00:00.000Z"),
    createAssigneeEvent("e-025", taskIds.accessibilityPass, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_added", "2026-09-06T09:00:00.000Z"),
    createAssigneeEvent("e-026", taskIds.navigationAudit, DEMO_PROJECT_IDS.website, userIds.priya, "assignee_added", "2026-08-02T09:00:00.000Z"),
    createAssigneeEvent("e-027", taskIds.visualDirection, DEMO_PROJECT_IDS.website, userIds.lina, "assignee_added", "2026-08-16T09:00:00.000Z"),
    createAssigneeEvent("e-028", taskIds.landingPage, DEMO_PROJECT_IDS.website, userIds.priya, "assignee_added", "2026-08-20T09:00:00.000Z"),
    createAssigneeEvent("e-029", taskIds.cmsMigration, DEMO_PROJECT_IDS.website, userIds.mateo, "assignee_added", "2026-08-21T09:00:00.000Z"),
    createAssigneeEvent("e-030", taskIds.escalationFlow, DEMO_PROJECT_IDS.operations, userIds.visitor, "assignee_added", "2026-08-06T09:00:00.000Z"),
    createAssigneeEvent("e-031", taskIds.statusReport, DEMO_PROJECT_IDS.operations, userIds.visitor, "assignee_added", "2026-08-11T09:00:00.000Z"),
    createAssigneeEvent("e-032", taskIds.accessReview, DEMO_PROJECT_IDS.operations, userIds.jordan, "assignee_added", "2026-08-12T09:00:00.000Z"),
    createAssigneeEvent("e-033", taskIds.releaseAnalytics, DEMO_PROJECT_IDS.atlas, userIds.visitor, "assignee_removed", "2026-08-13T09:00:00.000Z"),
    createAssigneeEvent("e-034", taskIds.securityReview, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-09-18T09:00:00.000Z"),
    createAssigneeEvent("e-035", taskIds.progressIndicator, DEMO_PROJECT_IDS.atlas, userIds.lina, "assignee_added", "2026-09-03T09:00:00.000Z"),
  ];

  const taskAssignees: TaskAssignee[] = [
    createTaskAssignee("ta-001", taskIds.scope, userIds.visitor),
    createTaskAssignee("ta-002", taskIds.requirements, userIds.priya),
    createTaskAssignee("ta-003", taskIds.onboardingDesign, userIds.mateo),
    createTaskAssignee("ta-004", taskIds.apiContract, userIds.priya),
    createTaskAssignee("ta-005", taskIds.mobileOnboarding, userIds.visitor),
    createTaskAssignee("ta-006", taskIds.mobileOnboarding, userIds.priya),
    createTaskAssignee("ta-007", taskIds.releaseAnalytics, userIds.visitor),
    createTaskAssignee("ta-008", taskIds.releaseAnalytics, userIds.jordan),
    createTaskAssignee("ta-009", taskIds.qaPlan, userIds.visitor),
    createTaskAssignee("ta-010", taskIds.qaPlan, userIds.lina),
    createTaskAssignee("ta-011", taskIds.regression, userIds.priya),
    createTaskAssignee("ta-012", taskIds.paymentIntegration, userIds.priya),
    createTaskAssignee("ta-013", taskIds.appStoreSubmission, userIds.visitor),
    createTaskAssignee("ta-014", taskIds.launchCommunications, userIds.visitor),
    createTaskAssignee("ta-015", taskIds.securityReview, userIds.visitor),
    createTaskAssignee("ta-016", taskIds.progressIndicator, userIds.visitor),
    createTaskAssignee("ta-017", taskIds.deepLinkRouting, userIds.visitor),
    createTaskAssignee("ta-018", taskIds.accessibilityPass, userIds.visitor),
    createTaskAssignee("ta-019", taskIds.visualDirection, userIds.lina),
    createTaskAssignee("ta-020", taskIds.landingPage, userIds.priya),
    createTaskAssignee("ta-021", taskIds.cmsMigration, userIds.mateo),
    createTaskAssignee("ta-022", taskIds.escalationFlow, userIds.visitor),
    createTaskAssignee("ta-023", taskIds.statusReport, userIds.visitor),
    createTaskAssignee("ta-024", taskIds.accessReview, userIds.jordan),
    createTaskAssignee("ta-025", taskIds.securityReview, userIds.lina),
    createTaskAssignee("ta-026", taskIds.progressIndicator, userIds.lina),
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
      id: createDemoId("d", 6),
      blocking_task_id: taskIds.visualDirection,
      blocked_task_id: taskIds.landingPage,
      created_at: "2026-08-20T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 7),
      blocking_task_id: taskIds.cmsMigration,
      blocked_task_id: taskIds.publishRedesign,
      created_at: "2026-08-22T09:00:00.000Z",
    },
    {
      id: createDemoId("d", 8),
      blocking_task_id: taskIds.scope,
      blocked_task_id: taskIds.requirements,
      created_at: "2026-08-01T09:00:00.000Z",
    },
  ];

  const projectInsights: ProjectInsight[] = [
    createInsight(
      "insight-001",
      DEMO_PROJECT_IDS.atlas,
      "waiting_anomaly",
      "task",
      taskIds.paymentIntegration,
      0.94,
      "Payment-service integration has spent much longer blocked than the other Atlas tasks.",
      { idleHours: 440, idleSegmentCount: 1, currentIdleHours: 440 }
    ),
    createInsight(
      "insight-002",
      DEMO_PROJECT_IDS.atlas,
      "handoff_anomaly",
      "task",
      taskIds.paymentIntegration,
      0.91,
      "Payment-service integration experienced a long ownership gap before a new assignee took over.",
      { handoffCount: 1, maxGapHours: 376 }
    ),
    createInsight(
      "insight-003",
      DEMO_PROJECT_IDS.atlas,
      "focus_anomaly",
      "user",
      userIds.visitor,
      0.88,
      "Alex currently owns several active Atlas tasks at the same time.",
      { concurrentInProgress: 5, tasksStarted: 11 }
    ),
    createInsight(
      "insight-004",
      DEMO_PROJECT_IDS.atlas,
      "waiting_anomaly",
      "task",
      taskIds.accessibilityPass,
      0.82,
      "The accessibility pass has remained waiting while the release work continues around it.",
      { idleHours: 80, idleSegmentCount: 1, currentIdleHours: 80 }
    ),
    createInsight(
      "insight-005",
      DEMO_PROJECT_IDS.atlas,
      "handoff_anomaly",
      "task",
      taskIds.releaseAnalytics,
      0.79,
      "Release analytics had a prolonged ownership gap before the next assignee took over.",
      { handoffCount: 1, maxGapHours: 40 }
    ),
    createInsight(
      "insight-006",
      DEMO_PROJECT_IDS.atlas,
      "focus_anomaly",
      "user",
      userIds.lina,
      0.76,
      "Lina is carrying several active Atlas tasks at the same time.",
      { concurrentInProgress: 4, tasksStarted: 4 }
    ),
  ];

  return {
    appUsers,
    workspaces,
    workspaceMembers,
    projects,
    projectMembers,
    sections,
    tasks,
    taskAssignees,
    taskHistory,
    assigneeEvents,
    taskDependencies,
    projectInsights,
  };
}

let demoData = createDemoData();

// Returns the live demo state shared by all requests in this process.
export function getDemoData(): DemoData {
  return demoData;
}
