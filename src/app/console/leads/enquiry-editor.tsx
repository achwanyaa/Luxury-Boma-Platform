"use client";

import { useActionState, useState } from "react";
import {
  CHANNEL_LABEL,
  CHANNELS,
  STAGE_LABEL,
  STAGES,
  type EnquiryInput,
} from "@/lib/console/enquiry-form";
import { ui } from "../ui";
import { deleteEnquiry, saveEnquiry } from "./actions";

type Option = { id: string; name: string };

/** Logs a new enquiry (no id) or updates one. Kept short: the sales team fills it in between chats. */
export function EnquiryEditor({
  initial,
  clients,
  properties,
}: {
  initial: EnquiryInput;
  /** Only for LuxuryBoma staff; a client's sales team works on its own client. */
  clients: Option[] | null;
  properties: (Option & { clientId: string })[];
}) {
  const [state, action, pending] = useActionState(saveEnquiry, undefined);
  const values = state?.input ?? initial;
  const errors = state?.errors ?? {};
  const [stage, setStage] = useState(values.stage || "new");
  const [clientId, setClientId] = useState(values.client_id);
  const isNew = values.id === "";
  const err = (f: keyof typeof errors) =>
    errors[f] && (
      <span className="text-xs text-fit-red" role="alert">
        {errors[f]}
      </span>
    );
  const ownProperties = properties.filter((p) => !clientId || p.clientId === clientId);

  return (
    <form action={action} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={values.id} />
      {clients ? (
        <label className={ui.field}>
          <span className={ui.label}>Client</span>
          <select name="client_id" value={clientId} onChange={(e) => setClientId(e.target.value)} className={ui.input}>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {err("client_id")}
        </label>
      ) : (
        <input type="hidden" name="client_id" value={clientId} />
      )}
      <label className={ui.field}>
        <span className={ui.label}>Name</span>
        <input name="name" defaultValue={values.name} required maxLength={120} className={ui.input} />
        {err("name")}
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Phone or email</span>
        <input name="contact" defaultValue={values.contact} maxLength={120} placeholder="0712 345 678" className={ui.input} />
        {err("contact")}
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Came in by</span>
        <select name="channel" defaultValue={values.channel || "whatsapp"} className={ui.input}>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABEL[c]}
            </option>
          ))}
        </select>
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Property</span>
        <select name="property_id" defaultValue={values.property_id} className={ui.input}>
          <option value="">Not one property / general</option>
          {ownProperties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {err("property_id")}
      </label>
      <label className={`${ui.field} sm:col-span-2`}>
        <span className={ui.label}>Looking for</span>
        <input
          name="interest"
          defaultValue={values.interest}
          maxLength={500}
          placeholder="e.g. 5,000 sq ft godown to let in Ruiru from March"
          className={ui.input}
        />
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Stage</span>
        <select name="stage" value={stage} onChange={(e) => setStage(e.target.value)} className={ui.input}>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
      {stage === "lost" ? (
        <label className={ui.field}>
          <span className={ui.label}>Why lost</span>
          <input name="lost_reason" defaultValue={values.lost_reason} maxLength={200} placeholder="Price, location, timing…" className={ui.input} />
        </label>
      ) : (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <label className={ui.field}>
            <span className={ui.label}>Next step</span>
            <input name="next_step" defaultValue={values.next_step} maxLength={200} placeholder="Call back, send photos…" className={ui.input} />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>By</span>
            <input name="next_step_on" type="date" defaultValue={values.next_step_on} className={ui.input} />
            {err("next_step_on")}
          </label>
        </div>
      )}
      <label className={`${ui.field} sm:col-span-2`}>
        <span className={ui.label}>Notes</span>
        <textarea name="notes" defaultValue={values.notes} rows={3} maxLength={4000} className={`${ui.input} h-auto py-2`} />
        {err("notes")}
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={ui.button}>
          {isNew ? "Log enquiry" : "Save"}
        </button>
        {state?.message && <span className="text-sm text-fit-red">{state.message}</span>}
        {state?.saved && <span className="text-sm font-semibold text-available">Saved.</span>}
        {!isNew && (
          <button
            type="submit"
            formAction={deleteEnquiry}
            className={`${ui.linkButton} ml-auto text-fit-red`}
            onClick={(e) => {
              if (!window.confirm(`Delete ${values.name}'s enquiry and everything noted on it? Do this when they ask to be forgotten.`)) {
                e.preventDefault();
              }
            }}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}
