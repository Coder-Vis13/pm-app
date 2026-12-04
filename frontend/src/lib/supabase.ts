import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set.");
}

/**
 * Browser Supabase client, used only for Auth. The session is kept in
 * localStorage, so it survives reloads and later visits (DM-14). All data goes
 * through the backend API; the anon key can't read the database.
 */
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Ends the session in this browser. `RequireSession` then sends the user to `/`.
 * Local scope: it needs no network call, so it works even when the server no
 * longer knows the user (e.g. a purged Demo Workspace).
 */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: "local" });
}
