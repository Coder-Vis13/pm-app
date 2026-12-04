import { supabase } from "./supabase";

/**
 * Starts the demo as a Demo Visitor: reuses this browser's anonymous session
 * if there is one (so Retry never creates a second user), else signs in
 * anonymously. Supabase Auth then creates the visitor's Workspace.
 */
export async function startDemo(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.is_anonymous) return;

  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}
