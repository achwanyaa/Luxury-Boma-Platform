"use server";

import { redirect } from "next/navigation";
import { adminPath, CONFIRM_PATH, CONSOLE_HOME_PATH, SIGN_IN_PATH, TWO_FACTOR_PATH } from "@/lib/console/access";
import { requestOrigin } from "@/lib/console/origin";
import { passwordProblem } from "@/lib/console/staff-rules";
import { findAnyStaff, LEADS_PATH, requireStaffAnyLevel } from "@/lib/console/staff";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error: string } | undefined;

/** Echoes the email back so a wrong password doesn't clear it. */
export type SignInState = { error: string; email: string } | undefined;

export type EnrolState =
  | { factorId: string; qrCode: string; secret: string }
  | { error: string }
  | undefined;

/** Step 1: email and password. Only LuxuryBoma staff get past this point. */
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fail = (error: string) => ({ error, email });

  if (!supabaseConfigured) return fail("The console is not connected to the database yet.");
  if (!email || !password) return fail("Enter your email and password.");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") return fail("This email address has not been confirmed yet.");
    if (error?.code === "invalid_credentials") return fail("Wrong email or password.");
    return fail("Could not sign in just now. Try again in a minute.");
  }

  if (!(await findAnyStaff(supabase, data.user.id))) {
    // Local scope: leave the person's other sessions (a buyer account on a
    // client portal, say) alone.
    await supabase.auth.signOut({ scope: "local" });
    return fail("This account is not a staff account.");
  }

  redirect(adminPath(TWO_FACTOR_PATH));
}

/** First visit only: create an authenticator-app factor and return its QR code. */
export async function startEnrolment(): Promise<EnrolState> {
  const { supabase } = await requireStaffAnyLevel();

  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { error: "Could not read your two-factor settings. Try again." };
  if (factors.totp.length > 0) redirect(adminPath(TWO_FACTOR_PATH));

  // Clear any half-finished set-up so they don't pile up on the account.
  for (const factor of factors.all) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Authenticator app",
    issuer: "LuxuryBoma console",
  });
  if (error) return { error: "Could not start the set-up. Try again." };

  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Step 2: the 6-digit code. Confirms a new app or checks an existing one. */
export async function verifyCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, clientId } = await requireStaffAnyLevel();

  const factorId = String(formData.get("factorId") ?? "");
  const code = String(formData.get("code") ?? "").replace(/\s+/g, "");
  if (!factorId) return { error: "Something went wrong. Reload the page and try again." };
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your app." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) {
    return { error: "That code didn't work. Codes change every 30 seconds, so use the one showing now." };
  }

  redirect(adminPath(clientId ? LEADS_PATH : CONSOLE_HOME_PATH));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(adminPath(SIGN_IN_PATH));
}

export type ResetState = { sent?: boolean; error?: string } | undefined;

/**
 * "Forgot your password?": Supabase emails a reset link. The answer is the
 * same whether or not the address has an account, so it can't be used to
 * find out who is staff.
 */
export async function requestPasswordReset(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter the email you sign in with." };
  if (!supabaseConfigured) return { error: "The console is not connected to the database yet." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await requestOrigin()}${adminPath(CONFIRM_PATH)}`,
  });
  if (error?.status === 429) return { error: "Too many reset emails just now. Wait an hour, or ask a super admin for a link." };
  return { sent: true };
}

/** The set-password page: a new password, plus the authenticator code when the account has an app. */
export async function setPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, level, clientId } = await requireStaffAnyLevel();
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, String(formData.get("confirm") ?? ""));
  if (problem) return { error: problem };

  const factorId = String(formData.get("factorId") ?? "");
  if (factorId && level !== "aal2") {
    const code = String(formData.get("code") ?? "").replace(/\s+/g, "");
    if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator app." };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) return { error: "That code didn't work. Codes change every 30 seconds, so use the one showing now." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "That's your current password. Choose a new one." };
    if (error.code === "weak_password") return { error: "Choose a longer or less common password." };
    return { error: "Couldn't save the password. Open the link again, or ask a super admin for a new one." };
  }

  // With an app the session is now two-factor; without one, set it up next.
  if (!factorId) redirect(adminPath(TWO_FACTOR_PATH));
  redirect(adminPath(clientId ? LEADS_PATH : CONSOLE_HOME_PATH));
}
