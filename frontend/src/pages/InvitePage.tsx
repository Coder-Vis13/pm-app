import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { acceptInvitation, getInvitePreview, signUpFromInvitation } from "@/api/invitation";
import { getWorkspaces } from "@/api/workspace";
import { useSession } from "@/auth/useSession";
import { AuthError } from "@/components/auth/AuthError";
import { AuthField, PasswordField } from "@/components/auth/AuthField";
import { LogoLink } from "@/components/brand/LogoLink";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_PATH, SIGN_IN_PATH } from "@/lib/app-route";
import { ApiError } from "@/lib/api-client";
import { browserStorage, rememberWorkspace } from "@/lib/current-workspace";
import {
  browserSessionStorage,
  forgetInviteToken,
  inviteSignUpErrorMessage,
  inviteSignUpInputError,
  inviteView,
  rememberInviteToken,
} from "@/lib/invite-page";
import { queryKeys } from "@/lib/query-keys";
import { ROLE_LABELS } from "@/lib/role-labels";
import { isRegisteredSession } from "@/lib/session-kind";
import { signOut, supabase } from "@/lib/supabase";

/** Public `/invite/:token`: deep links skip the landing page. Sends no Referer, so the token can't leak. */
function useNoReferrer() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "referrer";
    meta.content = "no-referrer";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-neutral-50 px-5 py-10 text-neutral-950">
      <LogoLink tone="onLight" />
      <main className="mt-12 w-full max-w-sm rounded-3xl border border-neutral-200/80 bg-white p-7 shadow-sm">
        {children}
      </main>
    </div>
  );
}

const GONE_COPY = {
  invalid: "This invitation link isn't valid. Check that you copied the whole link, or ask for a new one.",
  expired: "This invitation has expired. Ask the person who invited you to send it again.",
  cancelled: "This invitation was cancelled. Ask the person who invited you to send a new one.",
  used: "This invitation has already been used.",
} as const;

export function InvitePage() {
  useNoReferrer();
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session, isLoading } = useSession();
  const registered = isRegisteredSession(session);

  // The token survives the trip to sign in and back.
  useEffect(() => {
    if (token) rememberInviteToken(browserSessionStorage(), token);
  }, [token]);

  const preview = useQuery({
    queryKey: ["invite-preview", token],
    queryFn: () => getInvitePreview(token),
    retry: false,
  });
  const workspaces = useQuery({
    queryKey: queryKeys.workspaces(),
    queryFn: getWorkspaces,
    enabled: registered,
  });

  const joinWorkspace = (workspaceId: string, userId = session?.user.id) => {
    if (userId) rememberWorkspace(browserStorage(), userId, workspaceId);
    forgetInviteToken(browserSessionStorage());
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces() });
    navigate(APP_PATH, { replace: true });
  };

  const accept = useMutation({
    mutationFn: () => acceptInvitation(token),
    onSuccess: ({ workspaceId }) => joinWorkspace(workspaceId),
  });

  // New invitee: create the confirmed account, sign in with it, then accept, so
  // they land in the inviting Workspace rather than their own "My Workspace".
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const signUp = useMutation({
    mutationFn: async () => {
      const { email } = await signUpFromInvitation(token, { name: name.trim(), password });
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) throw error ?? new Error("Sign-in failed");
      const { workspaceId } = await acceptInvitation(token);
      return { workspaceId, userId: data.user.id };
    },
    onSuccess: ({ workspaceId, userId }) => joinWorkspace(workspaceId, userId),
    // A half-finished attempt may have created the account: show the right view.
    onError: () => void queryClient.invalidateQueries({ queryKey: ["invite-preview", token] }),
  });
  const submitSignUp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (signUp.isPending) return;
    const problem = inviteSignUpInputError({ name, password });
    setInputError(problem);
    if (!problem) signUp.mutate();
  };

  const settled = !isLoading && !preview.isLoading && (!registered || !workspaces.isLoading);
  const view = inviteView({
    preview: preview.data ?? null,
    notFound:
      preview.error instanceof ApiError && (preview.error.status === 404 || preview.error.status === 410),
    session,
    memberWorkspaceIds: (workspaces.data ?? []).map((workspace) => workspace.id),
  });
  // The server has the last word on whose account it is.
  const refused = accept.error instanceof ApiError && accept.error.status === 403;
  const gone = accept.error instanceof ApiError && accept.error.status === 410;

  // Dead links need no token kept for later.
  const dead = settled && (view.kind === "invalid" || view.kind === "expired" || view.kind === "cancelled");
  useEffect(() => {
    if (dead) forgetInviteToken(browserSessionStorage());
  }, [dead]);

  // An existing Member who reopens their link is simply taken to the Workspace.
  const memberOf = settled && view.kind === "member" ? view.workspaceId : null;
  useEffect(() => {
    if (memberOf) joinWorkspace(memberOf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberOf]);

  if (!settled || memberOf) return null;

  const details = preview.data;
  const summary = details && (
    <p className="mt-3 text-sm text-neutral-700">
      {details.inviterName} invited you to join <strong>{details.workspaceName}</strong> as{" "}
      {ROLE_LABELS[details.role]}. The invitation is for{" "}
      <span className="font-medium">{details.maskedEmail}</span>.
    </p>
  );

  if (view.kind === "invalid" || view.kind === "expired" || view.kind === "cancelled" || view.kind === "used" || gone) {
    const kind = gone ? "used" : view.kind;
    return (
      <Frame>
        <h1 className="text-xl font-semibold tracking-tight">Invitation unavailable</h1>
        <p className="mt-3 text-sm text-neutral-700" role="status">
          {GONE_COPY[kind as keyof typeof GONE_COPY]}
        </p>
        <p className="mt-4 text-sm">
          <Link to={registered ? APP_PATH : SIGN_IN_PATH} className={INLINE_LINK_CLASS}>
            {registered ? "Go to Flowsight" : "Sign in"}
          </Link>
        </p>
      </Frame>
    );
  }

  // A server or network failure says nothing about the link: keep the token and let them retry.
  if (view.kind === "unavailable") {
    return (
      <Frame>
        <h1 className="text-xl font-semibold tracking-tight">Couldn't load your invitation</h1>
        <p className="mt-3 text-sm text-neutral-700" role="alert">
          Something went wrong on our side or with your connection. Please try again in a moment.
        </p>
        <Button className="mt-5" onClick={() => void preview.refetch()}>
          Try again
        </Button>
      </Frame>
    );
  }

  const heading = <h1 className="text-xl font-semibold tracking-tight">You're invited</h1>;

  if (view.kind === "sign-in") {
    return (
      <Frame>
        {heading}
        {summary}
        <p className="mt-3 text-sm text-neutral-700">
          Sign in with that email address to accept.
        </p>
        <div className="mt-5 flex flex-col gap-3">
          <Button render={<Link to={SIGN_IN_PATH} />} nativeButton={false}>
            Sign in
          </Button>
        </div>
      </Frame>
    );
  }

  if (view.kind === "sign-up") {
    const failure =
      signUp.error instanceof ApiError
        ? inviteSignUpErrorMessage(signUp.error.status, signUp.error.message)
        : signUp.isError
          ? "Couldn't finish signing you in. Please sign in with your new password to accept."
          : null;
    return (
      <Frame>
        {heading}
        {summary}
        <p className="mt-3 text-sm text-neutral-700">
          Create your account to join. No confirmation email needed: this link already proves the address is yours.
        </p>
        <form className="mt-5 flex flex-col gap-4" onSubmit={submitSignUp} noValidate>
          <AuthField label="Name" htmlFor="invite-name">
            <Input
              id="invite-name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </AuthField>
          <PasswordField
            id="invite-password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
          />
          {(inputError || failure) && <AuthError>{inputError ?? failure}</AuthError>}
          <Button type="submit" disabled={signUp.isPending}>
            {signUp.isPending ? "Joining…" : "Create account and join"}
          </Button>
        </form>
      </Frame>
    );
  }

  if (view.kind === "demo") {
    return (
      <Frame>
        {heading}
        {summary}
        <p className="mt-3 text-sm text-neutral-700">
          You're in the demo. Leave the demo and use a real account to accept this invitation.
        </p>
        <Button className="mt-5" onClick={() => void signOut()}>
          Leave the demo
        </Button>
      </Frame>
    );
  }

  if (view.kind === "wrong-account" || refused) {
    return (
      <Frame>
        {heading}
        {summary}
        <p className="mt-3 text-sm text-neutral-700" role="alert">
          You're signed in as {session?.user.email}, but this invitation is for{" "}
          {preview.data?.maskedEmail}. Sign out and sign in with that account.
        </p>
        <Button className="mt-5" onClick={() => void signOut()}>
          Sign out
        </Button>
      </Frame>
    );
  }

  return (
    <Frame>
      {heading}
      {summary}
      {accept.isError && !refused && !gone && (
        <AuthError className="mt-3">Couldn't accept the invitation. Please try again.</AuthError>
      )}
      <Button className="mt-5" disabled={accept.isPending} onClick={() => accept.mutate()}>
        {accept.isPending ? "Accepting…" : "Accept"}
      </Button>
    </Frame>
  );
}
