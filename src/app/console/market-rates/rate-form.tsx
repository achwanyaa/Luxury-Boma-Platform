"use client";

import { useActionState } from "react";
import { RATE_KIND_LABEL, RATE_PROPERTY_TYPES, TYPED_KINDS, type RateInput, type RateKind } from "@/lib/console/market-rate-form";
import { ui } from "../ui";
import { deleteRate, saveRate } from "./actions";

/** One rate's row, or the "add a rate" form when there is no id. */
export function RateForm({ initial, canEdit }: { initial: RateInput; canEdit: boolean }) {
  const [state, action, pending] = useActionState(saveRate, undefined);
  const values = state?.input ?? initial;
  const errors = state?.errors ?? {};
  const kind = RATE_KIND_LABEL[values.kind as RateKind];
  const isNew = values.id === "";
  const err = (f: keyof typeof errors) => errors[f] && <span className="text-xs text-fit-red">{errors[f]}</span>;

  return (
    <form action={action} className="grid grid-cols-2 gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0 md:grid-cols-[1.4fr_0.6fr_0.6fr_1.6fr_0.8fr_auto]">
      <input type="hidden" name="id" value={values.id} />
      <input type="hidden" name="kind" value={values.kind} />
      <input type="hidden" name="sort_order" value={values.sort_order || "0"} />
      <label className={`${ui.field} col-span-2 md:col-span-1`}>
        <span className={ui.label}>{kind.label}</span>
        <input name="label" defaultValue={values.label} disabled={!canEdit} className={ui.input} />
        {TYPED_KINDS.includes(values.kind as RateKind) ? (
          <select name="property_type" defaultValue={values.property_type || "apartment"} disabled={!canEdit} className={`${ui.input} mt-1`}>
            {RATE_PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                For {t === "apartment" ? "apartments" : t === "house" ? "houses" : "godowns"}
              </option>
            ))}
          </select>
        ) : (
          <input type="hidden" name="property_type" value="" />
        )}
        {err("label")}
        {err("property_type")}
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Low</span>
        <input name="rate_low" inputMode="decimal" defaultValue={values.rate_low} disabled={!canEdit} className={ui.input} />
        {err("rate_low")}
      </label>
      <label className={ui.field}>
        <span className={ui.label}>High</span>
        <input name="rate_high" inputMode="decimal" defaultValue={values.rate_low === values.rate_high ? "" : values.rate_high} placeholder="same" disabled={!canEdit} className={ui.input} />
        {err("rate_high")}
      </label>
      <label className={`${ui.field} col-span-2 md:col-span-1`}>
        <span className={ui.label}>Source</span>
        <input name="source" defaultValue={values.source} disabled={!canEdit} className={ui.input} />
        <input name="source_url" defaultValue={values.source_url} placeholder="https:// link (optional)" disabled={!canEdit} className={`${ui.input} mt-1 text-sm`} />
        {err("source")}
        {err("source_url")}
      </label>
      <label className={ui.field}>
        <span className={ui.label}>Checked on</span>
        <input name="as_of" type="date" defaultValue={values.as_of} disabled={!canEdit} className={ui.input} />
        {err("as_of")}
      </label>
      <div className="flex flex-col justify-end gap-1.5">
        <label className="flex min-h-6 items-center gap-2 text-sm text-body">
          <input type="checkbox" name="active" defaultChecked={values.active !== "false"} disabled={!canEdit} />
          Shown
        </label>
        {canEdit && (
          <button type="submit" disabled={pending} className={ui.button}>
            {isNew ? "Add" : "Save"}
          </button>
        )}
      </div>
      {(state?.message || state?.saved) && (
        <p className={`col-span-full text-sm ${state.saved ? "text-fit-green" : "text-fit-red"}`} role="status">
          {state.saved ? "Saved. The portal shows it within a few minutes." : state.message}
        </p>
      )}
      {canEdit && !isNew && (
        <button
          type="submit"
          formAction={deleteRate}
          className={`${ui.linkButton} col-span-full w-fit`}
          onClick={(e) => {
            if (!window.confirm(`Delete ${values.label}? To keep it but hide it, untick Shown instead.`)) e.preventDefault();
          }}
        >
          Delete
        </button>
      )}
    </form>
  );
}
