import { setUpDemoWorkspace, type DemoWorkspaceSetup } from "@/api/demo";
import { supabase } from "./supabase";

/**
 * Starts the demo as a Demo Visitor: reuses this browser's anonymous session
 * if there is one (so Retry never creates a second user), else signs in
 * anonymously, then sets up the visitor's Demo Workspace.
 */
export async function startDemo(): Promise<DemoWorkspaceSetup> {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user.is_anonymous) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }

  return setUpDemoWorkspace();
}
