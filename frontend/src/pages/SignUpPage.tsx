import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { Loader2, MailCheck } from "lucide-react";

import { AuthField } from "@/components/auth/AuthField";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
import { Button } from "@/components/ui/button";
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<SignUpOutcome | null>(null);
  // State updates are async, so a ref guards against a double submit.
  const inFlight = useRef(false);
  const linkError = confirmationLinkError(useLocation().hash);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    const inputError = signUpInputError({ name, email, password });
    if (inputError) {
      setOutcome({ kind: "error", message: inputError });
      return;
    }

    inFlight.current = true;
    setIsSubmitting(true);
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
      inFlight.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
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
            <p role="alert" className="mt-3 text-sm text-destructive">
              {linkError}
            </p>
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
            <AuthField label="Email" htmlFor="signup-email">
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </AuthField>
            <AuthField label="Password" htmlFor="signup-password">
              <Input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </AuthField>

            {outcome?.kind === "alreadyRegistered" && (
              <p role="alert" className="text-sm text-destructive">
                An account with this email already exists.{" "}
                <Link to={SIGN_IN_PATH} className={INLINE_LINK_CLASS}>
                  Sign in instead
                </Link>
                .
              </p>
            )}
            {outcome?.kind === "error" && (
              <p role="alert" className="text-sm text-destructive">
                {outcome.message}
              </p>
            )}

            <Button type="submit" size="lg" className="mt-1 h-10" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
              {isSubmitting ? "Creating account…" : "Create account"}
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
