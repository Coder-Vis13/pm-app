import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Loader2 } from "lucide-react";

import { AuthField } from "@/components/auth/AuthField";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SIGN_UP_PATH } from "@/lib/app-route";
import { signInErrorMessage, signInInputError } from "@/lib/sign-in";
import { supabase } from "@/lib/supabase";

/**
 * Public sign-in page at `/login` (auth ticket 02). It doesn't navigate on
 * success: `RedirectIfSignedIn` opens the app once the session arrives.
 */
export function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // State updates are async, so a ref guards against a double submit.
  const inFlight = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    const inputError = signInInputError({ email, password });
    if (inputError) {
      setErrorMessage(inputError);
      return;
    }

    inFlight.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    // On success the form stays busy until the redirect takes it away.
    const fail = (message: string) => {
      setErrorMessage(message);
      inFlight.current = false;
      setIsSubmitting(false);
    };
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) fail(signInErrorMessage(error));
    } catch {
      fail(signInErrorMessage({}));
    }
  };

  return (
    <AuthLayout
      footer={
        <>
          New to Flowsight?{" "}
          <Link to={SIGN_UP_PATH} className={INLINE_LINK_CLASS}>
            Create an account
          </Link>
        </>
      }
    >
      <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <AuthField label="Email" htmlFor="signin-email">
          <Input
            id="signin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </AuthField>
        <AuthField label="Password" htmlFor="signin-password">
          <Input
            id="signin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </AuthField>

        {errorMessage && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        <Button type="submit" size="lg" className="mt-1 h-10" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
