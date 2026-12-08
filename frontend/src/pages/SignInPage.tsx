import { useState, type FormEvent } from "react";
import { Link } from "react-router";

import { AuthError } from "@/components/auth/AuthError";
import { EmailField, PasswordField } from "@/components/auth/AuthField";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { useAuthActions } from "@/components/auth/useAuthActions";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isSubmitting, isBusy, startSubmit, finishSubmit, demo } = useAuthActions();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy()) return;

    const inputError = signInInputError({ email, password });
    if (inputError) {
      setErrorMessage(inputError);
      return;
    }

    startSubmit();
    setErrorMessage(null);

    // On success the form stays busy until the redirect takes it away.
    const fail = (message: string) => {
      setErrorMessage(message);
      finishSubmit();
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
      demo={demo}
      isSubmitting={isSubmitting}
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
        <EmailField id="signin-email" value={email} onChange={setEmail} />
        <PasswordField
          id="signin-password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
        />

        {errorMessage && <AuthError>{errorMessage}</AuthError>}

        <AuthSubmitButton
          isSubmitting={isSubmitting}
          label="Sign in"
          busyLabel="Signing in…"
          disabled={demo.isStarting}
        />
      </form>
    </AuthLayout>
  );
}
