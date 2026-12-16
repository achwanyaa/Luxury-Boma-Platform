"use server";

import { refresh } from "next/cache";
import { readEnquiryForm, validateEnquiry, type EnquiryErrors, type EnquiryInput } from "@/lib/console/enquiry-form";
import { requireSalesAccess } from "@/lib/console/staff";
import { createClient } from "@/lib/supabase/server";

// Writes run as the signed-in staff member, so row-level security keeps a
// client's sales team to its own enquiries.

export type EnquiryFormState = { input: EnquiryInput; errors: EnquiryErrors; message?: string; saved?: boolean } | undefined;

export async function saveEnquiry(_prev: EnquiryFormState, formData: FormData): Promise<EnquiryFormState> {
  const staff = await requireSalesAccess();
  const input = readEnquiryForm(formData);
  // Sales staff always work on their own client, whatever the form says.
  if (staff.clientId) input.client_id = staff.clientId;

  const checked = validateEnquiry(input);
  if (!checked.ok) return { input, errors: checked.errors, message: "Check the highlighted fields." };

  const supabase = await createClient();
  const { error } = input.id
    ? await supabase.from("enquiries").update(checked.values).eq("id", input.id)
    : await supabase.from("enquiries").insert({ ...checked.values, assigned_to: staff.userId });
  if (error) return { input, errors: {}, message: "Couldn't save. Reload the page and try again." };

  refresh();
  return { input, errors: {}, saved: true };
}

export async function deleteEnquiry(formData: FormData): Promise<void> {
  await requireSalesAccess();
  const id = formData.get("id");
  if (typeof id !== "string" || id === "") return;
  const supabase = await createClient();
  await supabase.from("enquiries").delete().eq("id", id);
  refresh();
}
