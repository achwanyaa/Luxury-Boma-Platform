"use server";

import { refresh } from "next/cache";
import { adminPath, CONFIRM_PATH } from "@/lib/console/access";
import { requestOrigin } from "@/lib/console/origin";
import { requireAdmin } from "@/lib/console/staff";
import { changeProblem, STAFF_ROLES, validateStaff, type Role, type StaffErrors, type StaffInput } from "@/lib/console/staff-rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Staff accounts, for the super admin only. Log-ins, set-password links and
// authenticator resets need the secret key (Auth admin); staff rows are
// written as the signed-in admin, so row-level security still applies.

export type AddStaffState = { input: StaffInput; errors: StaffErrors; message?: string; link?: LinkResult } | undefined;
export type LinkResult = { email: string; url: string } | { error: string };

type Admin = ReturnType<typeof createAdminClient>;

async function findUserByEmail(admin: Admin, email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("Could not read the log-ins.");
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) return found;
    if (data.users.length < 200) return null;
  }
  return null;
}

/** A one-time link that signs the person in to choose a password. Works on any device, for an hour. */
async function setPasswordLink(admin: Admin, email: string): Promise<LinkResult> {
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  const hash = data?.properties?.hashed_token;
  if (error || !hash) return { error: "Couldn't make a link just now. Try again in a minute." };
  const url = `${await requestOrigin()}${adminPath(CONFIRM_PATH)}?token_hash=${encodeURIComponent(hash)}&type=recovery`;
  return { email, url };
}

export async function addStaff(_prev: AddStaffState, formData: FormData): Promise<AddStaffState> {
  await requireAdmin();
  const input: StaffInput = {
    email: String(formData.get("email") ?? ""),
    display_name: String(formData.get("display_name") ?? ""),
    role: String(formData.get("role") ?? ""),
    client_id: String(formData.get("client_id") ?? ""),
  };
  const checked = validateStaff(input);
  if (!checked.ok) return { input, errors: checked.errors, message: "Check the highlighted fields." };
  const { email, display_name, role, client_id } = checked.values;

  const admin = createAdminClient();
  let user = await findUserByEmail(admin, email);
  if (!user) {
    // No password yet: they choose one from the set-password link.
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) return { input, errors: {}, message: "Couldn't create the log-in. Try again." };
    user = data.user;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("staff_members").insert({ user_id: user.id, role, client_id, display_name });
  if (error) {
    const duplicate = error.code === "23505";
    return {
      input,
      errors: duplicate ? { email: "They are already staff here. Change them in the list below." } : {},
      message: duplicate ? undefined : "Couldn't add them. Reload and try again.",
    };
  }

  refresh();
  return { input: { email: "", display_name: "", role: input.role, client_id: input.client_id }, errors: {}, link: await setPasswordLink(admin, email) };
}

export async function makeSetPasswordLink(userId: string): Promise<LinkResult> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user?.email) return { error: "That log-in no longer exists." };
  return setPasswordLink(admin, data.user.email);
}

export async function updateStaff(_prev: string | undefined, formData: FormData): Promise<string | undefined> {
  const me = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const active = formData.get("active") === "on";
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 80) || null;
  if (!(STAFF_ROLES as readonly string[]).includes(role)) return "Choose a role.";

  const supabase = await createClient();
  const { data: all } = await supabase.from("staff_members").select("id, user_id, role, active, client_id");
  const target = all?.find((s) => s.id === id);
  if (!target) return "That staff member no longer exists.";
  // A sales team member stays with their client; moving between LuxuryBoma and a client is a new row.
  if ((role === "client_staff") !== (target.role === "client_staff")) {
    return "Sales team and admin team roles can't be swapped. Switch this one off and add them again.";
  }
  const problem = changeProblem(me.userId, target, { role, active }, all ?? []);
  if (problem) return problem;

  const { error } = await supabase.from("staff_members").update({ role, active, display_name: displayName }).eq("id", id);
  if (error) return "Couldn't save. Reload and try again.";
  refresh();
  return "Saved.";
}

/** For a lost or new phone: removes their authenticator app, so they set one up again at the next sign-in. */
export async function resetTwoFactor(userId: string): Promise<string> {
  const me = await requireAdmin();
  if (userId === me.userId) return "You can't reset your own app while signed in with it. Ask another super admin.";
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.mfa.listFactors({ userId });
  if (error) return "Couldn't read their two-factor settings.";
  for (const factor of data.factors) {
    const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({ userId, id: factor.id });
    if (deleteError) return "Couldn't remove their app. Try again.";
  }
  refresh();
  return data.factors.length > 0 ? "Authenticator removed. They set up a new one at their next sign-in." : "They had no authenticator app set up.";
}
