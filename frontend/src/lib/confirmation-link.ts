const SIGN_UP_AGAIN = "Sign up again to get a new one.";

/**
 * The message for a confirmation link Supabase refused (auth ticket 01), or
 * `null`. Supabase redirects a bad link with `#error=…&error_code=…` in the
 * URL hash instead of a session.
 */
export function confirmationLinkError(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (!params.has("error") && !params.has("error_code") && !params.has("error_description")) {
    return null;
  }
  if (params.get("error_code") === "otp_expired") {
    return `This confirmation link has expired. ${SIGN_UP_AGAIN}`;
  }
  return `This confirmation link is invalid. ${SIGN_UP_AGAIN}`;
}
