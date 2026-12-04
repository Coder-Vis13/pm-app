import { post } from "../lib/api-client";

export interface DemoWorkspaceSetup {
  workspaceId: string;
  /** Project to open first; null when the Workspace has no Projects left. */
  projectId: string | null;
}

/** Seeds the Demo Visitor's Workspace on first use; later calls change nothing. */
const setUpDemoWorkspace = (): Promise<DemoWorkspaceSetup> =>
  post("/api/demo/workspace");

/** Reset demo: restores the original sample data under new IDs. */
const resetDemoWorkspace = (): Promise<DemoWorkspaceSetup & { projectId: string }> =>
  post("/api/demo/workspace/reset");

export { resetDemoWorkspace, setUpDemoWorkspace };
