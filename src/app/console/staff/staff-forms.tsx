"use client";

import { useActionState, useState, useTransition } from "react";
import { ROLE_HELP, STAFF_ROLES, type Role } from "@/lib/console/staff-rules";
import { ROLE_LABEL } from "@/lib/console/staff-labels";
import { ui } from "../ui";
import { addStaff, makeSetPasswordLink, resetTwoFactor, updateStaff, type LinkResult } from "./actions";

type Client = { id: string; name: string };

/** A set-password link, shown once, with copy and WhatsApp buttons. */
function LinkBox({ link }: { link: LinkResult }) {
  const [copied, setCopied] = useState(false);
  if ("error" in link) return <p className={ui.error}>{link.error}</p>;
  const message = `Your LuxuryBoma console log-in is ready. Open this link within an hour to choose your password, then set up an authenticator app: ${link.url}`;
  return (
    <div className="flex flex-col gap-2 rounded-control border border-lb/30 bg-lb-tint/60 p-3">
      <span className="text-sm text-body">
        Set-password link for <b>{link.email}</b>. It works once, within an hour. Send it to them directly; anyone with it
        can set the password.
      </span>
      <input readOnly value={link.url} aria-label="Set-password link" className={`${ui.input} text-xs`} onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={ui.secondaryButton}
          onClick={async () => {
            await navigator.clipboard.writeText(link.url);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" className={`${ui.secondaryButton} flex items-center`}>
          Send on WhatsApp
        </a>
      </div>
    </div>
  );
}

function RoleOptions({ only }: { only?: "lb" | "client" }) {
  return (
    <>
      {STAFF_ROLES.filter((r) => !only || (only === "client" ? r === "client_staff" : r !== "client_staff")).map((r) => (
        <option key={r} value={r}>
          {ROLE_LABEL[r]}: {ROLE_HELP[r]}
        </option>
      ))}
    </>
  );
}

export function AddStaffForm({ clients }: { clients: Client[] }) {
  const [state, action, pending] = useActionState(addStaff, undefined);
  const [role, setRole] = useState<Role>((state?.input.role as Role) || "client_staff");
  const errors = state?.errors ?? {};
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={ui.field}>
          <span className={ui.label}>Email</span>
          <input name="email" type="email" required defaultValue={state?.input.email} className={ui.input} />
          {errors.email && <span className="text-xs text-fit-red">{errors.email}</span>}
        </label>
        <label className={ui.field}>
          <span className={ui.label}>Name</span>
          <input name="display_name" defaultValue={state?.input.display_name} maxLength={80} className={ui.input} />
        </label>
        <label className={ui.field}>
          <span className={ui.label}>Role</span>
          <select name="role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={ui.input}>
            <RoleOptions />
          </select>
        </label>
        {role === "client_staff" && (
          <label className={ui.field}>
            <span className={ui.label}>Sales team of</span>
            <select name="client_id" defaultValue={state?.input.client_id || clients[0]?.id} className={ui.input}>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.client_id && <span className="text-xs text-fit-red">{errors.client_id}</span>}
          </label>
        )}
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className={ui.button}>
            {pending ? "Adding…" : "Add and make a set-password link"}
          </button>
          {state?.message && <span className="text-sm text-fit-red">{state.message}</span>}
        </div>
      </form>
      {state?.link && <LinkBox link={state.link} />}
    </div>
  );
}

export type StaffView = {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  role: Role;
  active: boolean;
  clientName: string | null;
  twoFactor: boolean;
  lastSignIn: string | null;
  isMe: boolean;
};

export function StaffRowForm({ staff }: { staff: StaffView }) {
  const [message, action, saving] = useActionState(updateStaff, undefined);
  const [link, setLink] = useState<LinkResult | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const sales = staff.role === "client_staff";

  return (
    <li className={`${ui.card} flex flex-col gap-3 ${staff.active ? "" : "opacity-70"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="flex flex-col">
          <b className="text-ink">
            {staff.displayName || staff.email}
            {staff.isMe && <span className="font-normal text-muted"> (you)</span>}
          </b>
          <span className="text-sm text-muted">
            {staff.displayName && `${staff.email} · `}
            {sales ? `Sales team, ${staff.clientName ?? "client"}` : "LuxuryBoma"} · two-factor {staff.twoFactor ? "on" : "not set up"} ·{" "}
            {staff.lastSignIn ? `last signed in ${staff.lastSignIn}` : "never signed in"}
          </span>
        </span>
        {!staff.active && <span className="rounded-chip bg-line-soft px-2 py-0.5 text-xs font-bold text-muted">Switched off</span>}
      </div>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={staff.id} />
        <label className={`${ui.field} min-w-[180px] flex-1`}>
          <span className={ui.label}>Name</span>
          <input name="display_name" defaultValue={staff.displayName} maxLength={80} className={ui.input} />
        </label>
        <label className={`${ui.field} min-w-[220px] flex-1`}>
          <span className={ui.label}>Role</span>
          <select name="role" defaultValue={staff.role} className={ui.input}>
            <RoleOptions only={sales ? "client" : "lb"} />
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm text-body">
          <input type="checkbox" name="active" defaultChecked={staff.active} />
          Can sign in
        </label>
        <button type="submit" disabled={saving} className={ui.button}>
          Save
        </button>
      </form>
      {message && <p className={`text-sm ${message === "Saved." ? "text-available" : "text-fit-red"}`}>{message}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          className={ui.secondaryButton}
          onClick={() => start(async () => setLink(await makeSetPasswordLink(staff.userId)))}
        >
          Set-password link
        </button>
        {!staff.isMe && staff.twoFactor && (
          <button
            type="button"
            disabled={pending}
            className={ui.secondaryButton}
            onClick={() => {
              if (window.confirm(`Remove ${staff.email}'s authenticator app? They set up a new one at their next sign-in.`)) {
                start(async () => setNote(await resetTwoFactor(staff.userId)));
              }
            }}
          >
            Reset two-factor (lost phone)
          </button>
        )}
      </div>
      {note && <p className="text-sm text-body">{note}</p>}
      {link && <LinkBox link={link} />}
    </li>
  );
}
