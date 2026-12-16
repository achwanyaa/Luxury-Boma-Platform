"use client";

import { useActionState } from "react";
import { requestPasswordReset, signIn, type ResetState, type SignInState } from "../actions";
import { ui } from "../ui";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, undefined);

  return (
    <form action={action} className={`${ui.card} flex flex-col gap-4`}>
      <label className={ui.field}>
        <span className={ui.label}>Email</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state?.email}
          className={ui.input}
        />
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={ui.input} />
      </label>
      {state?.error && (
        <p role="alert" className={ui.error}>
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={ui.button}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(requestPasswordReset, undefined);
  return (
    <details className="group" open={state !== undefined}>
      <summary className={`${ui.linkButton} w-fit cursor-pointer list-none`}>Forgot your password?</summary>
      {state?.sent ? (
        <p role="status" className="mt-3 text-sm text-body">
          If that email belongs to a staff account, a reset link is on its way. It works once, for an hour, and opens
          best in this browser. Nothing in your inbox? A super admin can make you a link from Staff.
        </p>
      ) : (
        <form action={action} className={`${ui.card} mt-3 flex flex-col gap-3`}>
          <label className={ui.field}>
            <span className={ui.label}>Your email</span>
            <input name="email" type="email" autoComplete="username" required className={ui.input} />
          </label>
          {state?.error && (
            <p role="alert" className={ui.error}>
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className={ui.secondaryButton}>
            {pending ? "Sending…" : "Email me a reset link"}
          </button>
        </form>
      )}
    </details>
  );
}
