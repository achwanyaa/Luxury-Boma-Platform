"use client";

import { useActionState } from "react";
import { setPassword, type FormState } from "../actions";
import { ui } from "../ui";

export function SetPasswordForm({ factorId }: { factorId: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPassword, undefined);
  return (
    <form action={action} className={`${ui.card} flex flex-col gap-4`}>
      {/* Lets password managers save the new password against the right account. */}
      <input type="text" name="username" autoComplete="username" hidden readOnly />
      <label className={ui.field}>
        <span className={ui.label}>New password</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={10} className={ui.input} />
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Type it again</span>
        <input name="confirm" type="password" autoComplete="new-password" required className={ui.input} />
      </label>
      {factorId && (
        <label className={ui.field}>
          <span className={ui.label}>Code from your authenticator app</span>
          <input type="hidden" name="factorId" value={factorId} />
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            required
            className={`${ui.input} tracking-[4px]`}
          />
        </label>
      )}
      {state?.error && (
        <p role="alert" className={ui.error}>
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={ui.button}>
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
