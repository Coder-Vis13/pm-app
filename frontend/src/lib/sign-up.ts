import { MISSING_EMAIL_MESSAGE } from "./auth-messages.ts";

/** What the sign-up page shows once Supabase has answered (auth ticket 01). */
export type SignUpOutcome =
  | { kind: "checkEmail" }
  | { kind: "alreadyRegistered" }
  | { kind: "error"; message: string };

/** The parts of Supabase's `signUp` reply the outcome depends on. */
export interface SignUpReply {
  data: { user: { identities?: unknown[] | null } | null };
  error: { code?: string; message: string } | null;
}

const FALLBACK_MESSAGE = "Couldn't create your account. Please try again.";

const INVALID_EMAIL_MESSAGE = "Enter a valid email address.";
const RATE_LIMIT_MESSAGE = "Too many attempts. Please wait a few minutes and try again.";

const MESSAGES_BY_CODE: Record<string, string> = {
  email_address_invalid: INVALID_EMAIL_MESSAGE,
  validation_failed: INVALID_EMAIL_MESSAGE,
  over_email_send_rate_limit: RATE_LIMIT_MESSAGE,
  over_request_rate_limit: RATE_LIMIT_MESSAGE,
};

const ALREADY_REGISTERED_CODES = new Set(["user_already_exists", "email_exists"]);

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

/**
 * The first empty field's message, or `null`. Everything else (email format,
 * password strength) is Supabase's to judge, so the rules live in one place.
 */
export function signUpInputError({ name, email, password }: SignUpInput): string | null {
  if (!name.trim()) return "Enter your name.";
  if (!email.trim()) return MISSING_EMAIL_MESSAGE;
  if (!password) return "Choose a password.";
  return null;
}

export function signUpOutcome({ data, error }: SignUpReply): SignUpOutcome {
  if (error) {
    if (error.code && ALREADY_REGISTERED_CODES.has(error.code)) return { kind: "alreadyRegistered" };
    // Weak-password messages already say what's missing, so they're shown as is.
    const message = (error.code && MESSAGES_BY_CODE[error.code]) || error.message || FALLBACK_MESSAGE;
    return { kind: "error", message };
  }
  if (!data.user) return { kind: "error", message: FALLBACK_MESSAGE };
  // With email confirmation on, Supabase doesn't reveal an existing account by
  // erroring: it returns a user with no identities instead.
  if (data.user.identities?.length === 0) return { kind: "alreadyRegistered" };
  return { kind: "checkEmail" };
}
