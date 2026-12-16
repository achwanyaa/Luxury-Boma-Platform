import "server-only";
import { redirect } from "next/navigation";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { adminPath, CONSOLE_HOME_PATH, SIGN_IN_PATH, TWO_FACTOR_PATH } from "./access";

// The console's data access layer for "who is this?". Every console page and
// Server Action goes through one of these functions, which verify the session
// token on the server. Row-level security is the last word either way:
// without an aal2 session the database shows staff nothing but public data.

export type StaffRole = Database["public"]["Enums"]["staff_role"];

export type Staff = {
  userId: string;
  email: string | null;
  role: StaffRole;
  displayName: string | null;
  /** Set for a client's own staff (their sales team); null for LuxuryBoma staff. */
  clientId: string | null;
};

export { ROLE_LABEL } from "./staff-labels";

/** Where a client's sales staff land: they see the leads pipeline and nothing else. */
export const LEADS_PATH = "/leads";

/** Sign-in page reason shown to an account that is not LuxuryBoma staff. */
export const NOT_STAFF_PATH = `${adminPath(SIGN_IN_PATH)}?reason=not-staff`;

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * The user's active LuxuryBoma staff row, or null. Readable before two-factor
 * because staff_members lets every user read their own row.
 */
export async function findLbStaff(supabase: Client, userId: string) {
  const { data, error } = await supabase
    .from("staff_members")
    .select("role, display_name")
    .eq("user_id", userId)
    .is("client_id", null)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(`Could not read the staff record: ${error.message}`);
  return data;
}

/**
 * Any active staff row for the user: LuxuryBoma first, else a client's sales
 * team. Used where both may enter (sign-in, two-factor, the leads pipeline).
 */
export async function findAnyStaff(supabase: Client, userId: string) {
  const { data, error } = await supabase
    .from("staff_members")
    .select("role, display_name, client_id")
    .eq("user_id", userId)
    .eq("active", true)
    .order("client_id", { ascending: true, nullsFirst: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not read the staff record: ${error.message}`);
  return data;
}

async function verifiedClaims(supabase: Client) {
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
}

/**
 * For every console page and action behind sign-in: a LuxuryBoma staff member
 * signed in with two-factor. Anyone else is redirected.
 */
export async function requireStaff(): Promise<Staff> {
  const supabase = await createClient();
  const claims = await verifiedClaims(supabase);
  if (!claims) redirect(adminPath(SIGN_IN_PATH));
  if (claims.aal !== "aal2") redirect(adminPath(TWO_FACTOR_PATH));

  const staff = await findLbStaff(supabase, claims.sub);
  if (!staff) {
    // A client's sales staff belong in the leads pipeline, not here.
    if (await findAnyStaff(supabase, claims.sub)) redirect(adminPath(LEADS_PATH));
    redirect(NOT_STAFF_PATH);
  }

  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: staff.role,
    displayName: staff.display_name,
    clientId: null,
  };
}

/**
 * For the leads pipeline: LuxuryBoma staff or a client's sales staff, signed
 * in with two-factor. Row-level security limits sales staff to their client.
 */
export async function requireSalesAccess(): Promise<Staff> {
  const supabase = await createClient();
  const claims = await verifiedClaims(supabase);
  if (!claims) redirect(adminPath(SIGN_IN_PATH));
  if (claims.aal !== "aal2") redirect(adminPath(TWO_FACTOR_PATH));

  const staff = await findAnyStaff(supabase, claims.sub);
  if (!staff) redirect(NOT_STAFF_PATH);
  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: staff.role,
    displayName: staff.display_name,
    clientId: staff.client_id,
  };
}

/**
 * For the console header only: the two-factor staff member, or null. Never
 * redirects, so the sign-in and two-factor pages can share the header.
 * Pages and actions must still call requireStaff().
 */
export async function getStaff(): Promise<Staff | null> {
  const supabase = await createClient();
  const claims = await verifiedClaims(supabase);
  if (!claims || claims.aal !== "aal2") return null;
  const staff = await findAnyStaff(supabase, claims.sub);
  if (!staff) return null;
  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: staff.role,
    displayName: staff.display_name,
    clientId: staff.client_id,
  };
}

export type TwoFactorStep = { kind: "verify"; factorId: string } | { kind: "enrol" };

/**
 * For the two-factor page: a staff member signed in with a password. Returns
 * whether they still need to set up an authenticator app or just enter a code.
 */
export async function getTwoFactorStep(): Promise<TwoFactorStep> {
  const supabase = await createClient();
  const claims = await verifiedClaims(supabase);
  if (!claims) redirect(adminPath(SIGN_IN_PATH));
  const staff = await findAnyStaff(supabase, claims.sub);
  if (!staff) redirect(NOT_STAFF_PATH);
  if (claims.aal === "aal2") redirect(adminPath(staff.client_id ? LEADS_PATH : CONSOLE_HOME_PATH));

  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw new Error(`Could not read two-factor settings: ${error.message}`);

  // `totp` lists verified authenticator apps only.
  const app = data.totp[0];
  return app ? { kind: "verify", factorId: app.id } : { kind: "enrol" };
}

/**
 * For Server Actions in the two-factor step: the server client and user id of
 * a signed-in staff member at any assurance level, or a redirect.
 */
export async function requireStaffAnyLevel() {
  const supabase = await createClient();
  const claims = await verifiedClaims(supabase);
  if (!claims) redirect(adminPath(SIGN_IN_PATH));
  const staff = await findAnyStaff(supabase, claims.sub);
  if (!staff) redirect(NOT_STAFF_PATH);
  return { supabase, userId: claims.sub, level: claims.aal, clientId: staff.client_id };
}

/** For the Staff page and its actions: a LuxuryBoma super admin with two-factor. Anyone else goes to the console home. */
export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "lb_admin") redirect(adminPath(CONSOLE_HOME_PATH));
  return staff;
}
