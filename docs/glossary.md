# PM App

A project-management workspace where teams organise Tasks into Projects and Sections, track Dependencies between them, and get Insights about where work sits idle, changes hands, or spreading people thin.

## Language

### Structure

**Workspace**:
The top-level space a team works in; it contains **Projects** and has **Members**. Each account owns at most one Workspace, created when it signs up or starts the demo, and can also be a Member of other Workspaces
_Avoid_: Organization, team, account

**Workspace Owner**:
The **Member** who owns a **Workspace**; they always have access to it and always count as its Admin (they can't be removed or demoted). Like any Workspace Admin, they can manage every **Project**'s Members, but what they can do to the work inside a Project depends on their **Role** there.
_Avoid_: Owner (on its own), creator, admin

**Member**:
A user who belongs to a **Workspace** (Workspace Member) or a **Project** (Project Member); every Project Member is also a Member of that Project's Workspace, but becoming a Workspace Member never makes someone a Member of any Project; each Project's Members are added to it explicitly.
_Avoid_: User (when membership is meant), collaborator, participant

**Role**:
What a **Member** may do in a **Project**: Admin (manage everything, including Members), Editor (change work), or Viewer (read only). A Workspace Member with no Role in a Project can view it as a Viewer, but is not a Project Member and cannot be an **Assignee**; they gain a Role only when a Project Admin or Workspace Admin adds them. Whoever creates a Project becomes its Admin, so every Project has someone who can manage it.
Workspace Members also hold a Role in the Workspace: Admin (manage the Workspace's Members, and manage the Members of, or delete, any of its Projects), Editor (create Projects), or Viewer (view Projects only). Managing a Project's Members does not let a Workspace Admin change its work; that still depends on their Role in that Project. Only the **Workspace Owner** can rename or delete a Workspace.
_Avoid_: Permission level, access level

**Invitation**:
A Workspace Admin's offer to one email address to join a **Workspace** with a stated Workspace **Role**. Its link can be accepted once, only by an account whose confirmed email is that address (opening or accepting it again just takes that Member to the Workspace, but never re-adds one who was removed), and joining gives no Role in any **Project**. It is open until it is accepted or cancelled, and a Workspace has at most one open Invitation per email address. An open Invitation shows as Pending, Expired (7 days after it was created or last resent) or Not delivered (its email could not be sent).
_Avoid_: Invite (as a noun), join request, share link

**Project**:
A body of work inside a **Workspace**, made up of **Tasks** optionally grouped into **Sections**.
_Avoid_: Board, initiative

**Section**:
An ordered grouping of **Tasks** within a **Project**; a Task may also sit in no Section (unsectioned), which is where its Tasks go if the Section is deleted. A deleted Section drops out of its Project's order; it is never restored.
_Avoid_: Column, list, group, phase

**Task**:
A single piece of work in a **Project**, with a **Status**, **Priority**, a **Start Date** and **Due Date**, and zero or more **Assignees**. A deleted Task keeps its Task History but drops out of its Section's order; it is never restored.
_Avoid_: Issue, ticket, item, card

**Subtask**:
A **Task** nested directly under another Task (its parent), in the same **Section**; it has its own Status and Assignees, but cannot have Subtasks of its own.
_Avoid_: Child task, checklist item, sub-issue

**Assignee**:
A **Member** responsible for doing a **Task**; a Task can have several Assignees, or none (unassigned).
_Avoid_: Owner, responsible, DRI

**My Tasks**:
Every **Task** the current user is an **Assignee** on, across all the **Projects** they can see.
_Avoid_: Inbox, my work, assigned to me

**Priority**:
How important a **Task** is: Low, Medium, High, or Critical.
_Avoid_: Severity, urgency, importance

**Start Date**:
When work on a **Task** is planned to begin.
_Avoid_: Begin date, kickoff

**Due Date**:
When a **Task** is meant to be **Done**.
_Avoid_: Deadline, target date, end date

### Status

**Status**:
Where a **Task** is in its workflow, set by people: To Do, In Progress, Waiting, Blocked, or Done.
_Avoid_: State, stage, column

**To Do**:
The **Status** of a **Task** that has not been started.
_Avoid_: Backlog, open, new

**In Progress**:
The **Status** of a **Task** someone is actively working on.
_Avoid_: Active, started, doing

**Waiting**:
The **Status** of a **Task** paused until an outside response arrives, such as a reply from a person, client, or approver. The specific reason for waiting is not an input the user can add to the app. 
_Avoid_: On hold, pending

**Blocked**:
The **Status** of a **Task** that cannot proceed because of an impediment; someone declares it, and it is independent of whether the Task has an **Open Dependency**.
_Avoid_: Stuck, impeded, flagged

**Done**:
The **Status** of a finished **Task**; the only Status that counts as complete.
_Avoid_: Completed, closed, resolved

**Idle**:
Describes a **Task** whose **Status** is **Waiting** or **Blocked**; it is based on Status, not on how long since anyone touched the Task.
_Avoid_: Stale, stuck, inactive

**Overdue**:
Describes a **Task** that is not **Done** and whose **Due Date** has passed.
_Avoid_: Late, past due, delayed

**Progress**:
The share of **Tasks** in a **Section** or **Project** that are **Done**.
_Avoid_: Completion percentage, velocity

### Dependencies

**Dependency**:
A link between two **Tasks** in the same **Project** saying one should not be finished until the other is **Done**; this is a statement of intent, not a rule the app enforces. A Task cannot depend on itself, and Dependencies cannot form a loop.
_Avoid_: Relation, link, prerequisite

**Blocking Task**:
The upstream **Task** in a **Dependency**: the one that must be **Done** first.
_Avoid_: Prerequisite, predecessor, parent

**Dependent Task**:
The downstream **Task** in a **Dependency**: the one that waits on the **Blocking Task**; a Task's dependents can be direct, or indirect through a chain of Dependencies.
_Avoid_: Blocked task, successor, child

**Open Dependency**:
A **Dependency** whose **Blocking Task** is not yet **Done**.
_Avoid_: Incomplete dependency, active dependency, blocked by dependency

**Tasks Held Up**:
The number of **Dependent Tasks**, direct or indirect, of a **Task** that are not **Done**, each counted once; a Done Task holds up none. An **Insight** shows it as "Holds up N Tasks". It follows the whole chain, unlike an **Open Dependency**, which looks only at one **Blocking Task**: if B depends on A, C depends on B and B is Done, C's Dependency on B is not open, yet A still holds up C.
_Avoid_: Blocked tasks, blocking count, impact

**Date Conflict**:
An **Open Dependency** where the **Dependent Task**'s **Start Date** or **Due Date** falls before the **Blocking Task**'s Due Date.
_Avoid_: Scheduling conflict, violated dependency

### Workflow history and Insights

**Working Hours**:
The calendar all workflow durations are measured in: Monday to Friday, 09:00 to 17:00 UTC.
_Avoid_: Business hours, operational hours

**Task History**:
The record of every change to a **Task**: its creation, edits, **Status** changes, deletion, and **Assignees** added or removed; **Insights** are derived from it.
_Avoid_: Audit log, activity feed, changelog

**Audit Chain**:
A tamper-evident record that seals each registered user's **Task History** changes in order, so any later alteration shows; a **Demo Visitor**'s changes are never sealed.
_Avoid_: Audit log, hash chain, ledger

**Status Interval**:
The **Working Hours** between one edit and the next one on a task.
_Avoid_: Status transition delay, cycle time, dwell time, time in status

**Tasks Started**:
The number of distinct **Tasks** a **Member** edited while they were **In Progress**; any edit counts, not just the move into In Progress, and each Task counts once.
_Avoid_: Task switches, context switches, tasks picked up

**Idle Time**:
The total **Working Hours** a **Task** has spent **Idle**, across one or more idle periods.
_Avoid_: Wait time

**Handoff**:
A **Task** losing its last **Assignee** and later getting a new one; swapping one Assignee for another without the Task ever being unassigned is not a Handoff.
_Avoid_: Ownership change, assignee change, transfer

**Reassignment**:
Swapping one **Assignee** of a **Task** for another without the Task ever being left unassigned; it is not a **Handoff** and is not counted in Insights.
_Avoid_: Handoff, ownership change, transfer

**Unassigned Gap**:
The **Working Hours** between a **Task** losing its last **Assignee** and the **Handoff** that gives it a new one.
_Avoid_: Ownership gap, handoff gap, owner gap

**Insight**:
A finding that one **Task** or **Member** is unusual compared with the rest of its **Project**, based on workflow history; each Insight is a **Waiting Insight**, **Handoff Insight**, or **Focus Insight**. Because it describes history, a Waiting or Handoff Insight can be about a **Done** Task; finishing a Task does not withdraw what happened to it.
_Avoid_: Anomaly, pattern, bottleneck, alert, intelligence

**Waiting Insight**:
An **Insight** that a **Task** has unusually long or frequent **Idle Time**, whether the Task was **Waiting** or **Blocked**.
_Avoid_: Waiting anomaly, hidden waiting time

**Handoff Insight**:
An **Insight** that a **Task** has unusually many **Handoffs**, unusually long **Unassigned Gaps**, or unusually long **Status Intervals**.
_Avoid_: Ownership insight, reassignment alert

**Focus Insight**:
An **Insight** that a **Member** is spread across unusually many **In Progress** **Tasks** at once, or has unusually many **Tasks Started**.
_Avoid_: Overload, workload, capacity, context switching, concurrency

**Narrative**:
The plain-language explanation attached to an **Insight**, stating what was unusual and the numbers behind it.
_Avoid_: Description, summary, message

**Baseline**:
The typical value of a measure in a **Project**: its median across the Project's **Tasks** (or **Members**, for a **Focus Insight**). An **Insight** is shown against the Baseline to make clear how unusual it is.
_Avoid_: Average, norm, benchmark

**Workflow Signals**:
Project-wide totals shown alongside **Insights**: total **Idle Time**, number of **Handoffs**, and number of Members with a **Focus Insight**; they are totals, not Insights themselves.
_Avoid_: Metrics, KPIs, intelligence

### Health

**Project Health**:
An automatically computed rating of a **Project**: Healthy, At Risk, or Critical, derived from its **Health Score**.
_Avoid_: Project status, on track / off track, risk

**Health Score**:
A 0 to 100 number summarising a **Project**'s condition, lowered by how many unfinished **Tasks** are **Idle**, **Overdue**, or have an **Open Dependency**, and by low **Progress**.
_Avoid_: Risk score, health index

**Attention Item**:
One reason an unfinished **Task** needs attention: it is **Idle**, it is **Overdue**, or it has an **Open Dependency**; one Task can have several. These are the problems **Project Health** is based on.
_Avoid_: Issue, problem, risk, flag

### Demo

**Demo Workspace**:
A temporary **Workspace** owned by a **Demo Visitor**, pre-filled with **Personas** and a demo **Project**; it is deleted, with everything in it, about a week after it was created.
_Avoid_: Sandbox, demo account, demo project

**Demo Visitor**:
A person trying the app through Try the demo without signing up; they are the **Workspace Owner** of exactly one **Demo Workspace**.
_Avoid_: Guest, demo user, anonymous user, visitor (on its own, in docs)

**Persona**:
A fictional **Member** shared by every **Demo Workspace**; it can be given a **Role** and assigned **Tasks**, but can never sign in.
_Avoid_: Fake user, teammate, demo user, bot

## Relationships

- A **Workspace** contains **Projects**; a **Project** contains **Sections** and **Tasks**; a **Task** may contain **Subtasks**.
- A **Member** holds one **Role** per **Workspace** or **Project**; a **Workspace** has exactly one **Workspace Owner**.
- An **Invitation** is for one **Workspace** and one email address; accepting it makes that account a **Member** of the Workspace.
- A **Task** has zero or more **Assignees**, all of them **Members** of its **Project**.
- A **Dependency** joins exactly one **Blocking Task** to one **Dependent Task**, both in the same **Project**.
- A **Waiting Insight** and a **Handoff Insight** are about one **Task**; a **Focus Insight** is about one **Member** within one **Project**.
- **Project Health** is derived from the **Project**'s current **Tasks** and **Dependencies**; **Insights** are derived from its workflow history.
- A **Demo Visitor** owns exactly one **Demo Workspace**; every **Demo Workspace** has the same five **Personas** as **Members**.

## Flagged ambiguities

These are the places where terms look alike or were previously used interchangeably. Resolved as follows:

- **Blocked vs Dependent Task vs Open Dependency.** "Blocked" is only ever a **Status** someone sets. A Task held up by another Task is a **Dependent Task** with an **Open Dependency**, whatever its Status (the **Tasks Held Up** count also reaches further down a chain). A Task can be Blocked with no Dependencies, or have an Open Dependency while In Progress. Never say "blocked task" or "blocked by dependencies"; it is unclear which one is meant.
- **Waiting vs Blocked.** Waiting means paused until an outside response arrives, so work resumes once it does. Blocked means an impediment has to be removed first. The two are treated the same when measuring **Idle Time**; the distinction is for the people reading the Task.
- **Idle vs inactive/stale.** **Idle** is decided by Status (Waiting or Blocked), never by how recently anyone touched the Task. A Task In Progress that nobody has touched for weeks is not Idle.
- **Waiting (Status) vs Waiting Insight.** The **Waiting** Status is one of the two Statuses that make a Task **Idle**. A **Waiting Insight** is about a Task's **Idle Time**, so it covers time spent **Blocked** as well as Waiting.
- **Owner vs Assignee.** "Owner" refers only to the **Workspace Owner**. People doing a Task are **Assignees**, and a Task can have several, so "task owner" is ambiguous and not used. Time with no Assignee is an **Unassigned Gap**, not an ownership gap.
- **Handoff vs Reassignment.** A **Handoff** requires the Task to become fully unassigned first. Adding B and then removing A, or swapping A for B directly, is a **Reassignment**, not a Handoff, and is not counted.
- **Focus vs workload.** A **Focus Insight** counts how many In Progress Tasks a Member is spread across and how many Tasks they have started. It says nothing about hours, effort, or capacity, so "overloaded" and "workload" would overstate it.
- **Insight vs Workflow Signals.** An **Insight** is about one Task or Member and is flagged because it is unusual. **Workflow Signals** are plain totals for the whole Project. Neither is called "intelligence", "pattern", or "anomaly" in user-facing language.
- **Critical (Priority) vs Critical (Project Health).** These are unrelated. Critical **Priority** is how important a Task is; Critical **Project Health** is the lowest health rating of a Project.
- **Workspace Owner vs Admin.** The **Workspace Owner** always has access to the Workspace and always counts as its Admin. Like every Workspace Admin, they can manage any Project's Members and delete any Project, but for the work itself they get only what their Project **Role** allows, which is Viewer if they aren't a Project Member.
- **Workspace Member vs Project Member.** Joining a Workspace grants no Project **Role**. A Workspace Member can view every Project in it, but only Project Members can change work or be **Assignees**, and each Project's Members are added explicitly.
- **Demo Visitor vs "Guest".** "Guest" is only the display name a **Demo Visitor** starts with; it isn't a separate kind of user. A Demo Visitor's Workspace, Tasks and Insights are as real as anyone else's, so never contrast them with "real users".
- **Task History vs Audit Chain.** **Task History** is what changed and is what **Insights** read; the **Audit Chain** only proves that history hasn't been altered since. Every Task change is in Task History, but only registered users' changes are sealed into the Audit Chain.
- **Pending Invitation vs Waiting.** The Pending badge marks only an **Invitation** that has been sent and can still be accepted. The Members page list titled "Pending Invitations" holds every open Invitation, so it also shows Expired and Not delivered ones. A **Task** is never "pending"; its Status is **Waiting**.
- **Dependency vs enforcement.** A **Dependency** records intent. The app does not stop a **Dependent Task** being marked **Done** while its Dependency is still open.
