import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

/**
 * Supabase with the secret key: bypasses row-level security. Only for what
 * the browser roles can never do, such as creating staff log-ins, making a
 * set-password link or removing an authenticator app, and only after the
 * caller has been checked as a LuxuryBoma admin (requireAdmin in staff.ts).
 * Never use it for console data writes: those go through the signed-in
 * staff member so the publish and role rules apply.
 */
export function createAdminClient() {
  const { url } = requireSupabaseEnv();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set on the server.");
  return createClient<Database>(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
