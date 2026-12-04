import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface TestUser {
  id: string;
  accessToken: string;
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Service-role client for test setup. Bypasses RLS; never use it to assert API behaviour. */
export function adminClient(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, noSession);
}

/** A fresh client per user, as each browser has its own session. */
function publicClient(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, noSession);
}

/** Signs in a new anonymous user, the way a demo visitor does. */
export async function createAnonymousUser(): Promise<TestUser> {
  const { data, error } = await publicClient().auth.signInAnonymously();
  if (error || !data.session) {
    throw new Error(`Anonymous sign-in failed: ${error?.message ?? "no session"}`);
  }
  return { id: data.session.user.id, accessToken: data.session.access_token };
}

/** Creates a confirmed, non-anonymous user via the Admin API and signs them in. */
export async function createRegisteredUser(): Promise<TestUser> {
  const email = `test-${randomUUID()}@example.invalid`;
  const password = randomUUID();

  const created = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw new Error(`Admin createUser failed: ${created.error.message}`);

  const { data, error } = await publicClient().auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    throw new Error(`Password sign-in failed: ${error?.message ?? "no session"}`);
  }
  return { id: data.session.user.id, accessToken: data.session.access_token };
}
