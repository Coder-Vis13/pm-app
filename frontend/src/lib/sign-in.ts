import { MISSING_EMAIL_MESSAGE } from "./auth-messages.ts";

/** The part of Supabase's `signInWithPassword` error the message depends on. */
export interface SignInError {
  code?: string;
}

const MESSAGES_BY_CODE: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed:
    "Confirm your email before signing in. Check your inbox for the confirmation link.",
};

const FALLBACK_MESSAGE = "Couldn't sign you in. Please try again.";

export interface SignInInput {
  email: string;
  password: string;
}

/** The first empty field's message, or `null`; the rest is Supabase's to judge. */
export function signInInputError({ email, password }: SignInInput): string | null {
  if (!email.trim()) return MISSING_EMAIL_MESSAGE;
  if (!password) return "Enter your password.";
  return null;
}

/** Anything that isn't about the credentials (network, rate limit, server) is just retryable. */
export function signInErrorMessage({ code }: SignInError): string {
  return MESSAGES_BY_CODE[code ?? ""] ?? FALLBACK_MESSAGE;
}
