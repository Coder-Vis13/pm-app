import { randomUUID } from "node:crypto";
import { createClient, type AuthResponse, type SupabaseClient } from "@supabase/supabase-js";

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

function toTestUser({ data, error }: AuthResponse, action: string): TestUser {
  if (error || !data.session) {
    throw new Error(`${action} failed: ${error?.message ?? "no session"}`);
  }
  return { id: data.session.user.id, accessToken: data.session.access_token };
}

/** Signs in a new anonymous user, the way a demo visitor does. */
export async function createAnonymousUser(): Promise<TestUser> {
  return toTestUser(await publicClient().auth.signInAnonymously(), "Anonymous sign-in");
}

/**
 * Creates a confirmed, non-anonymous user via the Admin API and signs them in.
 * Uses `@test.invalid`, so test users never count as personas (`@example.invalid`).
 */
export async function createRegisteredUser(): Promise<TestUser> {
  const email = `test-${randomUUID()}@test.invalid`;
  const password = randomUUID();

  const created = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw new Error(`Admin createUser failed: ${created.error.message}`);

  return toTestUser(
    await publicClient().auth.signInWithPassword({ email, password }),
    "Password sign-in"
  );
}

export interface SignedUpUser extends TestUser {
  email: string;
}

/**
 * A user who signed up with email, password and name, then confirmed their
 * email, and has signed in. The name goes in the signup metadata, as the
 * sign-up page sends it. Created confirmed via the Admin API, so no
 * confirmation email is sent.
 */
export async function createSignedUpUser({ name }: { name: string }): Promise<SignedUpUser> {
  const email = `test-${randomUUID()}@test.invalid`;
  const password = randomUUID();

  const created = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (created.error) throw new Error(`Admin createUser failed: ${created.error.message}`);

  const user = toTestUser(
    await publicClient().auth.signInWithPassword({ email, password }),
    "Password sign-in"
  );
  return { ...user, email };
}
