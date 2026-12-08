import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { MailCheck } from "lucide-react";

import { AuthError } from "@/components/auth/AuthError";
import { AuthField, EmailField, PasswordField } from "@/components/auth/AuthField";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { useSubmitGuard } from "@/components/auth/useSubmitGuard";
import { TryDemoOption } from "@/components/demo/TryDemoOption";
import { useStartDemo } from "@/components/demo/useStartDemo";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
import { Input } from "@/components/ui/input";
import { APP_PATH, SIGN_IN_PATH } from "@/lib/app-route";
import { confirmationLinkError } from "@/lib/confirmation-link";
import { signUpInputError, signUpOutcome, type SignUpOutcome } from "@/lib/sign-up";
import { supabase } from "@/lib/supabase";

/**
 * Public sign-up page at `/signup` (auth ticket 01). A refused confirmation
 * link lands here with Supabase's error in the hash, which is explained above
 * the form until the visitor submits again.
 */
export function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [outcome, setOutcome] = useState<SignUpOutcome | null>(null);
  const { isSubmitting, isInFlight, start, finish } = useSubmitGuard();
  const demo = useStartDemo();
  const linkError = confirmationLinkError(useLocation().hash);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isInFlight() || demo.isInFlight()) return;

    const inputError = signUpInputError({ name, email, password });
    if (inputError) {
      setOutcome({ kind: "error", message: inputError });
      return;
    }

    start();
    setOutcome(null);
    try {
      const reply = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { name: name.trim() },
          // The confirmation link signs them in and opens the app.
          emailRedirectTo: `${window.location.origin}${APP_PATH}`,
        },
      });
      setOutcome(signUpOutcome(reply));
    } catch {
      setOutcome({ kind: "error", message: "Couldn't reach the server. Please try again." });
    } finally {
      finish();
    }
  };

  return (
    <AuthLayout
      secondary={<TryDemoOption demo={demo} disabled={isSubmitting} />}
      footer={
        <>
          Already have an account?{" "}
          <Link to={SIGN_IN_PATH} className={INLINE_LINK_CLASS}>
            Sign in
          </Link>
        </>
      }
    >
      {outcome?.kind === "checkEmail" ? (
        <div className="flex flex-col items-center text-center" role="status">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <MailCheck className="size-5" strokeWidth={1.75} aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">Check your email</h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            We sent a confirmation link to <strong className="font-medium">{email.trim()}</strong>.
            Open it to finish creating your account.
          </p>
        </div>
      ) : (
        <>
          <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
          {outcome === null && linkError && (
            <AuthError className="mt-3">{linkError}</AuthError>
          )}
          <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <AuthField label="Name" htmlFor="signup-name">
              <Input
                id="signup-name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </AuthField>
            <EmailField id="signup-email" value={email} onChange={setEmail} />
            <PasswordField
              id="signup-password"
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
            />

            {outcome?.kind === "alreadyRegistered" && (
              <AuthError>
                An account with this email already exists.{" "}
                <Link to={SIGN_IN_PATH} className={INLINE_LINK_CLASS}>
                  Sign in instead
                </Link>
                .
              </AuthError>
            )}
            {outcome?.kind === "error" && <AuthError>{outcome.message}</AuthError>}

            <AuthSubmitButton
              isSubmitting={isSubmitting}
              label="Create account"
              busyLabel="Creating account…"
              disabled={demo.isStarting}
            />
          </form>
        </>
      )}
    </AuthLayout>
  );
}
