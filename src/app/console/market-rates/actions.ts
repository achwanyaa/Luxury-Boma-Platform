"use server";

import { refresh, revalidateTag } from "next/cache";
import { readRateForm, validateRate, type RateErrors, type RateInput } from "@/lib/console/market-rate-form";
import { requireStaff } from "@/lib/console/staff";
import { marketRatesTag } from "@/lib/portal/listings";
import { createClient } from "@/lib/supabase/server";

// Writes run as the signed-in admin; row-level security refuses anyone else.

export type RateFormState = { input: RateInput; errors: RateErrors; message?: string; saved?: boolean } | undefined;

const today = () => new Date().toISOString().slice(0, 10);

export async function saveRate(_prev: RateFormState, formData: FormData): Promise<RateFormState> {
  const staff = await requireStaff();
  const input = readRateForm(formData);
  if (staff.role !== "lb_admin") return { input, errors: {}, message: "Only a LuxuryBoma admin can change market rates." };

  const checked = validateRate(input, today());
  if (!checked.ok) return { input, errors: checked.errors, message: "Check the highlighted fields." };

  const supabase = await createClient();
  const { error } = input.id
    ? await supabase.from("market_rates").update(checked.values).eq("id", input.id)
    : await supabase.from("market_rates").insert(checked.values);
  if (error) return { input, errors: {}, message: "Couldn't save. Reload and try again." };

  revalidateTag(marketRatesTag, "max");
  refresh();
  return { input: input.id ? input : { ...input, label: "", rate_low: "", rate_high: "", source_url: "" }, errors: {}, saved: true };
}

export async function deleteRate(formData: FormData): Promise<void> {
  const staff = await requireStaff();
  const id = formData.get("id");
  if (staff.role !== "lb_admin" || typeof id !== "string") return;
  const supabase = await createClient();
  await supabase.from("market_rates").delete().eq("id", id);
  revalidateTag(marketRatesTag, "max");
  refresh();
}
